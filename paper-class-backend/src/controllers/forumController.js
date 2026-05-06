const Forum = require("../models/Forum");
const Class = require("../models/Class");
const Student_Class = require("../models/Student_Class");
const Crew_Class = require("../models/Crew_Class");
const User = require("../models/User");

const ensureForumAccess = async (classId, user) => {
	const tution_class = await Class.findById(classId);
	if (!tution_class) {
		return { error: { status: 404, message: "Class not found" } };
	}

	if (user.role === "tutor") {
		if (tution_class.teacher_id !== user.id) {
			return { error: { status: 403, message: "Not authorized to access this class" } };
		}
	} else if (user.role === "crew") {
		const assigned = await Crew_Class.findOne({
			class_id: classId,
			user_id: user.id
		});
		if (!assigned) {
			return { error: { status: 403, message: "Not authorized to access this class" } };
		}
	} else if (user.role === "student") {
		const assigned = await Student_Class.findOne({
			class_id: classId,
			user_id: user.id
		});
		if (!assigned) {
			return { error: { status: 403, message: "Not authorized to access this class" } };
		}
	} else {
		return { error: { status: 403, message: "Not authorized to access this class" } };
	}

	if (tution_class.archived) {
		return { error: { status: 400, message: "Class is archived" } };
	}

	return { tution_class };
};

exports.getPostsByClass = async (req, res) => {
	try {
		const { classId } = req.params;

		const access = await ensureForumAccess(classId, req.user);
		if (access.error) {
			return res.status(access.error.status).json({ message: access.error.message });
		}

		if (access.tution_class.forum_enabled === false) {
			return res.status(403).json({ message: "Forum is disabled for this class" });
		}

		const posts = await Forum.find({ class_id: classId }).sort({ createdAt: -1 });
		return res.status(200).json({ posts });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

exports.createPost = async (req, res) => {
	try {
		const { classId } = req.params;
		const title = (req.body.title || "").trim();
		const description = (req.body.description || "").trim();

		if (!title || !description) {
			return res.status(400).json({ message: "Title and description are required" });
		}

		const access = await ensureForumAccess(classId, req.user);
		if (access.error) {
			return res.status(access.error.status).json({ message: access.error.message });
		}

		if (access.tution_class.forum_enabled === false) {
			return res.status(403).json({ message: "Forum is disabled for this class" });
		}

		const author = await User.findById(req.user.id).select("name role");
		if (!author) {
			return res.status(404).json({ message: "User not found" });
		}

		const post = await Forum.create({
			class_id: classId,
			title,
			description,
			author_id: req.user.id,
			author_role: req.user.role,
			author_name: author.name
		});

		return res.status(201).json({ message: "Post created", post });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

exports.addComment = async (req, res) => {
	try {
		const { postId } = req.params;
		const comment = (req.body.comment || "").trim();

		if (!comment) {
			return res.status(400).json({ message: "Comment is required" });
		}

		const post = await Forum.findById(postId);
		if (!post) {
			return res.status(404).json({ message: "Post not found" });
		}

		if (post.is_deleted) {
			return res.status(400).json({ message: "Cannot comment on a deleted post" });
		}

		const access = await ensureForumAccess(post.class_id, req.user);
		if (access.error) {
			return res.status(access.error.status).json({ message: access.error.message });
		}

		if (access.tution_class.forum_enabled === false) {
			return res.status(403).json({ message: "Forum is disabled for this class" });
		}

		const author = await User.findById(req.user.id).select("name role");
		if (!author) {
			return res.status(404).json({ message: "User not found" });
		}

		post.comments.push({
			user_id: req.user.id,
			user_role: req.user.role,
			user_name: author.name,
			content: comment
		});

		await post.save();

		return res.status(201).json({ message: "Comment added", post });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

exports.updatePost = async (req, res) => {
	try {
		const { postId } = req.params;
		const title = (req.body.title || "").trim();
		const description = (req.body.description || "").trim();

		if (!title || !description) {
			return res.status(400).json({ message: "Title and description are required" });
		}

		const post = await Forum.findById(postId);
		if (!post) {
			return res.status(404).json({ message: "Post not found" });
		}

		const access = await ensureForumAccess(post.class_id, req.user);
		if (access.error) {
			return res.status(access.error.status).json({ message: access.error.message });
		}

		if (access.tution_class.forum_enabled === false) {
			return res.status(403).json({ message: "Forum is disabled for this class" });
		}

		if (post.author_id !== req.user.id) {
			return res.status(403).json({ message: "Only the post author can edit this post" });
		}

		if (post.is_deleted) {
			return res.status(400).json({ message: "Deleted posts cannot be edited" });
		}

		post.title = title;
		post.description = description;
		await post.save();

		return res.status(200).json({ message: "Post updated", post });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

exports.deletePost = async (req, res) => {
	try {
		const { postId } = req.params;
		const deletionReason = (req.body.deletion_reason || "").trim();

		const post = await Forum.findById(postId);
		if (!post) {
			return res.status(404).json({ message: "Post not found" });
		}

		const access = await ensureForumAccess(post.class_id, req.user);
		if (access.error) {
			return res.status(access.error.status).json({ message: access.error.message });
		}

		const isAuthor = post.author_id === req.user.id;
		const isModerator = req.user.role === "tutor" || req.user.role === "crew";

		if (!isAuthor && !isModerator) {
			return res.status(403).json({ message: "Not authorized to delete this post" });
		}

		if (isModerator) {
			if (post.is_deleted) {
				return res.status(200).json({ message: "Post already deleted", post });
			}

			const moderator = await User.findById(req.user.id).select("name role");
			if (!moderator) {
				return res.status(404).json({ message: "User not found" });
			}

			post.is_deleted = true;
			post.deleted_at = new Date();
			post.deletion_reason = deletionReason || "Removed by moderator";
			post.deleted_by_id = req.user.id;
			post.deleted_by_role = moderator.role;
			post.deleted_by_name = moderator.name;
			await post.save();

			return res.status(200).json({ message: "Post deleted by moderator", post });
		}

		await Forum.findByIdAndDelete(postId);
		return res.status(200).json({ message: "Post deleted" });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};
