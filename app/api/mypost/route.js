import { NextResponse } from "next/server";
import connectDB from "../../../lib/mongodb";
import Post from "../../../model/post";
import { verifyAuthToken } from "../../../lib/jwt";
import { attachReactionSummary } from "../../../lib/reactionSummary";
import { attachCommentSummary } from "../../../lib/commentSummary";

async function getAuthUser(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) return null;

  const session = await verifyAuthToken(token);
  if (!session?.userId) return null;

  return session;
}

export async function POST(req) {
  try {
    await connectDB();
    const session = await getAuthUser(req);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { description, image } = await req.json();
    const trimmedDescription = (description || "").trim();
    const imagePath = image || "";

    if (!trimmedDescription && !imagePath) {
      return NextResponse.json(
        { error: "Please add description or image" },
        { status: 400 },
      );
    }

    const newPost = await Post.create({
      userId: session.userId,
      description: trimmedDescription,
      image: imagePath,
    });

    return NextResponse.json(
      { message: "Post created successfully", data: newPost },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    await connectDB();
    const session = await getAuthUser(req);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const posts = await Post.find({ userId: session.userId })
      .populate("userId", "username profileImage")
      .sort({ createdAt: -1 })
      .lean();

    const postsWithReactions = await attachReactionSummary(posts, session.userId);
    const postsWithMeta = await attachCommentSummary(postsWithReactions);

    return NextResponse.json({ data: postsWithMeta }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
