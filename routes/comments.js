const express = require("express");
const router = express.Router();
const Comment = require("../models/Comment");


// Add Comment
router.post("/add", async (req,res)=>{

try{

const { post_id, user_id, content } = req.body;

const comment = new Comment({
post_id,
user_id,
content
});

await comment.save();

res.json({
message:"Comment added"
});

}catch(err){

res.status(500).json({
message:"Server error"
});

}

});


// Get Comments for Post
router.get("/:post_id", async (req,res)=>{

const comments = await Comment.find({
post_id:req.params.post_id
});

res.json(comments);

});

module.exports = router;