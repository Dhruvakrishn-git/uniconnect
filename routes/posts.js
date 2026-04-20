const express = require("express");
const router = express.Router();
const Post = require("../models/Post");


// Create Anonymous Post
router.post("/create", async (req, res) => {
    try {
        const { user_id, content } = req.body;

        const post = new Post({ user_id, content });
        await post.save();

        res.json({ message: "Post created successfully" });

    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});


// Get All Posts
router.get("/all", async (req, res) => {
    const posts = await Post.find().sort({ created_at: -1 });
    res.json(posts);
});


// Like a Post  (was dead code — fixed by moving module.exports to end)
router.post("/like/:id", async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: "Post not found" });

        post.likes += 1;
        await post.save();

        res.json({ message: "Post liked", likes: post.likes });

    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});


module.exports = router;