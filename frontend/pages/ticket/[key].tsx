import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';

interface IssueDetails {
  key: string;
  timespent: number;
  projectName: string;
  projectKey: string;
  statusCategory: string;
  created: string;
  customDisplayName: string;
  description: string;
  reporter: string;
}

interface LinkedIssue {
  key: string;
  summary: string;
  status?: string;
  issueType?: string;
  priority?: string;
  assignee?: string;
  created?: string;
  updated?: string;
}

interface WorklogEntry {
  authorDisplayName: string;
  updateAuthorDisplayName: string;
  commentTexts: string[];
  created: string;
  updated: string;
  started: string;
  timeSpent: string;
  id: string;
  issueId: string;
}

interface WorklogData {
  startAt: number;
  maxResults: number;
  total: number;
  worklogs: WorklogEntry[];
}

interface TicketData {
  issue: IssueDetails;
  linkedIssues: LinkedIssue[];
}

const StatusBadge: React.FC<{ status: string | undefined | null }> = ({ status }) => {
  const getStatusColor = (status: string | undefined | null) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    
    switch (status.toLowerCase()) {
      case 'done':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in progress':
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'to do':
      case 'open':
        return 'bg-gray-100 text-gray-800';
      case 'in review':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(status)}`}>
      {status || 'Unknown'}
    </span>
  );
};

const PriorityBadge: React.FC<{ priority: string | undefined | null }> = ({ priority }) => {
  const getPriorityColor = (priority: string | undefined | null) => {
    if (!priority) return 'bg-gray-100 text-gray-800';
    
    switch (priority.toLowerCase()) {
      case 'high':
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(priority)}`}>
      {priority || 'Unknown'}
    </span>
  );
};

