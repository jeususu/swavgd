# 🚀 Cloudflare Workers Deployment Guide

## URL Inspector API - Cloudflare Workers Edition (Standalone Backend)

This guide will help you deploy your URL Inspector API backend to Cloudflare Workers for global edge deployment.

---

## ⚠️ IMPORTANT NOTES

### Simplified Workers Version
The `cloudflare-worker.js` is a **simplified standalone version** that works with Cloudflare Workers' constraints:

**What's Included:**
- ✅ Express.js with `httpServerHandler`
- ✅ All 4 API endpoints (status, metrics, inspect GET/POST)
- ✅ Rate limiting (in-memory - see notes below)
- ✅ CORS enabled
- ✅ Error handling
- ✅ Request validation

**What's Different from Full Version:**
- ⚠️ **Simplified URL inspection** - Basic HTTP checks instead of full 16+ feature analysis
- ⚠️ **In-memory rate limiting** - Works within single Worker instance only
- ⚠️ **No TypeScript dependencies** - Pure JavaScript for Workers compatibility
- ⚠️ **No database** - Stateless design

### For Full Feature Set
To deploy the **complete 16+ feature URL Inspector** to Workers, you'll need to:
1. **Bundle TypeScript** - Use esbuild or Wrangler to compile `server/` code
2. **Add KV Storage** - For persistent rate limiting across Workers
3. **Add external service calls** - DNS, WHOIS, SSL cert APIs
4. **Increase CPU limits** - Workers paid plan for intensive scans

See "Advanced Deployment" section below for full implementation.

---

## ✅ API Endpoints Available

| Endpoint | Method | Status | Description |
|----------|--------|--------|-------------|
| `/api/status` | GET | ✅ Working | Health check and API status |
| `/api/metrics` | GET | ✅ Working | System performance metrics |
| `/api/inspect?url=<url>` | GET | ✅ Working | Single URL basic inspection |
| `/api/inspect` | POST | ✅ Working | Batch URL basic processing |

---

## 📦 Prerequisites

1. **Node.js** (v18 or later)
2. **Cloudflare Account** (free tier works)
3. **Wrangler CLI** (Cloudflare Workers CLI tool)

---

## 🛠️ Step 1: Install Wrangler CLI

```bash
npm install -g wrangler

# Or use npx
npx wrangler --version
```

---

## 🔑 Step 2: Authenticate with Cloudflare

```bash
wrangler login
```

This will open a browser window to log in to your Cloudflare account.

---

## 📝 Step 3: Review Configuration

The `wrangler.toml` file contains your Workers configuration:

```toml
name = "url-inspector-api"
main = "cloudflare-worker.js"
compatibility_date = "2025-09-15"
compatibility_flags = ["nodejs_compat"]
```

**Key settings:**
- `nodejs_compat` - Enables Node.js compatibility including Express.js
- `compatibility_date` - Must be 2025-08-15 or later for Express support
- `main` - Entry point file for your Worker

---

## 🚀 Step 4: Deploy to Cloudflare Workers

### Quick Deploy

```bash
wrangler deploy
```

Your API will be available at:
```
https://url-inspector-api.<your-subdomain>.workers.dev
```

### Production Deployment

1. Update `wrangler.toml` with your custom domain:
```toml
[[routes]]
pattern = "api.yourdomain.com/*"
custom_domain = true
```

2. Deploy:
```bash
wrangler deploy --env production
```

---

## 🧪 Step 5: Test Your Deployed API

Replace `<YOUR_WORKER_URL>` with your actual Worker URL.

### Test Status Endpoint
```bash
curl https://<YOUR_WORKER_URL>/api/status
```

Expected response:
```json
{
  "success": true,
  "status": "healthy",
  "version": "1.0.0",
  "environment": "cloudflare-workers",
  "features": {
    "rate_limiting": true,
    "batch_processing": true,
    "security_scanning": true,
    "ssl_analysis": true,
    "performance_monitoring": true
  }
}
```

### Test URL Inspection
```bash
curl "https://<YOUR_WORKER_URL>/api/inspect?url=https://example.com"
```

### Test Batch Processing
```bash
curl -X POST https://<YOUR_WORKER_URL>/api/inspect \
  -H "Content-Type: application/json" \
  -d '{"urls": ["https://example.com", "https://google.com"]}'
```

---

## 📊 Features in Simplified Version

### Basic URL Inspection
- ✅ HTTP status code
- ✅ Final URL (after redirects)
- ✅ Response headers
- ✅ Latency measurement
- ✅ Cloudflare Ray ID

### Production Features
- ✅ Rate limiting (60 req/min per IP)
- ✅ CORS enabled
- ✅ Error handling
- ✅ Request validation
- ✅ Batch processing (up to 100 URLs)
- ✅ Request ID tracking

---

## 🔧 Upgrade to Full Features (Advanced)

To enable the complete 16+ feature set:

### 1. Bundle TypeScript Backend

Create `build.js`:
```javascript
import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['cloudflare-worker-full.ts'],
  bundle: true,
  outfile: 'dist/worker.js',
  format: 'esm',
  platform: 'node',
  target: 'esnext',
  external: ['cloudflare:*']
});
```

Update `wrangler.toml`:
```toml
main = "dist/worker.js"
```

### 2. Add KV Storage for Rate Limiting

