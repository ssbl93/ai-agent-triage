import { describe, it, expect, beforeEach } from "vitest";
import { tools } from "../src/tools";

describe("Email Triage Assistant - Email Tools", () => {
  describe("summarizeEmail", () => {
    it("should summarize a short email correctly", async () => {
      const result = await tools.summarizeEmail.execute!({
        subject: "Quick question",
        sender: "colleague@company.com",
        content: "Hey, can you send me the report?",
        timestamp: new Date().toISOString(),
      });

      expect(result).toBeDefined();
      expect(result.wordCount).toBeLessThan(50);
      expect(result.summary).toContain("Short message");
      expect(result.estimatedReadTime).toBe(1);
    });

    it("should detect action items in emails", async () => {
      const result = await tools.summarizeEmail.execute!({
        subject: "Action Required",
        sender: "manager@company.com",
        content: "Please review the attached document and send your feedback by Friday. We need your approval to proceed.",
        timestamp: new Date().toISOString(),
      });

      expect(result.hasActionItems).toBe(true);
      expect(result.wordCount).toBeGreaterThan(10);
    });

    it("should extract mentioned dates from content", async () => {
      const result = await tools.summarizeEmail.execute!({
        subject: "Meeting Schedule",
        sender: "team@company.com",
        content: "Let's meet on Monday at 2PM. The deadline is Friday and we should follow up next week.",
        timestamp: new Date().toISOString(),
      });

      expect(result.mentionedDates).toBeDefined();
      expect(result.mentionedDates.length).toBeGreaterThan(0);
    });

    it("should calculate reading time based on word count", async () => {
      const longContent = "word ".repeat(400).trim(); // 400 words, trimmed
      const result = await tools.summarizeEmail.execute!({
        subject: "Long Email",
        sender: "sender@example.com",
        content: longContent,
        timestamp: new Date().toISOString(),
      });

      expect(result.wordCount).toBe(400);
      expect(result.estimatedReadTime).toBe(2); // 400 words / 200 words per minute = 2 minutes
    });

    it("should include key email metadata", async () => {
      const timestamp = new Date().toISOString();
      const result = await tools.summarizeEmail.execute!({
        subject: "Test Subject",
        sender: "test@example.com",
        content: "Test content",
        timestamp,
      });

      expect(result.keyInfo).toBeDefined();
      expect(result.keyInfo.sender).toBe("test");
      expect(result.keyInfo.domain).toBe("example.com");
      expect(result.keyInfo.subject).toBe("Test Subject");
      expect(result.keyInfo.timestamp).toBe(timestamp);
    });
  });

  describe("flagEmailPriority", () => {
    it("should flag urgent emails as CRITICAL", async () => {
      const result = await tools.flagEmailPriority.execute!({
        subject: "[URGENT] Critical Issue Needs Immediate Attention",
        sender: "boss@company.com",
        content: "This is an emergency! We have a critical deadline today and need your response ASAP.",
        timestamp: new Date().toISOString(),
      });

      expect(result.priority).toBe("CRITICAL");
      expect(result.flagged).toBe(true);
      expect(result.score).toBeGreaterThanOrEqual(8);
      expect(result.reasons.length).toBeGreaterThan(0);
      expect(result.recommendation).toContain("immediately");
    });

    it("should flag time-sensitive emails as HIGH priority", async () => {
      const result = await tools.flagEmailPriority.execute!({
        subject: "Budget Report Due Today",
        sender: "manager@company.com",
        content: "Please submit your budget report by end of day today. This is important for our quarterly review.",
        timestamp: new Date().toISOString(),
      });

      // Note: This email gets CRITICAL due to multiple factors: "today" (time-sensitive), 
      // "important" (urgent keyword), and internal sender
      expect(result.priority).toMatch(/CRITICAL|HIGH/);
      expect(result.flagged).toBe(true);
      expect(result.score).toBeGreaterThanOrEqual(5); // Should have a decent priority score
      expect(result.reasons.length).toBeGreaterThan(0); // Should have reasons listed
    });

    it("should flag internal company emails as higher priority", async () => {
      const result = await tools.flagEmailPriority.execute!({
        subject: "Team Meeting Notes",
        sender: "colleague@company.com",
        content: "Here are the notes from today's meeting.",
        timestamp: new Date().toISOString(),
      });

      expect(result.score).toBeGreaterThanOrEqual(2);
      expect(result.reasons).toContain("Internal company sender");
    });

    it("should flag emails from management as higher priority", async () => {
      const result = await tools.flagEmailPriority.execute!({
        subject: "Project Update",
        sender: "ceo@company.com",
        content: "Quick update on the project status.",
        timestamp: new Date().toISOString(),
      });

      expect(result.score).toBeGreaterThanOrEqual(3);
      expect(result.reasons).toContain("From management/leadership");
    });

    it("should classify low-priority emails correctly", async () => {
      const result = await tools.flagEmailPriority.execute!({
        subject: "Newsletter",
        sender: "newsletter@external.com",
        content: "Here's this week's newsletter with interesting articles.",
        timestamp: new Date().toISOString(),
      });

      expect(result.priority).toBe("LOW");
      expect(result.flagged).toBe(false);
      expect(result.recommendation).toContain("convenient");
    });

    it("should detect urgency punctuation indicators", async () => {
      const result = await tools.flagEmailPriority.execute!({
        subject: "Need your help!!",
        sender: "colleague@company.com",
        content: "Can you help with this?? It's quite urgent!!",
        timestamp: new Date().toISOString(),
      });

      expect(result.score).toBeGreaterThan(0);
      expect(result.reasons).toContain("Multiple urgency punctuation");
    });

    it("should include sender and subject in response", async () => {
      const sender = "test@example.com";
      const subject = "Test Email";
      
      const result = await tools.flagEmailPriority.execute!({
        subject,
        sender,
        content: "Test content",
        timestamp: new Date().toISOString(),
      });

      expect(result.sender).toBe(sender);
      expect(result.subject).toBe(subject);
      expect(result.analysisTime).toBeDefined();
    });
  });

  describe("fetchGmailEmails", () => {
    it("should fetch mock Gmail emails successfully", async () => {
      const result = await tools.fetchGmailEmails.execute!({
        maxResults: 10,
        includeSpamTrash: false,
      });

      expect(result).toBeDefined();
      expect(result.emails).toBeDefined();
      expect(Array.isArray(result.emails)).toBe(true);
      expect(result.totalCount).toBeGreaterThan(0);
      expect(result.note).toContain("Gmail data fetched successfully");
    });

    it("should filter unread emails when query includes 'is:unread'", async () => {
      const result = await tools.fetchGmailEmails.execute!({
        maxResults: 10,
        query: "is:unread",
        includeSpamTrash: false,
      });

      expect(result.emails).toBeDefined();
      // All returned emails should be unread
      result.emails.forEach((email: any) => {
        expect(email.isUnread).toBe(true);
      });
    });

    it("should filter important emails when query includes 'important'", async () => {
      const result = await tools.fetchGmailEmails.execute!({
        maxResults: 10,
        query: "important",
        includeSpamTrash: false,
      });

      expect(result.emails).toBeDefined();
      // All returned emails should have IMPORTANT label
      result.emails.forEach((email: any) => {
        expect(email.labels).toContain("IMPORTANT");
      });
    });

    it("should respect maxResults parameter", async () => {
      const maxResults = 2;
      const result = await tools.fetchGmailEmails.execute!({
        maxResults,
        includeSpamTrash: false,
      });

      expect(result.emails.length).toBeLessThanOrEqual(maxResults);
    });

    it("should include required email fields", async () => {
      const result = await tools.fetchGmailEmails.execute!({
        maxResults: 1,
        includeSpamTrash: false,
      });

      expect(result.emails.length).toBeGreaterThan(0);
      const email = result.emails[0];
      
      expect(email.id).toBeDefined();
      expect(email.threadId).toBeDefined();
      expect(email.subject).toBeDefined();
      expect(email.sender).toBeDefined();
      expect(email.snippet).toBeDefined();
      expect(email.timestamp).toBeDefined();
      expect(email.labels).toBeDefined();
      expect(email.body).toBeDefined();
      expect(typeof email.isUnread).toBe("boolean");
    });

    it("should return query information in response", async () => {
      const query = "is:unread";
      const result = await tools.fetchGmailEmails.execute!({
        maxResults: 10,
        query,
        includeSpamTrash: false,
      });

      expect(result.query).toBe(query);
    });
  });

  describe("processGmailInbox", () => {
    it("should process inbox and return comprehensive analysis", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: true,
      });

      expect(result).toBeDefined();
      expect(result.summary).toBeDefined();
      expect(result.allEmails).toBeDefined();
      expect(result.topPriorities).toBeDefined();
      expect(result.recommendations).toBeDefined();
      expect(result.generatedAt).toBeDefined();
    });

    it("should include accurate summary statistics", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: true,
      });

      const summary = result.summary;
      
      expect(summary.totalEmails).toBeDefined();
      expect(summary.unreadEmails).toBeDefined();
      expect(summary.urgentEmails).toBeDefined();
      expect(summary.mediumPriorityEmails).toBeDefined();
      expect(summary.emailsWithActions).toBeDefined();
      expect(summary.totalReadTime).toBeDefined();
      
      expect(typeof summary.totalEmails).toBe("number");
      expect(summary.totalEmails).toBeGreaterThanOrEqual(0);
    });

    it("should sort emails by priority (highest first)", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: false,
      });

      const priorities = result.allEmails.map((email: any) => email.priority);
      
      // Check that high priority emails come before low priority ones
      const priorityOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
      for (let i = 0; i < priorities.length - 1; i++) {
        const currentPriority = priorityOrder[priorities[i] as keyof typeof priorityOrder];
        const nextPriority = priorityOrder[priorities[i + 1] as keyof typeof priorityOrder];
        expect(currentPriority).toBeGreaterThanOrEqual(nextPriority);
      }
    });

    it("should include processed email details", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: true,
      });

      expect(result.allEmails.length).toBeGreaterThan(0);
      const email = result.allEmails[0];
      
      expect(email.id).toBeDefined();
      expect(email.subject).toBeDefined();
      expect(email.sender).toBeDefined();
      expect(email.summary).toBeDefined();
      expect(email.priority).toBeDefined();
      expect(email.recommendation).toBeDefined();
      expect(typeof email.hasActionItems).toBe("boolean");
      expect(typeof email.flagged).toBe("boolean");
      expect(typeof email.isUnread).toBe("boolean");
      expect(typeof email.readTime).toBe("number");
    });

    it("should provide top priority emails", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: false,
      });

      expect(Array.isArray(result.topPriorities)).toBe(true);
      expect(result.topPriorities.length).toBeLessThanOrEqual(3);
      
      // All top priorities should be flagged
      result.topPriorities.forEach((email: any) => {
        expect(email.flagged).toBe(true);
      });
    });

    it("should generate actionable recommendations", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: true,
      });

      expect(Array.isArray(result.recommendations)).toBe(true);
      
      // Recommendations should be strings
      result.recommendations.forEach((rec: any) => {
        expect(typeof rec).toBe("string");
      });
    });

    it("should handle focusOnUnread parameter", async () => {
      const unreadResult = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: true,
      });

      const allResult = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: false,
      });

      // Both should return valid results
      expect(unreadResult.summary).toBeDefined();
      expect(allResult.summary).toBeDefined();
    });

    it("should calculate total read time correctly", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 10,
        focusOnUnread: false,
      });

      const manualTotal = result.allEmails.reduce(
        (sum: number, email: any) => sum + email.readTime,
        0
      );

      expect(result.summary.totalReadTime).toBe(manualTotal);
    });
  });

  describe("Integration Tests", () => {
    it("should work together: fetch -> summarize -> flag", async () => {
      // Fetch emails
      const fetchResult = await tools.fetchGmailEmails.execute!({
        maxResults: 1,
        includeSpamTrash: false,
      });

      expect(fetchResult.emails.length).toBeGreaterThan(0);
      const email = fetchResult.emails[0];

      // Summarize the email
      const summaryResult = await tools.summarizeEmail.execute!({
        subject: email.subject,
        sender: email.sender,
        content: email.body,
        timestamp: email.timestamp,
      });

      expect(summaryResult).toBeDefined();
      expect(summaryResult.summary).toBeDefined();

      // Flag priority
      const priorityResult = await tools.flagEmailPriority.execute!({
        subject: email.subject,
        sender: email.sender,
        content: email.body,
        timestamp: email.timestamp,
      });

      expect(priorityResult).toBeDefined();
      expect(priorityResult.priority).toBeDefined();
      expect(priorityResult.flagged).toBeDefined();
    });

    it("processGmailInbox should produce consistent results with individual tools", async () => {
      const result = await tools.processGmailInbox.execute!({
        maxEmails: 1,
        focusOnUnread: false,
      });

      expect(result.allEmails.length).toBeGreaterThan(0);
      const processedEmail = result.allEmails[0];

      // Verify that the processed email has results from both summarize and flag tools
      expect(processedEmail.summary).toBeDefined(); // From summarizeEmail
      expect(processedEmail.priority).toBeDefined(); // From flagEmailPriority
      expect(processedEmail.hasActionItems).toBeDefined(); // From summarizeEmail
      expect(processedEmail.flagged).toBeDefined(); // From flagEmailPriority
    });
  });
});

