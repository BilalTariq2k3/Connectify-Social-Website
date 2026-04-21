import User from "../../../model/user";
import { NextResponse } from "next/server";
import { verifyAuthToken } from "../../../lib/jwt";

async function getAuthUser(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return null;
  }

  const session = await verifyAuthToken(token);
  if (!session?.userId) {
    return null;
  }

  return session;
}

export async function GET(req) {
  try {
    const session = await getAuthUser(req);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await User.findById(session.userId).select(
      "name email username dob profileImage",
    );

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ data: user }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const session = await getAuthUser(req);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, username, dob, profileImage } = await req.json();

    if (!name || !username || !dob) {
      return NextResponse.json(
        { error: "Name, username and dob are required" },
        { status: 400 },
      );
    }

    const existingUsername = await User.findOne({
      username,
      _id: { $ne: session.userId },
    });

    if (existingUsername) {
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 400 },
      );
    }

    const updatedUser = await User.findByIdAndUpdate(
      session.userId,
      {
        name,
        username,
        dob,
        profileImage: profileImage || "",
      },
      { new: true },
    ).select("name email username dob profileImage");

    return NextResponse.json(
      { message: "Profile updated successfully", data: updatedUser },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