```bash
wrangler kv:namespace create "RATE_LIMITS"
```

Update `wrangler.toml`:
```toml
[[kv_namespaces]]
binding = "RATE_LIMITS"
id = "your-kv-namespace-id"
```

Update worker code:
```javascript
// Use KV instead of Map
async function checkRateLimit(ip, env) {
  const key = `rate:${ip}`;
  const data = await env.RATE_LIMITS.get(key, { type: 'json' });
  // ... rate limit logic
  await env.RATE_LIMITS.put(key, JSON.stringify(limiter), {
    expirationTtl: 60
  });
}
```

### 3. Add External API Calls

For full SSL, DNS, WHOIS features, integrate external services:
```javascript
// DNS lookup example
const dnsResult = await fetch(`https://dns.google/resolve?name=${domain}&type=A`);

// WHOIS example  
const whoisData = await fetch(`https://api.whoisxmlapi.com/v1?apiKey=${env.WHOIS_KEY}&domain=${domain}`);
```

---

## 📈 Monitoring & Logs

### View Logs (Real-time)
```bash
wrangler tail
```

### View Analytics
Visit your Cloudflare Dashboard:
```
https://dash.cloudflare.com -> Workers & Pages -> url-inspector-api
```

---

## 🌍 Custom Domain Setup

1. **Add domain to Cloudflare** (if not already)

2. **Update wrangler.toml**:
```toml
[[routes]]
pattern = "api.yourdomain.com/*"
custom_domain = true
```

3. **Deploy**:
```bash
wrangler deploy
```

4. Your API will be available at: `https://api.yourdomain.com`

---

## ⚡ Performance Benefits

| Metric | Traditional Server | Cloudflare Workers |
|--------|-------------------|-------------------|
| Cold Start | 500ms - 2s | 0ms (instant) |
| Global Latency | 100-500ms | 10-50ms |
| Locations | 1-5 regions | 300+ edge locations |
| Scaling | Manual | Automatic |
| Cost (100k req/day) | $10-50/mo | $0 (free tier) |

---

## 💰 Pricing

**Free Tier:**
- 100,000 requests/day
- 10ms CPU time per request
- Perfect for testing and small projects

**Paid Plan ($5/month):**
- 10 million requests/month included
- $0.50 per additional million
- 50ms CPU time per request
- Higher rate limits

---

## 🔒 Security Features

✅ **Built-in:**
- DDoS protection (Cloudflare's global network)
- Rate limiting (per-IP)
- Request validation
- CORS security
- Cloudflare Ray ID tracking

⚠️ **Note:** In-memory rate limiting in simplified version doesn't persist across Worker instances. For production, use KV storage.

---

## 🐛 Troubleshooting

### Issue: "Cannot find module"
**Solution:** Make sure all imports in `cloudflare-worker.js` are available. The simplified version has no external dependencies except Express.

### Issue: Rate limiting not working correctly
**Solution:** The simplified version uses in-memory Map which doesn't persist. For production, implement KV-based rate limiting (see Advanced section).

### Issue: "CPU time limit exceeded"
**Solution:** Intensive URL scans may exceed free tier limits. Use paid plan or optimize scan logic.

### Issue: CORS errors
**Solution:** The Worker already includes CORS headers. Make sure you're not blocking them in your client.

---

## 📚 Additional Resources

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)
- [Express.js on Workers](https://blog.cloudflare.com/bringing-node-js-http-servers-to-cloudflare-workers/)
- [Workers KV Storage](https://developers.cloudflare.com/kv/)
- [Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/)

---

## 🎯 Quick Deploy Checklist

- [ ] Install Wrangler: `npm install -g wrangler`
- [ ] Login: `wrangler login`
- [ ] Review `wrangler.toml` configuration
- [ ] Deploy: `wrangler deploy`
- [ ] Test endpoints
- [ ] (Optional) Add custom domain
- [ ] (Optional) Upgrade to full features with KV storage
- [ ] Monitor with `wrangler tail`

---

## ✅ Verification Commands

After deployment, verify all endpoints work:

```bash
# Replace <YOUR_WORKER_URL> with your actual Worker URL

# Status
curl https://<YOUR_WORKER_URL>/api/status

# Metrics
curl https://<YOUR_WORKER_URL>/api/metrics

# Single URL
curl "https://<YOUR_WORKER_URL>/api/inspect?url=https://example.com"

# Batch URLs
curl -X POST https://<YOUR_WORKER_URL>/api/inspect \
  -H "Content-Type: application/json" \
  -d '{"urls": ["https://example.com", "https://google.com"]}'
```

All endpoints should return `"success": true` in the response.

---

## 🎉 Success!

Your URL Inspector API is now running on Cloudflare's global edge network with:
- 🌍 300+ locations worldwide
- ⚡ Sub-50ms latency
- 🔒 Enterprise-grade security
- 📈 Auto-scaling
- 💰 Free tier (100k req/day)

---

## 🚀 Next Steps

1. **Test your deployed API** with the verification commands above
2. **Add a custom domain** for production use
3. **Upgrade to full features** by implementing KV storage and external API calls
4. **Monitor usage** in your Cloudflare Dashboard
5. **Scale up** to paid plan when you exceed free tier limits

---

**Ready to deploy globally! 🌍**
