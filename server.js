require("dotenv").config();

/* ════════════════════════════════════════════════════════════
   UNICONNECT SERVER  —  Production Ready  —  v2.0
   ════════════════════════════════════════════════════════════ */

const express    = require("express");
const mongoose   = require("mongoose");
const cors       = require("cors");
const multer     = require("multer");
const http       = require("http");
const { Server } = require("socket.io");
const fs         = require("fs");
const bcrypt     = require("bcryptjs");
const jwt        = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const rateLimit  = require("express-rate-limit");

/* ─── APP SETUP ─────────────────────────────────────────────── */

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: "*" } });

app.use(cors());
app.use(express.json());

/* ─── STATIC FILES ──────────────────────────────────────────── */

if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
app.use("/uploads", express.static("uploads"));
app.use("/", express.static("frontend")); // serve all HTML/CSS/JS files

/* ─── DATABASE ──────────────────────────────────────────────── */

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected"))
    .catch(err => console.error("❌ DB Error:", err));

/* ─── EMAIL (Nodemailer + Gmail SMTP) ───────────────────────── */

let transporter = null;

if (process.env.GMAIL_USER && process.env.GMAIL_PASS &&
    process.env.GMAIL_PASS !== "your_16_char_app_password") {
    transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_PASS }
    });
    console.log("✉️  Email service ready (Gmail)");
} else {
    console.log("⚠️  Gmail not configured. OTP will appear in console.");
}

async function sendEmail(to, subject, html) {
    if (transporter) {
        try {
            await transporter.sendMail({
                from: `"UniConnect" <${process.env.GMAIL_USER}>`,
                to, subject, html
            });
        } catch (err) {
            console.error("Email send failed:", err.message);
            console.log(`📧 [CONSOLE FALLBACK] OTP email to ${to}`);
        }
    }
    // Always log for dev purposes
    console.log(`📧 Email → ${to} | Subject: ${subject}`);
}

/* ─── SCHEMAS ───────────────────────────────────────────────── */

const userSchema = new mongoose.Schema({
    name:                String,
    email:               { type: String, unique: true, sparse: true },
    password:            String,
    anonymous_name:      { type: String, unique: true, sparse: true },
    bio:                 { type: String, default: "" },
    profile_picture:     { type: String, default: null },
    id_card_image:       String,
    verified:            { type: Boolean, default: false },
    verification_status: { type: String, default: "pending" }  // pending / approved / rejected
});

const postSchema = new mongoose.Schema({
    user_id:        String,
    anonymous_name: String,
    content:        String,
    image:          String,
    likes:          { type: Number, default: 0 },
    liked_by:       { type: [String], default: [] },
    tags:           { type: [String], default: [] },
    edited:         { type: Boolean, default: false },
    edited_at:      Date,
    created_at:     { type: Date, default: Date.now }
});

const commentSchema = new mongoose.Schema({
    post_id:        String,
    user_id:        String,
    anonymous_name: String,
    content:        String,
    created_at:     { type: Date, default: Date.now }
});

const chatRequestSchema = new mongoose.Schema({
    from_user:  String,
    from_name:  String,
    to_user:    String,
    status:     { type: String, default: "pending" }  // pending / accepted / declined
});

const messageSchema = new mongoose.Schema({
    from_user:  String,
    to_user:    String,
    sender:     String,
    message:    String,
    seen:       { type: Boolean, default: false },
    created_at: { type: Date, default: Date.now }
});

const notificationSchema = new mongoose.Schema({
    user_id:    String,
    type:       String,    // like|comment|chat_request|approved|rejected|tag
    message:    String,
    link:       { type: String, default: "" },
    read:       { type: Boolean, default: false },
    created_at: { type: Date, default: Date.now }
});

const adminSchema = new mongoose.Schema({
    email:    String,
    password: String
});

const groupMessageSchema = new mongoose.Schema({
    group:      String,           // channel name e.g. "general"
    user_id:    String,
    user:       String,           // anonymous_name
    message:    String,
    created_at: { type: Date, default: Date.now }
});

const User         = mongoose.model("User",         userSchema);
const Post         = mongoose.model("Post",         postSchema);
const Comment      = mongoose.model("Comment",      commentSchema);
const ChatRequest  = mongoose.model("ChatRequest",  chatRequestSchema);
const Message      = mongoose.model("Message",      messageSchema);
const Notification = mongoose.model("Notification", notificationSchema);
const Admin        = mongoose.model("Admin",        adminSchema);
const GroupMessage = mongoose.model("GroupMessage", groupMessageSchema);

