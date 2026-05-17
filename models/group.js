const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema({
    id:          { type: String, unique: true },
    name:        String,
    description: String,
    members:     { type: Number, default: 0 },
    member_ids:  { type: [String], default: [] },
    category:    String,
    icon:        String,
    created_by:  { type: String, default: "Admin" },
    created_at:  { type: Date, default: Date.now }
});

module.exports = mongoose.model("Group", groupSchema);
