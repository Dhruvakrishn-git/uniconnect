const express = require("express");
const router = express.Router();
const User = require("../models/User");

router.post("/verify/:id", async (req,res)=>{

const user = await User.findById(req.params.id);

if(!user){
return res.status(404).json({message:"User not found"});
}

user.verified = true;

await user.save();

res.json({
message:"Student verified successfully"
});

});

module.exports = router;