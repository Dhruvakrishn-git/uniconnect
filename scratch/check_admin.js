const mongoose = require('mongoose');
require('dotenv').config();

const adminSchema = new mongoose.Schema({
    email:    String,
    password: String
});
const Admin = mongoose.model('Admin', adminSchema);

async function checkAdmin() {
    await mongoose.connect(process.env.MONGO_URI);
    const admin = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
    console.log('Admin found:', admin ? 'YES' : 'NO');
    if (admin) console.log('Admin email:', admin.email);
    process.exit();
}
checkAdmin();