/* ─── ONLINE USERS MAP ──────────────────────────────────────── */
// Declared here so both routes and Socket.IO can access it
let onlineUsers = {};

/* ─── DEFAULT ADMIN ─────────────────────────────────────────── */

async function createAdmin() {
    // Always sync admin password from .env so stale DB hashes never block login
    const hashed = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
    await Admin.findOneAndUpdate(
        { email: process.env.ADMIN_EMAIL },
        { email: process.env.ADMIN_EMAIL, password: hashed },
        { upsert: true, returnDocument: "after" }
    );
    console.log("✅ Admin account synced →", process.env.ADMIN_EMAIL);
}
createAdmin().catch(err => console.error("createAdmin error:", err));

/* ─── RATE LIMITERS ─────────────────────────────────────────── */

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: "Too many login attempts. Please wait 15 minutes." }
});

const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { message: "Too many OTP requests. Please wait 15 minutes." }
});

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: { message: "Too many registrations from this IP. Try again later." }
});

/* ─── JWT MIDDLEWARE ────────────────────────────────────────── */

function authAdmin(req, res, next) {
    const token = req.headers["authorization"];
    if (!token) return res.status(401).json({ message: "Unauthorized" });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded.isAdmin) return res.status(403).json({ message: "Forbidden" });
        req.admin = decoded;
        next();
    } catch {
        res.status(401).json({ message: "Invalid or expired token" });
    }
}

function authUser(req, res, next) {
    const token = req.headers["authorization"];
    if (!token) return res.status(401).json({ message: "Unauthorized" });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ message: "Invalid or expired token" });
    }
}

/* ─── FILE UPLOAD (with type + size validation) ─────────────── */

const imageFilter = (req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
    if (allowed.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only image files are allowed (JPG, PNG, GIF, WEBP)"), false);
    }
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename:    (req, file, cb) => {
        const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
        cb(null, Date.now() + "_" + safe);
    }
});

const upload = multer({
    storage,
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024 }  // 5 MB max
});

/* ─── HELPERS ───────────────────────────────────────────────── */

function escapeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function extractTags(content) {
    const matches = content.match(/@([a-zA-Z0-9_]+)/g) || [];
    return [...new Set(matches.map(m => m.slice(1)))];
}

async function createNotification(userId, type, message, link = "") {
    try {
        await Notification.create({ user_id: String(userId), type, message, link });
        // Push real-time notification if user is online
        const socketId = onlineUsers[String(userId)];
        if (socketId) {
            io.to(socketId).emit("new_notification", { type, message, link });
        }
    } catch (err) {
        console.error("Notification error:", err.message);
    }
}

/* ══════════════════════════════════════════════════════════════
   API ROUTES
   ══════════════════════════════════════════════════════════════ */

/* ─── OTP ───────────────────────────────────────────────────── */

let otpStore = {};

app.post("/api/send-otp", otpLimiter, async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required" });

        const otp = Math.floor(100000 + Math.random() * 900000);
        otpStore[email] = { code: otp, expires: Date.now() + 5 * 60 * 1000 };

        console.log(`\n🔑 OTP for ${email}: ${otp} (expires in 5 min)\n`);

        const html = `
        <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;
                    padding:30px;border:1px solid #e5e7eb;border-radius:12px;">
            <div style="text-align:center;margin-bottom:20px">
                <h2 style="color:#667eea;margin:0">🎓 UniConnect</h2>
                <p style="color:#6b7280;margin:4px 0">Anonymous College Social Platform</p>
            </div>
            <p style="color:#374151">Here is your email verification OTP:</p>
            <div style="background:#f0f2f5;border-radius:8px;padding:20px;text-align:center;margin:20px 0">
                <span style="font-size:36px;font-weight:bold;color:#667eea;letter-spacing:8px">${otp}</span>
            </div>
            <p style="color:#6b7280;font-size:14px">⏱ This OTP expires in <strong>5 minutes</strong>.</p>
            <p style="color:#9ca3af;font-size:12px">If you did not request this, please ignore this email.</p>
        </div>`;

        await sendEmail(email, "UniConnect — Email Verification OTP", html);
        res.json({ message: "OTP sent to your email" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to send OTP" });
    }
});

