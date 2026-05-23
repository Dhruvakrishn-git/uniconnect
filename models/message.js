const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    from_user:  String,
    to_user:    String,
    sender:     String,
    message:    String,
    image:      { type: String, default: null },
    fileUrl:    { type: String, default: null },
    fileType:   { type: String, default: null },
    fileName:   { type: String, default: null },
    fileSize:   { type: String, default: null },
    seen:       { type: Boolean, default: false },
    edited:     { type: Boolean, default: false },
    edited_at:  Date,
    reactions: {
        type: [{
            user_id: String,
            emoji: String
        }],
        default: []
    },
    reactions_seen: { type: Boolean, default: true },
    created_at: { type: Date, default: Date.now }
});

messageSchema.index({ from_user: 1, to_user: 1, created_at: 1 });

module.exports = mongoose.model("Message", messageSchema);
