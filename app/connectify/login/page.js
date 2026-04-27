"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import { useLoginUserMutation } from "../../../redux/features/authApi";

export default function Signin() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [loginUser, { isLoading }] = useLoginUserMutation();
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = form.email.trim().toLowerCase();

    if (!normalizedEmail || !form.password) {
      toast.error("Email and password are required");
      return;
    }

    try {
      const data = await loginUser({
        email: normalizedEmail,
        password: form.password,
      }).unwrap();
      toast.success(data?.message || "Login successful");
      router.push("/connectify/dashboard");
    } catch (error) {
      toast.error(error?.data?.error || "Login failed");
    }
  };

  return (
    <div className="container-fluid vh-100">
      <div className="row h-100">
        {/* LEFT SIDE (60%) */}
        <div className="col-md-7 d-flex flex-column px-5 pt-4">
          {/* HEADER */}
          <div className="d-flex align-items-center mb-5">
            <Image
              src="/uploads/logo.png"
              alt="logo"
              width={40}
              height={40}
              className="me-2"
            />
            <h5 className="text-primary m-0 fw-bold">Connectify</h5>
          </div>

          <div className="mx-auto" style={{ maxWidth: "500px", width: "100%" }}>
            <h2 className="fw-bold">Welcome back</h2>
            <p className="text-muted mb-4">
              Login to continue to your dashboard
            </p>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input
                  name="email"
                  onChange={handleChange}
                  type="email"
                  className="form-control"
                  placeholder="you@example.com"
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Password</label>

                <div className="input-group">
                  <input
                    name="password"
                    onChange={handleChange}
                    type={showPassword ? "text" : "password"}
                    className="form-control"
                    placeholder="********"
                  />
                  <span
                    className="input-group-text"
                    style={{ cursor: "pointer" }}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <i
                      className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                    ></i>
                  </span>
                </div>
              </div>

              <p className="small text-muted">
                By clicking Login, you agree to our Terms and Conditions.
              </p>

              <button className="btn btn-primary w-100" disabled={isLoading}>
                {isLoading ? "Logging in..." : "Login"}
              </button>
            </form>

            <div className="text-center mt-3">
              <span className="text-muted">Don't have an account? </span>
              <Link
                href="/connectify/signin"
                className="text-primary fw-semibold text-decoration-none"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="col-md-5 p-0 d-none d-md-block">
          <Image
            src="/uploads/aa.jpg"
            alt="signupp"
            width={800}
            height={1000}
            className="w-100 h-100"
            style={{ objectFit: "cover" }}
          />
        </div>
      </div>
    </div>
  );
}
