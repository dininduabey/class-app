const mongoose = require("mongoose");

const crew_class = new mongoose.Schema(
  {
    user_id: {
      type: String,
      required: true
    },
    class_id: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("CrewClass", crew_class);
