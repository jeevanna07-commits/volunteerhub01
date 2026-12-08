/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  formatDisplayDate,
  getGoogleMapsDirectionsUrl,
  getOfficialUrlForOpportunity,
  VolunteerActivity,
  VolunteerRegistration,
} from '../types/volunteer';
import { ActivityArtwork } from './ActivityArtwork';

interface ActivityCardProps {
  activity: VolunteerActivity;
  registration?: VolunteerRegistration;
  distanceKm?: number;
  userLat?: number;
  userLng?: number;
  onViewDetails: (activity: VolunteerActivity) => void;
  onJoinActivity: (activity: VolunteerActivity) => void;
  onCancelRegistration?: (activity: VolunteerActivity) => void;
  onVisitOfficialSite?: (activity: VolunteerActivity) => void;
  busyId?: string | null;
}

export const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  distanceKm,
  userLat,
  userLng,
  onViewDetails,
  onVisitOfficialSite,
}) => {
  const official = getOfficialUrlForOpportunity({
    organizerName: activity.organizerName,
    category: activity.category,
    officialUrl: activity.officialUrl,
  });

  const effectiveDistanceKm =
    typeof distanceKm === 'number' && Number.isFinite(distanceKm)
      ? distanceKm
      : typeof activity.distanceKm === 'number' && Number.isFinite(activity.distanceKm)
        ? activity.distanceKm
        : undefined;

  const displayDistance =
    typeof effectiveDistanceKm === 'number' ? `${effectiveDistanceKm} km away` : null;

  const remainingSlots = Math.max(
    0,
    (activity.maxCapacity || 30) - (activity.registeredCount || 0)
  );
  const registrationDeadline = activity.registrationDeadline || activity.eventDate;

  const mapsNavUrl = getGoogleMapsDirectionsUrl(
    activity.location,
    activity.latitude,
    activity.longitude,
    userLat,
    userLng
  );

  return (
    <article className="group bg-white border border-[#E2DEC9] hover:border-[#15803D] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 shadow-2xs">
      <div>
        {/* 1. Relevant volunteer activity image */}
        <div
          onClick={() => onViewDetails(activity)}
          className="cursor-pointer overflow-hidden relative aspect-4/3 bg-[#EEF6F0]"
        >
          <ActivityArtwork
            category={activity.category}
            imageUrl={activity.imageUrl}
            title={activity.title}
            alt={`${activity.title} – ${activity.category} by ${activity.organizerName}`}
            className="w-full h-full transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </div>

        <div className="p-5 space-y-2.5">
          {/* Category, Exact Date & Distance from User Location */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A6353]">
            <span className="font-semibold text-[#15803D]">{activity.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-[#14261C]">
              {formatDisplayDate(activity.eventDate)}
            </span>
            {displayDistance && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular font-semibold text-[#0284C7]">
                  {displayDistance}
                </span>
              </>
            )}
          </div>

          {/* 2. Event Title */}
          <h3
            onClick={() => onViewDetails(activity)}
            className="text-lg font-bold text-[#14261C] hover:text-[#15803D] cursor-pointer transition-colors line-clamp-2 leading-snug"
          >
            {activity.title}
          </h3>

          {/* 4. Event Description */}
          <p className="text-xs text-[#47594E] line-clamp-2 leading-relaxed">
            {activity.description}
          </p>

          {/* Structured Event Details */}
          <div className="space-y-1.5 text-xs text-[#47594E] pt-3 border-t border-[#EFECE2]">
            {/* 3. NGO or Organizer Name */}
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              <span className="truncate">
                NGO / Organizer: <strong className="text-[#14261C]">{activity.organizerName}</strong>
              </span>
            </div>

            {/* 5 & 6. Exact Event Date + Starting and Ending Time */}
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
              <span className="font-mono-tabular truncate">
                Date: <strong className="text-[#14261C]">{activity.eventDate}</strong> ·{' '}
                {activity.startTime}–{activity.endTime}
              </span>
            </div>

            {/* 7 & 10. Registration Deadline + Registration Availability (Open Slots) */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <Clock className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                <span className="font-mono-tabular truncate">
                  Apply by: <strong className="text-[#14261C]">{registrationDeadline}</strong>
                </span>
              </div>
              <span className="font-mono-tabular text-[11px] font-semibold text-[#15803D] shrink-0">
                {remainingSlots} / {activity.maxCapacity || 30} slots open
              </span>
            </div>

            {/* 9. Event Location with Google Maps Navigation Link */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                <span className="truncate">{activity.location}</span>
              </div>
              <a
                href={mapsNavUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 shrink-0"
                title="Open Google Maps navigation to event venue"
              >
                <Navigation className="w-3 h-3" />
                <span>Navigate</span>
              </a>
            </div>

            {/* 11. Official Website Verification Status */}
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F2EFE6] text-[11px]">
              <div className="flex items-center gap-1.5 truncate">
                <ShieldCheck
                  className={`w-3.5 h-3.5 shrink-0 ${
                    official.isValid ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                />
                <span className="truncate font-semibold text-[#14532D]">
                  {official.verificationBadge}
                </span>
              </div>
              {official.isValid && (
                <span className="font-mono-tabular text-[#5C7065] truncate">
                  {official.domainLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 12. Action Bar with Verified Redirect or Unavailable Notice */}
      <div className="px-5 pb-5 pt-2 space-y-2">
        {official.isValid ? (
          <>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onViewDetails(activity)}
                className="py-2.5 px-3.5 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Details
              </button>

              <a
                href={official.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onVisitOfficialSite?.(activity)}
                title={`Opens official registration page on ${official.domainLabel} in a new tab`}
                className="flex-1 py-2.5 px-3.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Join Now</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="text-[11px] text-[#5C7065] flex items-center justify-between gap-2">
              <span className="truncate">
                Redirects to official portal:{' '}
                <strong className="text-[#14261C]">{official.domainLabel}</strong>
              </span>
              <span className="text-[#15803D] font-medium shrink-0">Opens in new tab ↗</span>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Registration link currently unavailable.</span>
            </div>
            <button
              type="button"
              onClick={() => onViewDetails(activity)}
              className="w-full py-2 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded-xl transition-colors cursor-pointer"
            >
              View Opportunity Details
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
