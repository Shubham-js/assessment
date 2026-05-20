'use client';

import { useState, useEffect } from 'react';
import { api, Application, BACKEND_URL } from '@/lib/api';

const STATUS_COLORS: Record<string, string> = {
  APPLIED: 'bg-blue-100 text-blue-700',
  INTERVIEWING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
};

export default function MyApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.applications.listMine().then(setApplications).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-8">My Applications</h1>
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="grid gap-4">
          {applications.map((app) => (
            <div key={app.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-800">{app.job?.title}</h3>
                  <p className="text-gray-500 text-sm">{app.job?.department}</p>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1 text-sm">
                    <span className="text-gray-500">Name: <span className="text-gray-800 font-medium">{app.fullName}</span></span>
                    {app.phone && <span className="text-gray-500">Phone: <span className="text-gray-800 font-medium">{app.phone}</span></span>}
                    <span className="text-gray-500">Experience: <span className="text-gray-800 font-medium">{app.yearsOfExperience} yr(s)</span></span>
                    <span className="text-gray-500">Location: <span className="text-gray-800 font-medium">{app.location}</span></span>
                    <span className="text-gray-500">Current CTC: <span className="text-gray-800 font-medium">{app.currentCtc}</span></span>
                    <span className="text-gray-500">Expected CTC: <span className="text-gray-800 font-medium">{app.expectedCtc}</span></span>
                    <span className="text-gray-500">Notice: <span className="text-gray-800 font-medium">{app.noticePeriod}</span></span>
                  </div>
                  <div className="mt-3 flex gap-3">
                    {app.resumeFilePath && (
                      <a href={`${BACKEND_URL}/uploads/${app.resumeFilePath}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">📄 View Resume</a>
                    )}
                    {app.resumeUrl && (
                      <a href={app.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">🔗 Resume Link</a>
                    )}
                  </div>
                </div>
                <div className="ml-4 flex flex-col items-end gap-2 shrink-0">
                  <span className={`text-xs font-medium px-3 py-1 rounded-full ${STATUS_COLORS[app.status] ?? 'bg-gray-100 text-gray-700'}`}>
                    {app.status}
                  </span>
                  <span className="text-xs text-gray-400">{new Date(app.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
          {applications.length === 0 && (
            <p className="text-center text-gray-400 py-12">
              You haven&apos;t applied to any jobs yet.{' '}
              <a href="/candidate" className="text-blue-600 hover:underline">Browse open positions</a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
