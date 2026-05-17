const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
    reporter_id:    String,
    post_id:        String,
    reason:         String,
    details:        { type: String, default: "" },
    status:         { type: String, default: "pending" }, // pending / resolved
    created_at:     { type: Date, default: Date.now }
});

module.exports = mongoose.model("Report", reportSchema);
