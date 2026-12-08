/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Camera, ShieldCheck, Trash2 } from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  DEPARTMENT_OPTIONS,
  PREFERRED_ACTIVITY_OPTIONS,
  SEMESTER_OPTIONS,
  UserProfile,
  VolunteerHourRecord,
  VolunteerRegistration,
} from '../types/volunteer';
import {
  deleteUserAccountAndData,
  updateUserProfileData,
  uploadProfilePicture,
} from '../services/volunteerService';

interface UserProfileViewProps {
  profile: UserProfile;
  registrations: VolunteerRegistration[];
  hourRecords: VolunteerHourRecord[];
  onRefreshProfile: () => Promise<void>;
  onAccountDeleted: () => Promise<void>;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  profile,
  registrations,
  hourRecords,
  onRefreshProfile,
  onAccountDeleted,
}) => {
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [age, setAge] = useState<string>(profile.age ? String(profile.age) : '');
  const [department, setDepartment] = useState(
    profile.department || DEPARTMENT_OPTIONS[0]
  );
  const [semester, setSemester] = useState(
    profile.semester || SEMESTER_OPTIONS[0]
  );
  const [location, setLocation] = useState(profile.location || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [interests, setInterests] = useState<ActivityCategory[]>(profile.interests || []);
  const [preferredActivities, setPreferredActivities] = useState<string[]>(
    profile.preferredActivities || []
  );
  const [introduction, setIntroduction] = useState(profile.introduction || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>(profile.photoURL || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const myRegistrations = registrations.filter((r) => r.userId === profile.uid);
  const myVerifiedHours = hourRecords
    .filter((h) => h.userId === profile.uid && h.verificationStatus === 'verified')
    .reduce((sum, r) => sum + Number(r.hoursCompleted || 0), 0);

  const toggleInterest = (cat: ActivityCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat].slice(0, 10)
    );
  };

  const togglePreferredActivity = (item: string) => {
    setPreferredActivities((prev) =>
      prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item].slice(0, 10)
    );
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !department.trim() || !semester.trim()) {
      setErrorNotice('Name, Department, and Semester are required.');
      return;
    }
    setSaving(true);
    setSavedNotice(null);
    setErrorNotice(null);
    try {
      let uploadedPhotoUrl = profile.photoURL || '';
      if (photoFile) {
        uploadedPhotoUrl = await uploadProfilePicture(profile.uid, photoFile);
      }

      const parsedAge = age.trim() ? Number(age.trim()) : undefined;

      await updateUserProfileData(profile.uid, {
        fullName: fullName.trim(),
        photoURL: uploadedPhotoUrl,
        ...(parsedAge && Number.isFinite(parsedAge) ? { age: parsedAge } : {}),
        department: department.trim(),
        semester: semester.trim(),
        location: location.trim(),
        phone: phone.trim(),
        interests,
        preferredActivities,
        introduction: introduction.trim(),
        profileCompleted: true,
      });
      await onRefreshProfile();
      setSavedNotice(
        'Your volunteer profile (Name, Age, Location, Interests & Preferred Activities) has been saved to Firebase Firestore.'
      );
    } catch (err: any) {
      setErrorNotice(err?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmAccountDelete = async () => {
    setSaving(true);
    try {
      await deleteUserAccountAndData(profile.uid);
      await onAccountDeleted();
    } catch (err: any) {
      setErrorNotice(err?.message || 'Unable to delete account data.');
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="border-b border-[#E2DEC9] pb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
          Volunteer Profile &amp; Firebase Account Settings
        </h1>
        <p className="text-sm text-[#47594E] mt-1">
          Manage your profile photo, personal details, location, volunteering interests, and preferred activities stored in Cloud Firestore.
        </p>
      </div>

      {/* Profile Header & Summary Card */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EFECE2]">
          <div className="flex items-center gap-4">
            <label className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-[#15803D] bg-[#ECFDF5] flex items-center justify-center cursor-pointer group shrink-0">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[#15803D] font-bold text-xl">
                  {profile.fullName.charAt(0)}
                </span>
              )}
              <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Camera className="w-4 h-4" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
            <div>
              <h2 className="text-xl font-bold text-[#14261C]">{profile.fullName}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#47594E] mt-1">
                <span className="font-semibold text-[#15803D]">
                  {profile.department || 'Department not set'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#14261C]">
                  {profile.semester || 'Semester not set'}
                </span>
                {profile.age && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Age: {profile.age}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {Math.max(profile.totalHours, myVerifiedHours)} Verified Hours
                </span>
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
            <ShieldCheck className="w-4 h-4" />
            <span>Firebase UID Verified</span>
          </div>
        </div>

        {/* Summary Cards: Academic & Firebase Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DEC9]">
            <div className="text-[#5C7065] mb-1">Email Address</div>
            <div className="font-semibold text-[#14261C] truncate">{profile.email}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DEC9]">
            <div className="text-[#5C7065] mb-1">Firebase UID</div>
            <div className="font-mono-tabular font-semibold text-[#14261C] truncate">
              {profile.uid}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DEC9]">
            <div className="text-[#5C7065] mb-1">GPS Coordinates</div>
            <div className="font-mono-tabular font-semibold text-[#14261C] truncate">
              {typeof profile.latitude === 'number' && typeof profile.longitude === 'number'
                ? `${profile.latitude.toFixed(4)}, ${profile.longitude.toFixed(4)}`
                : 'Permission not set'}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DEC9]">
            <div className="text-[#5C7065] mb-1">Last Login</div>
            <div className="font-mono-tabular font-semibold text-[#14261C] truncate">
              {(profile.lastLoginAt || profile.createdAt || '').slice(0, 10) || 'Today'}
            </div>
          </div>
        </div>

        {savedNotice && (
          <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#14532D] text-xs font-medium">
            {savedNotice}
          </div>
        )}

        {errorNotice && (
          <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-medium">
            {errorNotice}
          </div>
        )}

        {/* Editable Volunteer Profile Form */}
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Age (Optional)
              </label>
              <input
                type="number"
                min={12}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 20"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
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
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Department *
              </label>
              <select
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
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
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              >
                {SEMESTER_OPTIONS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Location (City, State, Country)
              </label>
              <input
                type="text"
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Kolar, Karnataka, India"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-2">
              Volunteering Areas of Interest (All 10 Categories)
            </label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_CATEGORIES.map((cat) => {
                const active = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleInterest(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#FAF8F3] text-[#36493E] border-[#D8D3C2] hover:border-[#15803D]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-2">
              Preferred Volunteer Activities
            </label>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_ACTIVITY_OPTIONS.map((item) => {
                const active = preferredActivities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => togglePreferredActivity(item)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-[#FAF8F3] text-[#36493E] border-[#D8D3C2] hover:border-[#0284C7]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-1">
              Short Personal Introduction
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              placeholder="Share your skills, availability, or community interests..."
              className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving to Firebase...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Participation History Table */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#14261C]">
          Participation History ({myRegistrations.length})
        </h2>

        {myRegistrations.length === 0 ? (
          <p className="text-xs text-[#5C7065]">
            You have not joined any volunteering activities yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2DEC9] text-[#5C7065]">
                  <th className="py-2.5 pr-4 font-semibold">Activity Title</th>
                  <th className="py-2.5 px-4 font-semibold">Location</th>
                  <th className="py-2.5 px-4 font-semibold">Event Date</th>
                  <th className="py-2.5 px-4 font-semibold">Participation Status</th>
                  <th className="py-2.5 px-4 font-semibold">Attendance</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Verified Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE2]">
                {myRegistrations.map((reg) => (
                  <tr key={reg.id}>
                    <td className="py-2.5 pr-4 font-semibold text-[#14261C]">
                      {reg.activityTitle}
                    </td>
                    <td className="py-2.5 px-4 text-[#47594E]">{reg.activityLocation}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-[#47594E]">
                      {reg.activityDate}
                    </td>
                    <td className="py-2.5 px-4 text-[#15803D] font-medium">
                      {reg.participationStatus}
                    </td>
                    <td className="py-2.5 px-4 text-[#36493E]">{reg.attendanceStatus}</td>
                    <td className="py-2.5 pl-4 font-mono-tabular text-right">
                      {reg.hoursLogged} hrs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Privacy & Data Removal Section */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#991B1B]">Account Deletion &amp; Personal Data Removal</h3>
          <p className="text-xs text-[#47594E] mt-0.5">
            Permanently delete your Firebase user account, profile data, and registration records from VolunteerHub.
          </p>
        </div>

        {!confirmDeleteOpen ? (
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account &amp; Personal Data</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmAccountDelete}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-[#36493E] bg-[#EAE6D7] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
