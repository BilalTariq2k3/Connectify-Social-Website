import mongoose from "mongoose";

const CommentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true },
);

CommentSchema.index({ postId: 1, createdAt: -1 });
CommentSchema.index({ postId: 1, parentId: 1, createdAt: -1 });

let CommentModel = mongoose.models.Comment;

// In dev, a stale cached model can miss newly added paths like parentId.
if (
  CommentModel &&
  !CommentModel.schema.path("parentId")
) {
  delete mongoose.models.Comment;
  CommentModel = mongoose.model("Comment", CommentSchema);
} else if (!CommentModel) {
  CommentModel = mongoose.model("Comment", CommentSchema);
}

export default CommentModel;
