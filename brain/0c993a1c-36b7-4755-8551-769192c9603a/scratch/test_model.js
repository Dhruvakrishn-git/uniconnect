const mongoose = require("mongoose");
require("dotenv").config();

const reportSchema = new mongoose.Schema({
    reporter_id:    String,
    post_id:        String,
    reason:         String,
    details:        { type: String, default: "" },
    status:         { type: String, default: "pending" }, // pending / resolved
    created_at:     { type: Date, default: Date.now }
});
const Report = mongoose.model("Report", reportSchema);

async function testReport() {
    await mongoose.connect(process.env.MONGO_URI);
    try {
        const r = await Report.create({
            reporter_id: "test_reporter",
            post_id: "test_post",
            reason: "test_reason"
        });
        console.log("Report created:", r);
    } catch (err) {
        console.error("Error creating report:", err.message);
    }
    process.exit(0);
}

testReport();
