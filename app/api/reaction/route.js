import { NextResponse } from "next/server";
import connectDB from "../../../lib/mongodb";
import Post from "../../../model/post";
import Reaction from "../../../model/reaction";
import { verifyAuthToken } from "../../../lib/jwt";

async function getAuthUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  const session = await verifyAuthToken(token);
  if (!session?.userId) return null;

  return session;
}

async function getPostReactionSummary(postId, userId) {
  const reactions = await Reaction.find({ postId }).select("userId type").lean();
  const counts = { 0: 0, 1: 0, 2: 0 };
  let myReaction = null;

  for (const reaction of reactions) {
    const type = Number(reaction.type);
    if (counts[type] !== undefined) {
      counts[type] += 1;
    }
    if (String(reaction.userId) === String(userId)) {
      myReaction = type;
    }
  }

  return { counts, myReaction };
}

export async function POST(req) {
  try {
    await connectDB();
    const session = await getAuthUser(req);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { postId, type } = await req.json();
    const reactionType = Number(type);

    if (!postId) {
      return NextResponse.json({ error: "postId is required" }, { status: 400 });
    }

    if (![0, 1, 2].includes(reactionType)) {
      return NextResponse.json(
        { error: "type must be 0 (heart), 1 (like), or 2 (dislike)" },
        { status: 400 },
      );
    }

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    await Reaction.findOneAndUpdate(
      { postId, userId: session.userId },
      { type: reactionType },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const summary = await getPostReactionSummary(postId, session.userId);

    if (globalThis.io) {
      globalThis.io.emit("reaction:updated", {
        postId,
        reactionCounts: summary.counts,
        type: reactionType,
      });
    }

    return NextResponse.json(
      {
        message: "Reaction saved",
        data: {
          postId,
          myReaction: summary.myReaction,
          reactionCounts: summary.counts,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
