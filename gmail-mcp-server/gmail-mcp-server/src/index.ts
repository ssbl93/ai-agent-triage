/**
 * Gmail MCP Server
 * Provides email management tools via MCP protocol
 */
import { McpServer, StreamableHttpTransport } from 'mcp-lite';

// Environment interface for Cloudflare Workers
interface Env {
  GOOGLE_GMAIL_CLIENT_ID?: string;
  GOOGLE_GMAIL_CLIENT_SECRET?: string;
  GOOGLE_GMAIL_REDIRECT_URI?: string;
}

/**
 * Generate 1000 realistic demo emails with varied content
 */
function generateDemoEmails() {
  const emails = [];
  
  // Email templates
  const subjects = {
    urgent: [
      '[URGENT] Client Meeting Moved to Today',
      'CRITICAL: Production Server Down',
      'ASAP: Budget Approval Needed',
      'URGENT: Security Breach Detected',
      'IMMEDIATE ACTION: Contract Deadline Today',
      'CRITICAL DEADLINE: Project Submission Due',
      '[URGENT] Board Meeting Prep Required',
      'EMERGENCY: System Failure Alert',
    ],
    important: [
      'Q4 Financial Review Meeting',
      'Team Performance Review Schedule',
      'Important: Policy Update Required',
      'Weekly Team Sync Notes',
      'Project Milestone Update',
      'Department Budget Planning',
      'Quarterly Goals Discussion',
      'Important Client Feedback',
    ],
    regular: [
      'Meeting Notes from Today',
      'Project Update',
      'Question about the report',
      'Following up on our conversation',
      'Thoughts on the proposal',
      'Quick question',
      'Lunch plans?',
      'Team event planning',
      'Documentation update',
      'Code review feedback',
    ],
    spam: [
      'SPECIAL OFFER: 70% OFF Everything!',
      'You won a $1000 gift card!',
      'Amazing deal just for you',
      'Limited time promotion',
      'Free trial - Start now',
      'Exclusive discount inside',
      'Win a luxury vacation',
      'Make money from home',
    ],
  };

  const senders = {
    management: [
      'ceo@company.com',
      'manager@company.com',
      'director@company.com',
      'vp.operations@company.com',
      'sarah.manager@company.com',
      'john.director@company.com',
    ],
    colleagues: [
      'alice.smith@company.com',
      'bob.jones@company.com',
      'carol.williams@company.com',
      'david.brown@company.com',
      'emma.davis@company.com',
      'frank.miller@company.com',
      'grace.wilson@company.com',
      'henry.moore@company.com',
    ],
    external: [
      'client@bigcorp.com',
      'vendor@supplier.com',
      'partner@agency.com',
      'contact@external.org',
    ],
    spam: [
      'deals@promotions.com',
      'offers@marketing.net',
      'newsletter@techdeals.com',
      'noreply@sales.com',
      'promo@discount.com',
    ],
  };

  const bodies = {
    urgent: [
      'We have a critical situation that requires immediate attention. Please review and respond ASAP.',
      'The deadline has been moved up to today. We need your input immediately to proceed.',
      'Emergency meeting scheduled for this afternoon. Your presence is required.',
      'Critical issue detected. Please address this urgently to avoid major disruptions.',
    ],
    important: [
      'Please review the attached documents and provide your feedback by end of week.',
      'We need to discuss the upcoming project milestones. Can we schedule a meeting?',
      'Important update regarding our team objectives for the quarter.',
      'Following up on our previous discussion. Let me know your thoughts.',
    ],
    regular: [
      'Just wanted to touch base about the project. Let me know if you have any questions.',
      'Thanks for the information. I will review and get back to you.',
      'Attached are the notes from our meeting. Please let me know if I missed anything.',
      'Quick update on the status. Everything is progressing well.',
    ],
    spam: [
      'Click here for amazing deals! Limited time offer, don\'t miss out!',
      'Congratulations! You\'ve been selected for a special promotion.',
      'Free trial available now. Sign up today and get 50% off!',
      'Exclusive offer just for you. Act now before it expires!',
    ],
  };

  // Generate emails with distribution:
  // 5% critical/urgent, 15% important, 60% regular, 20% spam
  const distributions = [
    { type: 'urgent', count: 50 },
    { type: 'important', count: 150 },
    { type: 'regular', count: 600 },
    { type: 'spam', count: 200 },
  ];

  let emailId = 1;

  for (const dist of distributions) {
    for (let i = 0; i < dist.count; i++) {
      const type = dist.type as keyof typeof subjects;
      const subjectList = subjects[type];
      const subject = subjectList[Math.floor(Math.random() * subjectList.length)];
      
      let sender: string;
      let labels: string[];
      let isUnread: boolean;
      
      switch (type) {
        case 'urgent':
          sender = Math.random() > 0.5 
            ? senders.management[Math.floor(Math.random() * senders.management.length)]
            : senders.colleagues[Math.floor(Math.random() * senders.colleagues.length)];
          labels = ['INBOX', 'IMPORTANT'];
          isUnread = Math.random() > 0.2; // 80% unread
          break;
        case 'important':
          sender = Math.random() > 0.3
            ? senders.colleagues[Math.floor(Math.random() * senders.colleagues.length)]
            : senders.management[Math.floor(Math.random() * senders.management.length)];
          labels = Math.random() > 0.5 ? ['INBOX', 'IMPORTANT'] : ['INBOX'];
          isUnread = Math.random() > 0.5; // 50% unread
          break;
        case 'spam':
          sender = senders.spam[Math.floor(Math.random() * senders.spam.length)];
          labels = ['INBOX', 'PROMOTIONS'];
          isUnread = Math.random() > 0.3; // 70% unread
          break;
        default: // regular
          sender = Math.random() > 0.7
            ? senders.external[Math.floor(Math.random() * senders.external.length)]
            : senders.colleagues[Math.floor(Math.random() * senders.colleagues.length)];
          labels = ['INBOX'];
          isUnread = Math.random() > 0.6; // 40% unread
      }

      const bodyList = bodies[type];
      const body = bodyList[Math.floor(Math.random() * bodyList.length)];
      
      // Random timestamp within last 7 days
      const hoursAgo = Math.floor(Math.random() * 168); // 0-168 hours (7 days)
      const timestamp = new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();

      emails.push({
        id: `msg_${emailId.toString().padStart(4, '0')}`,
        threadId: `thread_${emailId.toString().padStart(4, '0')}`,
        subject,
        sender,
        snippet: body.substring(0, 100) + '...',
        timestamp,
        labels,
        isUnread,
        body,
      });

      emailId++;
    }
  }

  // Sort by timestamp (newest first)
  emails.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return emails;
}

