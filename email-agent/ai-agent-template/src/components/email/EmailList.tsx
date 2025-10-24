import { EmailCard } from "./EmailCard";

interface EmailListProps {
  emails: Array<{
    id: string;
    subject: string;
    sender: string;
    snippet: string;
    timestamp: string;
    isUnread: boolean;
    labels?: string[];
    priority?: string;
    summary?: string;
  }>;
  summary?: {
    totalEmails: number;
    unreadEmails: number;
    urgentEmails: number;
    mediumPriorityEmails?: number;
  };
}

export function EmailList({ emails, summary }: EmailListProps) {
  return (
    <div className="w-full">
      {/* Summary Header */}
      {summary && (
        <div className="mb-4 p-4 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <h3 className="font-semibold text-base mb-2">📧 Inbox Summary</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-neutral-600 dark:text-neutral-400">Total: </span>
              <span className="font-semibold">{summary.totalEmails}</span>
            </div>
            <div>
              <span className="text-neutral-600 dark:text-neutral-400">Unread: </span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {summary.unreadEmails}
              </span>
            </div>
            {summary.urgentEmails > 0 && (
              <div>
                <span className="text-neutral-600 dark:text-neutral-400">Urgent: </span>
                <span className="font-semibold text-red-600 dark:text-red-400">
                  🚨 {summary.urgentEmails}
                </span>
              </div>
            )}
            {summary.mediumPriorityEmails !== undefined && summary.mediumPriorityEmails > 0 && (
              <div>
                <span className="text-neutral-600 dark:text-neutral-400">Medium: </span>
                <span className="font-semibold text-yellow-600 dark:text-yellow-400">
                  🟡 {summary.mediumPriorityEmails}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Email Cards */}
      <div className="space-y-0">
        <h4 className="text-sm font-medium text-neutral-600 dark:text-neutral-400 mb-3">
          {emails.length} {emails.length === 1 ? "Email" : "Emails"}
        </h4>
        {emails.map((email) => (
          <EmailCard key={email.id} email={email} />
        ))}
      </div>
    </div>
  );
}

