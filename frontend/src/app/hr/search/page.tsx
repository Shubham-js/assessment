'use client';

import { useState, useEffect } from 'react';
import { api, CandidateSearchResult, BACKEND_URL } from '@/lib/api';
import SkillInput from '@/components/SkillInput';
import { useDebounce } from '@/hooks/useDebounce';

const STATUS_COLORS: Record<string, string> = {
  APPLIED: 'bg-blue-100 text-blue-700',
  INTERVIEWING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
};

function SkillChips({
  skills,
  highlight,
}: {
  skills: string[];
  highlight: string[];
}) {
  if (!skills.length) return <span className="text-xs text-gray-400">—</span>;
  const normalizedHighlight = highlight.map((s) => s.toLowerCase());
  return (
    <div className="flex flex-wrap gap-1">
      {skills.map((skill) => {
        const matched = normalizedHighlight.includes(skill.toLowerCase());
        return (
          <span
            key={skill}
            className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border transition-colors ${
              matched
                ? 'bg-indigo-100 text-indigo-700 border-indigo-300 ring-1 ring-indigo-400'
                : 'bg-gray-100 text-gray-600 border-gray-200'
            }`}
          >
            {matched && <span className="mr-1">✦</span>}
            {skill}
          </span>
        );
      })}
    </div>
  );
}

export default function CandidateSearchPage() {
  const [query, setQuery] = useState('');
  const [skillQuery, setSkillQuery] = useState<string[]>([]);
  const [results, setResults] = useState<CandidateSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // Debounce both inputs — API only fires after 450 ms of inactivity
  const debouncedQuery      = useDebounce(query, 450);
  const debouncedSkillQuery = useDebounce(skillQuery, 450);

  useEffect(() => {
    const hasQuery  = debouncedQuery.trim().length > 0;
    const hasSkills = debouncedSkillQuery.length > 0;

    if (!hasQuery && !hasSkills) {
      setResults([]);
      setSearched(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    api.hr.searchCandidates(debouncedQuery, debouncedSkillQuery)
      .then((data) => {
        if (cancelled) return;
        setResults(data);
        setSearched(true);
        setExpanded(data.length > 0 ? new Set([data[0].candidateId]) : new Set());
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    // Cancel stale response if deps change before it resolves
    return () => { cancelled = true; };
  }, [debouncedQuery, debouncedSkillQuery]);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Candidate Search</h1>
      <p className="text-sm text-gray-500 mb-6">
        Search across all candidates who applied to your organization by name, email, phone, or skills.
      </p>

      {/* Search inputs */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-8 space-y-3">
        {/* Text search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-3 flex items-center text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full border border-gray-300 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search by name, email, or phone…"
            autoFocus
          />
          {loading && (
            <div className="absolute inset-y-0 right-3 flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
            </div>
          )}
        </div>

        {/* Skills filter */}
        <div>
          <SkillInput
            value={skillQuery}
            onChange={setSkillQuery}
            placeholder="Filter by skill: react, python, aws…"
          />
        </div>

        {skillQuery.length > 0 && (
          <p className="text-xs text-indigo-600 font-medium">
            Showing candidates with any of: {skillQuery.join(', ')}
          </p>
        )}
      </div>

      {searched && !loading && (
        <p className="text-sm text-gray-500 mb-4">
          {results.length > 0
            ? `${results.length} candidate${results.length !== 1 ? 's' : ''} found`
            : 'No candidates found for the given search.'}
        </p>
      )}

      <div className="space-y-3">
        {results.map((candidate) => {
          const isExpanded = expanded.has(candidate.candidateId);
          return (
            <div key={candidate.candidateId} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              {/* Header */}
              <button
                className="w-full text-left px-6 py-4 hover:bg-gray-50 transition-colors"
                onClick={() => toggleExpand(candidate.candidateId)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-semibold text-sm flex items-center justify-center shrink-0">
                      {candidate.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800">{candidate.fullName}</p>
                      <p className="text-sm text-gray-500">
                        {candidate.email}{candidate.phone ? ` · ${candidate.phone}` : ''}
                      </p>
                      {/* Inline skill chips preview */}
                      {candidate.skills.length > 0 && (
                        <div className="mt-1.5">
                          <SkillChips skills={candidate.skills.slice(0, 5)} highlight={skillQuery} />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-4">
                    <span className="text-xs text-gray-500">
                      {candidate.applications.length} application{candidate.applications.length !== 1 ? 's' : ''}
                    </span>
                    <span className="text-gray-400">{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>
              </button>

              {/* Expanded details */}
              {isExpanded && (
                <div className="border-t border-gray-100">
                  {/* Profile details */}
                  <div className="px-6 py-4 bg-gray-50 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Location</span>
                      <p className="font-medium text-gray-800">{candidate.location}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Experience</span>
                      <p className="font-medium text-gray-800">{candidate.yearsOfExperience} yr(s)</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Notice Period</span>
                      <p className="font-medium text-gray-800">{candidate.noticePeriod}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Current CTC</span>
                      <p className="font-medium text-gray-800">{candidate.currentCtc}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Expected CTC</span>
                      <p className="font-medium text-gray-800">{candidate.expectedCtc}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Resume</span>
                      <div className="flex gap-2 mt-0.5">
                        {candidate.resumeFilePath && (
                          <a href={`${BACKEND_URL}/uploads/${candidate.resumeFilePath}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-xs hover:underline">📄 File</a>
                        )}
                        {candidate.resumeUrl && (
                          <a href={candidate.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-xs hover:underline">🔗 Link</a>
                        )}
                        {!candidate.resumeFilePath && !candidate.resumeUrl && <span className="text-gray-400 text-xs">—</span>}
                      </div>
                    </div>
                  </div>

                  {/* Skills section */}
                  {candidate.skills.length > 0 && (
                    <div className="px-6 py-3 border-t border-gray-100">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Skills</p>
                      <SkillChips skills={candidate.skills} highlight={skillQuery} />
                    </div>
                  )}

                  {/* Application history */}
                  <div className="px-6 py-4 border-t border-gray-100">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Application History</h4>
                    <div className="space-y-2">
                      {candidate.applications.map((app) => (
                        <div key={app.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                          <div>
                            <p className="font-medium text-gray-800 text-sm">{app.jobTitle}</p>
                            <p className="text-xs text-gray-400">{app.department} · Applied {new Date(app.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {app.isBookmarked && <span className="text-yellow-500 text-sm">★</span>}
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLORS[app.status] ?? 'bg-gray-100 text-gray-700'}`}>
                              {app.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
