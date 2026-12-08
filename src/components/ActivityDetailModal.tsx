/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityFeedback,
  formatDisplayDate,
  getGoogleMapsDirectionsUrl,
  getOfficialUrlForOpportunity,
  UserProfile,
  VolunteerActivity,
  VolunteerRegistration,
} from '../types/volunteer';
import { ActivityArtwork } from './ActivityArtwork';

interface ActivityDetailModalProps {
  activity: VolunteerActivity | null;
  user: UserProfile | null;
  registration?: VolunteerRegistration;
  feedbacks: ActivityFeedback[];
  userLat?: number;
  userLng?: number;
  onClose: () => void;
  onJoin: (activity: VolunteerActivity) => Promise<void>;
  onCancel: (activity: VolunteerActivity) => Promise<void>;
  onSubmitFeedback: (
    activity: VolunteerActivity,
    rating: number,
    comments: string
  ) => Promise<void>;
  onRequireSignIn: () => void;
  onVisitOfficialSite?: (activity: VolunteerActivity) => void;
  busy: boolean;
}

export const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({
  activity,
  user,
  registration,
  feedbacks,
  userLat,
  userLng,
  onClose,
  onJoin,
  onCancel,
  onSubmitFeedback,
  onRequireSignIn,
  onVisitOfficialSite,
  busy,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!activity) return null;

  const official = getOfficialUrlForOpportunity({
    organizerName: activity.organizerName,
    category: activity.category,
    officialUrl: activity.officialUrl,
  });

  const remainingSlots = Math.max(0, activity.maxCapacity - activity.registeredCount);
  const isFull = remainingSlots === 0;
  const registrationDeadline = activity.registrationDeadline || activity.eventDate;
  const mapsNavUrl = getGoogleMapsDirectionsUrl(
    activity.location,
    activity.latitude,
    activity.longitude,
    userLat,
    userLng
  );

  const isRegistered =
    registration &&
    (registration.participationStatus === 'registered' ||
      registration.participationStatus === 'completed');
  const isCompleted =
    registration?.participationStatus === 'completed' || activity.status === 'completed';

  const activityFeedbacks = feedbacks.filter(
    (f) => f.activityId === activity.id && f.status === 'published'
  );

  const handleJoinClick = async () => {
    setActionError(null);
    setActionMessage(null);
    if (!user) {
      onRequireSignIn();
      return;
    }
    try {
      await onJoin(activity);
      setActionMessage(
        'Saved to your VolunteerHub Dashboard! Click "Join Now" to complete registration on the official organization website.'
      );
    } catch (err: any) {
      setActionError(err?.message || 'Unable to register for activity.');
    }
  };

  const handleCancelClick = async () => {
    setActionError(null);
    setActionMessage(null);
    try {
      await onCancel(activity);
      setActionMessage('Your registration for this event has been cancelled.');
    } catch (err: any) {
      setActionError(err?.message || 'Unable to cancel registration.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || comments.trim().length < 3) return;
    setSubmittingReview(true);
    setActionError(null);
    try {
      await onSubmitFeedback(activity, rating, comments.trim());
      setComments('');
      setReviewSuccess(true);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to submit feedback.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
    >
      <div className="bg-[#FAF8F3] border border-[#D8D3C2] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Top Media Header */}
        <div className="relative h-64 w-full">
          <ActivityArtwork
            category={activity.category}
            imageUrl={activity.imageUrl}
            title={activity.title}
            alt={activity.title}
            className="w-full h-full"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity details"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6353] mb-2">
              <span className="font-semibold text-[#15803D]">{activity.category}</span>
              <span aria-hidden="true">·</span>
              <span>Organized by {activity.organizerName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#15803D]">{official.verificationBadge}</span>
              {typeof activity.distanceKm === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-semibold text-[#0284C7]">
                    {activity.distanceKm} km from your location
                  </span>
                </>
              )}
            </div>
            <h2
              id="activity-modal-title"
              className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight"
            >
              {activity.title}
            </h2>
          </div>

          {actionMessage && (
            <div className="p-4 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#14532D] text-sm flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{actionMessage}</span>
            </div>
          )}

          {actionError && (
            <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-sm">
              {actionError}
            </div>
          )}

          {/* Event Key Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-white border border-[#E2DEC9]">
            <div>
              <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Event Date</span>
              </div>
              <div className="text-sm font-semibold text-[#14261C] font-mono-tabular">
                {formatDisplayDate(activity.eventDate)} ({activity.eventDate})
              </div>
            </div>

            <div>
              <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Time &amp; Deadline</span>
              </div>
              <div className="text-sm font-semibold text-[#14261C] font-mono-tabular">
                {activity.startTime} – {activity.endTime}
              </div>
              <div className="text-[11px] text-[#5C7065] font-mono-tabular">
                Apply by: {registrationDeadline}
              </div>
            </div>

            <div>
              <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Open Slots</span>
              </div>
              <div className="text-sm font-semibold text-[#14261C] font-mono-tabular">
                {remainingSlots} / {activity.maxCapacity} open
              </div>
            </div>

            <div>
              <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#15803D]" />
                <span>NGO / Organizer</span>
              </div>
              <div className="text-sm font-semibold text-[#14261C] truncate">
                {activity.organizerName}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start justify-between gap-2.5 text-sm text-[#2E4035] bg-white p-4 rounded-xl border border-[#E2DEC9]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#14261C] block">Meeting Location</span>
                  <span className="text-xs text-[#47594E]">{activity.location}</span>
                </div>
              </div>
              <a
                href={mapsNavUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#DCFCE7] hover:bg-[#BBF7D0] rounded-lg inline-flex items-center gap-1 shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Google Maps</span>
              </a>
            </div>

            <div className="flex items-start gap-2.5 text-sm text-[#2E4035] bg-white p-4 rounded-xl border border-[#E2DEC9]">
              <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#14261C] block">
                  Eligibility &amp; Verification
                </span>
                <span className="text-xs text-[#47594E]">
                  {activity.eligibility ||
                    'Open to community volunteers, students, and citizens aged 16+.'}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-base font-semibold text-[#14261C] mb-2">
              About This Volunteering Opportunity
            </h3>
            <p className="text-sm md:text-base text-[#36493E] leading-relaxed whitespace-pre-line">
              {activity.description}
            </p>
          </div>

          {/* Official Website Redirection Callout */}
          {official.isValid ? (
            <div className="p-5 rounded-2xl bg-[#ECFDF5] border border-[#86EFAC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                  {official.verificationBadge} · External Registration Portal
                </div>
                <div className="text-sm font-bold text-[#14261C]">
                  {official.ngoName} ({official.domainLabel})
                </div>
                <p className="text-xs text-[#36493E]">
                  Clicking <strong>&ldquo;Join Now&rdquo;</strong> opens the official registration
                  webpage (<span className="font-mono-tabular">{official.domainLabel}</span>) in a
                  new tab while keeping VolunteerHub open.
                </p>
              </div>

              <a
                href={official.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onVisitOfficialSite?.(activity)}
                className="px-5 py-3 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <span>Join Now ({official.domainLabel})</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-medium flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Registration link currently unavailable.</span>
            </div>
          )}

          {/* Dashboard Bookmarking & Attendance Tracking Bar */}
          <div className="pt-4 border-t border-[#E2DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[#47594E]">
              {isRegistered ? (
                <span className="font-semibold text-[#15803D]">
                  Saved in your VolunteerHub Dashboard ({registration?.attendanceStatus} attendance).
                </span>
              ) : (
                <span>
                  Also track this opportunity in your personal VolunteerHub Dashboard:
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {isCompleted ? (
                <span className="px-4 py-2.5 text-xs font-semibold bg-[#DCFCE7] text-[#14532D] rounded-lg">
                  Activity Completed
                </span>
              ) : isRegistered ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCancelClick}
                  className="px-5 py-2.5 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Removing...' : 'Remove from Dashboard'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isFull || busy}
                  onClick={handleJoinClick}
                  className="px-5 py-2.5 text-xs font-semibold text-[#14261C] bg-white border border-[#D8D3C2] hover:bg-[#F3EFE4] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {busy
                    ? 'Saving...'
                    : !user
                      ? 'Sign In to Save to Dashboard'
                      : 'Track in My Dashboard'}
                </button>
              )}
            </div>
          </div>

          {/* Community Feedback & Reviews Section */}
          <div className="pt-6 border-t border-[#E2DEC9] space-y-4">
            <h3 className="text-base font-semibold text-[#14261C]">
              Volunteer Feedback &amp; Reviews ({activityFeedbacks.length})
            </h3>

            {activityFeedbacks.length === 0 ? (
              <p className="text-xs text-[#5C7065]">
                No volunteer reviews submitted for this activity yet.
              </p>
            ) : (
              <div className="space-y-3">
                {activityFeedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-4 rounded-xl bg-white border border-[#E2DEC9] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs text-[#47594E]">
                      <span className="font-semibold text-[#14261C]">{fb.userName}</span>
                      <span className="font-mono-tabular text-[#D97706]">
                        {'★'.repeat(fb.rating)}
                        {'☆'.repeat(Math.max(0, 5 - fb.rating))} ({fb.rating}/5)
                      </span>
                    </div>
                    <p className="text-sm text-[#36493E]">{fb.comments}</p>
                  </div>
                ))}
              </div>
            )}

            {user && (
              <form
                onSubmit={handleReviewSubmit}
                className="p-4 rounded-xl bg-white border border-[#E2DEC9] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#14261C]">
                    Share Your Experience or Feedback
                  </label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className={`p-1 cursor-pointer ${
                          num <= rating ? 'text-[#D97706]' : 'text-[#CBD5E1]'
                        }`}
                        aria-label={`Rate ${num} stars`}
                      >
                        <Star className="w-4 h-4 fill-current" />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={2}
                  maxLength={1000}
                  placeholder="Write a helpful note about this volunteering activity..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  required
                />
                <div className="flex items-center justify-between">
                  {reviewSuccess ? (
                    <span className="text-xs text-[#15803D] font-medium">
                      Thank you! Your review has been published.
                    </span>
                  ) : (
                    <span className="text-xs text-[#5C7065]">
                      Publicly visible to community members
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={submittingReview || comments.trim().length < 3}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {submittingReview ? 'Submitting...' : 'Post Feedback'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
