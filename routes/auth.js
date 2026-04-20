const express = require("express");
const router = express.Router();
const multer = require("multer");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const User = require("../models/User");


// File upload setup
const storage = multer.diskStorage({
destination: "uploads/",
filename: (req, file, cb) => {
cb(null, Date.now() + "_" + file.originalname);
}
});

const upload = multer({ storage: storage });


// REGISTER API
router.post("/register", upload.single("id_card"), async (req, res) => {

try{

const { name, email, password, college_id } = req.body;

const user = new User({
name,
email,
password,
college_id,
id_card_image: req.file.filename
});

await user.save();

res.json({
message: "User registered successfully"
});

}catch(error){

console.log(error);

res.status(500).json({
message:"Server error"
});

}

});


// LOGIN API
router.post("/login", async (req, res) => {

try{

const { email, password } = req.body;

const user = await User.findOne({ email });

if(!user){
return res.status(400).json({
message:"User not found"
});
}

if(password !== user.password){
return res.status(400).json({
message:"Invalid password"
});
}

if(!user.verified){
return res.status(403).json({
message:"Account not verified by admin"
});
}

const token = jwt.sign(
{ id: user._id },
"SECRETKEY",
{ expiresIn: "1d" }
);

res.json({
message:"Login successful",
token,
user:{
id:user._id,
name:user.name,
email:user.email
}
});

}catch(error){

console.log(error);

res.status(500).json({
message:"Server error"
});

}

});


module.exports = router;