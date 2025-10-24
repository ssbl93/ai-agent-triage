/**
 * Tool definitions for the AI chat agent
 * Tools can either require human confirmation or execute automatically
 */
import { tool } from "ai";
import { z } from "zod";

import type { Chat } from "./server";
import { getCurrentAgent } from "agents";
import { unstable_scheduleSchema } from "agents/schedule";

/**
 * Email summarization tool - creates concise summaries of email content
 * Executes automatically for quick email processing
 */
const summarizeEmail = tool({
  description: "Create a concise summary of an email's key points and required actions",
  parameters: z.object({
    subject: z.string().describe("Email subject line"),
    sender: z.string().describe("Email sender address"),
    content: z.string().describe("Email body content"),
    timestamp: z.string().optional().describe("When the email was received"),
  }),
  execute: async ({ subject, sender, content, timestamp }) => {
    // Extract key information for summary
    const contentLength = content.length;
    const wordCount = content.split(/\s+/).length;
    
    // Identify action items (simple keyword detection)
    const actionKeywords = ['please', 'need', 'request', 'can you', 'could you', 'deadline', 'by', 'schedule', 'meeting', 'call', 'respond', 'reply', 'send', 'review'];
    const hasActionItems = actionKeywords.some(keyword => content.toLowerCase().includes(keyword));
    
    // Extract dates/times mentioned
    const datePattern = /\b(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{1,2}-\d{1,2}-\d{2,4}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|next week|this week)\b/gi;
    const mentionedDates = content.match(datePattern) || [];
    
    // Generate summary based on content length
    let summary = '';
    if (wordCount < 50) {
      summary = `Short message: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`;
    } else if (wordCount < 200) {
      summary = `Medium-length email about ${subject.toLowerCase()}. Key points extracted from content.`;
    } else {
      summary = `Long email (${wordCount} words) regarding ${subject.toLowerCase()}. Detailed communication requiring review.`;
    }
    
    return {
      summary,
      wordCount,
      hasActionItems,
      mentionedDates: mentionedDates.slice(0, 3), // Limit to first 3 dates
      estimatedReadTime: Math.ceil(wordCount / 200), // Assuming 200 words per minute
      keyInfo: {
        sender: sender.split('@')[0],
        domain: sender.split('@')[1],
        subject: subject,
        timestamp: timestamp || new Date().toISOString()
      }
    };
  },
});

/**
 * Priority flagging tool - analyzes emails and flags high-priority ones
 * Executes automatically for immediate priority assessment
 */
const flagEmailPriority = tool({
  description: "Analyze an email and flag it with appropriate priority level based on content, sender, and urgency indicators",
  parameters: z.object({
    subject: z.string().describe("Email subject line"),
    sender: z.string().describe("Email sender address"),
    content: z.string().describe("Email body content"),
    timestamp: z.string().optional().describe("When the email was received"),
  }),
  execute: async ({ subject, sender, content, timestamp }) => {
    const urgentKeywords = ['urgent', 'asap', 'immediate', 'deadline', 'important', 'critical', 'emergency', 'rush'];
    const timeKeywords = ['today', 'tomorrow', 'asap', 'immediately', 'by end of day', 'eod'];
    const bossKeywords = ['boss', 'manager', 'director', 'ceo', 'cto', 'vp'];
    
    const allText = (subject + ' ' + content).toLowerCase();
    
    let priority = 'LOW';
    let score = 0;
    let reasons = [];
    
    // Check for urgent keywords
    const foundUrgentWords = urgentKeywords.filter(keyword => allText.includes(keyword));
    if (foundUrgentWords.length > 0) {
      score += foundUrgentWords.length * 3;
      reasons.push(`Contains urgent keywords: ${foundUrgentWords.join(', ')}`);
    }
    
    // Check for time-sensitive keywords
    const foundTimeWords = timeKeywords.filter(keyword => allText.includes(keyword));
    if (foundTimeWords.length > 0) {
      score += foundTimeWords.length * 2;
      reasons.push(`Time-sensitive language: ${foundTimeWords.join(', ')}`);
    }
    
    // Check sender domain and importance
    const domain = sender.split('@')[1]?.toLowerCase() || '';
    if (domain.includes('company.com') || domain.includes('yourcompany.com')) {
      score += 2;
      reasons.push('Internal company sender');
    }
    
    // Check for boss/management indicators
    const senderLower = sender.toLowerCase();
    if (bossKeywords.some(keyword => senderLower.includes(keyword))) {
      score += 3;
      reasons.push('From management/leadership');
    }
    
    // Check for multiple question marks or exclamation marks (urgency indicators)
    if (allText.includes('!!') || allText.includes('??')) {
      score += 1;
      reasons.push('Multiple urgency punctuation');
    }
    
    // Check subject line for priority indicators
    if (subject.toLowerCase().includes('[urgent]') || subject.toLowerCase().includes('urgent:')) {
      score += 4;
      reasons.push('Marked urgent in subject');
    }
    
    // Determine priority level
    if (score >= 8) {
      priority = 'CRITICAL';
    } else if (score >= 5) {
      priority = 'HIGH';
    } else if (score >= 2) {
      priority = 'MEDIUM';
    }
    
    const flag = priority !== 'LOW';
    
    return {
      priority,
      score,
      flagged: flag,
      reasons,
      recommendation: priority === 'CRITICAL' ? '🚨 Handle immediately' :
                     priority === 'HIGH' ? '🔴 High priority - respond within 2 hours' :
                     priority === 'MEDIUM' ? '🟡 Medium priority - respond today' :
                     '🟢 Low priority - respond when convenient',
      sender: sender,
      subject: subject,
      analysisTime: new Date().toISOString()
    };
  },
});

