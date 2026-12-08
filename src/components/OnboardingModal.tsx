/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  DEPARTMENT_OPTIONS,
  SEMESTER_OPTIONS,
  UserProfile,
  UserRole,
} from '../types/volunteer';

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: (updates: {
    fullName: string;
    department: string;
    semester: string;
    location: string;
    phone: string;
    interests: ActivityCategory[];
    introduction: string;
    role: UserRole;
    profileCompleted: boolean;
  }) => Promise<void>;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ profile, onComplete }) => {
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [department, setDepartment] = useState(
    profile.department || DEPARTMENT_OPTIONS[0]
  );
  const [semester, setSemester] = useState(
    profile.semester || SEMESTER_OPTIONS[0]
  );
  const [location, setLocation] = useState(profile.location || 'Main Campus');
  const [phone, setPhone] = useState(profile.phone || '');
  const [interests, setInterests] = useState<ActivityCategory[]>(
    profile.interests.length > 0 ? profile.interests : ['Tree Planting & Environment']
  );
  const [introduction, setIntroduction] = useState(profile.introduction || '');
  const [accountType, setAccountType] = useState<'volunteer' | 'organizer'>(
    profile.role === 'organizer' ? 'organizer' : 'volunteer'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (cat: ActivityCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat].slice(0, 10)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!department.trim()) {
      setError('Please select or enter your department.');
      return;
    }
    if (!semester.trim()) {
      setError('Please select your semester.');
      return;
    }
    if (!location.trim()) {
      setError('Please enter your city, campus, or neighborhood location.');
      return;
    }
    if (interests.length === 0) {
      setError('Please select at least one volunteering interest.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onComplete({
        fullName: fullName.trim(),
        department: department.trim(),
        semester: semester.trim(),
        location: location.trim(),
        phone: phone.trim(),
        interests,
        introduction: introduction.trim(),
        role: profile.role === 'admin' ? 'admin' : accountType,
        profileCompleted: true,
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to save profile. Please try again.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14261C]/80 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="bg-[#FAF8F3] border border-[#D8D3C2] rounded-2xl max-w-xl w-full p-6 md:p-8 shadow-2xl space-y-6 my-8">
        <div className="flex items-center gap-4 pb-4 border-b border-[#E2DEC9]">
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={fullName || profile.fullName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border-2 border-[#15803D]"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#15803D] text-white flex items-center justify-center font-bold text-lg">
              {(fullName || profile.fullName || 'V').charAt(0)}
            </div>
          )}
          <div>
            <div className="text-xs font-semibold text-[#15803D] mb-0.5">
              Step 1 of 1 · Complete Your Volunteer Profile
            </div>
            <h2 id="onboarding-title" className="text-xl font-bold text-[#14261C]">
              Welcome to VolunteerHub
            </h2>
            <p className="text-xs text-[#47594E]">
              Signed in with {profile.email} · Please enter your Name, Department, and Semester
              before continuing to Home
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Primary Academic / Volunteer Identity Fields: Name, Department, Semester */}
          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Department *
              </label>
              <select
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              >
                {DEPARTMENT_OPTIONS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Semester *
              </label>
              <select
                required
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              >
                {SEMESTER_OPTIONS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Location (Campus or City) *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Main Campus / Bengaluru"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +91 98765 43210"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>
          </div>

          {profile.role !== 'admin' && (
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1.5">
                Participation Role
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAE6D7] rounded-lg">
                <button
                  type="button"
                  onClick={() => setAccountType('volunteer')}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    accountType === 'volunteer'
                      ? 'bg-white text-[#14261C] shadow-xs'
                      : 'text-[#47594E] hover:text-[#14261C]'
                  }`}
                >
                  Student / Community Volunteer
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('organizer')}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    accountType === 'organizer'
                      ? 'bg-white text-[#14261C] shadow-xs'
                      : 'text-[#47594E] hover:text-[#14261C]'
                  }`}
                >
                  Event Organizer & Volunteer
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-1.5">
              Areas of Volunteering Interest *
            </label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_CATEGORIES.map((cat) => {
                const selected = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleInterest(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#36493E] border-[#D8D3C2] hover:border-[#15803D]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-1">
              Short Introduction (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={600}
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              placeholder="Tell us briefly about your volunteering goals..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-3 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving Profile...' : 'Save Profile & Continue to Home'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
