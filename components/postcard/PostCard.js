"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useSaveReactionMutation } from "../../redux/features/reactionApi";
import {
  useAddCommentMutation,
  useLazyGetCommentsQuery,
} from "../../redux/features/commentApi";
import { getSocket } from "../../lib/socketClient";

const REACTION_OPTIONS = [
  { type: 0, emoji: "❤️", label: "Heart" },
  { type: 1, emoji: "👍", label: "Like" },
  { type: 2, emoji: "👎", label: "Dislike" },
];

function formatPostTime(createdAt) {
  if (!createdAt) return "";

  const createdDate = new Date(createdAt);
  if (Number.isNaN(createdDate.getTime())) return "";

  const now = new Date();
  const diffMs = now.getTime() - createdDate.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays >= 1) {
    return createdDate.toLocaleString();
  }

  if (diffHours >= 1) {
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  }

  if (diffMinutes >= 1) {
    return `${diffMinutes} min ago`;
  }

  return "Just now";
}

function formatCommentTime(createdAt) {
  return formatPostTime(createdAt);
}

export default function PostCard({ post }) {
  const [saveReaction, { isLoading: isSavingReaction }] =
    useSaveReactionMutation();
  const [addComment, { isLoading: isAddingComment }] = useAddCommentMutation();
  const [getComments, { isFetching: isFetchingComments }] =
    useLazyGetCommentsQuery();
  const [isReactionOpen, setIsReactionOpen] = useState(false);
  const closeTimerRef = useRef(null);
  const [myReaction, setMyReaction] = useState(post?.myReaction ?? null);
  const [reactionCounts, setReactionCounts] = useState(
    post?.reactionCounts || { 0: 0, 1: 0, 2: 0 },
  );
  const [isCommentBoxOpen, setIsCommentBoxOpen] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [commentCount, setCommentCount] = useState(post?.commentCount || 0);
  const [latestComments, setLatestComments] = useState(
    post?.latestComments || [],
  );
  const [allComments, setAllComments] = useState([]);
  const [showAllComments, setShowAllComments] = useState(false);
  const [activeReplyBoxId, setActiveReplyBoxId] = useState(null);
  const [replyInputs, setReplyInputs] = useState({});
  const [replyComments, setReplyComments] = useState({});
  const [visibleReplies, setVisibleReplies] = useState({});
  const [loadingReplyId, setLoadingReplyId] = useState(null);

  const username = post?.userId?.username || "User";
  const profileImage = post?.userId?.profileImage || "";
  const description = post?.description?.trim() || "";
  const image = post?.image || "";

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !post?._id) return undefined;

    const handleReactionUpdated = (payload) => {
      if (String(payload?.postId) !== String(post._id)) return;
      if (payload?.reactionCounts) {
        setReactionCounts(payload.reactionCounts);
      }
    };

    const handleCommentUpdated = async (payload) => {
      if (String(payload?.postId) !== String(post._id)) return;
      if (typeof payload?.commentCount === "number") {
        setCommentCount(payload.commentCount);
      }
      if (Array.isArray(payload?.latestComments)) {
        setLatestComments(payload.latestComments);
      } else {
        try {
          const latestResponse = await getComments({
            postId: post._id,
            limit: 3,
          }).unwrap();
          setLatestComments(latestResponse?.data || []);
        } catch (error) {
          // Keep previous latest comments on transient failure.
        }
      }

      if (showAllComments) {
        try {
          const response = await getComments({ postId: post._id }).unwrap();
          setAllComments(response?.data || []);
        } catch (error) {
          // Keep existing comments state if realtime fetch fails.
        }
      }
    };

    socket.on("reaction:updated", handleReactionUpdated);
    socket.on("comment:updated", handleCommentUpdated);
    return () => {
      socket.off("reaction:updated", handleReactionUpdated);
      socket.off("comment:updated", handleCommentUpdated);
    };
  }, [getComments, post?._id, showAllComments]);

  const selectedReactionOption = useMemo(
    () =>
      REACTION_OPTIONS.find((reaction) => reaction.type === myReaction) || null,
    [myReaction],
  );

  const openReactionPicker = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsReactionOpen(true);
  };

  const closeReactionPickerWithDelay = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }

    closeTimerRef.current = setTimeout(() => {
      setIsReactionOpen(false);
    }, 220);
  };

  const handleReactionChange = async (type) => {
    if (!post?._id || isSavingReaction) return;

    try {
      const response = await saveReaction({ postId: post._id, type }).unwrap();
      const reactionData = response?.data;
      setMyReaction(reactionData?.myReaction ?? null);
      setReactionCounts(reactionData?.reactionCounts || { 0: 0, 1: 0, 2: 0 });
      setIsReactionOpen(false);
    } catch (error) {
      // Ignore here; page refetch keeps UI consistent even on intermittent failures.
    }
  };

  const handleAddComment = async () => {
    const text = commentInput.trim();
    if (!text) {
      toast.error("Comment cannot be empty");
      return;
    }

    if (!text || !post?._id || isAddingComment) return;

    try {
      const response = await addComment({
        postId: post._id,
        comment: text,
      }).unwrap();
      const commentData = response?.data;
      setCommentInput("");
      setCommentCount(commentData?.commentCount || 0);
      setLatestComments(commentData?.latestComments || []);

      if (showAllComments) {
        const allResponse = await getComments({ postId: post._id }).unwrap();
        setAllComments(allResponse?.data || []);
      }
    } catch (error) {
      // Ignore here; realtime socket and next interactions keep UI in sync.
    }
  };

  const handleCommentKeyDown = (e) => {
    const isEnterKey = e.key === "Enter" || e.code === "NumpadEnter";
    const isComposing = e.nativeEvent?.isComposing;

    // Keep Shift+Enter for multiline; Enter alone submits comment like Send button.
    if (isEnterKey && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleAddComment();
    }
  };

  const handleShowAllComments = async () => {
    if (!post?._id) return;

    try {
      const response = await getComments({ postId: post._id }).unwrap();
      setAllComments(response?.data || []);
      setShowAllComments(true);
    } catch (error) {
      setAllComments([]);
      setShowAllComments(true);
    }
  };

  const openReplyBox = async (parentCommentId) => {
    if (!post?._id || !parentCommentId) return;
    setActiveReplyBoxId(parentCommentId);
  };

  const toggleReplies = async (parentCommentId) => {
    if (!post?._id || !parentCommentId) return;

    if (visibleReplies[parentCommentId]) {
      setVisibleReplies((prev) => ({ ...prev, [parentCommentId]: false }));
      return;
    }

    setVisibleReplies((prev) => ({ ...prev, [parentCommentId]: true }));

    // Load replies lazily once for the selected parent comment.
    if (replyComments[parentCommentId]) return;

    try {
      setLoadingReplyId(parentCommentId);
      const response = await getComments({
        postId: post._id,
        parentId: parentCommentId,
      }).unwrap();
      setReplyComments((prev) => ({ ...prev, [parentCommentId]: response?.data || [] }));
    } catch (error) {
      setReplyComments((prev) => ({ ...prev, [parentCommentId]: [] }));
    } finally {
      setLoadingReplyId(null);
    }
  };

  const handleReplyInputChange = (parentCommentId, value) => {
    setReplyInputs((prev) => ({ ...prev, [parentCommentId]: value }));
  };

  const submitReply = async (parentCommentId) => {
    const text = String(replyInputs[parentCommentId] || "").trim();
    if (!text || !post?._id || !parentCommentId || isAddingComment) return;

    try {
      const response = await addComment({
        postId: post._id,
        comment: text,
        parentId: parentCommentId,
      }).unwrap();

      setReplyInputs((prev) => ({ ...prev, [parentCommentId]: "" }));

      const [repliesResponse, latestResponse] = await Promise.all([
        getComments({ postId: post._id, parentId: parentCommentId }).unwrap(),
        getComments({ postId: post._id, limit: 3 }).unwrap(),
      ]);

      setReplyComments((prev) => ({
        ...prev,
        [parentCommentId]: repliesResponse?.data || [],
      }));
      setVisibleReplies((prev) => ({ ...prev, [parentCommentId]: true }));
      setLatestComments(response?.data?.latestComments || latestResponse?.data || []);
      setCommentCount(response?.data?.commentCount || 0);
      setAllComments((prev) =>
        prev.map((comment) =>
          String(comment?._id) === String(parentCommentId)
            ? { ...comment, replyCount: (comment?.replyCount || 0) + 1 }
            : comment,
        ),
      );

      if (showAllComments) {
        const allResponse = await getComments({ postId: post._id }).unwrap();
        setAllComments(allResponse?.data || []);
      }
    } catch (error) {
      // Ignore here; socket and subsequent fetches keep UI in sync.
    }
  };

  const handleReplyKeyDown = (e, parentCommentId) => {
    const isEnterKey = e.key === "Enter" || e.code === "NumpadEnter";
    const isComposing = e.nativeEvent?.isComposing;

    if (isEnterKey && !e.shiftKey && !isComposing) {
      e.preventDefault();
      submitReply(parentCommentId);
    }
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const commentsToRender = showAllComments ? allComments : latestComments;
  const renderCommentItem = (item, level = 0) => {
    const hasReplies = (item?.replyCount || (replyComments[item._id] || []).length) > 0;

    return (
      <div
        key={item._id}
        className={`border rounded p-2 mb-2 ${level === 0 ? "bg-light" : "bg-white"}`}
        style={level > 0 ? { marginLeft: `${Math.min(level, 4) * 16}px` } : undefined}
      >
        <div className="d-flex align-items-start">
          <div
            className="border rounded-circle d-flex align-items-center justify-content-center bg-white"
            style={{
              width: level === 0 ? "34px" : "30px",
              height: level === 0 ? "34px" : "30px",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {item?.userId?.profileImage ? (
              <img
                src={item.userId.profileImage}
                alt="profile"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <i className="bi bi-person-fill" />
            )}
          </div>
          <div className="ms-2">
            <div className="fw-semibold">{item?.userId?.username || "User"}</div>
            <small className="text-muted">{formatCommentTime(item?.createdAt)}</small>
          </div>
        </div>
        <div className="mt-2">{item?.comment || ""}</div>
        <div className="mt-2 d-flex align-items-center gap-3">
          <button
            type="button"
            className="btn btn-link p-0 text-decoration-none"
            onClick={() => openReplyBox(item._id)}
          >
            Reply
          </button>
          {hasReplies ? (
            <button
              type="button"
              className="btn btn-link p-0 text-decoration-none"
              onClick={() => toggleReplies(item._id)}
            >
              {visibleReplies[item._id] ? "Hide replies" : "View replies"}
            </button>
          ) : null}
        </div>

        {activeReplyBoxId === item._id ? (
          <div className="mt-2">
            <div className="d-flex gap-2 align-items-start">
              <textarea
                className="form-control"
                placeholder="Write a reply..."
                value={replyInputs[item._id] || ""}
                rows={1}
                style={{
                  minHeight: "38px",
                  maxHeight: "120px",
                  resize: "none",
                  overflowY: "auto",
                }}
                onChange={(e) => handleReplyInputChange(item._id, e.target.value)}
                onKeyDown={(e) => handleReplyKeyDown(e, item._id)}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => submitReply(item._id)}
                disabled={isAddingComment}
              >
                {isAddingComment ? "Sending..." : "Send"}
              </button>
            </div>
          </div>
        ) : null}

        {visibleReplies[item._id] ? (
          <div className="mt-2">
            {loadingReplyId === item._id ? (
              <small className="text-muted">Loading replies...</small>
            ) : null}
            {(replyComments[item._id] || []).map((reply) =>
              renderCommentItem(reply, level + 1),
            )}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body">
        <div className="d-flex align-items-start mb-3">
          <div
            className="border rounded-circle d-flex align-items-center justify-content-center bg-white"
            style={{
              width: "42px",
              height: "42px",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {profileImage ? (
              <img
                src={profileImage}
                alt="profile"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <i className="bi bi-person-fill fs-5" />
            )}
          </div>

          <div className="ms-2">
            <h6 className="m-0">{username}</h6>
            <small className="text-muted">{formatPostTime(post?.createdAt)}</small>
          </div>
        </div>

        {description ? <p className="mb-3">{description}</p> : null}

        {image ? (
          <img
            src={image}
            alt="post"
            className="img-fluid rounded"
            style={{ maxHeight: "420px", width: "100%", objectFit: "cover" }}
          />
        ) : null}

        <div className="d-flex align-items-center gap-2 mt-3">
          <div
            className="position-relative d-inline-block"
            onMouseEnter={openReactionPicker}
            onMouseLeave={closeReactionPickerWithDelay}
          >
            <button
              type="button"
              className="btn btn-light border"
              onMouseEnter={openReactionPicker}
              onClick={() => setIsReactionOpen((prev) => !prev)}
              disabled={isSavingReaction}
            >
              {selectedReactionOption
                ? `${selectedReactionOption.emoji} ${selectedReactionOption.label}`
                : "Like"}
            </button>

            {isReactionOpen ? (
              <div
                className="position-absolute bg-white border rounded-pill shadow-sm px-2 py-1 d-flex align-items-center gap-2"
                style={{ zIndex: 10, bottom: "calc(100% + 8px)", left: "0" }}
                onMouseEnter={openReactionPicker}
                onMouseLeave={closeReactionPickerWithDelay}
              >
                {REACTION_OPTIONS.map((reaction) => (
                  <button
                    key={reaction.type}
                    type="button"
                    className="btn p-0 border-0 bg-transparent d-flex align-items-center gap-1"
                    style={{
                      transform:
                        myReaction === reaction.type
                          ? "scale(1.08)"
                          : "scale(1)",
                      opacity: myReaction === reaction.type ? 1 : 0.9,
                    }}
                    onClick={() => handleReactionChange(reaction.type)}
                    disabled={isSavingReaction}
                  >
                    <span style={{ fontSize: "1.25rem", lineHeight: 1 }}>
                      {reaction.emoji}
                    </span>
                    <span className="small text-dark">
                      {reactionCounts?.[reaction.type] || 0}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="btn btn-light border"
            onClick={() => setIsCommentBoxOpen((prev) => !prev)}
          >
            Comment ({commentCount})
          </button>
        </div>

        {isCommentBoxOpen ? (
          <div className="mt-3">
            <div className="d-flex gap-2 mb-2 align-items-start">
              <textarea
                className="form-control"
                placeholder="Write a comment..."
                value={commentInput}
                rows={1}
                style={{
                  minHeight: "42px",
                  maxHeight: "120px",
                  resize: "none",
                  overflowY: "auto",
                }}
                onChange={(e) => setCommentInput(e.target.value)}
                onKeyDown={handleCommentKeyDown}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddComment}
                disabled={isAddingComment}
              >
                {isAddingComment ? "Sending..." : "Send"}
              </button>
            </div>

            {commentsToRender.map((item) => renderCommentItem(item))}

            {!showAllComments && commentCount > latestComments.length ? (
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none"
                onClick={handleShowAllComments}
                disabled={isFetchingComments}
              >
                {isFetchingComments ? "Loading..." : "All comments"}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
