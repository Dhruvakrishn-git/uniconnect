const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
    title: String,
    description: String,
    date: Date,
    location: String,
    banner: String, 
    media: [String], 
    pdf: String, 
    category: { type: String, enum: ['Technical', 'Cultural', 'Sports', 'Workshops', 'Hackathons', 'Seminars', 'Emergency Notices'] },
    priority: { type: String, enum: ['Normal', 'Important', 'Critical'], default: 'Normal' },
    registrationLink: String,
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    registrations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    views: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
});

eventSchema.index({ date: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ priority: 1 });

module.exports = mongoose.model("Event", eventSchema);
