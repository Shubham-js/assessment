'use client';

import { useEffect } from 'react';
import { Job, JobAuditLog } from '@/lib/api';

interface Props {
  job: Job;
  onClose: () => void;
  // candidate-only optional props
  isSaved?: boolean;
  onSaveToggle?: () => void;
  hasApplied?: boolean;
  onApply?: () => void;
  // HR-only optional prop
  auditLogs?: JobAuditLog[];
}

const DEPT_LABELS: Record<string, string> = {
  ENGINEERING: 'Engineering', PRODUCT: 'Product', DESIGN: 'Design',
  SALES: 'Sales', MARKETING: 'Marketing', HR: 'HR', OTHER: 'Other',
};

function BookmarkIcon({ filled }: { filled: boolean }) {
  return filled ? (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path fillRule="evenodd" d="M6.32 2.577a49.255 49.255 0 0 1 11.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 0 1-1.085.67L12 18.089l-7.165 3.583A.75.75 0 0 1 3.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93Z" clipRule="evenodd" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
    </svg>
  );
}

export default function JobModal({
  job, onClose, isSaved, onSaveToggle, hasApplied, onApply, auditLogs,
}: Props) {
  const isCandidate = onSaveToggle !== undefined;
  const isClosed = job.status === 'CLOSED';

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-gray-800">{job.title}</h2>
            <p className="text-blue-600 font-medium mt-0.5">{job.organization}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isCandidate && (
              <button
                onClick={isClosed ? undefined : onSaveToggle}
                disabled={isClosed}
                title={isClosed ? 'Cannot save a closed position' : isSaved ? 'Remove from saved' : 'Save job'}
                className={`p-2 rounded-lg transition-colors ${isClosed ? 'text-gray-300 cursor-not-allowed' : isSaved ? 'text-blue-600 bg-blue-50 hover:bg-blue-100' : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'}`}
              >
                <BookmarkIcon filled={!!isSaved && !isClosed} />
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            <span className="bg-blue-100 text-blue-700 text-xs font-medium px-3 py-1 rounded-full">
              {DEPT_LABELS[job.department] ?? job.department}
            </span>
            <span className={`text-xs font-medium px-3 py-1 rounded-full ${isClosed ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
              {isClosed ? 'Closed' : 'Open'}
            </span>
            {job.workplaceType && (
              <span className={`text-xs font-medium px-3 py-1 rounded-full ${
                job.workplaceType === 'REMOTE' ? 'bg-purple-100 text-purple-700'
                : job.workplaceType === 'HYBRID' ? 'bg-yellow-100 text-yellow-700'
                : 'bg-gray-100 text-gray-600'
              }`}>
                {job.workplaceType}
              </span>
            )}
            {job.minExperienceRequired > 0 && (
              <span className="bg-orange-100 text-orange-700 text-xs font-medium px-3 py-1 rounded-full">
                {job.minExperienceRequired}+ yrs exp
              </span>
            )}
            {job.locations?.map((loc) => (
              <span key={loc} className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
                📍 {loc}
              </span>
            ))}
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-1">Description</h3>
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">{job.description}</p>
          </div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100 text-sm">
            <div>
              <span className="text-gray-500">Posted by</span>
              <p className="font-medium text-gray-800">{job.postedBy?.email ?? '—'}</p>
            </div>
            <div>
              <span className="text-gray-500">Min. Experience</span>
              <p className="font-medium text-gray-800">
                {job.minExperienceRequired > 0 ? `${job.minExperienceRequired}+ years` : 'Freshers welcome'}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Posted on</span>
              <p className="font-medium text-gray-800">{new Date(job.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Candidate action */}
          {isCandidate && (
            <div className="pt-2 border-t border-gray-100 flex gap-3">
              {isClosed ? (
                <span className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-400 cursor-not-allowed">
                  Position Closed
                </span>
              ) : hasApplied ? (
                <span className="px-4 py-2 rounded-lg text-sm font-medium bg-green-100 text-green-700">Applied</span>
              ) : (
                <button
                  onClick={() => { onApply?.(); onClose(); }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Apply Now
                </button>
              )}
            </div>
          )}

          {/* HR Audit log */}
          {auditLogs !== undefined && (
            <div className="pt-2 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-600 mb-3">Edit History</h3>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-gray-400">No edits recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="flex gap-3 text-sm">
                      <div className="mt-1 w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                      <div>
                        <p className="text-gray-700">
                          <span className="font-medium">{log.editedBy?.email ?? 'Unknown'}</span> edited{' '}
                          <span className="text-blue-600 font-medium">
                            {Object.keys(log.editedFields).join(', ')}
                          </span>
                        </p>
                        <div className="mt-1 space-y-0.5">
                          {Object.entries(log.editedFields).map(([field, diff]) => (
                            <p key={field} className="text-xs text-gray-400">
                              {field}: <span className="line-through text-red-400">{String(diff.from ?? '—')}</span>
                              {' → '}
                              <span className="text-green-600">{String(diff.to ?? '—')}</span>
                            </p>
                          ))}
                        </div>
                        <p className="text-xs text-gray-400 mt-1">{new Date(log.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
