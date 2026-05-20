'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api, JobWithApplications, BACKEND_URL } from '@/lib/api';
import BulkEmailModal from '@/components/BulkEmailModal';

type AppStatus = 'APPLIED' | 'INTERVIEWING' | 'ACCEPTED' | 'REJECTED';
const STATUS_OPTIONS: AppStatus[] = ['APPLIED', 'INTERVIEWING', 'ACCEPTED', 'REJECTED'];
const STATUS_COLORS: Record<AppStatus, string> = {
  APPLIED: 'bg-blue-100 text-blue-700',
  INTERVIEWING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
};

export default function HRApplicationsPage() {
  const [jobs, setJobs] = useState<JobWithApplications[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedJobs, setExpandedJobs] = useState<Set<string>>(new Set());
  const [updating, setUpdating] = useState<string | null>(null);
  const [bookmarking, setBookmarking] = useState<string | null>(null);
  const [emailJob, setEmailJob] = useState<JobWithApplications | null>(null);

  useEffect(() => {
    api.hr.getJobsWithApplications()
      .then((data) => {
        setJobs(data);
        if (data.length > 0) setExpandedJobs(new Set([data[0].id]));
      })
      .finally(() => setLoading(false));
  }, []);

  function toggleJob(id: string) {
    setExpandedJobs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function handleStatusChange(appId: string, status: string) {
    setUpdating(appId);
    try {
      await api.applications.updateStatus(appId, status);
      setJobs((prev) => prev.map((job) => ({
        ...job,
        applications: job.applications.map((app) =>
          app.id === appId ? { ...app, status: status as AppStatus } : app,
        ),
      })));
      toast.success(`Status updated to ${status}`);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdating(null);
    }
  }

  async function handleToggleBookmark(appId: string) {
    setBookmarking(appId);
    try {
      const updated = await api.applications.toggleBookmark(appId);
      setJobs((prev) => prev.map((job) => ({
        ...job,
        applications: job.applications.map((app) =>
          app.id === appId ? { ...app, isBookmarked: updated.isBookmarked } : app,
        ),
      })));
      toast.success(updated.isBookmarked ? 'Application bookmarked' : 'Bookmark removed');
    } catch {
      toast.error('Failed to update bookmark');
    } finally {
      setBookmarking(null);
    }
  }

  // Compute bookmarked section
  const bookmarkedApps = jobs.flatMap((job) =>
    job.applications
      .filter((app) => app.isBookmarked)
      .map((app) => ({ ...app, jobTitle: job.title, jobDept: job.department })),
  );
  const bookmarksByJob = bookmarkedApps.reduce<Record<string, { jobTitle: string; apps: typeof bookmarkedApps }>>((acc, app) => {
    if (!acc[app.jobId]) acc[app.jobId] = { jobTitle: app.jobTitle, apps: [] };
    acc[app.jobId].apps.push(app);
    return acc;
  }, {});

  const totalApplications = jobs.reduce((sum, j) => sum + j.applications.length, 0);

  return (
    <div>
      {emailJob && (
        <BulkEmailModal
          job={emailJob}
          onClose={() => setEmailJob(null)}
          onSuccess={(count) => toast.success(`Emails successfully sent to ${count} candidate${count !== 1 ? 's' : ''}!`)}
        />
      )}

      {/* ── Bookmarked Applications Section ── */}
      {bookmarkedApps.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
            <span className="text-yellow-500">★</span> Bookmarked Applications
            <span className="text-xs font-normal bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">{bookmarkedApps.length}</span>
          </h2>
          <div className="space-y-3">
            {Object.values(bookmarksByJob).map(({ jobTitle, apps }) => (
              <div key={jobTitle} className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-yellow-800 mb-2">{jobTitle}</p>
                <div className="space-y-2">
                  {apps.map((app) => (
                    <div key={app.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-yellow-100">
                      <div>
                        <span className="font-medium text-gray-800 text-sm">{app.fullName}</span>
                        <span className="text-gray-400 text-xs ml-2">{app.candidate?.email}</span>
                        {app.phone && <span className="text-gray-400 text-xs ml-2">· {app.phone}</span>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[app.status as AppStatus] ?? 'bg-gray-100 text-gray-700'}`}>
                          {app.status}
                        </span>
                        <button
                          onClick={() => handleToggleBookmark(app.id)}
                          disabled={bookmarking === app.id}
                          className="text-yellow-500 hover:text-gray-400 transition-colors text-lg leading-none"
                          title="Remove bookmark"
                        >
                          ★
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Applications by Job</h1>
          {!loading && (
            <p className="text-sm text-gray-500 mt-0.5">
              {jobs.length} job{jobs.length !== 1 ? 's' : ''} · {totalApplications} total application{totalApplications !== 1 ? 's' : ''}
            </p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : jobs.length === 0 ? (
        <p className="text-center text-gray-400 py-12">No jobs found for your organization.</p>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => {
            const isExpanded = expandedJobs.has(job.id);
            const appCount = job.applications.length;
            const bookmarkedCount = job.applications.filter((a) => a.isBookmarked).length;
            return (
              <div key={job.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <button
                  className="w-full text-left px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                  onClick={() => toggleJob(job.id)}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-lg">{isExpanded ? '▼' : '▶'}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-800">{job.title}</h3>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{job.department}</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${job.status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {job.status}
                        </span>
                        {bookmarkedCount > 0 && (
                          <span className="text-xs text-yellow-600">★ {bookmarkedCount} bookmarked</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{job.organization}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-semibold px-3 py-1 rounded-full shrink-0 ml-4 ${appCount > 0 ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {appCount} applicant{appCount !== 1 ? 's' : ''}
                  </span>
                </button>

                {isExpanded && (
                  <div className="border-t border-gray-100">
                    {appCount === 0 ? (
                      <p className="text-center text-gray-400 py-8 text-sm">No applications yet for this job.</p>
                    ) : (
                      <>
                        <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                          <p className="text-xs text-gray-500">{appCount} application{appCount !== 1 ? 's' : ''} received</p>
                          <button
                            onClick={(e) => { e.stopPropagation(); setEmailJob(job); }}
                            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                          >
                            ✉ Send Bulk Email
                          </button>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-50 border-b border-gray-100">
                              <tr>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Candidate</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Contact</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Exp</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Location</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">CTC (Cur→Exp)</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Notice</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Resume</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">Status</th>
                                <th className="text-left px-4 py-2.5 font-medium text-gray-600 whitespace-nowrap">★</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                              {job.applications.map((app) => (
                                <tr key={app.id} className={`hover:bg-gray-50 ${app.isBookmarked ? 'bg-yellow-50/40' : ''}`}>
                                  <td className="px-4 py-3">
                                    <p className="font-medium text-gray-800">{app.fullName}</p>
                                    <p className="text-xs text-gray-400">{new Date(app.createdAt).toLocaleDateString()}</p>
                                  </td>
                                  <td className="px-4 py-3 text-gray-600">
                                    <p>{app.candidate?.email}</p>
                                    {app.phone && <p className="text-xs text-gray-400">{app.phone}</p>}
                                  </td>
                                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{app.yearsOfExperience} yr(s)</td>
                                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{app.location}</td>
                                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap text-xs">
                                    {app.currentCtc} → {app.expectedCtc}
                                  </td>
                                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{app.noticePeriod}</td>
                                  <td className="px-4 py-3">
                                    {app.resumeFilePath && (
                                      <a href={`${BACKEND_URL}/uploads/${app.resumeFilePath}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs">📄 File</a>
                                    )}
                                    {app.resumeUrl && (
                                      <a href={app.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs ml-2">🔗 Link</a>
                                    )}
                                    {!app.resumeFilePath && !app.resumeUrl && <span className="text-gray-400 text-xs">—</span>}
                                  </td>
                                  <td className="px-4 py-3">
                                    <select
                                      value={app.status}
                                      disabled={updating === app.id}
                                      onChange={(e) => handleStatusChange(app.id, e.target.value)}
                                      className={`text-xs font-medium px-2 py-1 rounded-full cursor-pointer border-0 focus:outline-none ${STATUS_COLORS[app.status as AppStatus] ?? 'bg-gray-100 text-gray-700'}`}
                                    >
                                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                  </td>
                                  <td className="px-4 py-3">
                                    <button
                                      onClick={() => handleToggleBookmark(app.id)}
                                      disabled={bookmarking === app.id}
                                      className={`text-xl transition-colors leading-none ${app.isBookmarked ? 'text-yellow-500 hover:text-gray-400' : 'text-gray-300 hover:text-yellow-500'}`}
                                      title={app.isBookmarked ? 'Remove bookmark' : 'Bookmark candidate'}
                                    >
                                      {app.isBookmarked ? '★' : '☆'}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
