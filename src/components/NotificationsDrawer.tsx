/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bell, Check, Sliders, X } from 'lucide-react';
import { VolunteerNotification } from '../types/volunteer';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: VolunteerNotification[];
  onClose: () => void;
  onMarkAsRead: (id: string) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  onClose,
  onMarkAsRead,
  onMarkAllAsRead,
}) => {
  const [prefs, setPrefs] = useState({
    nearbyOpportunities: true,
    upcomingReminders: true,
    communityActivities: true,
    registrationConfirmations: true,
    scheduleUpdates: true,
  });

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF8F3] h-full border-l border-[#D8D3C2] flex flex-col justify-between overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-white border-b border-[#E2DEC9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#15803D]" />
            <h2 className="text-base font-bold text-[#14261C]">
              Community Notifications ({unreadCount} unread)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-[#F4F1E8] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 text-[#36493E]" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {notifications.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-xl p-8 text-center space-y-2">
              <div className="text-sm font-bold text-[#14261C]">All Caught Up</div>
              <p className="text-xs text-[#5C7065]">
                New nearby volunteering opportunities, community announcements, and registration
                confirmations will appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border transition-colors ${
                  n.read
                    ? 'bg-white border-[#E2DEC9] text-[#47594E]'
                    : 'bg-[#F0FDF4] border-[#86EFAC] text-[#14261C]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold text-[#14261C]">{n.title}</div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkAsRead(n.id)}
                      className="text-[11px] font-semibold text-[#15803D] hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Read</span>
                    </button>
                  )}
                </div>
                <p className="text-xs mt-1 leading-relaxed">{n.message}</p>
              </div>
            ))
          )}

          {/* Notification Preferences Card */}
          <div className="bg-white border border-[#E2DEC9] rounded-xl p-4 space-y-3 mt-6">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#14261C]">
              <Sliders className="w-3.5 h-3.5 text-[#15803D]" />
              <span>Alert Preferences</span>
            </div>
            {(
              [
                { key: 'nearbyOpportunities', label: 'New volunteering opportunities near me' },
                { key: 'upcomingReminders', label: 'Upcoming volunteer event reminders' },
                { key: 'communityActivities', label: 'New activities in joined communities' },
                { key: 'registrationConfirmations', label: 'Event registration confirmations' },
                { key: 'scheduleUpdates', label: 'Event schedule updates' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between text-xs text-[#36493E] cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={() =>
                    setPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                  }
                  className="accent-[#15803D] rounded cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
