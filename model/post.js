import mongoose from "mongoose";

const PostSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
  },
  {
    timestamps: true,
  },
);

const ExistingPostModel = mongoose.models.Post;

export default ExistingPostModel || mongoose.model("Post", PostSchema);
