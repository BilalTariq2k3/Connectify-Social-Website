import connectDB from "../../../lib/mongodb";
import User from "../../../model/user";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function GET(req) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const username = searchParams.get("username")?.trim();
    const email = searchParams.get("email")?.trim().toLowerCase();

    if (!username && !email) {
      return NextResponse.json(
        { exists: false, usernameExists: false, emailExists: false },
        { status: 200 },
      );
    }

    let usernameExists = false;
    let emailExists = false;

    if (username) {
      const existUserName = await User.findOne({ username });
      usernameExists = !!existUserName;
    }

    if (email) {
      const existEmail = await User.findOne({ email });
      emailExists = !!existEmail;
    }

    return NextResponse.json(
      {
        exists: usernameExists || emailExists,
        usernameExists,
        emailExists,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();

    const body = await req.json();
    let { name, username, email, password, dob } = body;

    name = String(name || "").trim();
    username = String(username || "").trim();
    email = String(email || "").trim().toLowerCase();

    // ❌ validation: empty fields check
    if (!name || !username || !email || !password || !dob) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 },
      );
    }

    // check email exists
    const existUser = await User.findOne({ email });
    if (existUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 },
      );
    }

    // check username exists
    const existUserName = await User.findOne({ username });
    if (existUserName) {
      return NextResponse.json(
        { error: "Username already registered" },
        { status: 400 },
      );
    }

    // hash password
    const hashPassword = await bcrypt.hash(password, 10);

    // create user
    const newUser = await User.create({
      name,
      username,
      email,
      dob,
      password: hashPassword,
    });

    return NextResponse.json(
      {
        message: "User created successfully",
        data: newUser,
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
