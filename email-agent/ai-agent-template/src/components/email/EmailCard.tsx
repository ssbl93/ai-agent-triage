import { Card } from "../card/Card";

interface EmailCardProps {
  email: {
    id: string;
    subject: string;
    sender: string;
    snippet: string;
    timestamp: string;
    isUnread: boolean;
    labels?: string[];
    priority?: string;
    summary?: string;
  };
}

export function EmailCard({ email }: EmailCardProps) {
  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case "CRITICAL":
        return "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400";
      case "HIGH":
        return "bg-orange-500/10 border-orange-500/50 text-orange-600 dark:text-orange-400";
      case "MEDIUM":
        return "bg-yellow-500/10 border-yellow-500/50 text-yellow-600 dark:text-yellow-400";
      default:
        return "bg-green-500/10 border-green-500/50 text-green-600 dark:text-green-400";
    }
  };

  const getPriorityIcon = (priority?: string) => {
    switch (priority) {
      case "CRITICAL":
        return "🚨";
      case "HIGH":
        return "🔴";
      case "MEDIUM":
        return "🟡";
      default:
        return "🟢";
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) {
      const diffMins = Math.floor(diffMs / (1000 * 60));
      return `${diffMins}m ago`;
    }
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    return date.toLocaleDateString();
  };

  return (
    <Card className="p-4 mb-3 hover:shadow-md transition-shadow border border-neutral-200 dark:border-neutral-800">
      {/* Header with sender and time */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#F48120] flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
            {email.sender.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate">
                {email.sender.split("@")[0]}
              </p>
              {email.isUnread && (
                <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {email.sender}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
            {formatTime(email.timestamp)}
          </span>
          {email.priority && (
            <span className={`text-xs px-2 py-0.5 rounded-full border ${getPriorityColor(email.priority)} whitespace-nowrap`}>
              {getPriorityIcon(email.priority)} {email.priority}
            </span>
          )}
        </div>
      </div>

      {/* Subject */}
      <h3 className="font-semibold text-base mb-2 line-clamp-2">
        {email.subject}
      </h3>

      {/* Snippet or Summary */}
      <p className="text-sm text-neutral-600 dark:text-neutral-300 line-clamp-2 mb-2">
        {email.summary || email.snippet}
      </p>

      {/* Labels */}
      {email.labels && email.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {email.labels.map((label) => (
            <span
              key={label}
              className="text-xs px-2 py-0.5 rounded bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300"
            >
              {label}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

