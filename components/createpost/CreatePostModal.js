"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { useUploadProfileImageMutation } from "../../redux/features/userApi";
import { useCreatePostMutation } from "../../redux/features/postApi";

export default function CreatePostModal({ isOpen, onClose }) {
  const [description, setDescription] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [createPost, { isLoading: isCreatingPost }] = useCreatePostMutation();
  const [uploadProfileImage, { isLoading: isUploadingImage }] =
    useUploadProfileImageMutation();

  if (!isOpen) return null;

  const handleCloseModal = () => {
    setDescription("");
    setImagePath("");
    onClose();
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadImage = async () => {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await uploadProfileImage(formData).unwrap();
        setImagePath(response?.filePath || "");
        toast.success("Image uploaded");
      } catch (error) {
        toast.error(error?.data?.error || "Image upload failed");
      }
    };

    uploadImage();
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!description.trim() && !imagePath) {
      toast.error("Please add description or image");
      return;
    }

    try {
      const response = await createPost({
        description,
        image: imagePath,
      }).unwrap();

      toast.success(response?.message || "Post created successfully");
      setDescription("");
      setImagePath("");
      onClose();
    } catch (error) {
      toast.error(error?.data?.error || "Failed to create post");
    }
  };

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ backgroundColor: "rgba(0,0,0,0.45)", zIndex: 1050 }}
    >
      <div className="bg-white rounded shadow p-4" style={{ width: "100%", maxWidth: "520px" }}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="m-0">Create Post</h5>
          <button type="button" className="btn-close" onClick={handleCloseModal} />
        </div>

        <form onSubmit={handleCreatePost}>
          <div className="mb-3">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write something..."
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Image</label>
            <input
              type="file"
              accept="image/*"
              className="form-control"
              onChange={handleImageChange}
              disabled={isUploadingImage}
            />
            {isUploadingImage && <small className="text-muted">Uploading image...</small>}
            {imagePath && (
              <img
                src={imagePath}
                alt="post preview"
                className="img-fluid mt-2 rounded border"
                style={{ maxHeight: "220px", objectFit: "cover" }}
              />
            )}
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={handleCloseModal}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isCreatingPost || isUploadingImage}
            >
              {isCreatingPost ? "Posting..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
