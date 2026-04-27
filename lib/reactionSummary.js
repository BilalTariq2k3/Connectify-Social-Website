import Reaction from "../model/reaction";

export async function attachReactionSummary(posts, sessionUserId) {
  if (!Array.isArray(posts) || posts.length === 0) return [];

  const postIds = posts.map((post) => post._id);
  const reactions = await Reaction.find({ postId: { $in: postIds } })
    .select("postId userId type")
    .lean();

  const countsByPostId = {};
  const myReactionByPostId = {};

  for (const reaction of reactions) {
    const postId = String(reaction.postId);
    const userId = String(reaction.userId);
    const type = Number(reaction.type);

    if (!countsByPostId[postId]) {
      countsByPostId[postId] = { 0: 0, 1: 0, 2: 0 };
    }

    if (countsByPostId[postId][type] !== undefined) {
      countsByPostId[postId][type] += 1;
    }

    if (sessionUserId && userId === String(sessionUserId)) {
      myReactionByPostId[postId] = type;
    }
  }

  return posts.map((post) => {
    const postId = String(post._id);
    return {
      ...post,
      reactionCounts: countsByPostId[postId] || { 0: 0, 1: 0, 2: 0 },
      myReaction:
        myReactionByPostId[postId] !== undefined ? myReactionByPostId[postId] : null,
    };
  });
}
