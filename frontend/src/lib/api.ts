const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
export const BACKEND_URL = API_URL.replace(/\/api$/, '');

export const INDIAN_CITIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Pune', 'Hyderabad', 'Chennai', 'Remote'] as const;
export type IndianCity = typeof INDIAN_CITIES[number];

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

function handleUnauthorized() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
}

async function req<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (res.status === 401) { handleUnauthorized(); throw new Error('Unauthorized'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
    throw new Error(body.message ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

async function reqFormData<T>(path: string, formData: FormData): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { method: 'POST', headers, body: formData });
  if (res.status === 401) { handleUnauthorized(); throw new Error('Unauthorized'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
    throw new Error(body.message ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export interface Job {
  id: string;
  title: string;
  description: string;
  department: string;
  organization: string;
  minExperienceRequired: number;
  workplaceType: 'REMOTE' | 'HYBRID' | 'OFFICE';
  locations: string[];
  status: 'OPEN' | 'CLOSED';
  createdAt: string;
  postedBy?: { email: string };
  _count?: { applications: number };
}

export interface JobAuditLog {
  id: string;
  jobId: string;
  editedById: string;
  editedBy?: { email: string };
  editedFields: Record<string, { from: unknown; to: unknown }>;
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  fullName: string;
  phone?: string;
  yearsOfExperience: number;
  location: string;
  currentCtc: string;
  expectedCtc: string;
  noticePeriod: string;
  resumeUrl?: string;
  resumeFilePath?: string;
  isBookmarked: boolean;
  skills?: string[];
  openToRelocate?: boolean;
  status: 'APPLIED' | 'INTERVIEWING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
  job?: { title: string; department: string; status?: string };
  candidate?: { email: string };
}

export interface CandidateApplicationRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  department: string;
  status: string;
  isBookmarked: boolean;
  createdAt: string;
  skills?: string[];
}

export interface CandidateSearchResult {
  candidateId: string;
  email: string;
  fullName: string;
  phone?: string;
  location: string;
  yearsOfExperience: number;
  currentCtc: string;
  expectedCtc: string;
  noticePeriod: string;
  resumeUrl?: string;
  resumeFilePath?: string;
  skills: string[];
  applications: CandidateApplicationRecord[];
}

export interface CandidateProfile {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  yearsOfExperience: number;
  location: string;
  currentCtc: string;
  expectedCtc: string;
  noticePeriod: string;
  resumeUrl?: string;
  resumeFilePath?: string;
  skills: string[];
  preferredLocation?: string;
  openToWorkLocations: string[];
}

export interface SavedJob {
  id: string;
  jobId: string;
  userId: string;
  createdAt: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    role: 'HR' | 'CANDIDATE';
    organization?: string;
    displayName?: string;
  };
}

export type JobWithApplications = Job & {
  applications: (Application & { candidate: { email: string } })[];
};

export const api = {
  auth: {
    register: (data: { email: string; password: string; role: string; organization?: string }) =>
      req<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data: { email: string; password: string }) =>
      req<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  },
  jobs: {
    list: (status?: string) => req<Job[]>(`/jobs${status ? `?status=${status}` : ''}`),
    create: (data: {
      title: string;
      description: string;
      department: string;
      minExperienceRequired: number;
      status: string;
      workplaceType?: string;
      locations?: string[];
    }) => req<Job>('/jobs', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{
      title: string; description: string; department: string;
      minExperienceRequired: number; status: string;
      workplaceType: string; locations: string[];
    }>) => req<Job>(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    getAuditLog: (id: string) => req<JobAuditLog[]>(`/jobs/${id}/audit-log`),
  },
  applications: {
    create: (formData: FormData) => reqFormData<Application>('/applications', formData),
    listAll: () => req<Application[]>('/applications'),
    listMine: () => req<Application[]>('/applications/my'),
    updateStatus: (id: string, status: string) =>
      req<Application>(`/applications/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    toggleBookmark: (id: string) =>
      req<Application>(`/applications/${id}/bookmark`, { method: 'PATCH' }),
  },
  candidate: {
    getProfile: () => req<CandidateProfile | null>('/candidate/profile'),
    upsertProfile: (data: Omit<CandidateProfile, 'id' | 'userId' | 'resumeFilePath'>) =>
      req<CandidateProfile>('/candidate/profile', { method: 'PUT', body: JSON.stringify(data) }),
    savedJobs: {
      list: () => req<Job[]>('/candidate/saved-jobs'),
      save: (jobId: string) =>
        req<SavedJob>('/candidate/saved-jobs', { method: 'POST', body: JSON.stringify({ jobId }) }),
      remove: (jobId: string) =>
        req<void>(`/candidate/saved-jobs/${jobId}`, { method: 'DELETE' }),
    },
  },
  hr: {
    getJobsWithApplications: () => req<JobWithApplications[]>('/hr/jobs-with-applications'),
    sendBulkEmail: (jobId: string, data: { status: string; subject: string; body: string }) =>
      req<{ success: boolean; message: string; count: number }>(
        `/hr/jobs/${jobId}/bulk-email`, { method: 'POST', body: JSON.stringify(data) },
      ),
    searchCandidates: (query: string, skills?: string[]) => {
      const params = new URLSearchParams();
      if (query) params.set('query', query);
      if (skills?.length) params.set('skills', skills.join(','));
      return req<CandidateSearchResult[]>(`/hr/search-candidates?${params.toString()}`);
    },
  },
};
