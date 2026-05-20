'use client';

import { useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { api, Job, JobAuditLog, INDIAN_CITIES } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import JobModal from '@/components/JobModal';

const DEPARTMENTS = [
  { value: 'ENGINEERING', label: 'Engineering' },
  { value: 'PRODUCT',     label: 'Product' },
  { value: 'DESIGN',      label: 'Design' },
  { value: 'SALES',       label: 'Sales' },
  { value: 'MARKETING',   label: 'Marketing' },
  { value: 'HR',          label: 'HR' },
  { value: 'OTHER',       label: 'Other' },
];

const WORKPLACE_TYPES = [
  { value: 'OFFICE', label: 'In-office' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'REMOTE', label: 'Remote' },
];

type FormState = {
  title: string;
  description: string;
  department: string;
  minExperienceRequired: number;
  status: string;
  workplaceType: string;
  locations: string[];
};

const EMPTY_FORM: FormState = {
  title: '', description: '', department: 'ENGINEERING',
  minExperienceRequired: 0, status: 'OPEN',
  workplaceType: 'OFFICE', locations: [],
};

// ─── Top-level components (never re-defined on parent render) ───────────────

function LocationMultiSelect({
  value, onChange,
}: { value: string[]; onChange: (v: string[]) => void }) {
  const cities = INDIAN_CITIES.filter((c) => c !== 'Remote');
  return (
    <div className="flex flex-wrap gap-1.5">
      {cities.map((city) => {
        const selected = value.includes(city);
        return (
          <button
            key={city}
            type="button"
            onClick={() => onChange(selected ? value.filter((c) => c !== city) : [...value, city])}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
              selected
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
            }`}
          >
            {city}
          </button>
        );
      })}
    </div>
  );
}

interface JobFormProps {
  formData: FormState;
  setFormData: (f: FormState) => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
  err: string;
  submitLabel: string;
  submitting: boolean;
  organization: string;
}

function JobForm({
  formData, setFormData, onSubmit, onCancel, err, submitLabel, submitting, organization,
}: JobFormProps) {
  const isRemote = formData.workplaceType === 'REMOTE';

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {err && (
        <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg px-4 py-2 text-sm">{err}</div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
          <input
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g. Senior Developer"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
          <input
            value={organization}
            disabled
            className="w-full border border-gray-200 bg-gray-50 text-gray-500 rounded-lg px-3 py-2 text-sm cursor-not-allowed"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
          <select
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {DEPARTMENTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Workplace</label>
          <select
            value={formData.workplaceType}
            onChange={(e) =>
              setFormData({
                ...formData,
                workplaceType: e.target.value,
                locations: e.target.value === 'REMOTE' ? [] : formData.locations,
              })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {WORKPLACE_TYPES.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Min. Experience (yrs)</label>
          <input
            type="number"
            min="0"
            step="0.5"
            value={formData.minExperienceRequired}
            onChange={(e) => setFormData({ ...formData, minExperienceRequired: parseFloat(e.target.value) || 0 })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>
      </div>

      {!isRemote && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Office Locations</label>
          <LocationMultiSelect
            value={formData.locations}
            onChange={(locs) => setFormData({ ...formData, locations: locs })}
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          required
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Describe the role and responsibilities…"
        />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700 px-4 py-2 text-sm transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}

// ─── Page component ──────────────────────────────────────────────────────────

export default function HRDashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [auditLogs, setAuditLogs] = useState<JobAuditLog[]>([]);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY_FORM);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState('');
  const [editError, setEditError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadJobs() {
    try { setJobs(await api.jobs.list()); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadJobs(); }, []);

  useEffect(() => {
    if (!selectedJob) { setAuditLogs([]); return; }
    api.jobs.getAuditLog(selectedJob.id).then(setAuditLogs).catch(() => setAuditLogs([]));
  }, [selectedJob]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.jobs.create(form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      await loadJobs();
      toast.success('Job posted successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create job';
      setError(msg);
      toast.error(msg);
    } finally { setSubmitting(false); }
  }

  function startEdit(job: Job) {
    setEditingJobId(job.id);
    setEditForm({
      title: job.title,
      description: job.description,
      department: job.department,
      minExperienceRequired: job.minExperienceRequired,
      status: job.status,
      workplaceType: job.workplaceType ?? 'OFFICE',
      locations: job.locations ?? [],
    });
    setEditError('');
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingJobId) return;
    setEditError('');
    setSubmitting(true);
    try {
      await api.jobs.update(editingJobId, {
        ...editForm,
        minExperienceRequired: Number(editForm.minExperienceRequired),
      });
      setEditingJobId(null);
      await loadJobs();
      toast.success('Job updated successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update job';
      setEditError(msg);
      toast.error(msg);
    } finally { setSubmitting(false); }
  }

  const org = user?.organization ?? '';

  return (
    <div>
      {selectedJob && (
        <JobModal job={selectedJob} onClose={() => setSelectedJob(null)} auditLogs={auditLogs} />
      )}

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Job Listings</h1>
        <button
          onClick={() => { setShowForm(!showForm); setError(''); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          {showForm ? 'Cancel' : '+ New Job'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Create New Job</h2>
          <JobForm
            formData={form}
            setFormData={setForm}
            onSubmit={handleSubmit}
            onCancel={() => { setShowForm(false); setError(''); }}
            err={error}
            submitLabel="Create Job"
            submitting={submitting}
            organization={org}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedJob(job)}>
                    <h3 className="font-semibold text-gray-800 text-lg hover:text-blue-600 transition-colors">{job.title}</h3>
                    <p className="text-blue-600 text-sm font-medium">{job.organization}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-gray-500 text-sm">{job.department}</span>
                      {job.workplaceType && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          job.workplaceType === 'REMOTE' ? 'bg-purple-100 text-purple-700'
                          : job.workplaceType === 'HYBRID' ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-gray-100 text-gray-600'
                        }`}>
                          {job.workplaceType}
                        </span>
                      )}
                      {job.locations?.length > 0 && (
                        <span className="text-xs text-gray-500">{job.locations.join(', ')}</span>
                      )}
                    </div>
                    <p className="text-gray-600 text-sm mt-2 line-clamp-2">{job.description}</p>
                  </div>
                  <div className="ml-4 flex flex-col items-end gap-2 shrink-0">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${job.status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {job.status}
                    </span>
                    <span className="text-xs text-gray-400">{job._count?.applications ?? 0} application(s)</span>
                    <button
                      onClick={() => editingJobId === job.id ? setEditingJobId(null) : startEdit(job)}
                      className="text-xs text-blue-600 hover:text-blue-800 border border-blue-200 hover:border-blue-400 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      {editingJobId === job.id ? 'Cancel' : '✏ Edit'}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-3">Posted {new Date(job.createdAt).toLocaleDateString()}</p>
              </div>

              {editingJobId === job.id && (
                <div className="border-t border-gray-100 bg-gray-50 p-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-4">Edit Job</h3>
                  <JobForm
                    formData={editForm}
                    setFormData={setEditForm}
                    onSubmit={handleEdit}
                    onCancel={() => setEditingJobId(null)}
                    err={editError}
                    submitLabel="Save Changes"
                    submitting={submitting}
                    organization={org}
                  />
                </div>
              )}
            </div>
          ))}
          {jobs.length === 0 && (
            <p className="text-center text-gray-400 py-12">No jobs yet. Create your first listing!</p>
          )}
        </div>
      )}
    </div>
  );
}
