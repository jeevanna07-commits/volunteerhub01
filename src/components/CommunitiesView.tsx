/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  MapPin,
  Megaphone,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  calculateDistanceKm,
  CommunityMembership,
  DetectedLocation,
  NearbyVolunteerEvent,
  UserProfile,
  VolunteerCommunity,
} from '../types/volunteer';

interface CommunitiesViewProps {
  userProfile: UserProfile | null;
  currentLocation: DetectedLocation;
  communities: VolunteerCommunity[];
  memberships: CommunityMembership[];
  nearbyEvents: NearbyVolunteerEvent[];
  onJoinCommunity: (community: VolunteerCommunity) => Promise<void>;
  onLeaveCommunity: (community: VolunteerCommunity) => Promise<void>;
  onCreateCommunity: (input: {
    name: string;
    category: ActivityCategory;
    city: string;
    district: string;
    state: string;
    latitude: number;
    longitude: number;
    description: string;
    organizerName: string;
    announcement: string;
    upcomingEventSummary: string;
  }) => Promise<void>;
  onNavigateNearMe: () => void;
  busyCommunityId: string | null;
  initialCityFilter?: string;
}

export const CommunitiesView: React.FC<CommunitiesViewProps> = ({
  userProfile,
  currentLocation,
  communities,
  memberships,
  nearbyEvents,
  onJoinCommunity,
  onLeaveCommunity,
  onCreateCommunity,
  onNavigateNearMe,
  busyCommunityId,
  initialCityFilter = '',
}) => {
  const [searchQuery, setSearchQuery] = useState(initialCityFilter);
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'All'>('All');
  const [activeTab, setActiveTab] = useState<'all' | 'joined'>('all');
  const [selectedCommunityModal, setSelectedCommunityModal] =
    useState<VolunteerCommunity | null>(null);
  const [showCreateCommModal, setShowCreateCommModal] = useState(false);
  const [creatingComm, setCreatingComm] = useState(false);
  const [newCommForm, setNewCommForm] = useState({
    name: '',
    category: 'Tree Planting & Environment' as ActivityCategory,
    description: '',
    organizerName: '',
    announcement: '',
    upcomingEventSummary: '',
  });

  const enrichedCommunities = useMemo(() => {
    return communities
      .map((c) => ({
        ...c,
        distanceKm: calculateDistanceKm(
          currentLocation.lat,
          currentLocation.lng,
          c.latitude,
          c.longitude
        ),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [communities, currentLocation.lat, currentLocation.lng]);

  const isMember = (communityId: string) =>
    userProfile
      ? memberships.some(
          (m) =>
            m.userId === userProfile.uid &&
            m.communityId === communityId &&
            m.status === 'joined'
        )
      : false;

  const filteredCommunities = useMemo(() => {
    return enrichedCommunities.filter((c) => {
      if (activeTab === 'joined' && !isMember(c.id)) return false;
      if (selectedCategory !== 'All' && c.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = c.name.toLowerCase().includes(q);
        const matchCity = c.city.toLowerCase().includes(q);
        const matchDist = c.district.toLowerCase().includes(q);
        const matchDesc = c.description.toLowerCase().includes(q);
        if (!matchName && !matchCity && !matchDist && !matchDesc) return false;
      }
      return true;
    });
  }, [enrichedCommunities, activeTab, selectedCategory, searchQuery, memberships, userProfile]);

  const myJoinedCount = useMemo(
    () =>
      userProfile
        ? memberships.filter((m) => m.userId === userProfile.uid && m.status === 'joined')
            .length
        : 0,
    [memberships, userProfile]
  );

  const getMembersForCommunity = (communityId: string) =>
    memberships.filter((m) => m.communityId === communityId && m.status === 'joined');

  const getEventsForCommunity = (comm: VolunteerCommunity) =>
    nearbyEvents.filter(
      (ev) =>
        ev.city.toLowerCase() === comm.city.toLowerCase() ||
        ev.category === comm.category
    );

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-semibold text-[#15803D]">
            Local & Thematic Volunteer Networks · {currentLocation.city}, {currentLocation.state}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
            Join Local Volunteer Communities
          </h1>
          <p className="text-sm text-[#47594E] leading-relaxed">
            Connect with district and cause-based volunteer chapters — including the Kolar
            Volunteer Community, Bangalore Volunteer Community, Tree Plantation Volunteers,
            Blood Donation Volunteers, and Helping Hands for Elderly People.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="bg-[#FAF8F3] border border-[#E2DEC9] rounded-xl px-4 py-3 text-xs">
            <div className="text-[#5C7065]">My Joined Communities</div>
            <div className="text-xl font-bold text-[#15803D] font-mono-tabular mt-0.5">
              {myJoinedCount} Active Chapters
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateNearMe}
            className="px-4 py-3 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Nearby Activities Map
          </button>
          <button
            type="button"
            onClick={() => setShowCreateCommModal(true)}
            className="px-4 py-3 text-xs font-semibold text-white bg-[#14261C] hover:bg-[#1E3A2B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            + Create Community in {currentLocation.city}
          </button>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search communities by city (e.g. Kolar, Bengaluru) or cause..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4F1E8] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-white text-[#14261C] shadow-xs'
                  : 'text-[#47594E] hover:text-[#14261C]'
              }`}
            >
              All Communities ({communities.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('joined')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'joined'
                  ? 'bg-white text-[#14261C] shadow-xs'
                  : 'text-[#47594E] hover:text-[#14261C]'
              }`}
            >
              My Joined Communities ({myJoinedCount})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EFECE2]">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
            }`}
          >
            All Focus Areas
          </button>
          {ACTIVITY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Communities Grid */}
      {filteredCommunities.length === 0 ? (
        <div className="bg-white border border-[#E2DEC9] rounded-2xl p-12 text-center space-y-3">
          <h3 className="text-base font-bold text-[#14261C]">
            No Volunteer Communities Match Your Filter
          </h3>
          <p className="text-xs text-[#5C7065]">
            Clear your search query or switch back to All Communities to browse regional groups.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setActiveTab('all');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg cursor-pointer"
          >
            Show All Communities
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCommunities.map((comm) => {
            const joined = isMember(comm.id);
            const busy = busyCommunityId === comm.id;

            return (
              <div
                key={comm.id}
                className="bg-white border border-[#E2DEC9] rounded-2xl p-6 flex flex-col justify-between space-y-5 hover:border-[#15803D] transition-colors"
              >
                <div className="space-y-3">
                  {/* Unboxed metadata header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6353]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[#15803D]">{comm.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {comm.city}, {comm.state}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular font-semibold text-[#14261C]">
                        {comm.distanceKm} km away
                      </span>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#14532D]">
                      {comm.memberCount.toLocaleString()} members
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold text-[#14261C]">{comm.name}</h3>
                      <div className="text-xs text-[#5C7065] mt-0.5">
                        Coordinated by <strong className="text-[#36493E]">{comm.organizerName}</strong>
                      </div>
                    </div>
                    {joined && (
                      <span className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Joined</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#36493E] leading-relaxed">{comm.description}</p>

                  {/* Community Announcement & Upcoming Activity */}
                  <div className="bg-[#FAF8F3] border border-[#E2DEC9] rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-start gap-2 text-[#14261C]">
                      <Megaphone className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Community Bulletin: </span>
                        <span className="text-[#36493E]">{comm.announcement}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 text-[#14261C] pt-1.5 border-t border-[#EFECE2]">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Upcoming Drive: </span>
                        <span className="text-[#36493E]">{comm.upcomingEventSummary}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFECE2]">
                  <button
                    type="button"
                    onClick={() => setSelectedCommunityModal(comm)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#14261C] bg-[#F4F1E8] hover:bg-[#E7E2D4] rounded-lg transition-colors cursor-pointer"
                  >
                    Community Details & Roster
                  </button>

                  {joined ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onLeaveCommunity(comm)}
                      className="px-4 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Leaving...' : 'Leave Community'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onJoinCommunity(comm)}
                      className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Joining...' : 'Join Community'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Community Hub Modal (Members, Announcements & Local Events) */}
      {selectedCommunityModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedCommunityModal(null)}
        >
          <div
            className="bg-[#FAF8F3] border border-[#D8D3C2] rounded-2xl max-w-2xl w-full overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#143D27] text-white px-6 py-5 flex items-center justify-between">
              <div>
                <div className="text-xs text-[#86EFAC] font-semibold">
                  {selectedCommunityModal.city}, {selectedCommunityModal.state} ·{' '}
                  {selectedCommunityModal.memberCount} Members
                </div>
                <h2 className="text-xl font-bold mt-0.5">{selectedCommunityModal.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCommunityModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <p className="text-sm text-[#2F4236] leading-relaxed">
                {selectedCommunityModal.description}
              </p>

              <div className="bg-white border border-[#E2DEC9] rounded-xl p-4 space-y-2 text-xs">
                <div className="font-bold text-[#14261C]">Latest Community Announcement</div>
                <p className="text-[#36493E]">{selectedCommunityModal.announcement}</p>
              </div>

              {/* Community Events */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C7065]">
                  Upcoming Community Events ({getEventsForCommunity(selectedCommunityModal).length})
                </h3>
                <div className="space-y-2">
                  {getEventsForCommunity(selectedCommunityModal)
                    .slice(0, 3)
                    .map((ev) => (
                      <div
                        key={ev.id}
                        className="bg-white border border-[#E2DEC9] rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#14261C]">{ev.title}</div>
                          <div className="text-[#5C7065] mt-0.5">
                            {ev.location} · {ev.eventDate}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCommunityModal(null);
                            onNavigateNearMe();
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#DCFCE7] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          View on Map
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Active Registered Members in Firestore */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C7065]">
                  Recently Joined Members ({getMembersForCommunity(selectedCommunityModal.id).length}{' '}
                  Online)
                </h3>
                {getMembersForCommunity(selectedCommunityModal.id).length === 0 ? (
                  <div className="bg-white border border-[#E2DEC9] rounded-xl p-4 text-xs text-[#5C7065]">
                    Be the first authenticated volunteer in this session to join{' '}
                    <strong>{selectedCommunityModal.name}</strong>!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {getMembersForCommunity(selectedCommunityModal.id).map((mem) => (
                      <div
                        key={mem.id}
                        className="bg-white border border-[#E2DEC9] rounded-xl p-3 flex items-center gap-3 text-xs"
                      >
                        <div className="w-8 h-8 rounded-full bg-[#15803D] text-white flex items-center justify-center font-bold shrink-0">
                          {mem.userName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[#14261C] truncate">{mem.userName}</div>
                          <div className="text-[11px] text-[#5C7065] truncate">
                            {mem.userDepartment || 'Community Volunteer'}{' '}
                            {mem.userSemester ? `· ${mem.userSemester}` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2DEC9]">
                {isMember(selectedCommunityModal.id) ? (
                  <button
                    type="button"
                    onClick={() => onLeaveCommunity(selectedCommunityModal)}
                    className="px-4 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded-lg cursor-pointer"
                  >
                    Leave Community
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onJoinCommunity(selectedCommunityModal)}
                    className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
                  >
                    Join {selectedCommunityModal.name}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Local Community in Firebase Modal */}
      {showCreateCommModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowCreateCommModal(false)}
        >
          <div
            className="bg-[#FAF8F3] border border-[#D8D3C2] rounded-2xl max-w-xl w-full p-6 space-y-5 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E2DEC9] pb-4">
              <div>
                <div className="text-xs font-semibold text-[#15803D]">
                  Firebase Firestore · Local Community Chapter
                </div>
                <h2 className="text-lg font-bold text-[#14261C]">
                  Create Volunteer Community in {currentLocation.city}
                </h2>
                <p className="text-xs text-[#47594E] mt-0.5">
                  Anchored to {currentLocation.city}, {currentLocation.district},{' '}
                  {currentLocation.state} (
                  <span className="font-mono-tabular">
                    {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                  </span>
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCommModal(false)}
                className="p-1.5 rounded-lg text-[#5C7065] hover:bg-[#EAE6D7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCommForm.name.trim() || !newCommForm.description.trim()) return;
                setCreatingComm(true);
                try {
                  await onCreateCommunity({
                    name: newCommForm.name.trim(),
                    category: newCommForm.category,
                    city: currentLocation.city,
                    district: currentLocation.district,
                    state: currentLocation.state,
                    latitude: currentLocation.lat,
                    longitude: currentLocation.lng,
                    description: newCommForm.description.trim(),
                    organizerName:
                      newCommForm.organizerName.trim() ||
                      userProfile?.fullName ||
                      `${currentLocation.city} Community Coordinator`,
                    announcement:
                      newCommForm.announcement.trim() ||
                      `Welcome to ${newCommForm.name.trim()}! Join our upcoming weekend service drives in ${currentLocation.city}.`,
                    upcomingEventSummary:
                      newCommForm.upcomingEventSummary.trim() ||
                      `Weekend Volunteer Drive in ${currentLocation.city}`,
                  });
                  setShowCreateCommModal(false);
                } finally {
                  setCreatingComm(false);
                }
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#14261C] mb-1">
                  Community Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCommForm.name}
                  onChange={(e) => setNewCommForm({ ...newCommForm, name: e.target.value })}
                  placeholder={`e.g. ${currentLocation.city} Green Earth Volunteers`}
                  className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#14261C] mb-1">
                    Primary Cause Category *
                  </label>
                  <select
                    value={newCommForm.category}
                    onChange={(e) =>
                      setNewCommForm({
                        ...newCommForm,
                        category: e.target.value as ActivityCategory,
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#14261C] mb-1">
                    Coordinator / Chapter Lead
                  </label>
                  <input
                    type="text"
                    value={newCommForm.organizerName}
                    onChange={(e) =>
                      setNewCommForm({ ...newCommForm, organizerName: e.target.value })
                    }
                    placeholder={userProfile?.fullName || 'Coordinator Name'}
                    className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#14261C] mb-1">
                  Community Mission & Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newCommForm.description}
                  onChange={(e) => setNewCommForm({ ...newCommForm, description: e.target.value })}
                  placeholder={`Describe what volunteers in ${currentLocation.city} will work on together...`}
                  className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#14261C] mb-1">
                  Upcoming Drive / Schedule Summary
                </label>
                <input
                  type="text"
                  value={newCommForm.upcomingEventSummary}
                  onChange={(e) =>
                    setNewCommForm({ ...newCommForm, upcomingEventSummary: e.target.value })
                  }
                  placeholder={`e.g. Every Sunday 7:30 AM · ${currentLocation.city} Lake & Park Drive`}
                  className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2DEC9]">
                <button
                  type="button"
                  onClick={() => setShowCreateCommModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#47594E] hover:text-[#14261C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingComm}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {creatingComm ? 'Creating in Firebase...' : 'Create Community in Firebase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
