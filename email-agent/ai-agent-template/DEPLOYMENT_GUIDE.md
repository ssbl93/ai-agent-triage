# 🚀 Complete Deployment & Gmail Integration Guide

## Part 1: Cloudflare Deployment ⚡

### Prerequisites Checklist
- [ ] Google Generative AI API Key ([Get it here](https://aistudio.google.com/apikey))
- [ ] Cloudflare Account ([Sign up free](https://dash.cloudflare.com/sign-up))
- [ ] Google Cloud Console Account for Gmail API

---

## 📋 Step-by-Step Instructions

### Step 1: Setup Google AI API Key

1. Visit https://aistudio.google.com/apikey
2. Click "Create API Key"
3. Copy the generated key
4. Create `.dev.vars` file in project root:
   ```
   GOOGLE_GENERATIVE_AI_API_KEY=your-api-key-here
   ```

### Step 2: Login to Cloudflare

```bash
cd archive/v.1/ai-agent-template
npx wrangler login
```

This will:
- Open your browser
- Ask you to authorize Wrangler
- Save credentials locally

### Step 3: Deploy to Cloudflare Workers

```bash
npm run deploy
```

Expected output:
```
✨ Built successfully
🌍 Deployed to https://your-project.workers.dev
```

### Step 4: Set Production Secrets

```bash
# Upload your API key to Cloudflare
npx wrangler secret put GOOGLE_GENERATIVE_AI_API_KEY
# Paste your key when prompted
```

---

## Part 2: Gmail API Integration 📧

### Step 1: Setup Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project:
   - Click "Select a project" dropdown
   - Click "New Project"
   - Name it: "Email-Triage-Assistant"
   - Click "Create"

### Step 2: Enable Gmail API

1. In your project, go to "APIs & Services" > "Library"
2. Search for "Gmail API"
3. Click on it and click "Enable"

### Step 3: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Configure consent screen (if prompted):
   - Choose "External"
   - Fill in app name: "Email Triage Assistant"
   - Add your email
   - Save and continue through the steps
4. Create OAuth Client ID:
   - Application type: "Web application"
   - Name: "Email Triage Client"
   - Authorized redirect URIs: 
     - `http://localhost:5173/auth/callback`
     - `https://your-worker.workers.dev/auth/callback` (after deployment)
   - Click "Create"
5. **Save the Client ID and Client Secret**

### Step 4: Add Gmail Credentials

Add to your `.dev.vars` file:
```
GOOGLE_GENERATIVE_AI_API_KEY=your-ai-key
GOOGLE_GMAIL_CLIENT_ID=your-oauth-client-id
GOOGLE_GMAIL_CLIENT_SECRET=your-oauth-client-secret
GOOGLE_GMAIL_REDIRECT_URI=http://localhost:5173/auth/callback
```

### Step 5: Install Gmail SDK

```bash
npm install googleapis
```

### Step 6: Upload Gmail Secrets to Cloudflare

```bash
npx wrangler secret put GOOGLE_GMAIL_CLIENT_ID
npx wrangler secret put GOOGLE_GMAIL_CLIENT_SECRET
npx wrangler secret put GOOGLE_GMAIL_REDIRECT_URI
```

---

## 🔐 OAuth Flow Implementation

You'll need to implement an OAuth flow. Here's the basic structure:

### 1. Add OAuth Route to server.ts

```typescript
// Add this to your server.ts routing
if (url.pathname === '/auth/gmail') {
  // Redirect to Google OAuth
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${env.GOOGLE_GMAIL_CLIENT_ID}&` +
    `redirect_uri=${env.GOOGLE_GMAIL_REDIRECT_URI}&` +
    `response_type=code&` +
    `scope=https://www.googleapis.com/auth/gmail.readonly&` +
    `access_type=offline`;
  
  return Response.redirect(authUrl);
}

if (url.pathname === '/auth/callback') {
  // Handle OAuth callback
  const code = url.searchParams.get('code');
  // Exchange code for tokens (implement token exchange)
  // Store tokens in KV or session
  return new Response('Gmail connected!', { status: 200 });
}
```

### 2. Store Tokens Securely

Use Cloudflare KV to store user tokens:

1. Create KV namespace:
```bash
npx wrangler kv:namespace create "GMAIL_TOKENS"
```

2. Add to `wrangler.jsonc`:
```json
{
  "kv_namespaces": [
    {
      "binding": "GMAIL_TOKENS",
      "id": "your-kv-namespace-id"
    }
  ]
}
```

---

## 🧪 Testing Your Deployment

### Test Cloudflare Deployment

1. Visit your Worker URL: `https://your-project.workers.dev`
2. Try the demo commands
3. Check Cloudflare dashboard for logs

### Test Gmail Integration

1. Navigate to `/auth/gmail` to authorize
2. Complete OAuth flow
3. Try: "Process my Gmail inbox"
4. Verify real emails are fetched

---

## 🐛 Troubleshooting

### Issue: "API Key not configured"
**Solution**: Ensure you've run `wrangler secret put GOOGLE_GENERATIVE_AI_API_KEY`

### Issue: Gmail OAuth fails
**Solutions**:
- Check redirect URI matches exactly
- Verify Gmail API is enabled
- Check OAuth consent screen is configured

### Issue: "Unauthorized" errors
**Solution**: Re-authorize Gmail access at `/auth/gmail`

### Issue: Rate limits
**Solution**: Implement caching and respect Gmail API quotas

---

## 📊 Monitoring

### Cloudflare Dashboard
- View: https://dash.cloudflare.com/
- Check Workers analytics
- Monitor errors and performance

### Gmail API Quotas
- View: Google Cloud Console > APIs & Services > Quotas
- Free tier: 1 billion quota units/day
- Reading messages: 5 quota units each

---

## 🎯 Production Checklist

Before presenting:
- [ ] Cloudflare Worker deployed and accessible
- [ ] API keys configured as secrets
- [ ] Gmail OAuth working (or demo mode ready)
- [ ] Tested with sample emails
- [ ] Error handling verified
- [ ] Demo script prepared
- [ ] Backup plan if APIs fail (use demo mode)

---

## 🚨 Important Notes

1. **Demo Mode Fallback**: Keep mock data as fallback if Gmail API fails during demo
2. **OAuth Token Expiry**: Implement refresh token logic for production
3. **Rate Limiting**: Add rate limiting to avoid quota exhaustion
4. **Error Messages**: User-friendly error messages for auth failures
5. **Privacy**: Never log actual email content

---

## 📞 Quick Commands Reference

```bash
# Deploy
npm run deploy

# View logs
npx wrangler tail

# Set secret
npx wrangler secret put SECRET_NAME

# List secrets
npx wrangler secret list

# Test locally
npm start
```

---

**Ready to deploy? Follow steps in order, and you'll have a fully functional production system!** 🚀

