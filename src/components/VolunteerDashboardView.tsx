/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  History,
  LogOut,
  MapPin,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CommunityMembership,
  isUpcomingAndOpenOpportunity,
  NearbyEventRegistration,
  UserProfile,
  VERIFIED_NGO_DIRECTORY,
  VolunteerActivity,
  VolunteerHourRecord,
  VolunteerRegistration,
} from '../types/volunteer';
import { ActivityCard } from './ActivityCard';

interface VolunteerDashboardViewProps {
  profile: UserProfile;
  activities: VolunteerActivity[];
  registrations: VolunteerRegistration[];
  hourRecords: VolunteerHourRecord[];
  communityMemberships?: CommunityMembership[];
  nearbyRegistrations?: NearbyEventRegistration[];
  onViewDetails: (activity: VolunteerActivity) => void;
  onJoinActivity: (activity: VolunteerActivity) => void;
  onCancelRegistration: (activity: VolunteerActivity) => void;
  onVisitOfficialSite?: (activity: VolunteerActivity) => void;
  onNavigateProfile: () => void;
  onNavigateExplore: () => void;
  onNavigateNearMe?: () => void;
  onNavigateCommunities?: () => void;
  onLogout?: () => void;
  busyActivityId: string | null;
}

export const VolunteerDashboardView: React.FC<VolunteerDashboardViewProps> = ({
  profile,
  activities,
  registrations,
  hourRecords,
  communityMemberships = [],
  nearbyRegistrations = [],
  onViewDetails,
  onJoinActivity,
  onCancelRegistration,
  onVisitOfficialSite,
  onNavigateProfile,
  onNavigateExplore,
  onNavigateNearMe,
  onNavigateCommunities,
  onLogout,
  busyActivityId,
}) => {
  const [activeTab, setActiveTab] = useState<
    'recommended' | 'nearby' | 'recent' | 'joined' | 'ngos' | 'communities'
  >('recommended');

  const myRegistrations = registrations.filter((r) => r.userId === profile.uid);
  const activeRegistrations = myRegistrations.filter(
    (r) => r.participationStatus === 'registered'
  );
  const completedRegistrations = myRegistrations.filter(
    (r) => r.participationStatus === 'completed'
  );

  const myJoinedCommunities = communityMemberships.filter(
    (m) => m.userId === profile.uid && m.status === 'joined'
  );

  const myActiveNearbyRegs = nearbyRegistrations.filter(
    (r) => r.userId === profile.uid && r.status === 'registered'
  );

  const verifiedHoursFromRecords = hourRecords
    .filter((h) => h.userId === profile.uid && h.verificationStatus === 'verified')
    .reduce((sum, item) => sum + Number(item.hoursCompleted || 0), 0);

  const totalVerifiedHours = Math.max(profile.totalHours || 0, verifiedHoursFromRecords);

  const joinedActivities = activities.filter((act) =>
    activeRegistrations.some((r) => r.activityId === act.id)
  );

  // Recommended opportunities matched to user's selected volunteering interests (strictly upcoming & open)
  const recommendedActivities = useMemo(() => {
    const now = new Date();
    const upcomingApproved = activities.filter(
      (a) => a.status === 'approved' && isUpcomingAndOpenOpportunity(a, now)
    );
    if (!profile.interests || profile.interests.length === 0) {
      return upcomingApproved;
    }
    const matched = upcomingApproved.filter((a) => profile.interests.includes(a.category));
    const others = upcomingApproved.filter((a) => !profile.interests.includes(a.category));
    return [...matched, ...others];
  }, [activities, profile.interests]);

  // Recently viewed opportunities (only upcoming & open)
  const recentlyViewedActivities = useMemo(() => {
    const now = new Date();
    const ids = profile.recentlyViewedIds || [];
    if (ids.length === 0) return [];
    return ids
      .map((id) => activities.find((a) => a.id === id && isUpcomingAndOpenOpportunity(a, now)))
      .filter(Boolean) as VolunteerActivity[];
  }, [activities, profile.recentlyViewedIds]);

  const getRegForActivity = (actId: string) =>
    myRegistrations.find((r) => r.activityId === actId);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Welcome Banner with User Name, Profile Info, Edit Profile & Logout */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 border-[#15803D]"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#15803D] text-white flex items-center justify-center font-bold text-xl">
                {profile.fullName.charAt(0)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A6353] mb-1">
                <span className="font-semibold text-[#15803D]">Personalized Volunteer Dashboard</span>
                {profile.department && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0284C7]">{profile.department}</span>
                  </>
                )}
                {profile.semester && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#14261C]">{profile.semester}</span>
                  </>
                )}
                {profile.age && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Age {profile.age}</span>
                  </>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
                Welcome back, {profile.fullName}!
              </h1>
              <p className="text-xs text-[#47594E] mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>{profile.location || 'Location not set'}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{profile.email}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onNavigateProfile}
              className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Edit Profile
            </button>
            {onNavigateNearMe && (
              <button
                type="button"
                onClick={onNavigateNearMe}
                className="px-4 py-2 text-xs font-semibold text-[#0369A1] bg-[#E0F2FE] hover:bg-[#BAE6FD] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nearby Opportunities Map
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateExplore}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore All Opportunities
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>

        {/* Selected Volunteering Interests & Preferred Activities */}
        <div className="pt-4 border-t border-[#EFECE2] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="font-semibold text-[#14261C] block mb-1.5">
              Your Selected Volunteering Interests:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {profile.interests && profile.interests.length > 0 ? (
                profile.interests.map((interest) => (
                  <span
                    key={interest}
                    className="px-2.5 py-1 rounded-md bg-[#ECFDF5] text-[#14532D] border border-[#86EFAC] font-medium"
                  >
                    {interest}
                  </span>
                ))
              ) : (
                <span className="text-[#5C7065]">
                  No specific categories selected yet. Click &ldquo;Edit Profile&rdquo; to customize.
                </span>
              )}
            </div>
          </div>

          <div>
            <span className="font-semibold text-[#14261C] block mb-1.5">
              Preferred Volunteer Activities:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {profile.preferredActivities && profile.preferredActivities.length > 0 ? (
                profile.preferredActivities.map((pref) => (
                  <span
                    key={pref}
                    className="px-2.5 py-1 rounded-md bg-[#E0F2FE] text-[#0369A1] border border-[#7DD3FC] font-medium"
                  >
                    {pref}
                  </span>
                ))
              ) : (
                <span className="text-[#5C7065]">
                  Flexible schedule · Weekend &amp; local community drives
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Volunteer Impact Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Recommended Matches</span>
          </div>
          <div className="text-2xl font-bold text-[#15803D] font-mono-tabular">
            {recommendedActivities.length}
          </div>
        </div>

        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Total Volunteering Hours</span>
          </div>
          <div className="text-2xl font-bold text-[#14261C] font-mono-tabular">
            {totalVerifiedHours} hrs
          </div>
        </div>

        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Recently Viewed</span>
          </div>
          <div className="text-2xl font-bold text-[#14261C] font-mono-tabular">
            {recentlyViewedActivities.length}
          </div>
        </div>

        <div className="bg-white border border-[#E2DEC9] rounded-xl p-5">
          <div className="text-xs text-[#5C7065] mb-1 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Joined Communities &amp; Events</span>
          </div>
          <div className="text-2xl font-bold text-[#14261C] font-mono-tabular">
            {myJoinedCommunities.length + activeRegistrations.length + myActiveNearbyRegs.length}
          </div>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6D7] rounded-xl w-fit">
        {(
          [
            {
              id: 'recommended',
              label: `Recommended for You (${recommendedActivities.length})`,
            },
            {
              id: 'nearby',
              label: `Nearby Opportunities (${activities.length})`,
            },
            {
              id: 'recent',
              label: `Recently Viewed (${recentlyViewedActivities.length})`,
            },
            {
              id: 'ngos',
              label: `Official NGO Portals (${VERIFIED_NGO_DIRECTORY.length})`,
            },
            {
              id: 'joined',
              label: `Saved & Tracked (${
                joinedActivities.length + myActiveNearbyRegs.length
              })`,
            },
            {
              id: 'communities',
              label: `My Communities (${myJoinedCommunities.length})`,
            },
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

      {/* Tab 1: Recommended Activities */}
      {activeTab === 'recommended' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#14261C]">
                Recommended Upcoming Volunteering Activities
              </h2>
              <p className="text-xs text-[#47594E]">
                Verified upcoming opportunities prioritized based on your selected interests ({profile.interests.join(', ') || 'All Categories'}) and location ({profile.location || 'Local Area'}).
              </p>
            </div>
          </div>

          {recommendedActivities.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-xl p-10 text-center space-y-3">
              <h3 className="text-base font-bold text-[#14261C]">
                No upcoming volunteer opportunities found near you. Try expanding your search radius or checking again later.
              </h3>
              {onNavigateNearMe && (
                <button
                  type="button"
                  onClick={onNavigateNearMe}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
                >
                  Open Nearby Opportunities Map &amp; Expand Radius
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendedActivities.map((act) => (
                <ActivityCard
                  key={act.id}
                  activity={act}
                  registration={getRegForActivity(act.id)}
                  onViewDetails={onViewDetails}
                  onJoinActivity={onJoinActivity}
                  onCancelRegistration={onCancelRegistration}
                  onVisitOfficialSite={onVisitOfficialSite}
                  busyId={busyActivityId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Nearby Volunteering Opportunities */}
      {activeTab === 'nearby' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#14261C]">
                Nearby Upcoming Volunteering Opportunities
              </h2>
              <p className="text-xs text-[#47594E]">
                Click &ldquo;Join Now&rdquo; on any card to open the organization&apos;s official registration portal in a new tab.
              </p>
            </div>
          </div>

          {activities.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-xl p-10 text-center space-y-3">
              <h3 className="text-base font-bold text-[#14261C]">
                No upcoming volunteer opportunities found near you. Try expanding your search radius or checking again later.
              </h3>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activities.map((act) => (
                <ActivityCard
                  key={act.id}
                  activity={act}
                  registration={getRegForActivity(act.id)}
                  onViewDetails={onViewDetails}
                  onJoinActivity={onJoinActivity}
                  onCancelRegistration={onCancelRegistration}
                  onVisitOfficialSite={onVisitOfficialSite}
                  busyId={busyActivityId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Recently Viewed Opportunities */}
      {activeTab === 'recent' && (
        <div className="space-y-4">
          {recentlyViewedActivities.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-xl p-10 text-center space-y-3">
              <h3 className="text-base font-bold text-[#14261C]">
                No Recently Viewed Upcoming Opportunities Yet
              </h3>
              <p className="text-xs text-[#5C7065] max-w-md mx-auto">
                Whenever you inspect an upcoming opportunity or visit an official NGO website, it is automatically saved here for quick access.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('recommended')}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
              >
                Browse Recommended Opportunities
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentlyViewedActivities.map((act) => (
                <ActivityCard
                  key={act.id}
                  activity={act}
                  registration={getRegForActivity(act.id)}
                  onViewDetails={onViewDetails}
                  onJoinActivity={onJoinActivity}
                  onCancelRegistration={onCancelRegistration}
                  onVisitOfficialSite={onVisitOfficialSite}
                  busyId={busyActivityId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Quick Access to Official NGO Websites */}
      {activeTab === 'ngos' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#14261C]">
              Quick Access to Official NGO &amp; Civic Volunteering Websites
            </h2>
            <p className="text-xs text-[#47594E]">
              Direct links to verified national and regional volunteering organizations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {VERIFIED_NGO_DIRECTORY.map((ngo) => {
              const siteUrl = ngo.officialUrl || ngo.officialWebsite || '';
              const regUrl =
                ngo.registrationUrl || ngo.volunteerRegistrationUrl || siteUrl;
              return (
                <div
                  key={ngo.id}
                  className="bg-white border border-[#E2DEC9] rounded-2xl p-5 flex flex-col justify-between space-y-4 hover:border-[#15803D] transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#15803D]">{ngo.category}</span>
                      <span className="px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] font-mono-tabular text-[11px] font-semibold">
                        {ngo.badge || ngo.shortName}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#14261C]">{ngo.name}</h3>
                    <p className="text-xs text-[#47594E] leading-relaxed">
                      {ngo.focusArea || ngo.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EFECE2] flex items-center justify-between gap-2">
                    <a
                      href={siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#5C7065] hover:text-[#14261C] underline truncate"
                    >
                      {siteUrl.replace(/^https?:\/\//, '') || ngo.domain}
                    </a>
                    <a
                      href={regUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl inline-flex items-center gap-1.5 shrink-0"
                    >
                      <span>Join Now</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 5: Saved & Tracked Events */}
      {activeTab === 'joined' && (
        <div className="space-y-6">
          {myActiveNearbyRegs.length > 0 && (
            <div className="bg-white border border-[#E2DEC9] rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                Tracked Nearby Location Events ({myActiveNearbyRegs.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myActiveNearbyRegs.map((reg) => (
                  <div
                    key={reg.id}
                    className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DEC9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#14261C]">{reg.eventTitle}</div>
                      <div className="text-[#5C7065] mt-0.5">
                        {reg.eventLocation} · {reg.eventDate}
                      </div>
                    </div>
                    {onNavigateNearMe && (
                      <button
                        type="button"
                        onClick={onNavigateNearMe}
                        className="px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#DCFCE7] rounded-lg shrink-0 cursor-pointer"
                      >
                        View on Map
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {joinedActivities.length === 0 && myActiveNearbyRegs.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-xl p-10 text-center space-y-3">
              <h3 className="text-base font-bold text-[#14261C]">
                No Saved Volunteering Events Yet
              </h3>
              <p className="text-xs text-[#5C7065] max-w-md mx-auto">
                Browse recommended opportunities or click &ldquo;Join Community&rdquo; to register on official NGO portals.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('recommended')}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
              >
                View Recommended Opportunities
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {joinedActivities.map((act) => (
                <ActivityCard
                  key={act.id}
                  activity={act}
                  registration={getRegForActivity(act.id)}
                  onViewDetails={onViewDetails}
                  onJoinActivity={onJoinActivity}
                  onCancelRegistration={onCancelRegistration}
                  onVisitOfficialSite={onVisitOfficialSite}
                  busyId={busyActivityId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Communities */}
      {activeTab === 'communities' && (
        <div className="space-y-4">
          {myJoinedCommunities.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-xl p-10 text-center space-y-3">
              <h3 className="text-base font-bold text-[#14261C]">
                You Have Not Joined Any Local Volunteer Communities Yet
              </h3>
              <p className="text-xs text-[#5C7065] max-w-md mx-auto">
                Join the Kolar Volunteer Community, Bangalore Volunteer Community, or cause-based groups to receive local announcements.
              </p>
              {onNavigateCommunities && (
                <button
                  type="button"
                  onClick={onNavigateCommunities}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
                >
                  Browse Local Communities
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myJoinedCommunities.map((mem) => (
                <div
                  key={mem.id}
                  className="bg-white border border-[#E2DEC9] rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-[#15803D] font-semibold">
                      Active Member · {mem.communityCity}
                    </div>
                    <h3 className="text-base font-bold text-[#14261C] mt-0.5">
                      {mem.communityName}
                    </h3>
                    <div className="text-xs text-[#5C7065] mt-0.5">
                      {mem.userDepartment} · {mem.userSemester}
                    </div>
                  </div>
                  {onNavigateCommunities && (
                    <button
                      type="button"
                      onClick={onNavigateCommunities}
                      className="px-3.5 py-2 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded-lg shrink-0 cursor-pointer"
                    >
                      Open Community
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
