/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  Calendar,
  Clock,
  Compass,
  ExternalLink,
  Flag,
  Globe,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  calculateDistanceKm,
  DetectedLocation,
  formatDisplayDate,
  getOfficialUrlForOpportunity,
  isUpcomingAndOpenOpportunity,
  NearbyEventRegistration,
  NearbyVolunteerEvent,
  RADIUS_OPTIONS,
  RadiusKm,
  UserProfile,
  VolunteerCommunity,
} from '../types/volunteer';
import { ActivityArtwork } from './ActivityArtwork';

interface DiscoveredPlaceOrg {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  categoryLabel: string;
  rating?: number;
  googleMapsURI?: string;
  websiteURI?: string;
  distanceKm: number;
}

interface PlacesNearbySearcherProps {
  centerLat: number;
  centerLng: number;
  radiusKm: RadiusKm;
  searchQuery: string;
  onPlacesFound: (places: DiscoveredPlaceOrg[]) => void;
}

// Uses Places API (New) `Place.searchByText` via `useMapsLibrary('places')`
const PlacesNearbySearcher: React.FC<PlacesNearbySearcherProps> = ({
  centerLat,
  centerLng,
  radiusKm,
  searchQuery,
  onPlacesFound,
}) => {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    let cancelled = false;
    async function fetchPlaces() {
      if (!placesLib || !(placesLib as any).Place) return;
      try {
        const PlaceClass = (placesLib as any).Place;
        const textQuery =
          searchQuery.trim() ||
          'NGO charitable organization environmental volunteer center animal shelter';

        const request: any = {
          textQuery,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'googleMapsURI',
            'websiteURI',
          ],
          locationBias: {
            center: { lat: centerLat, lng: centerLng },
            radius: Math.min(radiusKm * 1000, 50000),
          },
          maxResultCount: 10,
        };

        const { places } = await PlaceClass.searchByText(request);
        if (cancelled || !places) return;

        const mapped: DiscoveredPlaceOrg[] = places
          .map((p: any) => {
            const lat =
              typeof p.location?.lat === 'function' ? p.location.lat() : p.location?.lat;
            const lng =
              typeof p.location?.lng === 'function' ? p.location.lng() : p.location?.lng;
            if (typeof lat !== 'number' || typeof lng !== 'number') return null;

            return {
              id: p.id || `place_${lat}_${lng}`,
              name: p.displayName || 'Local Organization',
              address: p.formattedAddress || 'Nearby Community Location',
              lat,
              lng,
              categoryLabel: 'Verified Maps Organization',
              rating: p.rating ? Number(p.rating) : undefined,
              googleMapsURI: p.googleMapsURI || undefined,
              websiteURI: p.websiteURI || undefined,
              distanceKm: calculateDistanceKm(centerLat, centerLng, lat, lng),
            };
          })
          .filter(Boolean) as DiscoveredPlaceOrg[];

        onPlacesFound(mapped);
      } catch (err: any) {
        const msg = String(err?.message || err || '');
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('QuotaExceeded')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    }

    fetchPlaces();
    return () => {
      cancelled = true;
    };
  }, [placesLib, centerLat, centerLng, radiusKm, searchQuery]);

  return null;
};

// Smoothly pans the Google Map whenever the user's live coordinates or recenter trigger changes
const MapCameraController: React.FC<{
  lat: number;
  lng: number;
  recenterTrigger: number;
}> = ({ lat, lng, recenterTrigger }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng, recenterTrigger]);

  return null;
};

interface VolunteerNearMeViewProps {
  userProfile: UserProfile | null;
  currentLocation: DetectedLocation;
  radiusKm: RadiusKm;
  nearbyEvents: NearbyVolunteerEvent[];
  nearbyRegistrations: NearbyEventRegistration[];
  communities: VolunteerCommunity[];
  onRadiusChange: (r: RadiusKm) => void;
  onDetectGpsLocation: () => void;
  isWatchingLiveLocation: boolean;
  onToggleWatchLiveLocation: () => void;
  onManualLocationSearch: (cityQuery: string) => Promise<void>;
  onDiscoverWebOpportunities: (keyword?: string) => Promise<void>;
  onRegisterNearbyEvent: (event: NearbyVolunteerEvent) => Promise<void>;
  onCancelNearbyEvent: (event: NearbyVolunteerEvent) => Promise<void>;
  onReportNearbyEvent: (event: NearbyVolunteerEvent) => Promise<void>;
  onCreateNearbyEvent: (input: {
    title: string;
    description: string;
    category: ActivityCategory;
    organizerName: string;
    location: string;
    city: string;
    district: string;
    state: string;
    latitude: number;
    longitude: number;
    eventDate: string;
    startTime: string;
    endTime: string;
    availablePositions: number;
    registrationDeadline: string;
    registrationInfo: string;
    contactDetails: string;
    sourceWebsite: string;
    sourceUrl: string;
  }) => Promise<void>;
  onNavigateCommunities: (cityFilter?: string) => void;
  detectingLocation: boolean;
  discoveringWeb: boolean;
  busyEventId: string | null;
}

type QuickFilterType =
  | 'All'
  | 'Nearby'
  | 'Upcoming'
  | 'This weekend'
  | 'Environmental'
  | 'Social welfare'
  | 'Education'
  | 'Animal welfare'
  | 'Healthcare'
  | 'Community cleaning';

