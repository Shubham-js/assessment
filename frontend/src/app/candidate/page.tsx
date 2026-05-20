'use client';

import { Suspense, useState, useEffect, useMemo, useCallback, FormEvent, ChangeEvent } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import toast from 'react-hot-toast';
import { api, Job, Application, CandidateProfile, INDIAN_CITIES } from '@/lib/api';
import JobModal from '@/components/JobModal';
import SkillInput from '@/components/SkillInput';

type ExpFilter   = 'all' | 'fresher' | 'mid' | 'senior';
type TabFilter   = 'all' | 'saved' | 'applied';

function matchesExp(job: Job, f: ExpFilter): boolean {
  if (f === 'all') return true;
  const min = job.minExperienceRequired ?? 0;
  if (f === 'fresher') return min <= 1;
  if (f === 'mid')     return min > 1 && min <= 5;
  if (f === 'senior')  return min > 5;
  return true;
}

const EMPTY_FORM = {
  fullName: '', phone: '', yearsOfExperience: '', location: '',
  currentCtc: '', expectedCtc: '', noticePeriod: '', resumeUrl: '',
  skills: [] as string[], openToRelocate: false,
};

const APP_STATUS_STYLES: Record<string, string> = {
  APPLIED:      'bg-blue-100 text-blue-700',
  INTERVIEWING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED:     'bg-green-100 text-green-700',
  REJECTED:     'bg-red-100 text-red-600',
};

function BookmarkIcon({ filled }: { filled: boolean }) {
  return filled ? (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
      <path fillRule="evenodd" d="M6.32 2.577a49.255 49.255 0 0 1 11.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 0 1-1.085.67L12 18.089l-7.165 3.583A.75.75 0 0 1 3.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93Z" clipRule="evenodd" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
    </svg>
  );
}

