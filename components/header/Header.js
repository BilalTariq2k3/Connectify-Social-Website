"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  useGetProfileQuery,
  useLazyCheckUserAvailabilityQuery,
  useUpdateProfileMutation,
  useUploadProfileImageMutation,
} from "../../redux/features/userApi";
import { useLogoutUserMutation } from "../../redux/features/authApi";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isUsernameTaken, setIsUsernameTaken] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    username: "",
    dob: "",
    profileImage: "",
  });
  const [logoutUser, { isLoading }] = useLogoutUserMutation();
  const [updateProfile, { isLoading: isUpdatingProfile }] = useUpdateProfileMutation();
  const [uploadProfileImage, { isLoading: isUploadingImage }] = useUploadProfileImageMutation();
  const [checkUserAvailability] = useLazyCheckUserAvailabilityQuery();
  const { data: profileData, refetch } = useGetProfileQuery();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const user = profileData?.data;
    if (!user) return;

    setForm({
      name: user.name || "",
      email: user.email || "",
      username: user.username || "",
      dob: user.dob ? new Date(user.dob).toISOString().split("T")[0] : "",
      profileImage: user.profileImage || "",
    });
  }, [profileData]);

  const handleLogout = async () => {
    try {
      await logoutUser().unwrap();
      toast.success("Logged out successfully");
      router.push("/connectify/login");
    } catch (error) {
      toast.error("Logout failed");
    }
  };

  const handleInputChange = (e) => {
    if (e.target.name === "username") {
      setIsUsernameTaken(false);
    }

    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadImage = async () => {
      try {
        const imageFormData = new FormData();
        imageFormData.append("file", file);

        const response = await uploadProfileImage(imageFormData).unwrap();
        setForm((prev) => ({ ...prev, profileImage: response?.filePath || "" }));
        toast.success("Profile image uploaded");
      } catch (error) {
        toast.error(error?.data?.error || "Image upload failed");
      }
    };

    uploadImage();
  };

  const checkUsernameAvailability = async () => {
    const newUsername = form.username.trim();
    const currentUsername = profileData?.data?.username;

    if (!newUsername || newUsername === currentUsername) {
      setIsUsernameTaken(false);
      return false;
    }

    try {
      const data = await checkUserAvailability({ username: newUsername }).unwrap();
      if (data?.usernameExists) {
        setIsUsernameTaken(true);
        toast.error("Username already exists");
        return true;
      } else {
        setIsUsernameTaken(false);
        return false;
      }
    } catch (error) {
      setIsUsernameTaken(false);
      return false;
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    if (!form.name || !form.username || !form.dob) {
      toast.error("Name, username and dob are required");
      return;
    }

    try {
      const usernameExists = await checkUsernameAvailability();
      if (usernameExists) {
        return;
      }

      const response = await updateProfile({
        name: form.name,
        username: form.username,
        dob: form.dob,
        profileImage: form.profileImage,
      }).unwrap();

      toast.success(response?.message || "Profile updated successfully");
      setIsProfileModalOpen(false);
      setIsOpen(false);
      refetch();
    } catch (error) {
      toast.error(error?.data?.error || "Failed to update profile");
    }
  };

  return (
    <>
      <header className="border-bottom bg-white">
        <div className="container py-3 d-flex align-items-center justify-content-between">
        <Link href="/connectify/dashboard" className="d-flex align-items-center text-decoration-none">
          <Image
            src="/uploads/logo.png"
            alt="logo"
            width={40}
            height={40}
            className="me-2"
          />
          <h5 className="text-primary m-0 fw-bold">Connectify</h5>
        </Link>

        <nav className="d-flex align-items-center gap-4">
          <Link
            href="/connectify/dashboard"
            className={`text-decoration-none fw-semibold ${
              pathname === "/connectify/dashboard" ? "text-primary" : "text-dark"
            }`}
          >
            Home
          </Link>
          <Link
            href="/connectify/mypost"
            className={`text-decoration-none fw-semibold ${
              pathname === "/connectify/mypost" ? "text-primary" : "text-dark"
            }`}
          >
            My Post
          </Link>
        </nav>

        <div className="position-relative">
          <button
            type="button"
            className="btn border rounded-circle d-flex align-items-center justify-content-center p-0 bg-white"
            style={{ width: "42px", height: "42px", overflow: "hidden" }}
            onClick={() => setIsOpen((prev) => !prev)}
          >
            {profileData?.data?.profileImage ? (
              <img
                src={profileData.data.profileImage}
                alt="profile"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <i className="bi bi-person-fill fs-5" />
            )}
          </button>

          {isOpen && (
            <div
              className="position-absolute end-0 mt-2 bg-white border rounded shadow-sm"
              style={{ minWidth: "160px", zIndex: 20 }}
            >
              <button
                type="button"
                className="btn btn-link text-dark text-decoration-none w-100 text-start px-3 py-2"
                onClick={() => {
                  setIsProfileModalOpen(true);
                  setIsOpen(false);
                }}
              >
                My Profile
              </button>
              <button
                type="button"
                className="btn btn-link text-danger text-decoration-none w-100 text-start px-3 py-2"
                onClick={handleLogout}
                disabled={isLoading}
              >
                {isLoading ? "Logging out..." : "Logout"}
              </button>
            </div>
          )}
        </div>
        </div>
      </header>

      {isProfileModalOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.45)", zIndex: 1050 }}
        >
          <div className="bg-white rounded shadow p-4" style={{ width: "100%", maxWidth: "520px" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="m-0">My Profile</h5>
              <button
                type="button"
                className="btn-close"
                onClick={() => setIsProfileModalOpen(false)}
              />
            </div>

            <form onSubmit={handleProfileUpdate}>
              <div className="text-center mb-3">
                {form.profileImage ? (
                  <img
                    src={form.profileImage}
                    alt="profile"
                    className="rounded-circle border"
                    style={{ width: "88px", height: "88px", objectFit: "cover" }}
                  />
                ) : (
                  <div
                    className="rounded-circle border mx-auto d-flex align-items-center justify-content-center"
                    style={{ width: "88px", height: "88px" }}
                  >
                    <i className="bi bi-person fs-2" />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="form-control mt-2"
                  onChange={handleImageChange}
                  disabled={isUploadingImage}
                />
                {isUploadingImage && <small className="text-muted">Uploading image...</small>}
              </div>

              <div className="mb-3">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  name="name"
                  className="form-control"
                  value={form.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" value={form.email} readOnly />
              </div>

              <div className="mb-3">
                <label className="form-label">Username</label>
                <input
                  type="text"
                  name="username"
                  className="form-control"
                  value={form.username}
                  onChange={handleInputChange}
                  onBlur={checkUsernameAvailability}
                />
                {isUsernameTaken && (
                  <small className="text-danger">Username already exists</small>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  name="dob"
                  className="form-control"
                  value={form.dob}
                  onChange={handleInputChange}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setIsProfileModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isUpdatingProfile}>
                  {isUpdatingProfile ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
