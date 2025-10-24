# 🔗 Connect Your AI Agent to Gmail MCP Server

Your Gmail MCP Server is deployed and ready! 

**URL**: https://gmail-mcp-server.ssbl93.workers.dev

## 🎯 How to Connect

### **Option 1: Connect Via Chat (Easiest!)**

1. Visit your AI Agent: https://ai-agent-template.ssbl93.workers.dev
2. In the chat, type:
   ```
   Add an MCP server named "gmail" with URL https://gmail-mcp-server.ssbl93.workers.dev
   ```
3. The agent will use the built-in `addMcpServer` tool to connect!

### **Option 2: Test MCP Server Directly**

Test that your MCP server is working:

```bash
curl https://gmail-mcp-server.ssbl93.workers.dev/sse \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream"
```

---

## 📧 Available MCP Tools

Your Gmail MCP Server provides these tools:

### 1. **fetch_gmail_emails**
Fetch recent emails from Gmail inbox

**Parameters**:
- `maxResults` (number): Max emails to fetch (default: 10, max: 50)
- `query` (string): Gmail search query (e.g., "is:unread")
- `includeSpamTrash` (boolean): Include spam/trash

**Example**:
```
Fetch my recent emails using the gmail MCP server
```

### 2. **summarize_email**
Create concise summary of an email

**Parameters**:
- `subject` (string): Email subject
- `sender` (string): Sender address
- `content` (string): Email body
- `timestamp` (string, optional): When received

**Example**:
```
Summarize this email using the gmail MCP server: [paste email]
```

### 3. **flag_email_priority**
Analyze and flag email priority

**Parameters**:
- `subject` (string): Email subject
- `sender` (string): Sender address  
- `content` (string): Email body
- `timestamp` (string, optional): When received

**Example**:
```
Check the priority of this email using the gmail MCP server: [paste email]
```

---

## 🎮 Demo Commands

Once connected, try these:

1. **List Available Tools**:
   ```
   List all tools from the gmail MCP server
   ```

2. **Fetch Emails**:
   ```
   Use the gmail MCP server to fetch my recent emails
   ```

3. **Process Inbox**:
   ```
   Fetch my emails from gmail and analyze their priorities
   ```

4. **Summarize Specific Email**:
   ```
   Summarize this email from the gmail server:
   Subject: Q4 Budget Meeting
   From: boss@company.com
   Content: We need to finalize the budget today...
   ```

---

## 🏆 **Why This Architecture is Perfect for Hack Night**

✅ **Uses mcp-lite** - Core requirement  
✅ **Deployed on Cloudflare Workers** - Both services  
✅ **Separation of Concerns** - Clean architecture  
✅ **Reusable** - Gmail MCP works with any MCP client  
✅ **Extensible** - Easy to add more tools  
✅ **Demo-Ready** - Shows understanding of MCP protocol  

---

## 📋 Current Status

| Component | Status | URL |
|-----------|--------|-----|
| Gmail MCP Server | ✅ Deployed | https://gmail-mcp-server.ssbl93.workers.dev |
| AI Agent | ✅ Deployed | https://ai-agent-template.ssbl93.workers.dev |
| Connection | 🔄 Ready to connect | Use chat command above |

---

## 🎯 Presentation Script

**Setup** (30 seconds):
> "I built an Email Triage Assistant using MCP architecture. The Gmail functionality is exposed as an MCP server, and my AI agent connects to it."

**Demo** (2 minutes):
1. Show both deployed URLs
2. Connect MCP server via chat
3. Fetch and analyze emails
4. Show priority flagging

**Technical Points** (30 seconds):
> "The MCP server handles all Gmail logic and exposes tools via the Model Context Protocol. The AI agent consumes these tools dynamically. Both run on Cloudflare Workers, demonstrating perfect separation of concerns."

---

Ready to demo! 🚀

