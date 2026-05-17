const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema({
    from_user:  String,
    from_name:  String,
    to_user:    String,
    to_name:    String,
    type:       { type: String, enum: ['collaboration', 'club', 'event', 'mentor', 'chat'] },
    status:     { type: String, default: "pending" }, // pending / accepted / declined
    details:    String,
    created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Request", requestSchema);
