# UniConnect — Deployment Guide 🚀

## Overview

| Layer | Local | Production |
|-------|-------|-----------|
| Backend | Node.js on localhost:5000 | **Render** (free) |
| Database | MongoDB localhost | **MongoDB Atlas** (free 512MB) |
| Frontend | Open HTML files directly | **Netlify** (free static hosting) |

---

## Step 1 — MongoDB Atlas (Cloud Database)

1. Go to → https://www.mongodb.com/cloud/atlas/register
2. Create a **free** account
3. Create a new **Project** → Create a **Cluster** → Choose **M0 Free Tier**
4. Click **Connect** → **Connect your application**
5. Copy the connection string — it looks like:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/uniconnect
   ```
6. Add your IP to the **Network Access** list (or allow `0.0.0.0/0` for all IPs)
7. Create a database user under **Database Access**
8. Replace `MONGO_URI` in your `.env` with this connection string

---

## Step 2 — Gmail App Password (Real OTP Emails)

1. Go to → https://myaccount.google.com/security
2. Enable **2-Step Verification** (required)
3. Search for **"App Passwords"**
4. Create a new App Password → Select **Mail** → **Windows Computer**
5. Copy the 16-character password (e.g. `abcd efgh ijkl mnop`)
6. Add to your `.env`:
   ```env
   GMAIL_USER=youremail@gmail.com
   GMAIL_PASS=abcdefghijklmnop
   ```

---

## Step 3 — Deploy Backend to Render

1. Create a GitHub repository and push your project
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/uniconnect.git
   git push -u origin main
   ```

2. Go to → https://render.com → Sign up with GitHub

3. Click **New +** → **Web Service**

4. Connect your GitHub repository

5. Configure:
   - **Name**: `uniconnect-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free

6. Add **Environment Variables** (from your `.env`):
   - `MONGO_URI` → your Atlas connection string
   - `JWT_SECRET` → generate a long random secret, at least 32 characters
   - `ADMIN_EMAIL` → your real admin email
   - `ADMIN_PASSWORD` → a strong password, do not use a sample password
   - `CLIENT_ORIGIN` → your deployed frontend URL, for example `https://your-site.netlify.app`
   - `GMAIL_USER` → your Gmail
   - `GMAIL_PASS` → your App Password
   - `PORT` → `5000`

7. Click **Create Web Service** → Wait for deploy (~2 mins)

8. Your backend URL will be: `https://uniconnect-backend.onrender.com`

---

## Step 4 — Update Frontend API URLs

Most frontend pages now use the current origin automatically. If you split frontend and backend across Netlify and Render, set `CLIENT_ORIGIN` on Render to your Netlify URL and only change any remaining hardcoded API URL if you add one later.

**Fast way — find and replace in VS Code:**
- Press `Ctrl+Shift+H`
- Use `window.location.origin` for same-origin frontend/backend hosting.
- For split hosting, use your deployed backend URL only where a cross-origin URL is truly needed.

Also update the Socket.IO script tag in `chat.html` and `groups.html`:
```html
<!-- Change this: -->
<script src="/socket.io/socket.io.js"></script>
<!-- To this: -->
<script src="https://your-backend.onrender.com/socket.io/socket.io.js"></script>
```

---

## Step 5 — Deploy Frontend to Netlify

**Option A: Drag & Drop (easiest)**
1. Go to → https://netlify.com → Sign up
2. Drag your entire `frontend/` folder onto the Netlify dashboard
3. Done! Your site will be live at: `https://random-name.netlify.app`

**Option B: Connect GitHub**
1. Go to → https://netlify.com → New site from Git
2. Connect your repository
3. Set **Publish directory**: `frontend/`
4. Click Deploy

---

## Step 6 — Add Custom Domain (Optional)

Both Render and Netlify support custom domains on free plans.
- Render: Settings → Custom Domains
- Netlify: Domain settings → Add custom domain

---

## Production Checklist

- [ ] MongoDB Atlas connected (not localhost)
- [ ] Gmail App Password configured (real OTP emails)
- [ ] Backend deployed to Render
- [ ] Frontend API URLs updated to Render URL
- [ ] Frontend deployed to Netlify
- [ ] Admin panel accessible
- [ ] Test registration → OTP → Admin approval → Login flow

---

## Local Development

```bash
# Install dependencies
npm install

# Start server
npm start

# Open frontend
# Just open frontend/index.html in your browser
```

---

## Useful Links

| Service | URL |
|---------|-----|
| MongoDB Atlas | https://www.mongodb.com/cloud/atlas |
| Render | https://render.com |
| Netlify | https://netlify.com |
| Gmail App Passwords | https://myaccount.google.com/apppasswords |
