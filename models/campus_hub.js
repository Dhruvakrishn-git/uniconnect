const mongoose = require("mongoose");

const CampusHubSchema = new mongoose.Schema({
    trends: [
        {
            tag: { type: String, required: true },
            count: { type: String, required: true }
        }
    ],
    lost: [
        {
            title: { type: String, required: true },
            time: { type: String, required: true }
        }
    ],
    study: [
        {
            title: { type: String, required: true },
            count: { type: String, required: true }
        }
    ]
}, { timestamps: true });

module.exports = mongoose.model("CampusHub", CampusHubSchema);