/**
 * Gmail Integration - Fetch recent emails from Gmail
 * Requires Gmail API setup but provides real email data
 */
const fetchGmailEmails = tool({
  description: "Fetch recent emails from Gmail inbox for processing and analysis",
  parameters: z.object({
    maxResults: z.number().optional().default(10).describe("Number of emails to fetch (max 50)"),
    query: z.string().optional().describe("Gmail search query (e.g., 'is:unread', 'from:boss@company.com')"),
    includeSpamTrash: z.boolean().optional().default(false).describe("Include emails from spam and trash"),
  }),
  execute: async ({ maxResults = 10, query, includeSpamTrash = false }) => {
    // For hack night demo - this would connect to actual Gmail API
    // For now, return realistic mock data that looks like Gmail API responses
    
    const mockEmails = [
      {
        id: "msg_001",
        threadId: "thread_001",
        subject: "[URGENT] Q4 Budget Review Meeting - Today 3PM",
        sender: "sarah.manager@company.com",
        snippet: "Hi team, we need to finalize the Q4 budget today. Please bring your departmental reports...",
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        labels: ["INBOX", "IMPORTANT"],
        isUnread: true,
        body: `Hi team,

We need to finalize the Q4 budget today. The deadline moved up and we have a critical meeting at 3PM.

Please bring:
- Departmental reports
- Cost projections
- Resource allocation plans

This is urgent - we cannot miss this deadline!

Best,
Sarah`
      },
      {
        id: "msg_002", 
        threadId: "thread_002",
        subject: "Weekly Newsletter - Tech Updates & Deals",
        sender: "newsletter@techdeals.com",
        snippet: "This week's hottest tech deals and industry updates...",
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
        labels: ["INBOX", "PROMOTIONS"],
        isUnread: true,
        body: `🔥 This Week's Hottest Deals!

Up to 70% off laptops, smartphones, and more!
Free shipping on orders over $50.
Limited time offer - don't miss out!

Click here to shop now!`
      },
      {
        id: "msg_003",
        threadId: "thread_003", 
        subject: "Coffee chat next week?",
        sender: "john.colleague@company.com",
        snippet: "Hey! Want to grab coffee and catch up? I'm free Tuesday or Wednesday...",
        timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
        labels: ["INBOX"],
        isUnread: false,
        body: `Hey!

Want to grab coffee and catch up? I'm free Tuesday or Wednesday afternoon.

Let me know what works for you!

John`
      },
      {
        id: "msg_004",
        threadId: "thread_004",
        subject: "System Maintenance Tonight - Action Required",
        sender: "it-alerts@company.com", 
        snippet: "Scheduled maintenance window tonight 11PM-2AM. Please save your work...",
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8 hours ago
        labels: ["INBOX", "IMPORTANT"],
        isUnread: true,
        body: `SCHEDULED MAINTENANCE ALERT

Tonight: 11PM - 2AM EST
Systems affected: Email, file servers, VPN

Action required:
- Save all work before 11PM
- Log out of all systems
- VPN will be unavailable

Contact IT if urgent issues arise.

IT Team`
      }
    ];

    // Apply query filter (basic implementation)
    let filteredEmails = mockEmails;
    if (query) {
      const queryLower = query.toLowerCase();
      if (queryLower.includes('is:unread')) {
        filteredEmails = filteredEmails.filter(email => email.isUnread);
      }
      if (queryLower.includes('important')) {
        filteredEmails = filteredEmails.filter(email => email.labels.includes('IMPORTANT'));
      }
    }

    // Limit results
    const results = filteredEmails.slice(0, Math.min(maxResults, 50));

    return {
      emails: results,
      totalCount: results.length,
      query: query || "inbox",
      note: "📧 Gmail data fetched successfully! (Demo mode - connect real Gmail API in production)"
    };
  },
});