app.post("/api/verify-otp", (req, res) => {
    const { email, otp } = req.body;
    const entry = otpStore[email];

    if (!entry)                       return res.json({ success: false, message: "No OTP found. Request a new one." });
    if (Date.now() > entry.expires) { delete otpStore[email]; return res.json({ success: false, message: "OTP expired. Request a new one." }); }
    if (String(entry.code) !== String(otp)) return res.json({ success: false, message: "Invalid OTP." });

    delete otpStore[email];
    res.json({ success: true, message: "Email verified!" });
});

/* ─── REGISTER ──────────────────────────────────────────────── */

app.post("/api/register", registerLimiter, upload.single("idcard"), async (req, res) => {
    try {
        const { name, email, password, anonymous_name } = req.body;

        if (!name || !email || !password || !anonymous_name)
            return res.status(400).json({ message: "All fields are required" });

        if (password.length < 6)
            return res.status(400).json({ message: "Password must be at least 6 characters" });

        if (!req.file)
            return res.status(400).json({ message: "College ID card image is required" });

        const emailUsed = await User.findOne({ email });
        if (emailUsed) return res.json({ message: "This email is already registered" });

        const anonUsed = await User.findOne({ anonymous_name });
        if (anonUsed) return res.json({ message: "This anonymous name is taken. Choose another." });

        const hashed = await bcrypt.hash(password, 10);

        await User.create({
            name,
            email,
            password: hashed,
            anonymous_name,
            id_card_image:       req.file.filename,
            verified:            false,
            verification_status: "pending"
        });

        res.json({ message: "Account created! Waiting for admin approval." });

    } catch (err) {
        console.error(err);
        if (err.code === 11000) return res.json({ message: "Email or anonymous name already in use" });
        res.status(500).json({ message: "Server error" });
    }
});

/* ─── LOGIN ─────────────────────────────────────────────────── */

