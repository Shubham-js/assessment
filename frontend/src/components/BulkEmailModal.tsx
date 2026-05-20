'use client';

import { useState, useEffect, FormEvent } from 'react';
import { api, JobWithApplications } from '@/lib/api';

interface Props {
  job: JobWithApplications;
  onClose: () => void;
  onSuccess?: (count: number) => void;
}

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Candidates' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'INTERVIEWING', label: 'Interviewing' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
];

export default function BulkEmailModal({ job, onClose, onSuccess }: Props) {
  const [status, setStatus] = useState('ALL');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const previewCount = status === 'ALL'
    ? job.applications.length
    : job.applications.filter((a) => a.status === status).length;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError('');
    setResult(null);
    try {
      const res = await api.hr.sendBulkEmail(job.id, { status, subject, body });
      setResult(res.message);
      onSuccess?.(res.count);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send');
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-gray-100 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Send Bulk Email</h2>
            <p className="text-sm text-gray-500 mt-0.5">{job.title} · {job.organization}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
            <span className="font-medium">⚠ Simulated system:</span> Emails will be logged to the server console and saved to the email history log. No real emails are sent.
          </div>

          {result ? (
            <div className="text-center py-4 space-y-3">
              <div className="text-4xl">✅</div>
              <p className="text-green-700 font-medium">{result}</p>
              <button
                onClick={onClose}
                className="mt-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-medium"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  {previewCount} candidate{previewCount !== 1 ? 's' : ''} will receive this email
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Interview Invitation — HireIT"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Body
                  <span className="text-gray-400 font-normal ml-1">(use <code className="bg-gray-100 px-1 rounded text-xs">{'{Candidate Name}'}</code> for personalization)</span>
                </label>
                <textarea
                  required
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`Dear {Candidate Name},\n\nWe are pleased to invite you for an interview...\n\nBest regards,\nHireIT Team`}
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-sm">{error}</div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={sending || previewCount === 0}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {sending ? 'Sending…' : `Send to ${previewCount} Candidate${previewCount !== 1 ? 's' : ''}`}
                </button>
                <button type="button" onClick={onClose} className="text-gray-500 hover:text-gray-700 px-4 py-2 text-sm">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
