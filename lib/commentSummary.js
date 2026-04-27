import Comment from "../model/comment";

export async function attachCommentSummary(posts) {
  if (!Array.isArray(posts) || posts.length === 0) return [];

  const postIds = posts.map((post) => post._id);

  const countResult = await Comment.aggregate([
    { $match: { postId: { $in: postIds } } },
    { $group: { _id: "$postId", count: { $sum: 1 } } },
  ]);

  const comments = await Comment.find({
    postId: { $in: postIds },
    parentId: null,
  })
    .populate("userId", "username profileImage")
    .sort({ createdAt: -1 })
    .lean();

  const countByPostId = {};
  const latestByPostId = {};

  for (const row of countResult) {
    countByPostId[String(row._id)] = row.count;
  }

  for (const item of comments) {
    const postId = String(item.postId);
    if (!latestByPostId[postId]) {
      latestByPostId[postId] = [];
    }

    if (latestByPostId[postId].length < 3) {
      latestByPostId[postId].push(item);
    }
  }

  return posts.map((post) => {
    const postId = String(post._id);
    return {
      ...post,
      commentCount: countByPostId[postId] || 0,
      latestComments: latestByPostId[postId] || [],
    };
  });
}
