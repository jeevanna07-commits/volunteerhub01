/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ActivityFeedback,
  ActivityStatus,
  UserProfile,
  UserRole,
  VolunteerActivity,
  VolunteerHourRecord,
  VolunteerRegistration,
} from '../types/volunteer';
import {
  deleteFeedbackItem,
  updateUserProfileData,
  updateVolunteerActivity,
} from '../services/volunteerService';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';

interface AdminPortalProps {
  currentUser: UserProfile;
  users: UserProfile[];
  activities: VolunteerActivity[];
  registrations: VolunteerRegistration[];
  hourRecords: VolunteerHourRecord[];
  feedbacks: ActivityFeedback[];
  onRefresh: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  currentUser,
  users,
  activities,
  registrations,
  hourRecords,
  feedbacks,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'activities' | 'users' | 'registrations' | 'feedback'>(
    'activities'
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAuthorizedAdmin =
    currentUser.role === 'admin' || currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-3xl mx-auto py-14 px-6">
        <div className="bg-white border border-[#E2DEC9] rounded-2xl p-8 text-center space-y-3">
          <h2 className="text-xl font-bold text-[#14261C]">Administrator Access Restricted</h2>
          <p className="text-sm text-[#47594E]">
            This dashboard is restricted to authorized VolunteerHub platform administrators.
          </p>
        </div>
      </div>
    );
  }

  const totalCompletedHours = hourRecords
    .filter((h) => h.verificationStatus === 'verified')
    .reduce((acc, item) => acc + Number(item.hoursCompleted || 0), 0);

  const handleActivityStatus = async (activityId: string, status: ActivityStatus) => {
    setBusyId(activityId);
    setStatusMessage(null);
    try {
      await updateVolunteerActivity(activityId, { status });
      setStatusMessage(`Activity status updated to "${status}".`);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleUserRoleChange = async (targetUid: string, role: UserRole) => {
    setBusyId(targetUid);
    setStatusMessage(null);
    try {
      await updateUserProfileData(targetUid, { role });
      setStatusMessage(`Updated user role to "${role}".`);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleUserAccountStatus = async (
    targetUid: string,
    accountStatus: 'active' | 'suspended'
  ) => {
    setBusyId(targetUid);
    setStatusMessage(null);
    try {
      await updateUserProfileData(targetUid, { accountStatus });
      setStatusMessage(`Updated user account status to "${accountStatus}".`);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    setBusyId(feedbackId);
    setStatusMessage(null);
    try {
      await deleteFeedbackItem(feedbackId);
      setStatusMessage('Removed feedback entry.');
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="border-b border-[#E2DEC9] pb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
          Platform Administration Console
        </h1>
        <p className="text-sm text-[#47594E] mt-1">
          Monitor community impact metrics, manage users and organizers, approve activities, and
          moderate platform feedback.
        </p>
      </div>

      {/* 4-Column Admin KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1">Total Registered Users</div>
          <div className="text-2xl font-bold text-[#14261C] font-mono-tabular">
            { Math.max(users.length, 1) }
          </div>
        </div>
        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1">Total Volunteering Activities</div>
          <div className="text-2xl font-bold text-[#14261C] font-mono-tabular">
            {activities.length}
          </div>
        </div>
        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1">Total Volunteer Registrations</div>
          <div className="text-2xl font-bold text-[#14261C] font-mono-tabular">
            {registrations.length}
          </div>
        </div>
        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1">Total Verified Volunteering Hours</div>
          <div className="text-2xl font-bold text-[#15803D] font-mono-tabular">
            {totalCompletedHours} hrs
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#14532D] text-xs font-medium">
          {statusMessage}
        </div>
      )}

      {/* Segmented Control Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6D7] rounded-xl w-fit">
        {(
          [
            { id: 'activities', label: `Manage Activities (${activities.length})` },
            { id: 'users', label: `Manage Users & Organizers (${users.length})` },
            { id: 'registrations', label: `Monitor Registrations (${registrations.length})` },
            { id: 'feedback', label: `Moderate Feedback (${feedbacks.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-[#14261C] shadow-xs'
                : 'text-[#47594E] hover:text-[#14261C]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Manage Activities */}
      {activeTab === 'activities' && (
        <div className="bg-white border border-[#E2DEC9] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2DEC9] text-[#5C7065] bg-[#FAF8F3]">
                <th className="py-3 px-4 font-semibold">Activity Title</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Organizer</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold text-right">Capacity</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE2]">
              {activities.map((act) => (
                <tr key={act.id} className="hover:bg-[#FAF8F3]">
                  <td className="py-3 px-4 font-semibold text-[#14261C]">{act.title}</td>
                  <td className="py-3 px-4 text-[#47594E]">{act.category}</td>
                  <td className="py-3 px-4 text-[#47594E]">{act.organizerName}</td>
                  <td className="py-3 px-4 font-mono-tabular text-[#47594E]">{act.eventDate}</td>
                  <td className="py-3 px-4 font-mono-tabular text-right text-[#14261C]">
                    {act.registeredCount} / {act.maxCapacity}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#15803D]">{act.status}</td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={busyId === act.id || act.status === 'approved'}
                      onClick={() => handleActivityStatus(act.id, 'approved')}
                      className="px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] rounded cursor-pointer disabled:opacity-40"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === act.id || act.status === 'completed'}
                      onClick={() => handleActivityStatus(act.id, 'completed')}
                      className="px-2.5 py-1 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] rounded cursor-pointer disabled:opacity-40"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      disabled={busyId === act.id || act.status === 'rejected'}
                      onClick={() => handleActivityStatus(act.id, 'rejected')}
                      className="px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded cursor-pointer disabled:opacity-40"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Manage Users & Organizers */}
      {activeTab === 'users' && (
        <div className="bg-white border border-[#E2DEC9] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2DEC9] text-[#5C7065] bg-[#FAF8F3]">
                <th className="py-3 px-4 font-semibold">Full Name</th>
                <th className="py-3 px-4 font-semibold">Department & Semester</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Verified Hours</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Role & Account Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE2]">
              {users.map((u) => (
                <tr key={u.uid} className="hover:bg-[#FAF8F3]">
                  <td className="py-3 px-4 font-semibold text-[#14261C]">{u.fullName}</td>
                  <td className="py-3 px-4 text-[#47594E]">
                    {u.department ? `${u.department} · ${u.semester || '—'}` : '—'}
                  </td>
                  <td className="py-3 px-4 text-[#47594E]">{u.email}</td>
                  <td className="py-3 px-4 text-[#47594E]">{u.location || '—'}</td>
                  <td className="py-3 px-4 font-medium text-[#15803D]">{u.role}</td>
                  <td className="py-3 px-4 font-mono-tabular text-right">{u.totalHours} hrs</td>
                  <td className="py-3 px-4 text-[#36493E]">{u.accountStatus}</td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <select
                      aria-label={`Change role for ${u.fullName}`}
                      value={u.role}
                      disabled={busyId === u.uid}
                      onChange={(e) => handleUserRoleChange(u.uid, e.target.value as UserRole)}
                      className="px-2 py-1 text-xs bg-[#FAF8F3] border border-[#D8D3C2] rounded"
                    >
                      <option value="volunteer">Volunteer</option>
                      <option value="organizer">Organizer</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      disabled={busyId === u.uid}
                      onClick={() =>
                        handleUserAccountStatus(
                          u.uid,
                          u.accountStatus === 'active' ? 'suspended' : 'active'
                        )
                      }
                      className="px-2.5 py-1 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded cursor-pointer"
                    >
                      {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Monitor Registrations */}
      {activeTab === 'registrations' && (
        <div className="bg-white border border-[#E2DEC9] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2DEC9] text-[#5C7065] bg-[#FAF8F3]">
                <th className="py-3 px-4 font-semibold">Volunteer</th>
                <th className="py-3 px-4 font-semibold">Activity</th>
                <th className="py-3 px-4 font-semibold">Event Date</th>
                <th className="py-3 px-4 font-semibold">Participation Status</th>
                <th className="py-3 px-4 font-semibold">Attendance</th>
                <th className="py-3 px-4 font-semibold text-right">Logged Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE2]">
              {registrations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#5C7065]">
                    No volunteer registrations recorded yet.
                  </td>
                </tr>
              ) : (
                registrations.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3 px-4 font-semibold text-[#14261C]">{r.userName}</td>
                    <td className="py-3 px-4 text-[#47594E]">{r.activityTitle}</td>
                    <td className="py-3 px-4 font-mono-tabular text-[#47594E]">
                      {r.activityDate}
                    </td>
                    <td className="py-3 px-4 text-[#15803D] font-medium">
                      {r.participationStatus}
                    </td>
                    <td className="py-3 px-4 text-[#36493E]">{r.attendanceStatus}</td>
                    <td className="py-3 px-4 font-mono-tabular text-right">
                      {r.hoursLogged} hrs
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Moderate Feedback */}
      {activeTab === 'feedback' && (
        <div className="bg-white border border-[#E2DEC9] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2DEC9] text-[#5C7065] bg-[#FAF8F3]">
                <th className="py-3 px-4 font-semibold">Author</th>
                <th className="py-3 px-4 font-semibold">Activity</th>
                <th className="py-3 px-4 font-semibold">Rating</th>
                <th className="py-3 px-4 font-semibold">Comments</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE2]">
              {feedbacks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#5C7065]">
                    No volunteer feedback submissions yet.
                  </td>
                </tr>
              ) : (
                feedbacks.map((fb) => (
                  <tr key={fb.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3 px-4 font-semibold text-[#14261C]">{fb.userName}</td>
                    <td className="py-3 px-4 text-[#47594E]">{fb.activityTitle}</td>
                    <td className="py-3 px-4 font-mono-tabular text-[#D97706]">
                      {fb.rating} / 5
                    </td>
                    <td className="py-3 px-4 text-[#36493E] max-w-md truncate">{fb.comments}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === fb.id}
                        onClick={() => handleDeleteFeedback(fb.id)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded cursor-pointer"
                      >
                        Remove Feedback
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
