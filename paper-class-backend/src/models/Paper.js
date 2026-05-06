const mongoose = require("mongoose");

const paperschema = new mongoose.Schema(
    {
        class_id: {
            type: String,
            required: true
        },
        title: {
            type: String,
            required: true
        },
        week: {
            type: Number,
            required: true
        },
        paper_url: {
            type: String,
            required: true
        },
        answersheet_url: {
            type: String,
            required: false
        },
        show_answersheet: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);
module.exports = mongoose.model("Paper", paperschema)