// Create MCP server instance
const server = new McpServer({
  name: 'gmail-mcp-server',
  version: '1.0.0',
});

// Tool: Fetch Gmail emails
server.tool('fetch_gmail_emails', {
  description: 'Fetch recent emails from Gmail inbox',
  inputSchema: {
    type: 'object',
    properties: {
      maxResults: {
        type: 'number',
        description: 'Maximum number of emails to fetch (default: 10, max: 50)',
      },
      query: {
        type: 'string',
        description: 'Gmail search query (e.g., "is:unread", "from:example@email.com")',
      },
      includeSpamTrash: {
        type: 'boolean',
        description: 'Include emails from spam and trash folders',
      },
    },
  },
  handler: (args: any) => {
    const { maxResults = 10, query = '', includeSpamTrash = false } = args;
    
    // Generate 1000 realistic demo emails
    const allEmails = generateDemoEmails();

    // Apply filters
    let filteredEmails = allEmails;
    
    if (query) {
      const queryLower = query.toLowerCase();
      if (queryLower.includes('is:unread')) {
        filteredEmails = filteredEmails.filter(email => email.isUnread);
      }
      if (queryLower.includes('important')) {
        filteredEmails = filteredEmails.filter(email => 
          email.labels.includes('IMPORTANT')
        );
      }
      if (queryLower.includes('from:')) {
        const fromMatch = queryLower.match(/from:(\S+)/);
        if (fromMatch) {
          const fromEmail = fromMatch[1];
          filteredEmails = filteredEmails.filter(email => 
            email.sender.toLowerCase().includes(fromEmail)
          );
        }
      }
    }

    // Limit results
    const results = filteredEmails.slice(0, Math.min(maxResults, 50));
    
    // Calculate summary statistics
    const summary = {
      total: allEmails.length,
      unread: allEmails.filter(e => e.isUnread).length,
      important: allEmails.filter(e => e.labels.includes('IMPORTANT')).length,
      promotions: allEmails.filter(e => e.labels.includes('PROMOTIONS')).length,
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            emails: results,
            totalCount: results.length,
            totalInInbox: allEmails.length,
            summary,
            query: query || 'inbox',
            note: `📧 Showing ${results.length} of ${allEmails.length} emails from Gmail (Demo mode - MCP Server)`,
          }, null, 2),
        },
      ],
    };
  },
});

