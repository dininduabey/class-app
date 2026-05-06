const mongoose = require("mongoose");

const classSchema = new mongoose.Schema(
  {
    teacher_id: {
      type: String,
      required: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    year: {
      type: String,
      required: true
    },
    district: {
      type: String,
      required: true
    },
    subject: {
      type: String,
      required: true
    },
    description: {
      type: String,
      default: ""
    },
    forum_enabled: {
      type: Boolean,
      required: true,
      default: true
    },
    archived: {
      type: Boolean,
      required: true,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Class", classSchema);
