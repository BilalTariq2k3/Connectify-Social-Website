import { NextResponse } from "next/server";
import connectDB from "../../../lib/mongodb";
import Post from "../../../model/post";
import Comment from "../../../model/comment";
import { verifyAuthToken } from "../../../lib/jwt";

async function getAuthUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  const session = await verifyAuthToken(token);
  if (!session?.userId) return null;

  return session;
}

async function getCommentPayload(postId) {
  const [commentCount, latestComments] = await Promise.all([
    Comment.countDocuments({ postId }),
    Comment.find({ postId, parentId: null })
      .populate("userId", "username profileImage")
      .sort({ createdAt: -1 })
      .limit(3)
      .lean(),
  ]);

  const latestCommentsWithReplyCount = await attachReplyCounts(latestComments);

  return { commentCount, latestComments: latestCommentsWithReplyCount };
}

async function attachReplyCounts(comments) {
  if (!Array.isArray(comments) || comments.length === 0) return comments || [];

  const parentIds = comments
    .map((comment) => comment?._id)
    .filter(Boolean);

  if (parentIds.length === 0) return comments;

  const replyCountRows = await Comment.aggregate([
    { $match: { parentId: { $in: parentIds } } },
    { $group: { _id: "$parentId", count: { $sum: 1 } } },
  ]);

  const replyCountMap = new Map(
    replyCountRows.map((row) => [String(row._id), row.count]),
  );

  return comments.map((comment) => ({
    ...comment,
    replyCount: replyCountMap.get(String(comment._id)) || 0,
  }));
}

function attachDeletePermission(comments, sessionUserId, postOwnerId) {
  return (comments || []).map((comment) => ({
    ...comment,
    canDelete:
      String(comment?.userId?._id || comment?.userId) === String(sessionUserId) ||
      String(postOwnerId) === String(sessionUserId),
  }));
}

export async function GET(req) {
  try {
    await connectDB();
    const session = await getAuthUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const postId = searchParams.get("postId");
    const parentIdParam = searchParams.get("parentId");
    const limitParam = Number(searchParams.get("limit"));
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 0;

    if (!postId) {
      return NextResponse.json({ error: "postId is required" }, { status: 400 });
    }

    const parentId =
      parentIdParam === null || String(parentIdParam).trim() === ""
        ? null
        : String(parentIdParam).trim();

    const filter = {
      postId,
      parentId,
    };
    const post = await Post.findById(postId).select("userId").lean();

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const query = Comment.find(filter)
      .populate("userId", "username profileImage")
      .sort({ createdAt: parentId ? 1 : -1 });

    if (limit > 0) {
      query.limit(limit);
    }

    const comments = await query.lean();
    const commentsWithReplyCount = await attachReplyCounts(comments);
    const commentsWithMeta = attachDeletePermission(
      commentsWithReplyCount,
      session.userId,
      post.userId,
    );

    return NextResponse.json({ data: commentsWithMeta }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const session = await getAuthUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { postId, comment, parentId } = await req.json();
    const text = String(comment || "").trim();
    const normalizedParentId =
      parentId === null || parentId === undefined || String(parentId).trim() === ""
        ? null
        : String(parentId).trim();

    if (!postId) {
      return NextResponse.json({ error: "postId is required" }, { status: 400 });
    }

    if (!text) {
      return NextResponse.json({ error: "comment is required" }, { status: 400 });
    }

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    let validParentId = null;
    if (normalizedParentId) {
      const parentComment = await Comment.findOne({
        _id: normalizedParentId,
        postId,
      })
        .select("_id")
        .lean();

      if (!parentComment) {
        return NextResponse.json(
          { error: "Parent comment not found for this post" },
          { status: 400 },
        );
      }
      validParentId = parentComment._id;
    }

    await Comment.create({
      postId,
      userId: session.userId,
      parentId: validParentId,
      comment: text,
    });

    const payload = await getCommentPayload(postId);
    const post = await Post.findById(postId).select("userId").lean();
    const latestCommentsWithMeta = attachDeletePermission(
      payload.latestComments,
      session.userId,
      post?.userId,
    );

    if (globalThis.io) {
      globalThis.io.emit("comment:updated", {
        postId,
        commentCount: payload.commentCount,
      });
    }

    return NextResponse.json(
      {
        message: "Comment added",
        data: {
          postId,
          commentCount: payload.commentCount,
          latestComments: latestCommentsWithMeta,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function getDescendantCommentIds(postId, rootId) {
  const ids = [String(rootId)];
  const queue = [String(rootId)];

  while (queue.length > 0) {
    const currentParentId = queue.shift();
    const children = await Comment.find({
      postId,
      parentId: currentParentId,
    })
      .select("_id")
      .lean();

    for (const child of children) {
      const childId = String(child._id);
      ids.push(childId);
      queue.push(childId);
    }
  }

  return ids;
}

export async function DELETE(req) {
  try {
    await connectDB();
    const session = await getAuthUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { commentId } = await req.json();
    const normalizedCommentId = String(commentId || "").trim();
    if (!normalizedCommentId) {
      return NextResponse.json({ error: "commentId is required" }, { status: 400 });
    }

    const comment = await Comment.findById(normalizedCommentId)
      .select("_id postId userId")
      .lean();
    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    const post = await Post.findById(comment.postId).select("userId").lean();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const canDelete =
      String(comment.userId) === String(session.userId) ||
      String(post.userId) === String(session.userId);

    if (!canDelete) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const idsToDelete = await getDescendantCommentIds(comment.postId, comment._id);
    await Comment.deleteMany({ _id: { $in: idsToDelete } });

    const payload = await getCommentPayload(comment.postId);

    if (globalThis.io) {
      globalThis.io.emit("comment:updated", {
        postId: String(comment.postId),
        commentCount: payload.commentCount,
      });
    }

    return NextResponse.json(
      {
        message: "Comment deleted",
        data: {
          postId: String(comment.postId),
          commentCount: payload.commentCount,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