// Tool: Summarize email
server.tool('summarize_email', {
  description: 'Create a concise summary of an email with key points and action items',
  inputSchema: {
    type: 'object',
    properties: {
      subject: { type: 'string', description: 'Email subject line' },
      sender: { type: 'string', description: 'Email sender address' },
      content: { type: 'string', description: 'Email body content' },
      timestamp: { type: 'string', description: 'When the email was received' },
    },
    required: ['subject', 'sender', 'content'],
  },
  handler: (args: any) => {
    const { subject, sender, content, timestamp } = args;
    
    const wordCount = content.split(/\s+/).length;
    const actionKeywords = ['please', 'need', 'request', 'can you', 'could you', 'deadline', 'by', 'schedule', 'meeting', 'call', 'respond', 'reply', 'send', 'review'];
    const hasActionItems = actionKeywords.some(keyword => content.toLowerCase().includes(keyword));
    
    const datePattern = /\b(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{1,2}-\d{1,2}-\d{2,4}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|next week|this week)\b/gi;
    const mentionedDates = content.match(datePattern) || [];
    
    let summary = '';
    if (wordCount < 50) {
      summary = `Short message: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`;
    } else if (wordCount < 200) {
      summary = `Medium-length email about ${subject.toLowerCase()}. Key points extracted from content.`;
    } else {
      summary = `Long email (${wordCount} words) regarding ${subject.toLowerCase()}. Detailed communication requiring review.`;
    }
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            summary,
            wordCount,
            hasActionItems,
            mentionedDates: mentionedDates.slice(0, 3),
            estimatedReadTime: Math.ceil(wordCount / 200),
            keyInfo: {
              sender: sender.split('@')[0],
              domain: sender.split('@')[1],
              subject,
              timestamp: timestamp || new Date().toISOString(),
            },
          }, null, 2),
        },
      ],
    };
  },
});

// Tool: Flag email priority
server.tool('flag_email_priority', {
  description: 'Analyze and flag email priority based on content, sender, and urgency indicators',
  inputSchema: {
    type: 'object',
    properties: {
      subject: { type: 'string', description: 'Email subject line' },
      sender: { type: 'string', description: 'Email sender address' },
      content: { type: 'string', description: 'Email body content' },
      timestamp: { type: 'string', description: 'When the email was received' },
    },
    required: ['subject', 'sender', 'content'],
  },
  handler: (args: any) => {
    const { subject, sender, content, timestamp } = args;
    
    const urgentKeywords = ['urgent', 'asap', 'immediate', 'deadline', 'important', 'critical', 'emergency', 'rush'];
    const timeKeywords = ['today', 'tomorrow', 'asap', 'immediately', 'by end of day', 'eod'];
    const bossKeywords = ['boss', 'manager', 'director', 'ceo', 'cto', 'vp'];
    
    const allText = (subject + ' ' + content).toLowerCase();
    
    let priority = 'LOW';
    let score = 0;
    const reasons: string[] = [];
    
    const foundUrgentWords = urgentKeywords.filter(keyword => allText.includes(keyword));
    if (foundUrgentWords.length > 0) {
      score += foundUrgentWords.length * 3;
      reasons.push(`Contains urgent keywords: ${foundUrgentWords.join(', ')}`);
    }
    
    const foundTimeWords = timeKeywords.filter(keyword => allText.includes(keyword));
    if (foundTimeWords.length > 0) {
      score += foundTimeWords.length * 2;
      reasons.push(`Time-sensitive language: ${foundTimeWords.join(', ')}`);
    }
    
    const domain = sender.split('@')[1]?.toLowerCase() || '';
    if (domain.includes('company.com') || domain.includes('yourcompany.com')) {
      score += 2;
      reasons.push('Internal company sender');
    }
    
    const senderLower = sender.toLowerCase();
    if (bossKeywords.some(keyword => senderLower.includes(keyword))) {
      score += 3;
      reasons.push('From management/leadership');
    }
    
    if (allText.includes('!!') || allText.includes('??')) {
      score += 1;
      reasons.push('Multiple urgency punctuation');
    }
    
    if (subject.toLowerCase().includes('[urgent]') || subject.toLowerCase().includes('urgent:')) {
      score += 4;
      reasons.push('Marked urgent in subject');
    }
    
    if (score >= 8) {
      priority = 'CRITICAL';
    } else if (score >= 5) {
      priority = 'HIGH';
    } else if (score >= 2) {
      priority = 'MEDIUM';
    }
    
    const flag = priority !== 'LOW';
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            priority,
            score,
            flagged: flag,
            reasons,
            recommendation: priority === 'CRITICAL' ? '🚨 Handle immediately' :
                           priority === 'HIGH' ? '🔴 High priority - respond within 2 hours' :
                           priority === 'MEDIUM' ? '🟡 Medium priority - respond today' :
                           '🟢 Low priority - respond when convenient',
            sender,
            subject,
            analysisTime: new Date().toISOString(),
          }, null, 2),
        },
      ],
    };
  },
});

// Create HTTP transport for handling requests
const transport = new StreamableHttpTransport();
const httpHandler = transport.bind(server);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return httpHandler(request);
  },
};
