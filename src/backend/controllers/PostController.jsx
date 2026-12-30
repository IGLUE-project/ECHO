import { Response } from "miragejs";
import { formatDate, requiresAuth } from "../utils/authUtils.jsx";
import { v4 as uuid } from "uuid";

/**
 * Parse a likeCount value when it is a plain number (number or digit-only string).
 * Returns null for formatted labels like "500+" or "3k" so they remain unchanged.
 */
function parseLikeCount(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && /^\d+$/.test(val.trim())) {
    return parseInt(val.trim(), 10);
  }
  return null;
}

/**
 * All the routes related to post are present here.
 * */

/**
 * This handler handles gets all posts in the db.
 * send GET Request at /api/posts
 * */

export const getAllpostsHandler = function () {
  return new Response(200, {}, { posts: this.db.posts });
};

/**
 * This handler gets post by postId in the db.
 * send GET Request at /api/posts/:postId
 * */

export const getPostHandler = function (schema, request) {
  const postId = request.params.postId;
  try {
    const post = schema.posts.findBy({ _id: postId }).attrs;
    return new Response(200, {}, { post });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};

/**
 * This handler gets posts of a user in the db.
 * send GET Request at /api/posts/user/:username
 * */

export const getAllUserPostsHandler = function (schema, request) {
  const { username } = request.params;
  try {
    const posts = schema.posts.where({ username })?.models;
    return new Response(200, {}, { posts });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};

/**
 * This handler handles creating a post in the db.
 * send POST Request at /api/user/posts/
 * body contains {content}
 * */

export const createPostHandler = function (schema, request) {
  const user = requiresAuth.call(this, request);
  try {
    if (!user) {
      return new Response(
        404,
        {},
        {
          errors: [
            "The username you entered is not Registered. Not Found error",
          ],
        }
      );
    }
    const { postData } = JSON.parse(request.requestBody);
    const post = {
      _id: uuid(),
      ...postData,
      likes: {
        likeCount: 0,
      },
      //this is add on
      comments: [],
      username: user.username,
      createdAt: postData.createdAt ?? formatDate(),
      updatedAt: formatDate(),
    };
    this.db.posts.insert(post);
    return new Response(201, {}, { posts: this.db.posts });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};

/**
 * This handler handles updating a post in the db.
 * send POST Request at /api/posts/edit/:postId
 * body contains { postData }
 * */
export const editPostHandler = function (schema, request) {
  const user = requiresAuth.call(this, request);
  try {
    if (!user) {
      return new Response(
        404,
        {},
        {
          errors: [
            "The username you entered is not Registered. Not Found error",
          ],
        }
      );
    }
    const postId = request.params.postId;
    const { postData } = JSON.parse(request.requestBody);
    let post = schema.posts.findBy({ _id: postId }).attrs;
    if (post.username !== user.username) {
      return new Response(
        400,
        {},
        {
          errors: ["Cannot edit a Post doesn't belong to the logged in User."],
        }
      );
    }
    post = { ...post, ...postData };
    this.db.posts.update({ _id: postId }, post);
    return new Response(201, {}, { posts: this.db.posts });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};

/**
 * This handler handles liking a post in the db.
 * send POST Request at /api/posts/like/:postId
 * */

// export const likePostHandler = function (schema, request) {
//   const user = requiresAuth.call(this, request);
//   try {
//     if (!user) {
//       return new Response(
//         404,
//         {},
//         {
//           errors: [
//             "The username you entered is not Registered. Not Found error",
//           ],
//         }
//       );
//     }
//     const postId = request.params.postId;
//     const post = schema.posts.findBy({ _id: postId }).attrs;
//     if (post.likes.likedBy.some((currUser) => currUser._id === user._id)) {
//       return new Response(
//         400,
//         {},
//         { errors: ["Cannot like a post that is already liked. "] }
//       );
//     }
//     post.likes.dislikedBy = post.likes.dislikedBy.filter(
//       (currUser) => currUser._id !== user._id
//     );
//     post.likes.likeCount += 1;
//     post.likes.likedBy.push(user);
//     this.db.posts.update({ _id: postId }, { ...post, updatedAt: formatDate() });
//     return new Response(201, {}, { posts: this.db.posts });
//   } catch (error) {
//     return new Response(
//       500,
//       {},
//       {
//         error,
//       }
//     );
//   }
// };

export const likePostHandler = function (schema, request) {
  const user = requiresAuth.call(this, request);
  try {
    if (!user) {
      return new Response(
        404,
        {},
        {
          errors: [
            "The username you entered is not Registered. Not Found error",
          ],
        }
      );
    }
    const postId = request.params.postId;
    const post = schema.posts.findBy({ _id: postId }).attrs;
    const likedBy = Array.isArray(post.likes.likedBy) ? post.likes.likedBy : [];
    const alreadyLiked = likedBy.some((currUser) => currUser._id === user._id);
    if (alreadyLiked) {
      return new Response(
        400,
        {},
        { errors: ["Cannot like a post that is already liked. "] }
      );
    }
    const currentCount = parseLikeCount(post.likes.likeCount);
    if (currentCount !== null) {
      post.likes.likeCount = currentCount + 1;
    }
    post.likes.likedBy = [...likedBy, user];
    this.db.posts.update({ _id: postId }, { ...post, updatedAt: formatDate() });
    return new Response(201, {}, { posts: this.db.posts });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};

/**
 * This handler handles disliking a post in the db.
 * send POST Request at /api/posts/dislike/:postId
 * */

// export const dislikePostHandler = function (schema, request) {
//   const user = requiresAuth.call(this, request);
//   try {
//     if (!user) {
//       return new Response(
//         404,
//         {},
//         {
//           errors: [
//             "The username you entered is not Registered. Not Found error",
//           ],
//         }
//       );
//     }
//     const postId = request.params.postId;
//     let post = schema.posts.findBy({ _id: postId }).attrs;
//     if (post.likes.likeCount === 0) {
//       return new Response(
//         400,
//         {},
//         { errors: ["Cannot decrement like less than 0."] }
//       );
//     }
//     if (post.likes.dislikedBy.some((currUser) => currUser._id === user._id)) {
//       return new Response(
//         400,
//         {},
//         { errors: ["Cannot dislike a post that is already disliked. "] }
//       );
//     }
//     post.likes.likeCount -= 1;
//     const updatedLikedBy = post.likes.likedBy.filter(
//       (currUser) => currUser._id !== user._id
//     );
//     post.likes.dislikedBy.push(user);
//     post = { ...post, likes: { ...post.likes, likedBy: updatedLikedBy } };
//     this.db.posts.update({ _id: postId }, { ...post, updatedAt: formatDate() });
//     return new Response(201, {}, { posts: this.db.posts });
//   } catch (error) {
//     return new Response(
//       500,
//       {},
//       {
//         error,
//       }
//     );
//   }
// };

export const dislikePostHandler = function (schema, request) {
  const user = requiresAuth.call(this, request);
  try {
    if (!user) {
      return new Response(
        404,
        {},
        {
          errors: [
            "The username you entered is not Registered. Not Found error",
          ],
        }
      );
    }
    const postId = request.params.postId;
    let post = schema.posts.findBy({ _id: postId }).attrs;
    const likedBy = Array.isArray(post.likes.likedBy) ? post.likes.likedBy : [];
    const hasLikeFromUser = likedBy.some((currUser) => currUser._id === user._id);
    if (!hasLikeFromUser) {
      return new Response(
        400,
        {},
        { errors: ["Cannot dislike a post that is not liked by the user."] }
      );
    }
    const currentCount = parseLikeCount(post.likes.likeCount);
    if (currentCount !== null) {
      if (currentCount === 0) {
        return new Response(
          400,
          {},
          { errors: ["Cannot decrement like less than 0."] }
        );
      }
      post.likes.likeCount = currentCount - 1;
    }
    post.likes.likedBy = likedBy.filter((currUser) => currUser._id !== user._id);
    this.db.posts.update({ _id: postId }, { ...post, updatedAt: formatDate() });
    return new Response(201, {}, { posts: this.db.posts });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};

/**
 * This handler handles deleting a post in the db.
 * send DELETE Request at /api/user/posts/:postId
 * */
export const deletePostHandler = function (schema, request) {
  const user = requiresAuth.call(this, request);
  try {
    if (!user) {
      return new Response(
        404,
        {},
        {
          errors: [
            "The username you entered is not Registered. Not Found error",
          ],
        }
      );
    }
    const postId = request.params.postId;
    let post = schema.posts.findBy({ _id: postId }).attrs;
    // Admin puede borrar cualquier post
    this.db.posts.remove({ _id: postId });
    return new Response(201, {}, { posts: this.db.posts });
  } catch (error) {
    return new Response(
      500,
      {},
      {
        error,
      }
    );
  }
};
