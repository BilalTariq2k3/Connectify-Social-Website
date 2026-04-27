"use client";

import { useState } from "react";
import Header from "../../../components/header/Header";
import CreatePostModal from "../../../components/createpost/CreatePostModal";
import { useGetMyPostsQuery } from "../../../redux/features/postApi";
import PostCard from "../../../components/postcard/PostCard";
export default function MyPostPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data, isLoading, isError } = useGetMyPostsQuery();
  const posts = data?.data || [];
  return (
    <>
      <Header />

      <div className="container py-4">
  {/* Create Post Button */}
  <div className="d-flex justify-content-center mb-4">
    <div style={{ width: "100%", maxWidth: "600px" }}>
      <div className="d-flex justify-content-end">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
        >
          Create Post
        </button>
      </div>
    </div>
  </div>

  {/* Posts Feed */}
  <div className="d-flex justify-content-center">
    <div style={{ width: "100%", maxWidth: "600px" }}>
      
      {isLoading && <p className="text-muted">Loading posts...</p>}
      {isError && <p className="text-danger">Failed to load posts.</p>}

      {!isLoading && !isError && posts.length === 0 && (
        <p className="text-muted">No posts available.</p>
      )}

      {!isLoading &&
        !isError &&
        posts.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}
    </div>
  </div>
</div>

      <CreatePostModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
