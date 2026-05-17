const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
    post_id:        String,
    user_id:        String,
    anonymous_name: String,
    profile_picture:String,
    content:        String,
    created_at:     { type: Date, default: Date.now }
});

commentSchema.index({ post_id: 1 });
commentSchema.index({ created_at: 1 });

module.exports = mongoose.model("Comment", commentSchema);