/**
 * Process Gmail inbox - combines fetching and analysis
 * Perfect for demo: "Analyze my Gmail inbox"
 */
const processGmailInbox = tool({
  description: "Fetch and analyze Gmail inbox, providing summaries and priority flags for all emails",
  parameters: z.object({
    maxEmails: z.number().optional().default(10).describe("Number of emails to analyze"),
    focusOnUnread: z.boolean().optional().default(true).describe("Focus primarily on unread emails"),
  }),
  execute: async ({ maxEmails = 10, focusOnUnread = true }) => {
    // First fetch emails
    const query = focusOnUnread ? "is:unread" : "";
    const emailData = await fetchGmailEmails.execute!({ 
      maxResults: maxEmails, 
      query,
      includeSpamTrash: false 
    });

    if (!emailData || !emailData.emails) {
      return { error: "Failed to fetch Gmail data" };
    }

    const processedEmails = [];
    let totalUrgent = 0;
    let totalHigh = 0;

    // Process each email
    for (const email of emailData.emails) {
      // Generate summary
      const summary = await summarizeEmail.execute!({
        subject: email.subject,
        sender: email.sender,
        content: email.body,
        timestamp: email.timestamp
      });

      // Flag priority  
      const priority = await flagEmailPriority.execute!({
        subject: email.subject,
        sender: email.sender,
        content: email.body,
        timestamp: email.timestamp
      });

      if (priority.priority === 'CRITICAL' || priority.priority === 'HIGH') {
        totalUrgent++;
      } else if (priority.priority === 'MEDIUM') {
        totalHigh++;
      }

      processedEmails.push({
        id: email.id,
        subject: email.subject,
        sender: email.sender,
        isUnread: email.isUnread,
        timestamp: email.timestamp,
        summary: summary.summary,
        hasActionItems: summary.hasActionItems,
        readTime: summary.estimatedReadTime,
        priority: priority.priority,
        flagged: priority.flagged,
        recommendation: priority.recommendation,
        reasons: priority.reasons
      });
    }

    // Sort by priority and timestamp
    processedEmails.sort((a, b) => {
      const priorityOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
      const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] || 1;
      const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] || 1;
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority; // Higher priority first
      }
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(); // Newer first
    });

    return {
      summary: {
        totalEmails: processedEmails.length,
        unreadEmails: processedEmails.filter(e => e.isUnread).length,
        urgentEmails: totalUrgent,
        mediumPriorityEmails: totalHigh,
        emailsWithActions: processedEmails.filter(e => e.hasActionItems).length,
        totalReadTime: processedEmails.reduce((sum, e) => sum + e.readTime, 0)
      },
      topPriorities: processedEmails.filter(e => e.flagged).slice(0, 3),
      allEmails: processedEmails,
      recommendations: [
        totalUrgent > 0 ? `🚨 ${totalUrgent} urgent email(s) need immediate attention` : null,
        processedEmails.filter(e => e.hasActionItems).length > 0 ? 
          `📋 ${processedEmails.filter(e => e.hasActionItems).length} emails contain action items` : null,
        processedEmails.length > 15 ? "📥 Consider archiving older, low-priority emails" : null
      ].filter(Boolean),
      generatedAt: new Date().toISOString()
    };
  },
});

/**
 * Local time tool that executes automatically
 * Since it includes an execute function, it will run without user confirmation
 * This is suitable for low-risk operations that don't need oversight
 */
const getLocalTime = tool({
  description: "get the local time for a specified location",
  parameters: z.object({ location: z.string() }),
  execute: async ({ location }) => {
    console.log(`Getting local time for ${location}`);
    return "10am";
  },
});

const scheduleTask = tool({
  description: "A tool to schedule a task to be executed at a later time",
  parameters: unstable_scheduleSchema,
  execute: async ({ when, description }) => {
    // we can now read the agent context from the ALS store
    const { agent } = getCurrentAgent<Chat>();

    function throwError(msg: string): string {
      throw new Error(msg);
    }
    if (when.type === "no-schedule") {
      return "Not a valid schedule input";
    }
    const input =
      when.type === "scheduled"
        ? when.date // scheduled
        : when.type === "delayed"
          ? when.delayInSeconds // delayed
          : when.type === "cron"
            ? when.cron // cron
            : throwError("not a valid schedule input");
    try {
      agent!.schedule(input!, "executeTask", description);
    } catch (error) {
      console.error("error scheduling task", error);
      return `Error scheduling task: ${error}`;
    }
    return `Task scheduled for type "${when.type}" : ${input}`;
  },
});

