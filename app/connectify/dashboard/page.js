"use client";

import { useState } from "react";
import Header from "../../../components/header/Header";
import CreatePostModal from "../../../components/createpost/CreatePostModal";
import PostCard from "../../../components/postcard/PostCard";
import { useGetAllUserPostsQuery } from "../../../redux/features/alluserpostApi";

export default function DashboardPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data, isLoading, isError } = useGetAllUserPostsQuery();
  const posts = data?.data || [];

  return (
    <>
      <Header />

       <div className="container py-4">
      
     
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
