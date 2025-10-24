# Gmail API Integration Setup

Your Email Triage Assistant is currently running in **demo mode** with mock Gmail data. Here's how to connect it to real Gmail for production use.

## 🚀 Quick Demo (Current Setup)

Try these commands to see the demo in action:
- `"Process my Gmail inbox"` - Analyzes mock inbox data
- `"Fetch my recent Gmail emails"` - Shows sample emails with different priorities
- `"Summarize this email: [paste any email content here]"`

## 🔗 Real Gmail Integration (Production Setup)

### 1. Enable Gmail API in Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Gmail API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Gmail API" and enable it
4. Create credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth 2.0 Client ID"
   - Choose "Web application"
   - Add authorized redirect URIs (your app domain)

### 2. Install Gmail API Dependencies

```bash
npm install googleapis
```

### 3. Update Environment Variables

Add to your `.dev.vars` file:
```bash
GOOGLE_GMAIL_CLIENT_ID=your_oauth_client_id
GOOGLE_GMAIL_CLIENT_SECRET=your_oauth_client_secret
GOOGLE_GMAIL_REDIRECT_URI=your_redirect_uri
```

### 4. Replace Mock Implementation

In `src/tools.ts`, replace the `fetchGmailEmails` execute function:

```typescript
import { google } from 'googleapis';

const fetchGmailEmails = tool({
  // ... existing parameters
  execute: async ({ maxResults = 10, query, includeSpamTrash = false }, context) => {
    try {
      // Initialize OAuth2 client
      const oauth2Client = new google.auth.OAuth2(
        context.env.GOOGLE_GMAIL_CLIENT_ID,
        context.env.GOOGLE_GMAIL_CLIENT_SECRET,
        context.env.GOOGLE_GMAIL_REDIRECT_URI
      );

      // Set credentials (you'll need to implement OAuth flow)
      oauth2Client.setCredentials({
        access_token: context.env.GMAIL_ACCESS_TOKEN,
        refresh_token: context.env.GMAIL_REFRESH_TOKEN,
      });

      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

      // Fetch email list
      const listResponse = await gmail.users.messages.list({
        userId: 'me',
        maxResults,
        q: query,
        includeSpamTrash,
      });

      const messages = listResponse.data.messages || [];
      const emails = [];

      // Fetch full content for each email
      for (const message of messages) {
        const emailResponse = await gmail.users.messages.get({
          userId: 'me',
          id: message.id!,
          format: 'full',
        });

        const email = emailResponse.data;
        const headers = email.payload?.headers || [];
        
        // Extract key information
        const subject = headers.find(h => h.name === 'Subject')?.value || '';
        const sender = headers.find(h => h.name === 'From')?.value || '';
        const timestamp = new Date(parseInt(email.internalDate || '0')).toISOString();
        
        // Extract body (simplified - handle multipart messages in production)
        let body = '';
        if (email.payload?.body?.data) {
          body = Buffer.from(email.payload.body.data, 'base64').toString();
        } else if (email.payload?.parts) {
          // Handle multipart messages
          const textPart = email.payload.parts.find(part => 
            part.mimeType === 'text/plain' || part.mimeType === 'text/html'
          );
          if (textPart?.body?.data) {
            body = Buffer.from(textPart.body.data, 'base64').toString();
          }
        }

        emails.push({
          id: email.id,
          threadId: email.threadId,
          subject,
          sender,
          snippet: email.snippet || '',
          timestamp,
          labels: email.labelIds || [],
          isUnread: email.labelIds?.includes('UNREAD') || false,
          body: body.substring(0, 2000) // Limit body length
        });
      }

      return {
        emails,
        totalCount: emails.length,
        query: query || "inbox",
        note: "📧 Real Gmail data fetched successfully!"
      };

    } catch (error) {
      console.error('Gmail API Error:', error);
      return {
        error: "Failed to fetch Gmail data",
        details: error.message
      };
    }
  },
});
```

### 5. Implement OAuth Flow

You'll need to implement OAuth authentication to get user consent for Gmail access. This typically involves:

1. **Authorization URL**: Redirect users to Google's consent screen
2. **Token Exchange**: Exchange authorization code for access/refresh tokens  
3. **Token Storage**: Securely store tokens (use Cloudflare KV or D1)
4. **Token Refresh**: Refresh expired tokens automatically

### 6. Security Considerations

- **Scopes**: Request minimal Gmail scopes (`https://www.googleapis.com/auth/gmail.readonly`)
- **Token Storage**: Store tokens securely using Cloudflare KV with encryption
- **Rate Limiting**: Implement proper rate limiting for Gmail API calls
- **Error Handling**: Handle API quota limits and network errors gracefully

## 🎯 Demo Script for Hack Night

For your presentation, you can demonstrate both modes:

### Mock Mode (Current)
```
"Process my Gmail inbox"
```
Shows: Realistic email analysis with priorities, summaries, and recommendations

### Manual Email Analysis  
```
"Summarize this email: 
Subject: Q4 Budget Meeting
From: boss@company.com
Body: We need to review the Q4 budget numbers today. The board meeting was moved to 3PM and we need final projections ready. Please bring all departmental reports and be prepared to discuss cost optimization strategies."
```

## 🔧 Production Checklist

- [ ] Google Cloud project created
- [ ] Gmail API enabled
- [ ] OAuth credentials configured
- [ ] Dependencies installed (`googleapis`)
- [ ] Environment variables set
- [ ] OAuth flow implemented
- [ ] Token storage configured
- [ ] Error handling added
- [ ] Rate limiting implemented
- [ ] Security review completed

## 📚 Resources

- [Gmail API Documentation](https://developers.google.com/gmail/api)
- [Google OAuth 2.0 Guide](https://developers.google.com/identity/protocols/oauth2)
- [Cloudflare Workers Examples](https://developers.cloudflare.com/workers/examples/)
- [Gmail API Node.js Quickstart](https://developers.google.com/gmail/api/quickstart/nodejs)

---

**Note**: The current demo uses realistic mock data that demonstrates all the Email Triage Assistant capabilities without requiring Gmail API setup. This is perfect for hack night presentations!