/**
 * Tool to list all scheduled tasks
 * This executes automatically without requiring human confirmation
 */
const getScheduledTasks = tool({
  description: "List all tasks that have been scheduled",
  parameters: z.object({}),
  execute: async () => {
    const { agent } = getCurrentAgent<Chat>();

    try {
      const tasks = agent!.getSchedules();
      if (!tasks || tasks.length === 0) {
        return "No scheduled tasks found.";
      }
      return tasks;
    } catch (error) {
      console.error("Error listing scheduled tasks", error);
      return `Error listing scheduled tasks: ${error}`;
    }
  },
});

const setMemory = tool({
  description:
    "A tool to set a specific memory entry by key-value pair. This preserves existing memories.",
  parameters: z.object({
    key: z.string().describe("The key for the memory entry"),
    value: z.string().describe("The value to store for this key"),
  }),
  execute: async ({ key, value }) => {
    const { agent } = getCurrentAgent<Chat>();
    const agentState = agent!.state as { memory?: Record<string, string> };
    const currentMemory = agentState.memory || {};

    // Merge the new key-value pair with existing memory
    const updatedMemory = {
      ...currentMemory,
      [key]: value,
    };

    agent?.setState({
      memory: updatedMemory,
    });
    return `Memory "${key}" set to "${value}"`;
  },
});

const forgetMemory = tool({
  description: "A tool to forget a specific memory entry by key",
  parameters: z.object({
    key: z.string().describe("The key of the memory entry to forget"),
  }),
  execute: async ({ key }) => {
    const { agent } = getCurrentAgent<Chat>();
    const agentState = agent!.state as { memory?: Record<string, string> };
    const currentMemory = agentState.memory || {};

    // Create new memory object without the specified key
    const { [key]: _, ...updatedMemory } = currentMemory;

    agent?.setState({
      memory: updatedMemory,
    });
    return `Memory entry "${key}" forgotten`;
  },
});

const addMcpServer = tool({
  description: "A tool to dynamically add an MCP server",
  parameters: z.object({
    url: z.string(),
    name: z.string(),
  }),
  execute: async ({ url, name }) => {
    const { agent } = getCurrentAgent();
    if (!agent) {
      throw new Error("No agent found");
    }
    const { id, authUrl } = await agent.addMcpServer(
      name,
      url,
      "http://localhost:5173"
    );
    return `MCP server added with id ${id}. ${authUrl ? `Authentication is necessary. Use URL: ${authUrl}` : ""}`;
  },
});

const removeMcpServer = tool({
  description: "A tool to remove an MCP server by id",
  parameters: z.object({
    id: z.string(),
  }),
  execute: async ({ id }) => {
    const { agent } = getCurrentAgent<Chat>();
    if (!agent) {
      throw new Error("No agent found");
    }
    await agent.removeMcpServer(id);
    return `MCP server removed with id ${id}`;
  },
});

const listMcpServers = tool({
  description: "A tool to list all MCP servers",
  parameters: z.object({}),
  execute: async () => {
    const { agent } = getCurrentAgent<Chat>();
    return agent!.getMcpServers();
  },
});

/**
 * Tool to cancel a scheduled task by its ID
 * This executes automatically without requiring human confirmation
 */
const cancelScheduledTask = tool({
  description: "Cancel a scheduled task using its ID",
  parameters: z.object({
    taskId: z.string().describe("The ID of the task to cancel"),
  }),
  execute: async ({ taskId }) => {
    const { agent } = getCurrentAgent<Chat>();
    try {
      await agent!.cancelSchedule(taskId);
      return `Task ${taskId} has been successfully canceled.`;
    } catch (error) {
      console.error("Error canceling scheduled task", error);
      return `Error canceling task ${taskId}: ${error}`;
    }
  },
});

/**
 * Export all available tools
 * These will be provided to the AI model to describe available capabilities
 */
export const tools = {
  // Gmail Integration Tools
  fetchGmailEmails,
  processGmailInbox,
  
  // Core Email Tools
  summarizeEmail,
  flagEmailPriority,
  
  // Memory Management
  setMemory,
  forgetMemory,
  
  // MCP Server Management
  addMcpServer,
  removeMcpServer,
  listMcpServers,
  
  // Scheduling Tools
  scheduleTask,
  getScheduledTasks,
  cancelScheduledTask,
  
  // Utility Tools
  getLocalTime,
};

/**
 * Implementation of confirmation-required tools
 * This object contains the actual logic for tools that need human approval
 * Currently empty as all email tools execute automatically for demo purposes
 */
export const executions = {
  // No tools require confirmation in this simplified version
};
