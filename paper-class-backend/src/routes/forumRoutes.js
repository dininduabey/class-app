const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const forumController = require("../controllers/forumController");

const router = express.Router();

router.get(
  "/class/:classId/posts",
  authMiddleware,
  roleMiddleware("tutor", "crew", "student"),
  forumController.getPostsByClass
);

router.post(
  "/class/:classId/posts",
  authMiddleware,
  roleMiddleware("tutor", "crew", "student"),
  forumController.createPost
);

router.post(
  "/posts/:postId/comments",
  authMiddleware,
  roleMiddleware("tutor", "crew", "student"),
  forumController.addComment
);

router.put(
  "/posts/:postId",
  authMiddleware,
  roleMiddleware("tutor", "crew", "student"),
  forumController.updatePost
);

router.delete(
  "/posts/:postId",
  authMiddleware,
  roleMiddleware("tutor", "crew", "student"),
  forumController.deletePost
);

module.exports = router;