export default function TicketDetails() {
  const router = useRouter();
  const { key } = router.query;
  const [ticketData, setTicketData] = useState<TicketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedLinkedIssue, setExpandedLinkedIssue] = useState<string | null>(null);
  const [worklogData, setWorklogData] = useState<Record<string, WorklogData>>({});
  const [loadingWorklogs, setLoadingWorklogs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!key) return;

    const fetchTicketData = async () => {
      try {
        setLoading(true);
        
        // Fetch issue details and linked issues in parallel
        const [issueResponse, linkedIssuesResponse] = await Promise.all([
          fetch(`/api/ticket/${key}`),
          fetch(`/api/ticket/${key}/linked-issues`)
        ]);

        if (!issueResponse.ok || !linkedIssuesResponse.ok) {
          throw new Error('Failed to fetch ticket data');
        }

        const [issueData, linkedIssuesData] = await Promise.all([
          issueResponse.json(),
          linkedIssuesResponse.json()
        ]);

        setTicketData({
          issue: issueData,
          linkedIssues: linkedIssuesData
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchTicketData();
  }, [key]);

  const fetchWorklogs = async (issueKey: string) => {
    if (worklogData[issueKey]) return; // Already fetched
    
    setLoadingWorklogs(prev => ({ ...prev, [issueKey]: true }));
    
    try {
      // Calculate timestamps for last 30 days
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
      
      const startedAfter = Math.floor(thirtyDaysAgo.getTime());
      const startedBefore = Math.floor(now.getTime());
      
      const response = await fetch(`/api/ticket/${issueKey}/worklog?startedAfter=${startedAfter}&startedBefore=${startedBefore}`);
      if (!response.ok) {
        throw new Error('Failed to fetch worklogs');
      }
      const data = await response.json();
      setWorklogData(prev => ({ ...prev, [issueKey]: data }));
    } catch (err) {
      console.error('Error fetching worklogs:', err);
    } finally {
      setLoadingWorklogs(prev => ({ ...prev, [issueKey]: false }));
    }
  };

  const toggleLinkedIssue = (issueKey: string) => {
    if (expandedLinkedIssue === issueKey) {
      setExpandedLinkedIssue(null);
    } else {
      setExpandedLinkedIssue(issueKey);
      fetchWorklogs(issueKey);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading ticket details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">Error</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/" className="text-blue-600 hover:text-blue-800">
            ← Back to tickets
          </Link>
        </div>
      </div>
    );
  }

  if (!ticketData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-600 text-xl mb-4">No data found</div>
          <Link href="/" className="text-blue-600 hover:text-blue-800">
            ← Back to tickets
          </Link>
        </div>
      </div>
    );
  }

  const { issue, linkedIssues } = ticketData;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to tickets
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{issue.key}</h1>
          <p className="text-gray-600">{issue.projectName}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Issue Details */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Issue Details</h2>
            </div>
            <div className="p-6">
              <dl className="grid grid-cols-1 gap-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Key</dt>
                  <dd className="mt-1 text-sm text-gray-900">{issue.key}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={issue.statusCategory} />
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Project</dt>
                  <dd className="mt-1 text-sm text-gray-900">{issue.projectName} ({issue.projectKey})</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Reporter</dt>
                  <dd className="mt-1 text-sm text-gray-900">{issue.reporter}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Time Spent</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {issue.timespent ? `${Math.floor(issue.timespent / 3600)}h ${Math.floor((issue.timespent % 3600) / 60)}m` : 'Not logged'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Created</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(issue.created).toLocaleDateString()}
                  </dd>
                </div>
                {issue.description && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Description</dt>
                    <dd className="mt-1 text-sm text-gray-900">{issue.description}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Linked Issues */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Linked Issues ({linkedIssues.length})</h2>
            </div>
            <div className="p-6">
              {linkedIssues.length > 0 ? (
                <div className="space-y-4">
                  {linkedIssues.map((linkedIssue) => (
                    <div key={linkedIssue.key} className="border border-gray-200 rounded-lg overflow-hidden">
                    <div
                      className="p-4 hover:bg-gray-50 transition-all duration-200 ease-in-out cursor-pointer linked-issue-hover"
                      onClick={() => toggleLinkedIssue(linkedIssue.key)}
                    >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-medium text-blue-600">{linkedIssue.key}</span>
                            <PriorityBadge priority={linkedIssue.priority} />
                            <span className={`text-xs text-gray-500 transition-transform duration-300 ease-in-out ${
                              expandedLinkedIssue === linkedIssue.key ? 'rotate-90' : 'rotate-0'
                            }`}>
                              ▶
                            </span>
                          </div>
                          <StatusBadge status={linkedIssue.status} />
                        </div>
                        <p className="text-sm text-gray-900 mb-2">{linkedIssue.summary}</p>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>{linkedIssue.issueType || 'Unknown Type'}</span>
                          <span>
                            {linkedIssue.updated 
                              ? `Updated: ${new Date(linkedIssue.updated).toLocaleDateString()}`
                              : 'No update date'
                            }
                          </span>
                        </div>
                      </div>
                      
                      {/* Worklog Dropdown */}
                      <div 
                        className={`overflow-hidden transition-all duration-300 ease-in-out ${
                          expandedLinkedIssue === linkedIssue.key 
                            ? 'max-h-screen opacity-100 worklog-dropdown-enter' 
                            : 'max-h-0 opacity-0 worklog-dropdown-exit'
                        }`}
                      >
                        <div className="border-t border-gray-200 bg-gray-50 p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="text-sm font-medium text-gray-700 transform transition-all duration-300 ease-in-out">
                                Worklogs
                              </h4>
                              <p className="text-xs text-gray-500 mt-1">
                                Last 30 days ({new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toLocaleDateString()} - {new Date().toLocaleDateString()})
                              </p>
                            </div>
                            {worklogData[linkedIssue.key]?.worklogs?.length > 3 && (
                              <span className="text-xs text-gray-600 worklog-count-badge px-2 py-1 rounded-full">
                                {worklogData[linkedIssue.key].worklogs.length} entries
                              </span>
                            )}
                          </div>
                          {loadingWorklogs[linkedIssue.key] ? (
                            <div className="flex items-center justify-center py-4">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                              <span className="ml-2 text-sm text-gray-600 loading-pulse">Loading worklogs...</span>
                            </div>
                          ) : worklogData[linkedIssue.key]?.worklogs?.length > 0 ? (
                            <div className="worklog-scrollable worklog-smooth-scroll worklog-scroll-indicator">
                              <div className="space-y-3 worklog-items-container">
                                {worklogData[linkedIssue.key].worklogs.slice().reverse().map((worklog, index) => (
                                <div 
                                  key={worklog.id} 
                                  className="bg-white rounded-lg p-3 border border-gray-200 transform transition-all duration-300 ease-in-out hover:shadow-md hover:-translate-y-1"
                                  style={{
                                    animationDelay: `${index * 100}ms`,
                                    animation: expandedLinkedIssue === linkedIssue.key ? 'fadeInUp 0.3s ease-out forwards' : 'none'
                                  }}
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-sm font-medium text-gray-900">{worklog.authorDisplayName}</span>
                                      <span className="text-xs text-gray-500">•</span>
                                      <span className="text-xs text-gray-500">{worklog.timeSpent}</span>
                                    </div>
                                    <span className="text-xs text-gray-500">
                                      {new Date(worklog.started).toLocaleDateString()}
                                    </span>
                                  </div>
                                  {worklog.commentTexts.length > 0 && (
                                    <div className="text-sm text-gray-700">
                                      <p className="font-medium mb-1">Comments:</p>
                                      <ul className="list-disc list-inside space-y-1">
                                        {worklog.commentTexts.map((comment, index) => (
                                          <li key={index} className="text-xs">{comment}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 text-center py-4">No worklogs found</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No linked issues found</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
