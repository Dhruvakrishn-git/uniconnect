const mongoose = require("mongoose");

const chatRequestSchema = new mongoose.Schema({
    from_user:  String,
    from_name:  String,
    to_user:    String,
    status:     { type: String, default: "pending" }  // pending / accepted / declined
});

module.exports = mongoose.model("ChatRequest", chatRequestSchema);
