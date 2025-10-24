# 🚀 Deploy to Cloudflare via GitHub

This guide shows you how to deploy your URL Inspector API to Cloudflare Workers using GitHub automatic deployment.

## 📋 Prerequisites

1. GitHub account
2. Cloudflare account (free tier works!)
3. Git installed on your computer

---

## 🎯 Deployment Steps

### **Step 1: Download This Application**

**Option A: Using Replit (Download as ZIP)**
1. In Replit, click on the three dots menu (⋮) at the top
2. Select "Download as ZIP"
3. Extract the ZIP file to your computer

**Option B: Using Git Clone (if you have Replit GitHub integration)**
```bash
# Clone from your Replit Git URL
git clone <your-replit-git-url>
cd <your-project-folder>
```

---

### **Step 2: Create GitHub Repository**

1. Go to [GitHub.com](https://github.com)
2. Click the **"+"** button (top-right) → **"New repository"**
3. Fill in:
   - **Repository name:** `url-inspector-api` (or any name you want)
   - **Description:** "URL Inspector API on Cloudflare Workers"
   - **Public** or **Private** (your choice)
4. Click **"Create repository"**
5. **DO NOT** add README, .gitignore, or license (we already have them)

---

### **Step 3: Push Code to GitHub**

Open terminal/command prompt in your downloaded folder and run:

```bash
# Initialize git (if not already initialized)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - URL Inspector API"

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR-USERNAME/url-inspector-api.git

# Push to GitHub
git branch -M main
git push -u origin main
```

Replace `YOUR-USERNAME` with your actual GitHub username!

---

### **Step 4: Get Cloudflare API Token**

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Click on your profile icon (top-right) → **"My Profile"**
3. Go to **"API Tokens"** tab
4. Click **"Create Token"**
5. Use the **"Edit Cloudflare Workers"** template
6. Or create a custom token with these permissions:
   - **Account** → **Workers Scripts** → **Edit**
   - **Account** → **Workers KV Storage** → **Edit**
   - **Account** → **Account Settings** → **Read**
7. Click **"Continue to summary"** → **"Create Token"**
8. **Copy the token** (you'll need it in the next step!)

---

### **Step 5: Add Cloudflare Token to GitHub Secrets**

1. Go to your GitHub repository page
2. Click **"Settings"** tab (top menu)
3. In the left sidebar, click **"Secrets and variables"** → **"Actions"**
4. Click **"New repository secret"**
5. Add:
   - **Name:** `CLOUDFLARE_API_TOKEN`
   - **Secret:** Paste the token you copied from Cloudflare
6. Click **"Add secret"**

---

### **Step 6: Create KV Namespaces in Cloudflare**

Your app needs 3 KV namespaces for caching. Run these commands:

**Option A: Using Wrangler CLI (Recommended)**
```bash
# Install Wrangler globally
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Navigate to workers folder
cd workers

# Create KV namespaces
wrangler kv:namespace create "SSL_CACHE"
wrangler kv:namespace create "CT_CACHE"
wrangler kv:namespace create "GEO_CACHE"
```

**After running each command, you'll get an ID. Copy these IDs!**

Example output:
```
🌀 Creating namespace with title "url-inspector-api-SSL_CACHE"
✨ Success!
Add the following to your configuration file in your kv_namespaces array:
{ binding = "SSL_CACHE", id = "abc123xyz456" }
```

**Option B: Using Cloudflare Dashboard**
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Select **"Workers & Pages"** from the left menu
3. Click **"KV"** tab
4. Click **"Create namespace"**
5. Create these 3 namespaces:
   - `url-inspector-api-SSL_CACHE`
   - `url-inspector-api-CT_CACHE`
   - `url-inspector-api-GEO_CACHE`
6. Copy the ID for each namespace

---

### **Step 7: Update wrangler.toml with KV IDs**

1. Open `workers/wrangler.toml` in your code editor
2. Replace the KV namespace IDs with your actual IDs:

```toml
[[kv_namespaces]]
binding = "SSL_CACHE"
id = "YOUR_SSL_CACHE_ID_HERE"
preview_id = "YOUR_SSL_CACHE_ID_HERE"

[[kv_namespaces]]
binding = "CT_CACHE"
id = "YOUR_CT_CACHE_ID_HERE"
preview_id = "YOUR_CT_CACHE_ID_HERE"

[[kv_namespaces]]
binding = "GEO_CACHE"
id = "YOUR_GEO_CACHE_ID_HERE"
preview_id = "YOUR_GEO_CACHE_ID_HERE"
```

3. Save the file
4. Commit and push the changes:
```bash
git add workers/wrangler.toml
git commit -m "Update KV namespace IDs"
git push
```

---

### **Step 8: Automatic Deployment! 🎉**

Once you push to GitHub, the **GitHub Action** will automatically:
1. ✅ Install dependencies
2. ✅ Build your project
3. ✅ Deploy to Cloudflare Workers

**Watch the deployment:**
1. Go to your GitHub repository
2. Click the **"Actions"** tab
3. You'll see the deployment workflow running
4. Wait for the green checkmark ✅

---

### **Step 9: Get Your Live API URL**

After successful deployment:

**Option A: From GitHub Actions Log**
1. Click on the successful workflow run
2. Open the "Deploy to Cloudflare Workers" step
3. Look for the URL (example: `https://url-inspector-api.YOUR-SUBDOMAIN.workers.dev`)

**Option B: From Cloudflare Dashboard**
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Click **"Workers & Pages"**
3. Find **"url-inspector-api"**
4. Your URL is shown there!

---

## 🧪 Test Your API

Once deployed, test your endpoints:

### **Test Health Check:**
```bash
curl https://url-inspector-api.YOUR-SUBDOMAIN.workers.dev/api/status
```

### **Test URL Inspection:**
```bash
curl "https://url-inspector-api.YOUR-SUBDOMAIN.workers.dev/api/inspect?url=https://example.com"
```

### **Test Batch Inspection:**
```bash
curl -X POST https://url-inspector-api.YOUR-SUBDOMAIN.workers.dev/api/inspect \
  -H "Content-Type: application/json" \
  -d '{"urls": ["https://google.com", "https://github.com"]}'
```

---

## 🔄 Future Updates

To deploy updates:

1. Make changes to your code
2. Commit and push to GitHub:
```bash
git add .
git commit -m "Your update message"
git push
```
3. GitHub Actions will **automatically redeploy** to Cloudflare! 🚀

---

## 📊 Available API Endpoints

After deployment, these endpoints will be live:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/status` | GET | Health check & feature list |
| `/api/metrics` | GET | System performance metrics |
| `/api/inspect?url=<url>` | GET | Single URL inspection |
| `/api/inspect` | POST | Batch URL processing (up to 20) |

---

## 💰 Cloudflare FREE Tier

Your API runs on the FREE tier with:
- ✅ **100,000 requests/day**
- ✅ **Unlimited bandwidth**
- ✅ **300+ edge locations worldwide**
- ✅ **Automatic global deployment**
- ✅ **$0/month** (if under 100k requests/day)

---

## 🎯 Next Steps (Optional)

### **Add Custom Domain:**
1. Go to Cloudflare Workers dashboard
2. Click your worker → "Settings" → "Triggers"
3. Add your custom domain

### **Monitor Usage:**
1. Cloudflare Dashboard → Workers & Pages
2. Click your worker → "Metrics" tab
3. See requests, errors, CPU time

### **Set Up Alerts:**
1. Cloudflare Dashboard → Notifications
2. Create alerts for rate limits, errors, etc.

---

## 🆘 Troubleshooting

### **Deployment Failed?**
1. Check GitHub Actions logs for errors
2. Verify `CLOUDFLARE_API_TOKEN` secret is set correctly
3. Make sure KV namespace IDs are correct in `wrangler.toml`

### **KV Errors?**
- Make sure you created all 3 KV namespaces
- Double-check the IDs in `wrangler.toml`

### **Rate Limiting Issues?**
- Durable Objects are required for rate limiting
- They should be automatically enabled with your Cloudflare account

---

## 📝 Summary

✅ **What You Did:**
1. Downloaded application
2. Pushed to GitHub
3. Connected GitHub → Cloudflare with API token
4. Created KV namespaces
5. Automatic deployment on every push!

✅ **What You Got:**
- Global API running on 300+ edge locations
- Automatic deployments
- 100% FREE hosting (under 100k requests/day)
- All 17+ features working with real data

---

## 🎉 Congratulations!

Your URL Inspector API is now live on Cloudflare Workers!

**Your API Base URL:**
```
https://url-inspector-api.YOUR-SUBDOMAIN.workers.dev
```

**Example Request:**
```bash
curl "https://url-inspector-api.YOUR-SUBDOMAIN.workers.dev/api/inspect?url=https://google.com"
```

Enjoy your globally distributed API! 🌍🚀
