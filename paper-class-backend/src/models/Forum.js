const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
	{
		user_id: {
			type: String,
			required: true
		},
		user_role: {
			type: String,
			required: true
		},
		user_name: {
			type: String,
			required: true
		},
		content: {
			type: String,
			required: true,
			trim: true
		},
		created_at: {
			type: Date,
			default: Date.now
		}
	},
	{ _id: true }
);

const forumSchema = new mongoose.Schema(
	{
		class_id: {
			type: String,
			required: true
		},
		title: {
			type: String,
			required: true,
			trim: true
		},
		description: {
			type: String,
			required: true,
			trim: true
		},
		author_id: {
			type: String,
			required: true
		},
		author_role: {
			type: String,
			required: true
		},
		author_name: {
			type: String,
			required: true
		},
		is_deleted: {
			type: Boolean,
			default: false
		},
		deleted_at: {
			type: Date,
			default: null
		},
		deletion_reason: {
			type: String,
			trim: true,
			default: ""
		},
		deleted_by_id: {
			type: String,
			default: ""
		},
		deleted_by_role: {
			type: String,
			default: ""
		},
		deleted_by_name: {
			type: String,
			default: ""
		},
		comments: [commentSchema]
	},
	{
		timestamps: true
	}
);

module.exports = mongoose.model("Forum", forumSchema);
