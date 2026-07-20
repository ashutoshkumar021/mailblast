# 🚀 How to Deploy MailBlast

Since this app uses real-time progress updates (SSE) and has a deliberate delay between emails (to avoid Gmail blocking you), the email sending process can take a long time (e.g., 50 emails * 2 seconds = 100 seconds).

For this reason, **Render** is the best free platform to host this. Platforms like Vercel will kill the process after 10 seconds.

I have already updated the backend code to be 100% ready for deployment!

---

## ☁️ Deploying on Render (Free & Recommended)

Render gives you a free URL (like `https://mailblast-xxx.onrender.com`) and runs your Node server 24/7 (it spins down when inactive but spins up when you open it).

### Step 1: Push your code to GitHub
1. Create a free account on [GitHub.com](https://github.com) if you don't have one.
2. Create a new public or private repository.
3. Push your project to GitHub (using GitHub Desktop or terminal).

### Step 2: Deploy on Render
1. Go to [Render.com](https://render.com) and sign up with your GitHub account.
2. Click **New +** and select **Web Service**.
3. Select **"Build and deploy from a Git repository"** and click Next.
4. Connect the GitHub repository you just created.
5. Fill in the deployment details:
   - **Name**: `mailblast-app` (or whatever you prefer)
   - **Environment**: `Node`
   - **Region**: (Pick the one closest to you)
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: Select the **Free** tier
6. Click **Create Web Service**.

### Step 3: Wait for Deployment
- Render will now download your code, run `npm install`, and start the server.
- You can watch the deployment logs. Once it says `Live`, click the URL at the top left (e.g., `https://mailblast-app.onrender.com`).
- Your app is now live on the internet! 🌍

---

## ⚠️ Important Deployment Notes

- **App Passwords**: Since the app runs in the cloud, you will still securely paste your Gmail App Password directly into the UI on the live website. We intentionally did not put the password in the code so it remains safe!
- **Free Tier Sleep**: On Render's free tier, the app goes to "sleep" if nobody opens it for 15 minutes. When you open the link later, it might take 30-60 seconds for the webpage to initially load as the server wakes up.
- **Uploads**: I have configured the app to temporarily store files in the cloud's secure "Temp" folder (`os.tmpdir()`), which gets securely deleted immediately after the emails are sent.
