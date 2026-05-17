const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    user_id:    String,
    type:       String,    // like|comment|chat_request|approved|rejected|tag|event
    message:    String,
    link:       { type: String, default: "" },
    read:       { type: Boolean, default: false },
    created_at: { type: Date, default: Date.now }
});

notificationSchema.index({ user_id: 1, created_at: -1 });
notificationSchema.index({ read: 1 });

module.exports = mongoose.model("Notification", notificationSchema);
