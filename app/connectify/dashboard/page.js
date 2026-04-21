"use client";

import { useState } from "react";
import Header from "../../../components/header/Header";
import CreatePostModal from "../../../components/createpost/CreatePostModal";

export default function DashboardPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Header />

      <div className="facebook-feed-scrollbar" style={{ height: "820px", overflowY: "auto" }}>
        <div className="container py-4">
          <div className="d-flex justify-content-end mb-4">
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
      <CreatePostModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
