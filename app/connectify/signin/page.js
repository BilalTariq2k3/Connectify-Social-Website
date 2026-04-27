"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import {
  useCreateUserMutation,
  useLazyCheckUserAvailabilityQuery,
} from "../../../redux/features/userApi";
export default function Signin() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUsernameTaken, setIsUsernameTaken] = useState(false);
  const [isEmailTaken, setIsEmailTaken] = useState(false);
  const router = useRouter();
  const [createUser, { isLoading }] = useCreateUserMutation();
  const [checkUserAvailability] = useLazyCheckUserAvailabilityQuery();
  // form state
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    dob: "",
    password: "",
    confirmPassword: "",
  });

  // handle input change + remove errors on typing
  const handleChange = (e) => {
    if (e.target.name === "username") {
      setIsUsernameTaken(false);
    }
    if (e.target.name === "email") {
      setIsEmailTaken(false);
    }
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const checkUsernameAvailability = async () => {
    const username = form.username.trim();

    if (!username) return;

    try {
      const data = await checkUserAvailability({ username }).unwrap();

      if (data?.usernameExists) {
        setIsUsernameTaken(true);
        toast.error("Username already exists");
      } else {
        setIsUsernameTaken(false);
      }
    } catch (error) {
      setIsUsernameTaken(false);
    }
  };

  const checkEmailAvailability = async () => {
    const email = form.email.trim().toLowerCase();

    if (!email) return;

    try {
      const data = await checkUserAvailability({ email }).unwrap();

      if (data?.emailExists) {
        setIsEmailTaken(true);
        toast.error("Email already exists");
      } else {
        setIsEmailTaken(false);
      }
    } catch (error) {
      setIsEmailTaken(false);
    }
  };

  const verifyAvailabilityBeforeSubmit = async () => {
    const username = form.username.trim();
    const email = form.email.trim().toLowerCase();

    const data = await checkUserAvailability({ username, email }).unwrap();

    const usernameExists = !!data?.usernameExists;
    const emailExists = !!data?.emailExists;

    setIsUsernameTaken(usernameExists);
    setIsEmailTaken(emailExists);

    if (usernameExists) {
      toast.error("Username already exists");
    }

    if (emailExists) {
      toast.error("Email already exists");
    }

    return !(usernameExists || emailExists);
  };

  // validation function
  const validate = () => {
    const { name, username, email, dob, password, confirmPassword } = form;

    if (!name || !username || !email || !dob || !password || !confirmPassword) {
      toast.error("All fields are required");
      return false;
    }

    // no spaces allowed
    if (password.includes(" ") || confirmPassword.includes(" ")) {
      toast.error("Password cannot contain spaces");
      return false;
    }

    // length check
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return false;
    }

    // special character check
    const specialChar = /[!@#$%^&*(),.?":{}|<>]/;
    if (!specialChar.test(password)) {
      toast.error("Password must contain at least one special character");
      return false;
    }

    // match check
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return false;
    }

    return true;
  };

  // submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    try {
      const isAvailable = await verifyAvailabilityBeforeSubmit();
      if (!isAvailable) return;

      const payload = { ...form };
      delete payload.confirmPassword;
      payload.name = payload.name.trim();
      payload.username = payload.username.trim();
      payload.email = payload.email.trim().toLowerCase();

      const response = await createUser(payload).unwrap();
      toast.success(response?.message || "Account created successfully 🎉");
      router.push("/connectify/login");
    } catch (error) {
      toast.error(error?.data?.error || "Failed to create account");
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
            <h2 className="fw-bold">Create an account</h2>
            <p className="text-muted mb-4">
              To continue, fill out your personal info
            </p>

            <form onSubmit={handleSubmit}>

              <div className="mb-3">
                <label className="form-label">Full name *</label>
                <input name="name" onChange={handleChange} type="text" className="form-control" />
              </div>

              <div className="mb-3">
                <label className="form-label">Username *</label>
                <input
                  name="username"
                  onChange={handleChange}
                  onBlur={checkUsernameAvailability}
                  type="text"
                  className="form-control"
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Email *</label>
                <input
                  name="email"
                  onChange={handleChange}
                  onBlur={checkEmailAvailability}
                  type="email"
                  className="form-control"
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Date of Birth *</label>
                <input name="dob" onChange={handleChange} type="date" className="form-control" />
              </div>

              {/* PASSWORD */}
              <div className="mb-3">
                <label className="form-label">Password *</label>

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
                    <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                  </span>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}
              <div className="mb-3">
                <label className="form-label">Repeat password *</label>

                <div className="input-group">
                  <input
                    name="confirmPassword"
                    onChange={handleChange}
                    type={showConfirmPassword ? "text" : "password"}
                    className="form-control"
                    placeholder="********"
                  />
                  <span
                    className="input-group-text"
                    style={{ cursor: "pointer" }}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <i className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                  </span>
                </div>
              </div>

              <p className="small text-muted">
                By clicking Continue, you agree to our Terms and Conditions.
              </p>

              <button className="btn btn-primary w-100" disabled={isLoading}>
                {isLoading ? "Creating..." : "Sign up"}
              </button>
            </form>

            {/* LOGIN LINK */}
            <div className="text-center mt-3">
              <span className="text-muted">Already have an account? </span>
              <Link href="/connectify/login" className="text-primary fw-semibold text-decoration-none">
                Login
              </Link>
            </div>

          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="col-md-5 p-0 d-none d-md-block">
          <Image
            src="/uploads/signin.jpg"
            alt="signup"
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