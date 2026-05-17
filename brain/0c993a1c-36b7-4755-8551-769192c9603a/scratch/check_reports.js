const mongoose = require("mongoose");
require("dotenv").config();

async function checkReports() {
    await mongoose.connect(process.env.MONGO_URI);
    const reports = await mongoose.connection.db.collection("reports").find().toArray();
    console.log("Reports in DB:", JSON.stringify(reports, null, 2));
    process.exit(0);
}

checkReports();
