const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
    user_id:        String,
    anonymous_name: String,
    profile_picture:String,
    content:        String,
    image:          String,
    likes:          { type: Number, default: 0 },
    liked_by:       { type: [String], default: [] },
    tags:           { type: [String], default: [] },
    edited:         { type: Boolean, default: false },
    edited_at:      Date,
    status:         { type: String, default: "approved" }, // approved / flagged / hidden
    created_at:     { type: Date, default: Date.now },
    poll: {
        question: String,
        options: [String],
        votes: [{
            user_id: String,
            option_index: Number
        }]
    }
});

postSchema.index({ created_at: -1 });
postSchema.index({ status: 1 });
postSchema.index({ user_id: 1 });
postSchema.index({ tags: 1 });

module.exports = mongoose.model("Post", postSchema);