type SortOption = 'nearest' | 'upcoming' | 'recent';

export const VolunteerNearMeView: React.FC<VolunteerNearMeViewProps> = ({
  userProfile,
  currentLocation,
  radiusKm,
  nearbyEvents,
  nearbyRegistrations,
  communities,
  onRadiusChange,
  onDetectGpsLocation,
  isWatchingLiveLocation,
  onToggleWatchLiveLocation,
  onManualLocationSearch,
  onDiscoverWebOpportunities,
  onRegisterNearbyEvent,
  onCancelNearbyEvent,
  onReportNearbyEvent,
  onCreateNearbyEvent,
  onNavigateCommunities,
  detectingLocation,
  discoveringWeb,
  busyEventId,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [manualCityInput, setManualCityInput] = useState('');
  const [webKeywordInput, setWebKeywordInput] = useState('');
  const [orgPlaceQuery, setOrgPlaceQuery] = useState(
    'NGO charitable organization social service center'
  );
  const [quickFilter, setQuickFilter] = useState<QuickFilterType>('All');
  const [sortBy, setSortBy] = useState<SortOption>('nearest');
  const [selectedEventDetail, setSelectedEventDetail] =
    useState<NearbyVolunteerEvent | null>(null);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [discoveredPlaces, setDiscoveredPlaces] = useState<DiscoveredPlaceOrg[]>([]);
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [showUserLocationInfo, setShowUserLocationInfo] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [newEventForm, setNewEventForm] = useState({
    title: '',
    description: '',
    category: 'Tree Planting & Environment' as ActivityCategory,
    organizerName: '',
    location: '',
    eventDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    startTime: '08:30',
    endTime: '12:30',
    availablePositions: 30,
    registrationDeadline: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    registrationInfo: 'Register directly via VolunteerHub or contact the organizer.',
    contactDetails: '',
    sourceWebsite: 'VolunteerHub Local Chapter',
    sourceUrl: 'https://mybharat.gov.in/',
  });

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  // Compute distance from user's current coordinates and strictly validate upcoming & open status
  const enrichedEvents = useMemo(() => {
    const now = new Date();
    return nearbyEvents
      .filter((ev) => ev.verificationStatus !== 'Reported' && isUpcomingAndOpenOpportunity(ev, now))
      .map((ev) => ({
        ...ev,
        distanceKm: calculateDistanceKm(
          currentLocation.lat,
          currentLocation.lng,
          ev.latitude,
          ev.longitude
        ),
      }));
  }, [nearbyEvents, currentLocation.lat, currentLocation.lng]);

  // Apply radius, quick filter, and sorting (nearest distance + earliest upcoming date)
  const filteredEvents = useMemo(() => {
    const filtered = enrichedEvents.filter((ev) => {
      const dist = ev.distanceKm ?? 0;
      const matchesCityName =
        ev.city.toLowerCase() === currentLocation.city.toLowerCase() ||
        ev.location.toLowerCase().includes(currentLocation.city.toLowerCase());

      // Keep events within selected radius OR matching the active city when user explores a city
      if (dist > radiusKm && !matchesCityName) {
        return false;
      }

      if (quickFilter === 'Nearby') return dist <= Math.min(radiusKm, 15);
      if (quickFilter === 'Upcoming') return true;
      if (quickFilter === 'This weekend') {
        const lowerDate = ev.eventDate.toLowerCase();
        if (lowerDate.includes('weekend') || lowerDate.includes('sunday') || lowerDate.includes('saturday')) {
          return true;
        }
        const parsed = new Date(ev.eventDate);
        if (!isNaN(parsed.getTime())) {
          const day = parsed.getDay();
          return day === 0 || day === 6;
        }
        return true;
      }
      if (quickFilter === 'Environmental') {
        return ev.category === 'Tree Planting & Environment';
      }
      if (quickFilter === 'Social welfare') {
        return ev.category === 'Community Support' || ev.category === 'Elderly Care';
      }
      if (quickFilter === 'Education') {
        return ev.category === 'Educational Support';
      }
      if (quickFilter === 'Animal welfare') {
        return ev.category === 'Animal Welfare';
      }
      if (quickFilter === 'Healthcare') {
        return ev.category === 'Blood Donation' || ev.category === 'Elderly Care';
      }
      if (quickFilter === 'Community cleaning') {
        return ev.category === 'Neighborhood Cleaning';
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'nearest') {
        const distDiff = (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
        if (Math.abs(distDiff) > 2) return distDiff;
        return a.eventDate.localeCompare(b.eventDate);
      }
      if (sortBy === 'upcoming') {
        const dateDiff = a.eventDate.localeCompare(b.eventDate);
        if (dateDiff !== 0) return dateDiff;
        return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
      }
      return (b.publishedDate || '').localeCompare(a.publishedDate || '');
    });
  }, [enrichedEvents, radiusKm, currentLocation.city, quickFilter, sortBy]);

  const isEventRegistered = (eventId: string) =>
    userProfile
      ? nearbyRegistrations.some(
          (r) =>
            r.userId === userProfile.uid &&
            r.eventId === eventId &&
            r.status === 'registered'
        )
      : false;

  const getCategoryMarkerColor = (cat: ActivityCategory | string) => {
    switch (cat) {
      case 'Tree Planting & Environment':
        return '#15803D';
      case 'Neighborhood Cleaning':
        return '#0369A1';
      case 'Food Distribution':
        return '#D97706';
      case 'Blood Donation':
        return '#B91C1C';
      case 'Animal Welfare':
        return '#B45309';
      case 'Educational Support':
        return '#4338CA';
      case 'Elderly Care':
        return '#7E22CE';
      case 'Disaster Relief':
        return '#0284C7';
      case 'NGO Volunteering':
        return '#0F766E';
      default:
        return '#14532D';
    }
  };

  const getDirectionsUrl = (destLat: number, destLng: number, destTitle: string) => {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      `${currentLocation.lat},${currentLocation.lng}`
    )}&destination=${encodeURIComponent(
      `${destLat},${destLng}`
    )}&destination_place_id=&travelmode=driving`;
  };

  const selectedMarkerEvent = useMemo(
    () => filteredEvents.find((e) => e.id === selectedMarkerId) || null,
    [filteredEvents, selectedMarkerId]
  );

  const selectedMarkerPlace = useMemo(
    () => discoveredPlaces.find((p) => p.id === selectedMarkerId) || null,
    [discoveredPlaces, selectedMarkerId]
  );

  const matchingCityCommunity = useMemo(() => {
    return (
      communities.find(
        (c) => c.city.toLowerCase() === currentLocation.city.toLowerCase()
      ) || communities[0]
    );
  }, [communities, currentLocation.city]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Header & Location Control Bar */}
      <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EFECE2] pb-5">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#15803D] flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Location-Aware Volunteer Discovery & Live Map</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isWatchingLiveLocation
                      ? 'bg-[#15803D] animate-ping'
                      : currentLocation.source === 'gps'
                        ? 'bg-[#15803D]'
                        : 'bg-[#0369A1]'
                  }`}
                />
                <span>
                  {isWatchingLiveLocation
                    ? 'LIVE GPS STREAMING'
                    : currentLocation.source === 'gps'
                      ? 'LIVE DEVICE GPS'
                      : currentLocation.source === 'ip'
                        ? 'LIVE NETWORK LOCATION'
                        : 'SELECTED LOCATION'}
                </span>
              </span>
              {currentLocation.accuracyMeters && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#47594E] font-mono-tabular">
                    ±{Math.round(currentLocation.accuracyMeters)}m accuracy
                  </span>
                </>
              )}
              {currentLocation.lastUpdated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#5C7065] font-mono-tabular">
                    Updated {currentLocation.lastUpdated}
                  </span>
                </>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
              Volunteer Near Me · {currentLocation.city}, {currentLocation.state}
            </h1>
            <p className="text-xs text-[#47594E]">
              District: <strong className="text-[#14261C]">{currentLocation.district}</strong>
              {currentLocation.nearbyAreas.length > 0 && (
                <>
                  {' '}
                  · Surrounding Areas: {currentLocation.nearbyAreas.slice(0, 5).join(', ')}
                </>
              )}{' '}
              · Live Coordinates:{' '}
              <span className="font-mono-tabular font-semibold text-[#14532D]">
                {currentLocation.lat.toFixed(5)}, {currentLocation.lng.toFixed(5)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={detectingLocation}
              onClick={() => {
                onDetectGpsLocation();
                setRecenterTrigger((prev) => prev + 1);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <LocateFixed className={`w-3.5 h-3.5 ${detectingLocation ? 'animate-spin' : ''}`} />
              <span>{detectingLocation ? 'Detecting Live GPS...' : 'Detect Live Location'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleWatchLiveLocation}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                isWatchingLiveLocation
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#FAF8F3] text-[#14261C] border-[#D8D3C2] hover:bg-[#EAE6D7]'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isWatchingLiveLocation ? 'animate-pulse text-[#86EFAC]' : 'text-[#15803D]'}`} />
              <span>{isWatchingLiveLocation ? 'Live Radar: ON' : 'Start Live GPS Radar'}</span>
            </button>

            <button
              type="button"
              disabled={discoveringWeb}
              onClick={() => onDiscoverWebOpportunities(webKeywordInput)}
              className="px-4 py-2 text-xs font-semibold text-[#14532D] bg-[#DCFCE7] hover:bg-[#BBF7D0] border border-[#86EFAC] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>
                {discoveringWeb
                  ? `Searching ${currentLocation.city}...`
                  : `Search Live Web Events`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#14261C] hover:bg-[#1E3A2B] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>+ Post Event at Live Location</span>
            </button>
          </div>
        </div>

        {/* Manual City Search + Radius Selector + Quick City Presets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Manual Location Search */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!manualCityInput.trim()) return;
              await onManualLocationSearch(manualCityInput.trim());
              setManualCityInput('');
            }}
            className="lg:col-span-5 flex items-center gap-2"
          >
            <div className="relative flex-1">
              <MapPin className="w-4 h-4 text-[#5C7065] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualCityInput}
                onChange={(e) => setManualCityInput(e.target.value)}
                placeholder="Search by City or PIN Code (e.g. Kolar, 563101, Bengaluru, 560001)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search Location
            </button>
          </form>

          {/* Search Radius Selector (5 km, 10 km, 25 km, 50 km, 100 km) */}
          <div className="lg:col-span-4 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#5C7065] mr-1">Radius:</span>
            {RADIUS_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRadiusChange(r)}
                className={`px-2.5 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  radiusKm === r
                    ? 'bg-[#15803D] text-white'
                    : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>

          {/* View Mode Toggle (Split / Map / List) */}
          <div className="lg:col-span-3 flex items-center justify-end gap-1 p-1 bg-[#F4F1E8] rounded-lg w-fit ml-auto">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-white text-[#14261C] shadow-xs'
                  : 'text-[#47594E] hover:text-[#14261C]'
              }`}
            >
              Map + List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-[#14261C] shadow-xs'
                  : 'text-[#47594E] hover:text-[#14261C]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-[#14261C] shadow-xs'
                  : 'text-[#47594E] hover:text-[#14261C]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List View</span>
            </button>
          </div>
        </div>

        {/* Quick Regional City Switcher + Live Google Search Keyword Input */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFECE2] text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#5C7065] font-medium">Quick Regional Hubs:</span>
            {['Kolar', 'Bengaluru', 'Mysuru', 'Tumakuru', 'Chikkaballapur', 'Chennai', 'Portland'].map(
              (hub) => (
                <button
                  key={hub}
                  type="button"
                  onClick={() => onManualLocationSearch(hub)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    currentLocation.city.toLowerCase() === hub.toLowerCase()
                      ? 'bg-[#DCFCE7] text-[#14532D] font-semibold'
                      : 'bg-[#FAF8F3] text-[#47594E] hover:bg-[#EAE6D7]'
                  }`}
                >
                  {hub}
                </button>
              )
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onDiscoverWebOpportunities(webKeywordInput);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={webKeywordInput}
              onChange={(e) => setWebKeywordInput(e.target.value)}
              placeholder={`Google Search in ${currentLocation.city} (e.g. tree plantation, blood camp)...`}
              className="w-64 px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
            />
            <button
              type="submit"
              disabled={discoveringWeb}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {discoveringWeb ? 'Searching...' : 'Google Search'}
            </button>
          </form>
        </div>
      </div>

      {/* Interactive Google Map Section */}
      {(viewMode === 'split' || viewMode === 'map') && (
        <div className="bg-white border border-[#E2DEC9] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFECE2] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#14261C]">
                Live Volunteering & NGO Map · {currentLocation.city} ({radiusKm} km radius)
              </h2>
              <p className="text-xs text-[#5C7065]">
                Click any category marker to inspect event details, distance from your location, and
                Google Maps directions.
              </p>
            </div>

            {/* Places API Organization Category Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#5C7065] font-medium">Find Nearby Places:</span>
              {[
                { label: 'NGOs & Charities', q: 'NGO charitable organization social work' },
                { label: 'Animal Shelters', q: 'animal shelter veterinary rescue' },
                { label: 'Senior Homes', q: 'old age home senior citizen center' },
                { label: 'Blood Banks', q: 'Red Cross blood bank hospital' },
                { label: 'Eco & Parks', q: 'botanical park nature reserve forest office' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setOrgPlaceQuery(preset.q)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors cursor-pointer ${
                    orgPlaceQuery === preset.q
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[480px] w-full relative bg-[#EAE6D7]">
            {/* Floating Recenter & Live Coordinate HUD on Map */}
            <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  setRecenterTrigger((prev) => prev + 1);
                  setShowUserLocationInfo(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#14261C] border border-[#D8D3C2] shadow-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Center on My Live Location</span>
              </button>
              <div className="px-3 py-1.5 rounded-lg bg-[#14261C]/90 text-white shadow-md text-[11px] font-mono-tabular flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse" />
                <span>
                  {currentLocation.city} ({currentLocation.lat.toFixed(4)},{' '}
                  {currentLocation.lng.toFixed(4)})
                </span>
              </div>
            </div>

            {mapsApiKey ? (
              <APIProvider apiKey={mapsApiKey}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  defaultCenter={{ lat: currentLocation.lat, lng: currentLocation.lng }}
                  defaultZoom={12}
                  gestureHandling="greedy"
                  className="w-full h-full"
                >
                  <MapCameraController
                    lat={currentLocation.lat}
                    lng={currentLocation.lng}
                    recenterTrigger={recenterTrigger}
                  />

                  <PlacesNearbySearcher
                    centerLat={currentLocation.lat}
                    centerLng={currentLocation.lng}
                    radiusKm={radiusKm}
                    searchQuery={`${orgPlaceQuery} in ${currentLocation.city}`}
                    onPlacesFound={setDiscoveredPlaces}
                  />

                  {/* User Live Location Beacon Marker */}
                  <AdvancedMarker
                    position={{ lat: currentLocation.lat, lng: currentLocation.lng }}
                    title={`Your Live Location (${currentLocation.city})`}
                    onClick={() => setShowUserLocationInfo((prev) => !prev)}
                  >
                    <button
                      type="button"
                      onClick={() => setShowUserLocationInfo((prev) => !prev)}
                      className="relative flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14261C] text-white text-[11px] font-bold shadow-lg border-2 border-[#4ADE80] whitespace-nowrap cursor-pointer"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-ping" />
                      <span>LIVE · You ({currentLocation.city})</span>
                    </button>
                  </AdvancedMarker>

                  {/* InfoWindow for User's Live Location */}
                  {showUserLocationInfo && (
                    <InfoWindow
                      position={{ lat: currentLocation.lat, lng: currentLocation.lng }}
                      onCloseClick={() => setShowUserLocationInfo(false)}
                    >
                      <div className="max-w-xs p-1 space-y-1.5 text-[#14261C]">
                        <div className="text-[11px] font-semibold text-[#15803D] flex items-center gap-1">
                          <span>Your Active Live Location</span>
                          {currentLocation.accuracyMeters && (
                            <span>· ±{Math.round(currentLocation.accuracyMeters)}m</span>
                          )}
                        </div>
                        <div className="text-sm font-bold">
                          {currentLocation.city}, {currentLocation.district}
                        </div>
                        <div className="text-xs text-[#47594E]">
                          {currentLocation.formattedAddress}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#5C7065]">
                          Lat {currentLocation.lat.toFixed(5)}, Lng {currentLocation.lng.toFixed(5)}
                        </div>
                      </div>
                    </InfoWindow>
                  )}

                  {/* Volunteering Activity Markers */}
                  {filteredEvents.map((ev) => (
                    <AdvancedMarker
                      key={ev.id}
                      position={{ lat: ev.latitude, lng: ev.longitude }}
                      title={ev.title}
                      onClick={() => setSelectedMarkerId(ev.id)}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedMarkerId(ev.id)}
                        style={{ backgroundColor: getCategoryMarkerColor(ev.category) }}
                        className="px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold shadow-md border border-white hover:scale-105 transition-transform cursor-pointer max-w-[180px] truncate"
                      >
                        {ev.title}
                      </button>
                    </AdvancedMarker>
                  ))}

                  {/* Nearby Places API (New) Organization Markers */}
                  {discoveredPlaces.map((pl) => (
                    <AdvancedMarker
                      key={pl.id}
                      position={{ lat: pl.lat, lng: pl.lng }}
                      title={pl.name}
                      onClick={() => setSelectedMarkerId(pl.id)}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedMarkerId(pl.id)}
                        className="px-2 py-1 rounded-md bg-white text-[#14532D] text-[11px] font-semibold shadow-md border border-[#15803D] hover:bg-[#DCFCE7] transition-colors cursor-pointer max-w-[160px] truncate"
                      >
                        NGO: {pl.name}
                      </button>
                    </AdvancedMarker>
                  ))}

                  {/* InfoWindow for Selected Volunteer Activity Marker */}
                  {selectedMarkerEvent && (
                    <InfoWindow
                      position={{
                        lat: selectedMarkerEvent.latitude,
                        lng: selectedMarkerEvent.longitude,
                      }}
                      onCloseClick={() => setSelectedMarkerId(null)}
                    >
                      <div className="max-w-xs p-1 space-y-2 text-[#14261C]">
                        <div className="text-[11px] font-semibold text-[#15803D]">
                          {selectedMarkerEvent.category} · {selectedMarkerEvent.distanceKm} km away
                        </div>
                        <div className="text-sm font-bold leading-snug">
                          {selectedMarkerEvent.title}
                        </div>
                        <div className="text-xs text-[#47594E]">
                          Organizer: {selectedMarkerEvent.organizerName} ·{' '}
                          {selectedMarkerEvent.eventDate}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setSelectedEventDetail(selectedMarkerEvent)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] rounded-md cursor-pointer"
                          >
                            View Details
                          </button>
                          <a
                            href={getDirectionsUrl(
                              selectedMarkerEvent.latitude,
                              selectedMarkerEvent.longitude,
                              selectedMarkerEvent.title
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 text-xs font-semibold text-[#14532D] bg-[#DCFCE7] rounded-md inline-flex items-center gap-1"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Directions</span>
                          </a>
                        </div>
                      </div>
                    </InfoWindow>
                  )}

                  {/* InfoWindow for Selected Places API Organization */}
                  {selectedMarkerPlace && (
                    <InfoWindow
                      position={{
                        lat: selectedMarkerPlace.lat,
                        lng: selectedMarkerPlace.lng,
                      }}
                      onCloseClick={() => setSelectedMarkerId(null)}
                    >
                      <div className="max-w-xs p-1 space-y-1.5 text-[#14261C]">
                        <div className="text-[11px] font-semibold text-[#15803D]">
                          Google Places Organization · {selectedMarkerPlace.distanceKm} km away
                        </div>
                        <div className="text-sm font-bold">{selectedMarkerPlace.name}</div>
                        <div className="text-xs text-[#47594E]">{selectedMarkerPlace.address}</div>
                        <div className="flex items-center gap-2 pt-1">
                          {selectedMarkerPlace.googleMapsURI && (
                            <a
                              href={selectedMarkerPlace.googleMapsURI}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] rounded-md inline-flex items-center gap-1"
                            >
                              <span>Open in Maps</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <a
                            href={getDirectionsUrl(
                              selectedMarkerPlace.lat,
                              selectedMarkerPlace.lng,
                              selectedMarkerPlace.name
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 text-xs font-semibold text-[#14532D] bg-[#DCFCE7] rounded-md inline-flex items-center gap-1"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Directions</span>
                          </a>
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#47594E]">
                Interactive Google Map is initializing.
              </div>
            )}
          </div>

          {/* Discovered Nearby Organizations Strip from Google Places API (New) */}
          {discoveredPlaces.length > 0 && (
            <div className="px-6 py-4 bg-[#FAF8F3] border-t border-[#E2DEC9] space-y-2.5">
              <div className="text-xs font-semibold text-[#14261C]">
                Nearby Organizations & Centres Found on Google Maps ({discoveredPlaces.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {discoveredPlaces.slice(0, 4).map((pl) => (
                  <div
                    key={pl.id}
                    className="bg-white border border-[#E2DEC9] rounded-xl p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#14261C] line-clamp-1">
                        {pl.name}
                      </div>
                      <div className="text-[11px] text-[#5C7065] line-clamp-1 mt-0.5">
                        {pl.address}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[#F2EFE6]">
                      <span className="font-mono-tabular font-semibold text-[#15803D]">
                        {pl.distanceKm} km away
                      </span>
                      <a
                        href={
                          pl.googleMapsURI ||
                          getDirectionsUrl(pl.lat, pl.lng, pl.name)
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#14532D] font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Directions</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters & Sorting Bar for Volunteer Near Me Cards */}
      {(viewMode === 'split' || viewMode === 'list') && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2DEC9] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  'All',
                  'Nearby',
                  'Upcoming',
                  'This weekend',
                  'Environmental',
                  'Community cleaning',
                  'Social welfare',
                  'Education',
                  'Animal welfare',
                  'Healthcare',
                ] as QuickFilterType[]
              ).map((flt) => (
                <button
                  key={flt}
                  type="button"
                  onClick={() => setQuickFilter(flt)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    quickFilter === flt
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
                  }`}
                >
                  {flt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-[#5C7065]">Sort by:</span>
              <select
                aria-label="Sort nearby volunteering activities"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-1.5 text-xs font-semibold bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
              >
                <option value="nearest">Nearest first</option>
                <option value="upcoming">Upcoming first</option>
                <option value="recent">Recently published</option>
              </select>
            </div>
          </div>

          {/* Cards Grid */}
          {filteredEvents.length === 0 ? (
            <div className="bg-white border border-[#E2DEC9] rounded-2xl p-12 text-center space-y-3">
              <h3 className="text-base font-bold text-[#14261C]">
                No upcoming volunteer opportunities found near you. Try expanding your search radius or checking again later.
              </h3>
              <p className="text-xs text-[#5C7065] max-w-md mx-auto">
                Active search radius: {radiusKm} km around {currentLocation.city}. Expand your radius up to 100 km or refresh verified opportunities for {currentLocation.city}.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onRadiusChange(50)}
                  className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg cursor-pointer"
                >
                  Expand Radius to 50 km
                </button>
                <button
                  type="button"
                  onClick={() => onRadiusChange(100)}
                  className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg cursor-pointer"
                >
                  Expand Radius to 100 km
                </button>
                <button
                  type="button"
                  onClick={() => onDiscoverWebOpportunities()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
                >
                  Refresh Upcoming Opportunities in {currentLocation.city}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((ev) => {
                const isRegistered = isEventRegistered(ev.id);
                const isBusy = busyEventId === ev.id;
                const openPositions = Math.max(
                  0,
                  ev.availablePositions - (ev.registeredCount || 0)
                );

                const official = getOfficialUrlForOpportunity({
                  organizerName: ev.organizerName,
                  category: ev.category,
                  officialUrl: ev.officialUrl,
                  sourceUrl: ev.sourceUrl,
                  sourceWebsite: ev.sourceWebsite,
                });

                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-[#E2DEC9] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#15803D]"
                  >
                    <div>
                      <div
                        onClick={() => setSelectedEventDetail(ev)}
                        className="aspect-4/3 w-full overflow-hidden border-b border-[#EFECE2] cursor-pointer"
                      >
                        <ActivityArtwork
                          category={ev.category}
                          imageUrl={ev.imageUrl}
                          title={ev.title}
                          alt={`${ev.title} – ${ev.category} by ${ev.organizerName}`}
                          className="w-full h-full"
                        />
                      </div>

                      <div className="p-5 space-y-2.5">
                        {/* Category, Exact Event Date & Distance */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A6353]">
                          <span className="font-semibold text-[#15803D]">{ev.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular font-semibold text-[#14261C]">
                            {formatDisplayDate(ev.eventDate)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular font-semibold text-[#0284C7]">
                            {ev.distanceKm} km away
                          </span>
                        </div>

                        <h3
                          onClick={() => setSelectedEventDetail(ev)}
                          className="text-lg font-bold text-[#14261C] hover:text-[#15803D] cursor-pointer leading-snug line-clamp-2"
                        >
                          {ev.title}
                        </h3>

                        <p className="text-xs text-[#47594E] leading-relaxed line-clamp-2">
                          {ev.description}
                        </p>

                        <div className="pt-2.5 space-y-1.5 text-xs text-[#36493E] border-t border-[#F2EFE6]">
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                            <span className="truncate">
                              NGO / Organizer: <strong className="text-[#14261C]">{ev.organizerName}</strong>
                            </span>
                          </div>

                          <div className="flex items-center gap-2 font-mono-tabular">
                            <Calendar className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                            <span className="truncate">
                              Date: <strong className="text-[#14261C]">{ev.eventDate}</strong> ·{' '}
                              {ev.startTime}–{ev.endTime}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-mono-tabular truncate">
                              <Clock className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                              <span className="truncate">
                                Apply by: <strong className="text-[#14261C]">{ev.registrationDeadline || ev.eventDate}</strong>
                              </span>
                            </div>
                            <span className="font-mono-tabular text-[11px] font-semibold text-[#15803D] shrink-0">
                              {openPositions} / {ev.availablePositions} slots open
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </div>
                            <a
                              href={getDirectionsUrl(ev.latitude, ev.longitude, ev.title)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 shrink-0"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>Navigate</span>
                            </a>
                          </div>

                          {/* Official Website Verification Status */}
                          <div className="pt-1.5 border-t border-[#F2EFE6] flex items-center justify-between gap-2 text-[11px]">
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

                    {/* Action Buttons */}
                    <div className="px-5 py-4 bg-[#FAF8F3] border-t border-[#EFECE2] space-y-2">
                      {official.isValid ? (
                        <>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedEventDetail(ev)}
                              className="px-3 py-2 text-xs font-semibold text-[#14261C] bg-white border border-[#D8D3C2] hover:bg-[#F3EFE4] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              View Details
                            </button>

                            <a
                              href={official.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Opens official registration page at ${official.domainLabel} in a new tab`}
                              className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>Join Now</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                          <div className="text-[11px] text-[#5C7065] flex items-center justify-between gap-2">
                            <span className="truncate">
                              Redirects to: <strong className="text-[#14261C]">{official.domainLabel}</strong>
                            </span>
                            {isRegistered ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onCancelNearbyEvent(ev)}
                                className="text-[11px] font-semibold text-[#991B1B] hover:underline cursor-pointer shrink-0"
                              >
                                {isBusy ? 'Updating...' : 'Saved (Remove)'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onRegisterNearbyEvent(ev)}
                                className="text-[11px] font-semibold text-[#14532D] hover:underline cursor-pointer shrink-0"
                              >
                                {isBusy ? 'Saving...' : '+ Track in Dashboard'}
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-2.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-medium flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>Registration link currently unavailable.</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedEventDetail(ev)}
                            className="w-full py-2 text-xs font-semibold text-[#14261C] bg-white border border-[#D8D3C2] hover:bg-[#F3EFE4] rounded-lg cursor-pointer"
                          >
                            View Opportunity Details
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Nearby Event Details Modal */}
      {selectedEventDetail && (() => {
        const detailOfficial = getOfficialUrlForOpportunity({
          organizerName: selectedEventDetail.organizerName,
          category: selectedEventDetail.category,
          officialUrl: selectedEventDetail.officialUrl,
          sourceUrl: selectedEventDetail.sourceUrl,
          sourceWebsite: selectedEventDetail.sourceWebsite,
        });
        const detailOpenSlots = Math.max(
          0,
          selectedEventDetail.availablePositions - (selectedEventDetail.registeredCount || 0)
        );
        return (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setSelectedEventDetail(null)}
          >
            <div
              className="bg-[#FAF8F3] border border-[#D8D3C2] rounded-2xl max-w-2xl w-full overflow-hidden my-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative h-48 w-full border-b border-[#E2DEC9]">
                <ActivityArtwork
                  category={selectedEventDetail.category}
                  imageUrl={selectedEventDetail.imageUrl}
                  title={selectedEventDetail.title}
                  className="w-full h-full"
                />
                <button
                  type="button"
                  onClick={() => setSelectedEventDetail(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6353]">
                    <span className="font-semibold text-[#15803D]">
                      {selectedEventDetail.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular font-semibold">
                      {selectedEventDetail.distanceKm} km from your location
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#15803D]">
                      {detailOfficial.verificationBadge}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#14261C]">
                    {selectedEventDetail.title}
                  </h2>
                </div>

                <p className="text-sm text-[#2F4236] leading-relaxed">
                  {selectedEventDetail.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white border border-[#E2DEC9] rounded-xl p-4 text-xs">
                  <div>
                    <div className="text-[#5C7065]">NGO / Organizer</div>
                    <div className="font-semibold text-[#14261C] mt-0.5">
                      {selectedEventDetail.organizerName}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C7065]">Exact Date &amp; Schedule</div>
                    <div className="font-mono-tabular font-semibold text-[#14261C] mt-0.5">
                      {formatDisplayDate(selectedEventDetail.eventDate)} ({selectedEventDetail.eventDate}) ·{' '}
                      {selectedEventDetail.startTime} – {selectedEventDetail.endTime}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C7065]">Meeting Location</div>
                    <div className="font-semibold text-[#14261C] mt-0.5">
                      {selectedEventDetail.location}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#5C7065]">Registration Deadline &amp; Availability</div>
                    <div className="font-mono-tabular font-semibold text-[#14261C] mt-0.5">
                      Apply by: {selectedEventDetail.registrationDeadline} · {detailOpenSlots} /{' '}
                      {selectedEventDetail.availablePositions} slots open
                    </div>
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t border-[#F2EFE6]">
                    <div className="text-[#5C7065]">Official Registration Portal</div>
                    {detailOfficial.isValid ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                        <span className="text-[#14261C]">
                          Redirects to official website:{' '}
                          <strong>{detailOfficial.domainLabel}</strong> ({detailOfficial.ngoName})
                        </span>
                        <a
                          href={detailOfficial.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg inline-flex items-center gap-1.5"
                        >
                          <span>Join Now ({detailOfficial.domainLabel})</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <div className="mt-1 text-[#92400E] font-medium">
                        Registration link currently unavailable.
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2DEC9]">
                  <button
                    type="button"
                    onClick={async () => {
                      await onReportNearbyEvent(selectedEventDetail);
                      setSelectedEventDetail(null);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-[#991B1B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report Outdated or Suspicious Event</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <a
                      href={getDirectionsUrl(
                        selectedEventDetail.latitude,
                        selectedEventDetail.longitude,
                        selectedEventDetail.title
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 text-xs font-semibold text-[#14532D] bg-[#DCFCE7] rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Google Maps Navigation</span>
                    </a>

                    {isEventRegistered(selectedEventDetail.id) ? (
                      <button
                        type="button"
                        onClick={() => onCancelNearbyEvent(selectedEventDetail)}
                        className="px-4 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded-lg cursor-pointer"
                      >
                        Remove from Dashboard
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRegisterNearbyEvent(selectedEventDetail)}
                        className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-white border border-[#D8D3C2] hover:bg-[#F3EFE4] rounded-lg cursor-pointer"
                      >
                        Track in Dashboard
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Post Nearby Event at Live Location (Firebase Firestore) Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-[#FAF8F3] border border-[#D8D3C2] rounded-2xl max-w-xl w-full p-6 space-y-5 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E2DEC9] pb-4">
              <div>
                <div className="text-xs font-semibold text-[#15803D]">
                  Firebase Firestore · Live Location Pinning
                </div>
                <h2 className="text-lg font-bold text-[#14261C]">
                  Post Volunteering Opportunity at Your Live Location
                </h2>
                <p className="text-xs text-[#47594E] mt-0.5">
                  Pinned to {currentLocation.city}, {currentLocation.state} (
                  <span className="font-mono-tabular">
                    {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                  </span>
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[#5C7065] hover:bg-[#EAE6D7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newEventForm.title.trim() || !newEventForm.description.trim()) return;
                setCreatingEvent(true);
                try {
                  await onCreateNearbyEvent({
                    title: newEventForm.title.trim(),
                    description: newEventForm.description.trim(),
                    category: newEventForm.category,
                    organizerName:
                      newEventForm.organizerName.trim() ||
                      userProfile?.fullName ||
                      `${currentLocation.city} Volunteer Chapter`,
                    location:
                      newEventForm.location.trim() ||
                      `${currentLocation.city}, ${currentLocation.district}, ${currentLocation.state}`,
                    city: currentLocation.city,
                    district: currentLocation.district,
                    state: currentLocation.state,
                    latitude: currentLocation.lat,
                    longitude: currentLocation.lng,
                    eventDate: newEventForm.eventDate,
                    startTime: newEventForm.startTime,
                    endTime: newEventForm.endTime,
                    availablePositions: Number(newEventForm.availablePositions) || 30,
                    registrationDeadline: newEventForm.registrationDeadline,
                    registrationInfo: newEventForm.registrationInfo.trim(),
                    contactDetails:
                      newEventForm.contactDetails.trim() ||
                      userProfile?.email ||
                      'Contact via VolunteerHub',
                    sourceWebsite: newEventForm.sourceWebsite.trim(),
                    sourceUrl: newEventForm.sourceUrl.trim() || 'https://mybharat.gov.in/',
                  });
                  setShowCreateModal(false);
                } finally {
                  setCreatingEvent(false);
                }
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#14261C] mb-1">
                  Activity Title *
                </label>
                <input
                  type="text"
                  required
                  value={newEventForm.title}
                  onChange={(e) => setNewEventForm({ ...newEventForm, title: e.target.value })}
                  placeholder={`e.g. Weekend Tree Plantation Drive in ${currentLocation.city}`}
                  className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#14261C] mb-1">Category *</label>
                  <select
                    value={newEventForm.category}
                    onChange={(e) =>
                      setNewEventForm({
                        ...newEventForm,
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
                    Organizer / NGO Name
                  </label>
                  <input
                    type="text"
                    value={newEventForm.organizerName}
                    onChange={(e) =>
                      setNewEventForm({ ...newEventForm, organizerName: e.target.value })
                    }
                    placeholder={userProfile?.fullName || `${currentLocation.city} NGO Network`}
                    className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#14261C] mb-1">Event Date *</label>
                  <input
                    type="date"
                    required
                    value={newEventForm.eventDate}
                    onChange={(e) =>
                      setNewEventForm({ ...newEventForm, eventDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#14261C] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={newEventForm.startTime}
                    onChange={(e) =>
                      setNewEventForm({ ...newEventForm, startTime: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#14261C] mb-1">
                    Available Slots
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={newEventForm.availablePositions}
                    onChange={(e) =>
                      setNewEventForm({
                        ...newEventForm,
                        availablePositions: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#14261C] mb-1">
                  Exact Venue / Landmark in {currentLocation.city}
                </label>
                <input
                  type="text"
                  value={newEventForm.location}
                  onChange={(e) => setNewEventForm({ ...newEventForm, location: e.target.value })}
                  placeholder={`${currentLocation.city}, ${currentLocation.district}, ${currentLocation.state}`}
                  className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#14261C] mb-1">
                  Activity Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newEventForm.description}
                  onChange={(e) =>
                    setNewEventForm({ ...newEventForm, description: e.target.value })
                  }
                  placeholder="Describe the volunteering duties, equipment provided, and community impact..."
                  className="w-full px-3 py-2 bg-white border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2DEC9]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#47594E] hover:text-[#14261C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingEvent}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {creatingEvent ? 'Saving to Firebase...' : 'Save Event to Firebase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