app.post("/api/login", loginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "No account found with this email" });

        // Try bcrypt compare first
        let match = await bcrypt.compare(password, user.password);

        // Migration fallback: if stored password is plain-text (from old DB), re-hash it
        if (!match && password === user.password) {
            const hashed = await bcrypt.hash(password, 10);
            await User.findByIdAndUpdate(user._id, { password: hashed });
            match = true;
            console.log("🔄 Auto-migrated plain-text password to bcrypt for:", email);
        }

        if (!match) return res.status(400).json({ message: "Incorrect password" });

        if (!user.verified) {
            const msg = user.verification_status === "rejected"
                ? "Your account was rejected by admin. Please contact support."
                : "Your account is pending admin approval. Please check back soon.";
            return res.status(403).json({ message: msg });
        }

        const token = jwt.sign(
            { id: user._id, isAdmin: false },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            message: "Login successful",
            token,
            user: {
                _id:             user._id,
                name:            user.name,
                email:           user.email,
                anonymous_name:  user.anonymous_name,
                bio:             user.bio,
                profile_picture: user.profile_picture
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

/* ─── ADMIN LOGIN ───────────────────────────────────────────── */

app.post("/admin/login", loginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;

        const admin = await Admin.findOne({ email });
        if (!admin) return res.status(400).json({ message: "Admin not found" });

        const match = await bcrypt.compare(password, admin.password);
        if (!match) return res.status(400).json({ message: "Wrong password" });

        const token = jwt.sign(
            { email: admin.email, isAdmin: true },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );
        res.json({ message: "Login successful", token });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

/* ─── ADMIN ROUTES ──────────────────────────────────────────── */

app.get("/admin/pending", authAdmin, async (req, res) => {
    const users = await User.find({ verification_status: "pending" });
    res.json(users);
});

app.post("/admin/verify/:id", authAdmin, async (req, res) => {
    const user = await User.findByIdAndUpdate(
        req.params.id,
        { verified: true, verification_status: "approved" },
        { new: true }
    );
    if (user) {
        await createNotification(
            user._id.toString(),
            "approved",
            "🎉 Your account has been approved! You can now login to UniConnect.",
            "index.html"
        );
    }
    res.json({ message: "User approved" });
});

app.post("/admin/reject/:id", authAdmin, async (req, res) => {
    const user = await User.findByIdAndUpdate(
        req.params.id,
        { verification_status: "rejected" },
        { new: true }
    );
    if (user) {
        await createNotification(
            user._id.toString(),
            "rejected",
            "Your account registration was reviewed and could not be approved. Please re-register with a valid ID.",
            ""
        );
    }
    res.json({ message: "User rejected" });
});

/* ─── PROFILE ───────────────────────────────────────────────── */

// View any user's public profile
app.get("/api/profile/:id", authUser, async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select("-password -email -id_card_image");
        if (!user) return res.status(404).json({ message: "User not found" });

        const postCount = await Post.countDocuments({ user_id: req.params.id });
        res.json({ ...user.toObject(), postCount });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Update own profile
app.put("/api/profile/update", authUser, async (req, res) => {
    try {
        const { bio, anonymous_name } = req.body;
        const userId = req.user.id;

        if (anonymous_name) {
            const taken = await User.findOne({ anonymous_name, _id: { $ne: userId } });
            if (taken) return res.json({ message: "Anonymous name already taken" });
        }

        const updated = await User.findByIdAndUpdate(
            userId,
            { ...(bio !== undefined && { bio }), ...(anonymous_name && { anonymous_name }) },
            { new: true }
        ).select("-password");

        res.json({ message: "Profile updated!", user: updated });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Upload profile picture
app.post("/api/profile/picture", authUser, upload.single("picture"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "No file uploaded" });

        const updated = await User.findByIdAndUpdate(
            req.user.id,
            { profile_picture: req.file.filename },
            { new: true }
        ).select("-password");

        res.json({ message: "Profile picture updated!", filename: req.file.filename, user: updated });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

/* ─── SEARCH ────────────────────────────────────────────────── */

app.get("/api/search", authUser, async (req, res) => {
    try {
        const q = (req.query.q || "").trim();
        if (q.length < 1) return res.json([]);

        const users = await User.find({
            anonymous_name: { $regex: q, $options: "i" },
            verified: true
        }).select("anonymous_name profile_picture bio _id").limit(10);

        res.json(users);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

/* ─── POSTS ─────────────────────────────────────────────────── */

// Create post
app.post("/posts/create", authUser, upload.single("image"), async (req, res) => {
    try {
        const { content } = req.body;
        const userId = req.user.id;

        if (!content || !content.trim())
            return res.status(400).json({ message: "Post content cannot be empty" });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const tags = extractTags(content);

        const post = await Post.create({
            user_id:        userId,
            anonymous_name: user.anonymous_name,
            content:        escapeHtml(content),
            image:          req.file ? req.file.filename : null,
            tags
        });

        // Notify tagged users
        for (const tag of tags) {
            const taggedUser = await User.findOne({ anonymous_name: tag });
            if (taggedUser && taggedUser._id.toString() !== userId) {
                await createNotification(
                    taggedUser._id.toString(),
                    "tag",
                    `${user.anonymous_name} mentioned you in a post.`,
                    "forum.html"
                );
            }
        }

        res.json({ message: "Post created", post });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

// Get all posts — paginated
app.get("/posts/all", async (req, res) => {
    try {
        const page  = Math.max(1, parseInt(req.query.page)  || 1);
        const limit = Math.min(20, parseInt(req.query.limit) || 10);
        const skip  = (page - 1) * limit;

        const total = await Post.countDocuments();
        const posts = await Post.find()
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(limit);

        res.json({
            posts,
            page,
            totalPages: Math.ceil(total / limit),
            hasMore:    page < Math.ceil(total / limit)
        });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Get posts by a specific user
app.get("/posts/user/:userId", async (req, res) => {
    try {
        const posts = await Post.find({ user_id: req.params.userId })
            .sort({ created_at: -1 });
        res.json(posts);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Like / Unlike toggle
app.post("/posts/like/:id", authUser, async (req, res) => {
    try {
        const post   = await Post.findById(req.params.id);
        if (!post)   return res.status(404).json({ message: "Post not found" });

        const userId       = req.user.id;
        const alreadyLiked = post.liked_by.includes(userId);

        if (alreadyLiked) {
            post.liked_by = post.liked_by.filter(id => id !== userId);
            post.likes    = Math.max(0, post.likes - 1);
        } else {
            post.liked_by.push(userId);
            post.likes++;
            if (post.user_id !== userId) {
                const liker = await User.findById(userId);
                await createNotification(
                    post.user_id,
                    "like",
                    `${liker ? liker.anonymous_name : "Someone"} liked your post.`,
                    "forum.html"
                );
            }
        }

        await post.save();
        res.json({ liked: !alreadyLiked, likes: post.likes });

    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Edit post (owner only)
app.put("/posts/edit/:id", authUser, async (req, res) => {
    try {
        const { content } = req.body;
        const post = await Post.findById(req.params.id);
        if (!post)                         return res.status(404).json({ message: "Post not found" });
        if (post.user_id !== req.user.id)  return res.status(403).json({ message: "Not your post" });

        post.content   = escapeHtml(content);
        post.tags      = extractTags(content);
        post.edited    = true;
        post.edited_at = new Date();
        await post.save();

        res.json({ message: "Post updated" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Delete post (owner only)
app.delete("/posts/delete/:id", authUser, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post)                        return res.status(404).json({ message: "Post not found" });
        if (post.user_id !== req.user.id) return res.status(403).json({ message: "Not your post" });

        await Post.findByIdAndDelete(req.params.id);
        await Comment.deleteMany({ post_id: req.params.id });

        res.json({ message: "Post deleted" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

/* ─── COMMENTS ──────────────────────────────────────────────── */

app.post("/comments/add", authUser, async (req, res) => {
    try {
        const { post_id, content } = req.body;
        const userId = req.user.id;

        if (!content || !content.trim())
            return res.status(400).json({ message: "Comment cannot be empty" });

        const user    = await User.findById(userId);
        const comment = await Comment.create({
            post_id,
            user_id:        userId,
            anonymous_name: user ? user.anonymous_name : "Unknown",
            content:        escapeHtml(content)
        });

        // Notify post owner
        const post = await Post.findById(post_id);
        if (post && post.user_id !== userId) {
            await createNotification(
                post.user_id,
                "comment",
                `${user ? user.anonymous_name : "Someone"} commented on your post.`,
                "forum.html"
            );
        }

        res.json({ message: "Comment added", comment });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.get("/comments/:postId", async (req, res) => {
    const comments = await Comment.find({ post_id: req.params.postId })
        .sort({ created_at: 1 });
    res.json(comments);
});

/* ─── NOTIFICATIONS ─────────────────────────────────────────── */

app.get("/api/notifications", authUser, async (req, res) => {
    try {
        const notifications = await Notification.find({ user_id: req.user.id })
            .sort({ created_at: -1 })
            .limit(40);
        const unreadCount = notifications.filter(n => !n.read).length;
        res.json({ notifications, unreadCount });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.post("/api/notifications/read/:id", authUser, async (req, res) => {
    await Notification.findByIdAndUpdate(req.params.id, { read: true });
    res.json({ message: "Marked as read" });
});

app.post("/api/notifications/read-all", authUser, async (req, res) => {
    await Notification.updateMany({ user_id: req.user.id, read: false }, { read: true });
    res.json({ message: "All notifications marked as read" });
});

/* ─── CHAT REQUESTS ─────────────────────────────────────────── */

app.post("/chat/request", authUser, async (req, res) => {
    try {
        const { to_user } = req.body;
        const userId = req.user.id;

        console.log(`📩 Chat request: from=${userId} → to=${to_user}`);

        if (!to_user) return res.status(400).json({ message: "Missing to_user", status: "error" });
        if (userId === to_user) return res.json({ message: "You cannot chat with yourself", status: "self" });

        const user = await User.findById(userId).select("anonymous_name");

        // Check if already connected (an accepted request exists either direction)
        const accepted = await ChatRequest.findOne({
            $or: [
                { from_user: userId, to_user, status: "accepted" },
                { from_user: to_user, to_user: userId, status: "accepted" }
            ]
        });
        if (accepted) {
            console.log(`🔗 Already connected: ${userId} ↔ ${to_user}`);
            return res.json({ message: "You are already connected! Open chat to start messaging.", status: "connected" });
        }

        // Check if a pending request already exists
        const existing = await ChatRequest.findOne({ from_user: userId, to_user, status: "pending" });
        if (existing) {
            console.log(`⏳ Request already pending: ${userId} → ${to_user}`);
            return res.json({ message: "Request already sent — waiting for their response.", status: "pending" });
        }

        // Create the new request
        await ChatRequest.create({
            from_user: userId,
            from_name: user ? user.anonymous_name : "Unknown",
            to_user
        });

        // Notify the receiver
        await createNotification(
            to_user,
            "chat_request",
            `${user ? user.anonymous_name : "Someone"} sent you a chat request.`,
            "requests.html"
        );

        console.log(`✅ Request created: from=${userId} to=${to_user}`);
        res.json({ message: "Chat request sent!", status: "sent" });
    } catch (err) {
        console.error("chat/request error:", err);
        res.status(500).json({ message: "Server error", status: "error" });
    }
});

app.get("/chat/requests/:userId", authUser, async (req, res) => {
    const requests = await ChatRequest.find({
        to_user: req.params.userId,
        status: "pending"
    });
    res.json(requests);
});

app.post("/chat/accept/:id", authUser, async (req, res) => {
    try {
        const request = await ChatRequest.findByIdAndUpdate(
            req.params.id, { status: "accepted" }, { returnDocument: "after" }
        );
        if (!request) return res.status(404).json({ message: "Request not found" });

        // Get accepter's anonymous name
        const accepter = await User.findById(req.user.id).select("anonymous_name");
        const accepterName = accepter ? accepter.anonymous_name : "Someone";

        // Notify the original sender via DB notification
        await createNotification(
            request.from_user,
            "chat_request_accepted",
            `🎉 @${accepterName} accepted your chat request! Start chatting now.`,
            "chat.html"
        );

        // Emit IMMEDIATE real-time event to sender if they are online
        const senderSocket = onlineUsers[String(request.from_user)];
        if (senderSocket) {
            io.to(senderSocket).emit("chat_request_accepted", {
                by_user_id:   req.user.id,
                by_user_name: accepterName
            });
        }

        res.json({ message: "Request accepted", request });
    } catch (err) {
        console.error("accept error:", err);
        res.status(500).json({ message: "Server error" });
    }
});

app.post("/chat/decline/:id", authUser, async (req, res) => {
    await ChatRequest.findByIdAndUpdate(req.params.id, { status: "declined" });
    res.json({ message: "Request declined" });
});

/* ─── CHAT HISTORY ──────────────────────────────────────────── */

app.get("/chat/history/:user1/:user2", authUser, async (req, res) => {
    const { user1, user2 } = req.params;
    const messages = await Message.find({
        $or: [
            { from_user: user1, to_user: user2 },
            { from_user: user2, to_user: user1 }
        ]
    }).sort({ created_at: 1 });
    res.json(messages);
});

/* ─── GROUP HISTORY ─────────────────────────────────────────── */

app.get("/group/history/:group", authUser, async (req, res) => {
    try {
        const VALID = ["general","placements","exams","memes","hostel","projects"];
        if (!VALID.includes(req.params.group)) {
            return res.status(400).json({ message: "Invalid group" });
        }
        const messages = await GroupMessage.find({ group: req.params.group })
            .sort({ created_at: 1 })
            .limit(60);
        res.json(messages);
    } catch (err) {
        res.status(500).json([]);
    }
});

// Mark messages as seen (REST endpoint)
app.post("/chat/seen", authUser, async (req, res) => {
    try {
        const { from_user } = req.body;
        const to_user = req.user.id;
        await Message.updateMany(
            { from_user, to_user, seen: false },
            { seen: true }
        );
        res.json({ message: "Marked as seen" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

// Get all recent conversations
app.get("/chat/conversations", authUser, async (req, res) => {
    try {
        const userId = req.user.id;

        const messages = await Message.find({
            $or: [{ from_user: userId }, { to_user: userId }]
        }).sort({ created_at: -1 });

        const seenIds = new Set();
        const conversations = [];

        for (const msg of messages) {
            const otherId = msg.from_user === userId ? msg.to_user : msg.from_user;
            if (!seenIds.has(otherId)) {
                seenIds.add(otherId);
                const otherUser = await User.findById(otherId)
                    .select("anonymous_name profile_picture");
                conversations.push({
                    userId:         otherId,
                    anonymous_name: otherUser ? otherUser.anonymous_name : "Unknown",
                    profile_picture:otherUser ? otherUser.profile_picture : null,
                    lastMessage:    msg.message,
                    lastTime:       msg.created_at,
                    unreadCount:    0  // client-side track
                });
            }
        }

        res.json(conversations);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

/* ══════════════════════════════════════════════════════════════
   SOCKET.IO — Real-time Events
   ══════════════════════════════════════════════════════════════ */

io.on("connection", (socket) => {

    // Register user for real-time delivery
    socket.on("register_user", (userId) => {
        onlineUsers[userId] = socket.id;
        socket.broadcast.emit("user_online", userId);
    });

    // Send private message
    socket.on("send_message", async (data) => {
        try {
            const msg = await Message.create({
                from_user: data.from_user,
                to_user:   data.to_user,
                sender:    data.sender,
                message:   data.message
            });

            const receiverSocket = onlineUsers[data.to_user];
            if (receiverSocket) {
                io.to(receiverSocket).emit("receive_message", {
                    ...data,
                    _id:        msg._id,
                    seen:       false,
                    created_at: msg.created_at
                });
            }

            // Confirm to sender with DB _id (for seen tracking)
            socket.emit("message_sent", {
                tempId:     data.tempId,
                _id:        msg._id,
                created_at: msg.created_at
            });

        } catch (err) {
            console.error("Socket send_message error:", err);
        }
    });

    // Typing indicator
    socket.on("typing", (data) => {
        const recv = onlineUsers[data.to];
        if (recv) io.to(recv).emit("typing", { from: data.from });
    });

    socket.on("stop_typing", (data) => {
        const recv = onlineUsers[data.to];
        if (recv) io.to(recv).emit("stop_typing", { from: data.from });
    });

    // Mark messages as seen via socket
    socket.on("mark_seen", async (data) => {
        try {
            await Message.updateMany(
                { from_user: data.from, to_user: data.to, seen: false },
                { seen: true }
            );
            const senderSocket = onlineUsers[data.from];
            if (senderSocket) {
                io.to(senderSocket).emit("messages_seen", {
                    from: data.from,
                    to:   data.to
                });
            }
        } catch (err) {
            console.error("mark_seen error:", err);
        }
    });

    // Group chat — join a channel room
    socket.on("join_group", (group) => {
        socket.join(group);
        console.log(`👥 Socket ${socket.id} joined group: ${group}`);
    });

    // Group chat — save to DB then broadcast to everyone in the room
    socket.on("group_message", async (data) => {
        try {
            const saved = await GroupMessage.create({
                group:   data.group,
                user_id: data.userId,
                user:    data.user,
                message: data.message
            });
            // Broadcast to ALL members of the room (including sender)
            io.to(data.group).emit("group_message", {
                _id:        saved._id,
                group:      saved.group,
                userId:     saved.user_id,
                user:       saved.user,
                message:    saved.message,
                created_at: saved.created_at
            });
        } catch (err) {
            console.error("group_message save error:", err.message);
            // Still broadcast even if save fails
            io.to(data.group).emit("group_message", { ...data, created_at: new Date() });
        }
    });

    // Disconnect cleanup
    socket.on("disconnect", () => {
        for (let user in onlineUsers) {
            if (onlineUsers[user] === socket.id) {
                socket.broadcast.emit("user_offline", user);
                delete onlineUsers[user];
                break;
            }
        }
    });
});

/* ─── START SERVER ──────────────────────────────────────────── */

/* ─── MULTER ERROR HANDLER (must be AFTER routes) ──────────── */
app.use((err, req, res, next) => {
    if (err.name === "MulterError") {
        return res.status(400).json({ message: "File upload error: " + err.message });
    }
    if (err.message && err.message.includes("Only image")) {
        return res.status(400).json({ message: err.message });
    }
    console.error("Unhandled error:", err);
    res.status(500).json({ message: "An unexpected error occurred" });
});

/* ─── PROCESS-LEVEL CRASH GUARDS ───────────────────────────── */
process.on("uncaughtException", (err) => {
    console.error("\n⚡ Uncaught Exception:", err.message);
    // Don't exit — keep the server running
});

process.on("unhandledRejection", (reason) => {
    console.error("\n⚡ Unhandled Rejection:", reason);
    // Don't exit — keep the server running
});

/* ─── START SERVER ──────────────────────────────────────────── */
const PORT = process.env.PORT || 5000;
server.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 UniConnect running → http://localhost:${PORT}`);
    console.log(`   Frontend:  http://localhost:${PORT}/index.html`);
    console.log(`   Admin:     http://localhost:${PORT}/admin.html\n`);
});