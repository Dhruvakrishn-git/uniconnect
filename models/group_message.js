const mongoose = require("mongoose");

const groupMessageSchema = new mongoose.Schema({
    group:      String,           // channel name e.g. "general"
    user_id:    String,
    user:       String,           // anonymous_name
    profile_picture:String,
    message:    String,
    file:       { type: String, default: null },
    fileType:   { type: String, default: null }, // image, document, etc.
    reactions: {
        type: [{
            user_id: String,
            emoji: String
        }],
        default: []
    },
    created_at: { type: Date, default: Date.now }
});

groupMessageSchema.index({ group: 1, created_at: 1 });

module.exports = mongoose.model("GroupMessage", groupMessageSchema);
