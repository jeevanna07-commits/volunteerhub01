/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Check, Edit3, Plus, Users } from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  AttendanceStatus,
  UserProfile,
  VolunteerActivity,
  VolunteerRegistration,
} from '../types/volunteer';
import {
  createVolunteerActivity,
  updateVolunteerActivity,
  verifyParticipantAttendanceAndHours,
} from '../services/volunteerService';

interface OrganizerPortalProps {
  user: UserProfile;
  activities: VolunteerActivity[];
  registrations: VolunteerRegistration[];
  onUpgradeToOrganizer: () => Promise<void>;
  onRefresh: () => void;
}

export const OrganizerPortal: React.FC<OrganizerPortalProps> = ({
  user,
  activities,
  registrations,
  onUpgradeToOrganizer,
  onRefresh,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [selectedActivityForRoster, setSelectedActivityForRoster] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('Tree Planting & Environment');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('2026-11-25');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [maxCapacity, setMaxCapacity] = useState(25);
  const [imageUrl, setImageUrl] = useState('');

  // Attendance & Hours verification inputs per registration
  const [hoursDraft, setHoursDraft] = useState<Record<string, number>>({});
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const isAuthorizedOrganizer = user.role === 'organizer' || user.role === 'admin';

  if (!isAuthorizedOrganizer) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-6">
        <div className="bg-white border border-[#E2DEC9] rounded-2xl p-8 text-center space-y-4">
          <h2 className="text-2xl font-bold text-[#14261C]">
            Become an Authorized VolunteerHub Organizer
          </h2>
          <p className="text-sm text-[#47594E] max-w-xl mx-auto leading-relaxed">
            Organizers can publish local volunteering activities, manage volunteer capacity,
            coordinate participant rosters, record attendance, and verify completed service hours.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onUpgradeToOrganizer}
              className="px-6 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer"
            >
              Activate Organizer Role on My Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const myActivities =
    user.role === 'admin'
      ? activities
      : activities.filter((a) => a.organizerId === user.uid);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('Tree Planting & Environment');
    setLocation('');
    setEventDate('2026-11-25');
    setStartTime('09:00');
    setEndTime('12:00');
    setMaxCapacity(25);
    setImageUrl('');
    setEditingActivityId(null);
    setShowCreateForm(false);
  };

  const handleStartEdit = (act: VolunteerActivity) => {
    setEditingActivityId(act.id);
    setTitle(act.title);
    setDescription(act.description);
    setCategory(act.category);
    setLocation(act.location);
    setEventDate(act.eventDate);
    setStartTime(act.startTime);
    setEndTime(act.endTime);
    setMaxCapacity(act.maxCapacity);
    setImageUrl(act.imageUrl.startsWith('preset:') ? '' : act.imageUrl);
    setShowCreateForm(true);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setFeedbackBanner(null);
    setBusyAction('save_activity');

    try {
      if (editingActivityId) {
        await updateVolunteerActivity(editingActivityId, {
          title,
          description,
          category,
          location,
          eventDate,
          startTime,
          endTime,
          maxCapacity,
          imageUrl: imageUrl.trim() || 'preset:tree-planting',
        });
        setFeedbackBanner('Activity details updated.');
      } else {
        await createVolunteerActivity(user, {
          title,
          description,
          category,
          location,
          eventDate,
          startTime,
          endTime,
          maxCapacity,
          imageUrl: imageUrl.trim() || 'preset:tree-planting',
        });
        setFeedbackBanner('New volunteering activity published.');
      }
      resetForm();
      onRefresh();
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to save activity.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAttendanceAndHours = async (
    reg: VolunteerRegistration,
    attendance: AttendanceStatus
  ) => {
    setBusyAction(reg.id);
    setErrorBanner(null);
    setFeedbackBanner(null);
    const hrs =
      hoursDraft[reg.id] !== undefined
        ? hoursDraft[reg.id]
        : reg.hoursLogged > 0
        ? reg.hoursLogged
        : 3;

    try {
      await verifyParticipantAttendanceAndHours(
        reg,
        attendance,
        attendance === 'present' ? hrs : 0
      );
      setFeedbackBanner(
        attendance === 'present'
          ? `Verified ${hrs} volunteering hours for ${reg.userName}.`
          : `Updated attendance status for ${reg.userName}.`
      );
      onRefresh();
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to update attendance.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150 * 1024) {
      setErrorBanner(
        'Please select an image under 150 KB or paste an external image URL to respect Firestore document limits.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length <= 950) {
        setImageUrl(reader.result);
      } else {
        setErrorBanner(
          'Uploaded image data URI exceeds 1000-character schema limit. Please provide a direct image URL or use our category illustration.'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DEC9] pb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
            Organizer & Activity Management
          </h1>
          <p className="text-sm text-[#47594E] mt-1">
            Create volunteering events, manage capacity, track attendance, and verify volunteer
            service hours.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showCreateForm) {
              resetForm();
            } else {
              setShowCreateForm(true);
            }
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showCreateForm ? 'Close Activity Form' : 'Create Volunteering Activity'}</span>
        </button>
      </div>

      {feedbackBanner && (
        <div className="p-4 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#14532D] text-sm">
          {feedbackBanner}
        </div>
      )}

      {errorBanner && (
        <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-sm">
          {errorBanner}
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleSaveActivity}
          className="bg-white border border-[#E2DEC9] rounded-2xl p-6 md:p-8 space-y-5"
        >
          <h2 className="text-lg font-bold text-[#14261C]">
            {editingActivityId ? 'Edit Volunteering Activity' : 'Create New Volunteering Activity'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Activity Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Cedar Creek Watershed Sapling Planting"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Activity Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              >
                {ACTIVITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Event Location (Address or Park) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Forest Park Trailhead, Portland"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Maximum Volunteer Capacity *
              </label>
              <input
                type="number"
                required
                min={1}
                max={5000}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D] font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Event Date *
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D] font-mono-tabular"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#14261C] mb-1">
                  Starting Time *
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D] font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14261C] mb-1">
                  Ending Time *
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D] font-mono-tabular"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Activity Image URL (Optional — auto-uses curated category artwork if blank)
              </label>
              <input
                type="url"
                maxLength={1000}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/activity-banner.jpg"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14261C] mb-1">
                Or Upload Compact SVG/Icon File
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFileUpload}
                className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14261C] mb-1">
              Complete Activity Description & Instructions *
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what volunteers will do, what equipment is provided, and where to meet..."
              className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs font-semibold text-[#36493E] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyAction === 'save_activity'}
              className="px-6 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'save_activity'
                ? 'Saving...'
                : editingActivityId
                ? 'Save Activity Changes'
                : 'Publish Volunteering Activity'}
            </button>
          </div>
        </form>
      )}

      {/* Managed Activities & Participant Roster Table */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#14261C]">
          Managed Volunteering Activities ({myActivities.length})
        </h2>

        {myActivities.length === 0 ? (
          <div className="bg-white border border-[#E2DEC9] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#47594E]">
              You have not created any volunteering activities yet.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg cursor-pointer"
            >
              Create Your First Activity
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myActivities.map((act) => {
              const actRegistrations = registrations.filter(
                (r) => r.activityId === act.id && r.participationStatus !== 'cancelled'
              );
              const isRosterOpen = selectedActivityForRoster === act.id;

              return (
                <div
                  key={act.id}
                  className="bg-white border border-[#E2DEC9] rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6353] mb-1">
                        <span className="font-semibold text-[#15803D]">{act.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {act.eventDate} ({act.startTime}–{act.endTime})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Status: {act.status}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#14261C]">{act.title}</h3>
                      <p className="text-xs text-[#5C7065] mt-0.5">{act.location}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <span className="text-xs font-mono-tabular text-[#36493E] mr-2">
                        {act.registeredCount} / {act.maxCapacity} registered
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(act)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Activity</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedActivityForRoster(isRosterOpen ? null : act.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>
                          {isRosterOpen
                            ? 'Hide Volunteer Roster'
                            : `Manage Participants (${actRegistrations.length})`}
                        </span>
                      </button>
                    </div>
                  </div>

                  {isRosterOpen && (
                    <div className="pt-4 border-t border-[#EFECE2]">
                      <h4 className="text-xs font-bold text-[#14261C] mb-3">
                        Registered Volunteers & Attendance / Hours Verification
                      </h4>

                      {actRegistrations.length === 0 ? (
                        <p className="text-xs text-[#5C7065]">
                          No active volunteer registrations for this activity yet.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-[#E2DEC9] text-[#5C7065]">
                                <th className="py-2 pr-4 font-semibold">Volunteer</th>
                                <th className="py-2 px-4 font-semibold">Email</th>
                                <th className="py-2 px-4 font-semibold">Participation</th>
                                <th className="py-2 px-4 font-semibold">Attendance</th>
                                <th className="py-2 px-4 font-semibold text-right">
                                  Hours Completed
                                </th>
                                <th className="py-2 pl-4 font-semibold text-right">
                                  Verify Actions
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EFECE2]">
                              {actRegistrations.map((reg) => (
                                <tr key={reg.id} className="hover:bg-[#FAF8F3]">
                                  <td className="py-2.5 pr-4 font-medium text-[#14261C]">
                                    {reg.userName}
                                  </td>
                                  <td className="py-2.5 px-4 text-[#47594E]">{reg.userEmail}</td>
                                  <td className="py-2.5 px-4 text-[#36493E]">
                                    {reg.participationStatus}
                                  </td>
                                  <td className="py-2.5 px-4 font-medium text-[#15803D]">
                                    {reg.attendanceStatus}
                                  </td>
                                  <td className="py-2.5 px-4 text-right">
                                    <input
                                      type="number"
                                      min={1}
                                      max={50}
                                      disabled={reg.participationStatus === 'completed'}
                                      value={
                                        hoursDraft[reg.id] !== undefined
                                          ? hoursDraft[reg.id]
                                          : reg.hoursLogged > 0
                                          ? reg.hoursLogged
                                          : 3
                                      }
                                      onChange={(e) =>
                                        setHoursDraft((prev) => ({
                                          ...prev,
                                          [reg.id]: Number(e.target.value),
                                        }))
                                      }
                                      className="w-16 px-2 py-1 text-right font-mono-tabular bg-white border border-[#D8D3C2] rounded"
                                    />
                                  </td>
                                  <td className="py-2.5 pl-4 text-right space-x-2 whitespace-nowrap">
                                    {reg.participationStatus === 'completed' ? (
                                      <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                                        <Check className="w-3.5 h-3.5" />
                                        Verified ({reg.hoursLogged} hrs)
                                      </span>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          disabled={busyAction === reg.id}
                                          onClick={() =>
                                            handleAttendanceAndHours(reg, 'present')
                                          }
                                          className="px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded cursor-pointer disabled:opacity-50"
                                        >
                                          Mark Present & Verify Hours
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busyAction === reg.id}
                                          onClick={() =>
                                            handleAttendanceAndHours(reg, 'absent')
                                          }
                                          className="px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded cursor-pointer disabled:opacity-50"
                                        >
                                          Mark Absent
                                        </button>
                                      </>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
