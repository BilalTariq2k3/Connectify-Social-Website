import mongoose from "mongoose";

const ReactionSchema = new mongoose.Schema(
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
    type: {
      type: Number, // 0 = heart, 1 = like, 2 = dislike
      enum: [0, 1, 2],
      required: true,
    },
  },
  { timestamps: true },
);

ReactionSchema.index({ postId: 1, userId: 1 }, { unique: true });

export default mongoose.models.Reaction || mongoose.model("Reaction", ReactionSchema);
