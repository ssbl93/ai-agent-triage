import { EmailList } from "./EmailList";
import { MemoizedMarkdown } from "../memoized-markdown";

interface EmailRendererProps {
  id: string;
  content: string;
}

/**
 * Smart email renderer that detects email data in text and renders it beautifully
 * Falls back to markdown for regular text
 */
export function EmailRenderer({ id, content }: EmailRendererProps) {
  // Try to detect if this is email data
  const emailDataMatch = content.match(/\{[\s\S]*"emails"[\s\S]*\}/);
  
  if (emailDataMatch) {
    try {
      // Parse the JSON email data
      const data = JSON.parse(emailDataMatch[0]);
      
      // Check if it has the expected email structure
      if (data.emails && Array.isArray(data.emails)) {
        // Extract summary if available
        const summary = data.summary || {
          totalEmails: data.emails.length,
          unreadEmails: data.emails.filter((e: any) => e.isUnread).length,
          urgentEmails: 0,
        };

        return (
          <div>
            {/* Show any text before the JSON */}
            {content.substring(0, emailDataMatch.index).trim() && (
              <div className="mb-3">
                <MemoizedMarkdown
                  id={`${id}-intro`}
                  content={content.substring(0, emailDataMatch.index).trim()}
                />
              </div>
            )}
            
            {/* Render emails as cards */}
            <EmailList emails={data.emails} summary={summary} />
            
            {/* Show any text after the JSON */}
            {content.substring(emailDataMatch.index! + emailDataMatch[0].length).trim() && (
              <div className="mt-3">
                <MemoizedMarkdown
                  id={`${id}-outro`}
                  content={content.substring(emailDataMatch.index! + emailDataMatch[0].length).trim()}
                />
              </div>
            )}
          </div>
        );
      }
    } catch (e) {
      // If parsing fails, fall back to markdown
      console.log("Failed to parse email data, falling back to markdown:", e);
    }
  }

  // Check for processed inbox format (from processGmailInbox tool)
  const processedMatch = content.match(/\{[\s\S]*"allEmails"[\s\S]*\}/);
  
  if (processedMatch) {
    try {
      const data = JSON.parse(processedMatch[0]);
      
      if (data.allEmails && Array.isArray(data.allEmails)) {
        return (
          <div>
            {/* Show any text before the JSON */}
            {content.substring(0, processedMatch.index).trim() && (
              <div className="mb-3">
                <MemoizedMarkdown
                  id={`${id}-intro`}
                  content={content.substring(0, processedMatch.index).trim()}
                />
              </div>
            )}
            
            {/* Render processed emails */}
            <EmailList emails={data.allEmails} summary={data.summary} />
            
            {/* Show recommendations if available */}
            {data.recommendations && data.recommendations.length > 0 && (
              <div className="mt-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/50">
                <h4 className="font-semibold text-sm mb-2 text-blue-600 dark:text-blue-400">
                  💡 Recommendations
                </h4>
                <ul className="text-sm space-y-1">
                  {data.recommendations.map((rec: string, idx: number) => (
                    <li key={idx} className="text-neutral-700 dark:text-neutral-300">
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {/* Show any text after the JSON */}
            {content.substring(processedMatch.index! + processedMatch[0].length).trim() && (
              <div className="mt-3">
                <MemoizedMarkdown
                  id={`${id}-outro`}
                  content={content.substring(processedMatch.index! + processedMatch[0].length).trim()}
                />
              </div>
            )}
          </div>
        );
      }
    } catch (e) {
      console.log("Failed to parse processed inbox data, falling back to markdown:", e);
    }
  }

  // Default: render as markdown
  return <MemoizedMarkdown id={id} content={content} />;
}