function CandidateDashboard() {
  const [jobs, setJobs]                       = useState<Job[]>([]);
  const [myApplications, setMyApplications]   = useState<Application[]>([]);
  const [currentProfile, setCurrentProfile]   = useState<CandidateProfile | null>(null);
  const [loading, setLoading]                 = useState(true);
  const [selectedJob, setSelectedJob]         = useState<Job | null>(null);
  const [applyingTo, setApplyingTo]           = useState<string | null>(null);
  const [form, setForm]                       = useState(EMPTY_FORM);
  const [resumeMode, setResumeMode]           = useState<'url' | 'file'>('url');
  const [resumeFile, setResumeFile]           = useState<File | null>(null);
  const [error, setError]                     = useState('');
  const [submitting, setSubmitting]           = useState(false);
  const [applied, setApplied]                 = useState<Set<string>>(new Set());
  const [savedJobIds, setSavedJobIds]         = useState<Set<string>>(new Set());

  // URL-backed filter state
  const router      = useRouter();
  const pathname    = usePathname();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab]           = useState<TabFilter>((searchParams.get('tab') as TabFilter) || 'all');
  const [textSearch, setTextSearch]         = useState(searchParams.get('q') || '');
  const [locationFilter, setLocationFilter] = useState(searchParams.get('location') || '');
  const [expFilter, setExpFilter]           = useState<ExpFilter>((searchParams.get('exp') as ExpFilter) || 'all');

  // Keep URL in sync with filters (scroll: false so the page doesn't jump)
  const syncURL = useCallback((patch: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value && value !== 'all') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  }, [router, pathname, searchParams]);

  useEffect(() => {
    Promise.all([api.jobs.list(), api.applications.listMine(), api.candidate.savedJobs.list()])
      .then(([allJobs, myApps, mySaved]) => {
        setJobs(allJobs);
        setMyApplications(myApps);
        setApplied(new Set(myApps.map((a) => a.jobId)));
        setSavedJobIds(new Set(mySaved.map((j) => j.id)));
      })
      .finally(() => setLoading(false));
  }, []);

  const appByJobId = useMemo(
    () => new Map(myApplications.map((a) => [a.jobId, a])),
    [myApplications],
  );

  async function handleToggleSave(jobId: string) {
    const was = savedJobIds.has(jobId);
    setSavedJobIds((prev) => { const n = new Set(prev); was ? n.delete(jobId) : n.add(jobId); return n; });
    try {
      if (was) { await api.candidate.savedJobs.remove(jobId); toast.success('Removed from saved jobs'); }
      else      { await api.candidate.savedJobs.save(jobId);  toast.success('Job saved!'); }
    } catch {
      setSavedJobIds((prev) => { const n = new Set(prev); was ? n.add(jobId) : n.delete(jobId); return n; });
      toast.error('Failed to update saved jobs');
    }
  }

  // Debounce text search — filtering and URL writes only fire after 350 ms idle
  const debouncedText = useDebounce(textSearch, 350);

  // Sync URL when debounced text changes (not on every keystroke)
  useEffect(() => {
    syncURL({ q: debouncedText });
  }, [debouncedText]); // eslint-disable-line react-hooks/exhaustive-deps

  // Multi-field text search: title, org, location
  const allFiltered = jobs.filter((job) => {
    if (debouncedText) {
      const q = debouncedText.toLowerCase();
      const match =
        job.title.toLowerCase().includes(q) ||
        job.organization.toLowerCase().includes(q) ||
        job.locations?.some((l) => l.toLowerCase().includes(q)) ||
        (job.workplaceType === 'REMOTE' && 'remote'.includes(q));
      if (!match) return false;
    }
    if (locationFilter) {
      if (locationFilter === 'Remote') {
        if (job.workplaceType !== 'REMOTE') return false;
      } else {
        // City filter: only jobs that explicitly list that city — Remote jobs are excluded
        if (!job.locations?.includes(locationFilter)) return false;
      }
    }
    return matchesExp(job, expFilter);
  });

  const unappliedJobs = allFiltered.filter((j) => !applied.has(j.id));
  const savedJobs     = allFiltered.filter((j) => savedJobIds.has(j.id));
  const appliedJobs   = allFiltered.filter((j) => applied.has(j.id));
  const displayedJobs = activeTab === 'saved' ? savedJobs : activeTab === 'applied' ? appliedJobs : unappliedJobs;

  async function openApply(jobId: string) {
    setApplyingTo(jobId);
    setForm(EMPTY_FORM);
    setResumeFile(null);
    setResumeMode('url');
    setError('');
    try {
      const profile = await api.candidate.getProfile();
      setCurrentProfile(profile);
      if (profile) {
        setForm({
          fullName: profile.fullName, phone: profile.phone,
          yearsOfExperience: String(profile.yearsOfExperience),
          location: profile.location, currentCtc: profile.currentCtc,
          expectedCtc: profile.expectedCtc, noticePeriod: profile.noticePeriod,
          resumeUrl: profile.resumeUrl ?? '', skills: profile.skills ?? [],
          openToRelocate: false,
        });
        if (profile.resumeUrl) setResumeMode('url');
      }
    } catch { /* no profile yet */ }
  }

  function closeApply() { setApplyingTo(null); setError(''); }

  async function handleApply(e: FormEvent) {
    e.preventDefault();
    if (!applyingTo) return;
    const hasResume = (resumeMode === 'url' && !!form.resumeUrl.trim()) || (resumeMode === 'file' && !!resumeFile);
    if (!hasResume) { setError('Please upload a resume or provide a link.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('jobId', applyingTo);
      fd.append('fullName', form.fullName);
      fd.append('phone', form.phone);
      fd.append('yearsOfExperience', form.yearsOfExperience);
      fd.append('location', form.location);
      fd.append('currentCtc', form.currentCtc);
      fd.append('expectedCtc', form.expectedCtc);
      fd.append('noticePeriod', form.noticePeriod);
      if (resumeMode === 'url' && form.resumeUrl) fd.append('resumeUrl', form.resumeUrl);
      if (resumeMode === 'file' && resumeFile)    fd.append('resume', resumeFile);
      if (form.skills.length > 0)                 fd.append('skills', JSON.stringify(form.skills));
      fd.append('openToRelocate', String(form.openToRelocate));

      const newApp = await api.applications.create(fd);
      setMyApplications((prev) => [newApp, ...prev]);
      setApplied((prev) => new Set(prev).add(applyingTo));
      toast.success('Application submitted successfully!');
      setApplyingTo(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit application';
      setError(msg);
      toast.error(msg);
    } finally { setSubmitting(false); }
  }

  return (
    <div>
      {selectedJob && (
        <JobModal
          job={selectedJob} onClose={() => setSelectedJob(null)}
          isSaved={savedJobIds.has(selectedJob.id)}
          onSaveToggle={() => handleToggleSave(selectedJob.id)}
          hasApplied={applied.has(selectedJob.id)}
          onApply={() => { setSelectedJob(null); openApply(selectedJob.id); }}
        />
      )}

      {/* Filters row */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-800 shrink-0">Jobs</h1>
          {/* Text search */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            </span>
            <input type="text" placeholder="Search by title, company, or location…"
              value={textSearch}
              onChange={(e) => setTextSearch(e.target.value)}
              className="w-full border border-gray-300 rounded-lg pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        <div className="flex gap-3 flex-wrap">
          <select
            value={locationFilter}
            onChange={(e) => { setLocationFilter(e.target.value); syncURL({ location: e.target.value }); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All locations</option>
            {INDIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={expFilter}
            onChange={(e) => { setExpFilter(e.target.value as ExpFilter); syncURL({ exp: e.target.value }); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All levels</option>
            <option value="fresher">Fresher (0–1 yr)</option>
            <option value="mid">Mid-level (2–5 yrs)</option>
            <option value="senior">Senior (5+ yrs)</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {([
          { id: 'all',     label: 'All Jobs',    count: unappliedJobs.length,  cls: 'bg-gray-100 text-gray-500' },
          { id: 'saved',   label: 'Saved Jobs',  count: savedJobIds.size,       cls: savedJobIds.size > 0 ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500' },
          { id: 'applied', label: 'Applied',     count: applied.size,           cls: applied.size > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500' },
        ] as const).map((tab) => (
          <button key={tab.id}
            onClick={() => { setActiveTab(tab.id as TabFilter); syncURL({ tab: tab.id }); }}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors flex items-center gap-1.5 ${
              activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'
            }`}>
            {tab.label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab.cls}`}>{tab.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="grid gap-4">
          {displayedJobs.map((job) => {
            const isSaved   = savedJobIds.has(job.id);
            const isClosed  = job.status === 'CLOSED';
            const application = appByJobId.get(job.id);
            const hasApplied  = !!application;

            // Relocate checkbox logic
            const jobForApply = applyingTo === job.id ? job : null;
            const showRelocate =
              !!jobForApply &&
              jobForApply.workplaceType !== 'REMOTE' &&
              (jobForApply.locations?.length ?? 0) === 1 &&
              !!currentProfile?.preferredLocation &&
              currentProfile.preferredLocation !== jobForApply.locations?.[0];

            return (
              <div key={job.id} className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${isClosed ? 'opacity-80' : ''}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedJob(job)}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-800 text-lg hover:text-blue-600 transition-colors">{job.title}</h3>
                      {isClosed && <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-100 text-red-600">Closed</span>}
                    </div>
                    <p className="text-blue-600 text-sm font-medium">{job.organization}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-gray-500 text-sm">{job.department}</span>
                      {job.workplaceType && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          job.workplaceType === 'REMOTE' ? 'bg-purple-100 text-purple-700'
                          : job.workplaceType === 'HYBRID' ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-gray-100 text-gray-600'
                        }`}>{job.workplaceType}</span>
                      )}
                      {job.locations?.length > 0 && (
                        <span className="text-xs text-gray-500">📍 {job.locations.join(', ')}</span>
                      )}
                    </div>
                    {job.minExperienceRequired > 0 && (
                      <p className="text-orange-600 text-xs font-medium mt-0.5">{job.minExperienceRequired}+ yrs exp required</p>
                    )}
                    <p className="text-gray-600 text-sm mt-2 line-clamp-2">{job.description}</p>
                    {application && (
                      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${APP_STATUS_STYLES[application.status] ?? 'bg-gray-100 text-gray-600'}`}>
                          {application.status}
                        </span>
                        <span className="text-xs text-gray-400">Applied {new Date(application.createdAt).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="ml-4 shrink-0 flex flex-col items-end gap-2">
                    <button
                      onClick={() => !isClosed && handleToggleSave(job.id)}
                      disabled={isClosed}
                      title={isClosed ? 'Cannot save a closed position' : isSaved ? 'Remove from saved' : 'Save job'}
                      className={`p-1.5 rounded-lg transition-colors ${isClosed ? 'text-gray-300 cursor-not-allowed' : isSaved ? 'text-blue-600 bg-blue-50 hover:bg-blue-100' : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'}`}
                    >
                      <BookmarkIcon filled={isSaved && !isClosed} />
                    </button>
                    {isClosed ? (
                      <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-100 text-gray-400 cursor-not-allowed whitespace-nowrap">Position Closed</span>
                    ) : hasApplied ? (
                      <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-green-100 text-green-700">Applied</span>
                    ) : (
                      <button onClick={() => openApply(job.id)}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline apply form */}
                {applyingTo === job.id && !isClosed && !hasApplied && (
                  <form onSubmit={handleApply} className="mt-4 border-t border-gray-100 pt-4 space-y-3">
                    {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg px-3 py-2 text-sm">{error}</div>}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                        <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Jane Doe" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number <span className="text-red-500">*</span></label>
                        <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="+91 98765 43210" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience <span className="text-red-500">*</span></label>
                        <input required type="number" min="0" step="0.5" value={form.yearsOfExperience}
                          onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location <span className="text-red-500">*</span></label>
                        <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Mumbai, Maharashtra" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Current CTC (LPA) <span className="text-red-500">*</span></label>
                        <input required value={form.currentCtc} onChange={(e) => setForm({ ...form, currentCtc: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., 6.5 LPA" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Expected CTC (LPA) <span className="text-red-500">*</span></label>
                        <input required value={form.expectedCtc} onChange={(e) => setForm({ ...form, expectedCtc: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., 10.0 LPA" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Notice Period <span className="text-gray-400 font-normal">(in days)</span> <span className="text-red-500">*</span>
                        </label>
                        <input required value={form.noticePeriod} onChange={(e) => setForm({ ...form, noticePeriod: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. 30, 60, 90 or Immediate" />
                      </div>
                      <div className="sm:col-span-2">
                        <SkillInput label="Skills" value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
                      </div>
                    </div>

                    {/* Open to relocate checkbox */}
                    {showRelocate && (
                      <label className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={form.openToRelocate}
                          onChange={(e) => setForm({ ...form, openToRelocate: e.target.checked })}
                          className="mt-0.5 accent-blue-600" />
                        <span className="text-sm text-amber-800">
                          <span className="font-medium">Relocation required:</span> Are you open to relocate to{' '}
                          <span className="font-semibold">{job.locations?.[0]}</span>? <span className="text-red-500">*</span>
                        </span>
                      </label>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Resume <span className="text-red-500">*</span></label>
                      <div className="flex gap-4 mb-3">
                        <label className="flex items-center gap-2 cursor-pointer text-sm">
                          <input type="radio" checked={resumeMode === 'url'} onChange={() => setResumeMode('url')} className="accent-blue-600" />
                          Provide a link
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-sm">
                          <input type="radio" checked={resumeMode === 'file'} onChange={() => setResumeMode('file')} className="accent-blue-600" />
                          Upload file (PDF/DOC/DOCX, max 5MB)
                        </label>
                      </div>
                      {resumeMode === 'url' ? (
                        <input type="url" value={form.resumeUrl} onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="https://linkedin.com/in/your-profile" />
                      ) : (
                        <input type="file" accept=".pdf,.doc,.docx"
                          onChange={(e: ChangeEvent<HTMLInputElement>) => setResumeFile(e.target.files?.[0] ?? null)}
                          className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100" />
                      )}
                    </div>

                    {(() => {
                      const isFormValid =
                        form.fullName.trim() && form.phone.trim() && form.yearsOfExperience &&
                        form.location.trim() && form.currentCtc.trim() && form.expectedCtc.trim() &&
                        form.noticePeriod.trim() &&
                        ((resumeMode === 'url' && form.resumeUrl.trim()) || (resumeMode === 'file' && resumeFile)) &&
                        (!showRelocate || form.openToRelocate);
                      return (
                        <div className="flex gap-3">
                          <button type="submit" disabled={submitting || !isFormValid}
                            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                            {submitting ? 'Submitting…' : 'Submit Application'}
                          </button>
                          <button type="button" onClick={closeApply} className="text-gray-500 hover:text-gray-700 px-4 py-2 text-sm transition-colors">Cancel</button>
                        </div>
                      );
                    })()}
                  </form>
                )}
              </div>
            );
          })}

          {displayedJobs.length === 0 && (
            <p className="text-center text-gray-400 py-12">
              {activeTab === 'saved'
                ? savedJobIds.size === 0 ? 'No saved jobs yet. Click the bookmark icon to save a job.' : 'No saved jobs match your filters.'
                : activeTab === 'applied'
                ? applied.size === 0 ? "You haven't applied to any jobs yet." : 'No applied jobs match your filters.'
                : jobs.filter((j) => !applied.has(j.id)).length === 0 ? 'No open positions available.' : 'No jobs match your filters.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function CandidatePage() {
  return (
    <Suspense>
      <CandidateDashboard />
    </Suspense>
  );
}
