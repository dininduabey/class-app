const mongoose = require("mongoose");

const paper_studentSchema = new mongoose.Schema(
    {
        paper_id: {
            type: String,
            required: true
        },
        student_id: {
            type: String,
            required: true
        },
        marks_obtained: {
            type: Number,
            required: false
        }
    },
    {
        timestamps: true
    }
);
module.exports = mongoose.model("PaperStudent", paper_studentSchema);