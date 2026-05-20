'use client';

import { useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { api, CandidateProfile, INDIAN_CITIES } from '@/lib/api';
import SkillInput from '@/components/SkillInput';

export default function CandidateProfilePage() {
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    fullName: '', phone: '', yearsOfExperience: 0, location: '',
    currentCtc: '', expectedCtc: '', noticePeriod: '', resumeUrl: '',
    skills: [] as string[], preferredLocation: '', openToWorkLocations: [] as string[],
  });

  useEffect(() => {
    api.candidate.getProfile()
      .then((p) => {
        if (p) {
          setProfile(p);
          setForm({
            fullName: p.fullName, phone: p.phone, yearsOfExperience: p.yearsOfExperience,
            location: p.location, currentCtc: p.currentCtc, expectedCtc: p.expectedCtc,
            noticePeriod: p.noticePeriod, resumeUrl: p.resumeUrl ?? '',
            skills: p.skills ?? [], preferredLocation: p.preferredLocation ?? '',
            openToWorkLocations: p.openToWorkLocations ?? [],
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = await api.candidate.upsertProfile({
        ...form,
        resumeUrl: form.resumeUrl || undefined,
        preferredLocation: form.preferredLocation || undefined,
      });
      setProfile(saved);
      toast.success('Profile saved successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save profile';
      setError(msg);
      toast.error(msg);
    } finally { setSaving(false); }
  }

  function toggleOpenTo(city: string) {
    setForm((prev) => ({
      ...prev,
      openToWorkLocations: prev.openToWorkLocations.includes(city)
        ? prev.openToWorkLocations.filter((c) => c !== city)
        : [...prev.openToWorkLocations, city],
    }));
  }

  if (loading) return (
    <div className="flex justify-center py-12">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">My Profile</h1>
      <p className="text-gray-500 text-sm mb-8">
        {profile ? 'Update your profile details.' : 'Set up your profile to prefill job applications automatically.'}
      </p>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Jane Doe" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="+91 98765 43210" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience</label>
              <input required type="number" min="0" step="0.5" value={form.yearsOfExperience}
                onChange={(e) => setForm({ ...form, yearsOfExperience: parseFloat(e.target.value) || 0 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Location</label>
              <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Mumbai, Maharashtra" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current CTC</label>
              <input required value={form.currentCtc} onChange={(e) => setForm({ ...form, currentCtc: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., 6.5 LPA" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected CTC</label>
              <input required value={form.expectedCtc} onChange={(e) => setForm({ ...form, expectedCtc: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., 10.0 LPA" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notice Period <span className="text-gray-400 font-normal">(in days)</span>
              </label>
              <input required value={form.noticePeriod} onChange={(e) => setForm({ ...form, noticePeriod: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. 30, 60, 90 or Immediate" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resume URL <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input type="url" value={form.resumeUrl} onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="https://linkedin.com/in/your-profile" />
            </div>
          </div>

          {/* Preferred Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Work Location</label>
            <select value={form.preferredLocation} onChange={(e) => setForm({ ...form, preferredLocation: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">— Select a city —</option>
              {INDIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Open to work locations */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Open to Work In <span className="text-gray-400 font-normal">(select all that apply)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INDIAN_CITIES.map((city) => {
                const selected = form.openToWorkLocations.includes(city);
                return (
                  <button key={city} type="button" onClick={() => toggleOpenTo(city)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      selected ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
                    }`}>
                    {city}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skills */}
          <SkillInput
            label="Skills"
            value={form.skills}
            onChange={(skills) => setForm({ ...form, skills })}
          />

          <button type="submit" disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors">
            {saving ? 'Saving…' : profile ? 'Update Profile' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
