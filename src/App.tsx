/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Bell,
  Compass,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  ActivityFeedback,
  calculateDistanceKm,
  CommunityMembership,
  DetectedLocation,
  INITIAL_COMMUNITIES,
  isUpcomingAndOpenOpportunity,
  LEGACY_DEMO_ACTIVITY_IDS,
  NearbyEventRegistration,
  NearbyVolunteerEvent,
  nearbyEventToVolunteerActivity,
  RADIUS_OPTIONS,
  RadiusKm,
  UserProfile,
  VERIFIED_NGO_DIRECTORY,
  VolunteerActivity,
  VolunteerCommunity,
  VolunteerHourRecord,
  VolunteerNotification,
  VolunteerRegistration,
} from './types/volunteer';
import {
  cancelActivityRegistration,
  cancelNearbyEventRegistration,
  createCommunityInFirestore,
  createNearbyEventInFirestore,
  joinVolunteerCommunity,
  leaveVolunteerCommunity,
  loginWithEmailAndPassword,
  markNotificationAsRead,
  recordRecentlyViewedOpportunity,
  registerForActivity,
  registerForNearbyEvent,
  registerWithEmailAndPassword,
  reportSuspiciousNearbyEvent,
  revalidateAndCleanFirestoreOpportunities,
  saveDiscoveredOpportunityToFirestore,
  seedInitialActivitiesIfEmpty,
  sendUserPasswordReset,
  submitActivityFeedback,
  syncLiveLocationToUserProfile,
  syncOrFetchUserProfile,
  updateUserProfileData,
  uploadProfilePicture,
} from './services/volunteerService';
import { ActivityArtwork, HeroBotanicalIllustration } from './components/ActivityArtwork';
import { ActivityCard } from './components/ActivityCard';
import { ActivityDetailModal } from './components/ActivityDetailModal';
import { OnboardingModal } from './components/OnboardingModal';
import { VolunteerDashboardView } from './components/VolunteerDashboardView';
import { OrganizerPortal } from './components/OrganizerPortal';
import { AdminPortal } from './components/AdminPortal';
import { UserProfileView } from './components/UserProfileView';
import { VolunteerNearMeView } from './components/VolunteerNearMeView';
import { CommunitiesView } from './components/CommunitiesView';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { SplashScreen } from './components/SplashScreen';
import { AuthPortalModal } from './components/AuthPortalModal';

type ActivePage =
  | 'home'
  | 'explore'
  | 'near-me'
  | 'communities'
  | 'dashboard'
  | 'organizer'
  | 'profile'
  | 'admin';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Google Maps Platform Demo Key Quota Exceeded State (Section 8 Case A)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // User Location & Radius State (defaults to Kolar, Karnataka until GPS or manual change)
  const [currentLocation, setCurrentLocation] = useState<DetectedLocation>({
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    country: 'India',
    lat: 13.1367,
    lng: 78.1292,
    nearbyAreas: ['Bangarapet', 'Malur', 'Mulbagal', 'Srinivaspur', 'KGF'],
    formattedAddress: 'Kolar, Kolar District, Karnataka',
    source: 'default',
  });
  const [radiusKm, setRadiusKm] = useState<RadiusKm>(25);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [isWatchingLiveLocation, setIsWatchingLiveLocation] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const lastGeocodeCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const [discoveringWeb, setDiscoveringWeb] = useState(false);
  const [communitiesCityFilter, setCommunitiesCityFilter] = useState('');

  // Firestore Collections State
  const [dbActivities, setDbActivities] = useState<VolunteerActivity[]>([]);
  const [registrations, setRegistrations] = useState<VolunteerRegistration[]>([]);
  const [hourRecords, setHourRecords] = useState<VolunteerHourRecord[]>([]);
  const [feedbacks, setFeedbacks] = useState<ActivityFeedback[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // Upgraded Collections State
  const [dbNearbyEvents, setDbNearbyEvents] = useState<NearbyVolunteerEvent[]>([]);
  const [webDiscoveredEvents, setWebDiscoveredEvents] = useState<NearbyVolunteerEvent[]>([]);
  const [dbCommunities, setDbCommunities] = useState<VolunteerCommunity[]>([]);
  const [communityMemberships, setCommunityMemberships] = useState<CommunityMembership[]>([]);
  const [nearbyRegistrations, setNearbyRegistrations] = useState<NearbyEventRegistration[]>([]);
  const [notifications, setNotifications] = useState<VolunteerNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Interactive Filters on Explore Page
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'All'>('All');
  const [selectedLocation, setSelectedLocation] = useState<string>('All');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [onlyAvailableSlots, setOnlyAvailableSlots] = useState<boolean>(false);

  // Modal & Action states
  const [showSplash, setShowSplash] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [homeLocationInput, setHomeLocationInput] = useState('');
  const [homeCategoryFilter, setHomeCategoryFilter] = useState<ActivityCategory | 'All'>('All');
  const [selectedActivity, setSelectedActivity] = useState<VolunteerActivity | null>(null);
  const [busyActivityId, setBusyActivityId] = useState<string | null>(null);
  const [busyCommunityId, setBusyCommunityId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const formatNowTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const resolveCoordinatesToLocation = async (
    lat: number,
    lng: number,
    accuracyMeters?: number,
    silent = false
  ) => {
    try {
      const res = await fetch(
        `/api/geocode/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
      );
      if (res.ok) {
        const data = await res.json();
        lastGeocodeCoordsRef.current = { lat, lng };
        setCurrentLocation({
          city: data.city || 'Local Area',
          district: data.district || '',
          state: data.state || '',
          country: data.country || '',
          lat: Number(data.lat) || lat,
          lng: Number(data.lng) || lng,
          nearbyAreas: Array.isArray(data.nearbyAreas) ? data.nearbyAreas : [],
          formattedAddress: data.formattedAddress || `${data.city}, ${data.state}`,
          source: 'gps',
          accuracyMeters,
          lastUpdated: formatNowTime(),
        });
        if (auth.currentUser) {
          await syncLiveLocationToUserProfile(
            auth.currentUser.uid,
            data.city || 'Local Area',
            data.state || '',
            Number(data.lat) || lat,
            Number(data.lng) || lng
          );
        }
        if (!silent) {
          showToast(
            `Live GPS Location locked & synced to Firebase: ${data.city}, ${data.state} (${lat.toFixed(4)}, ${lng.toFixed(4)})`
          );
        }
      }
    } catch {
      setCurrentLocation((prev) => ({
        ...prev,
        lat,
        lng,
        source: 'gps',
        accuracyMeters,
        lastUpdated: formatNowTime(),
      }));
    }
  };

  const fallbackToLiveIpLocation = async (silent = false) => {
    try {
      const res = await fetch('/api/location/live-ip');
      if (res.ok) {
        const data = await res.json();
        setCurrentLocation({
          city: data.city || 'Kolar',
          district: data.district || 'Kolar District',
          state: data.state || 'Karnataka',
          country: data.country || 'India',
          lat: Number(data.lat) || 13.1367,
          lng: Number(data.lng) || 78.1292,
          nearbyAreas: Array.isArray(data.nearbyAreas) ? data.nearbyAreas : [],
          formattedAddress: data.formattedAddress || `${data.city}, ${data.state}`,
          source: 'ip',
          lastUpdated: formatNowTime(),
        });
        if (!silent) {
          showToast(`Live network location detected: ${data.city}, ${data.state}`);
        }
      }
    } catch {
      if (!silent) {
        showToast('Using regional location preset. You can search any city manually.');
      }
    }
  };

  // On-demand Live GPS Location Detection (with automatic network location fallback)
  const handleDetectGpsLocation = (silent = false) => {
    setDetectingLocation(true);
    if (!navigator.geolocation) {
      fallbackToLiveIpLocation(silent).finally(() => setDetectingLocation(false));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await resolveCoordinatesToLocation(
            pos.coords.latitude,
            pos.coords.longitude,
            pos.coords.accuracy,
            silent
          );
        } finally {
          setDetectingLocation(false);
        }
      },
      async (_err) => {
        await fallbackToLiveIpLocation(silent);
        setDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };

  // Toggle Live GPS Radar (`watchPosition`) on/off
  const handleToggleWatchLiveLocation = () => {
    if (isWatchingLiveLocation) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = null;
      setIsWatchingLiveLocation(false);
      showToast('Live GPS Radar paused.');
      return;
    }

    if (!navigator.geolocation) {
      handleDetectGpsLocation(false);
      return;
    }

    setIsWatchingLiveLocation(true);
    showToast('Live GPS Radar activated — tracking your live coordinates.');
    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = pos.coords.accuracy;
        const prev = lastGeocodeCoordsRef.current;

        // Only reverse-geocode if moved more than ~200m or first lock; otherwise update coordinates immediately
        if (!prev || calculateDistanceKm(prev.lat, prev.lng, lat, lng) >= 0.2) {
          await resolveCoordinatesToLocation(lat, lng, acc, true);
        } else {
          setCurrentLocation((cur) => ({
            ...cur,
            lat,
            lng,
            source: 'gps',
            accuracyMeters: acc,
            lastUpdated: formatNowTime(),
          }));
        }
      },
      async () => {
        await fallbackToLiveIpLocation(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
    watchIdRef.current = id;
  };

  // Automatically detect live location on initial startup
  useEffect(() => {
    handleDetectGpsLocation(true);
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleManualLocationSearch = async (cityQuery: string) => {
    if (!cityQuery.trim()) return;
    setDetectingLocation(true);
    try {
      const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(cityQuery.trim())}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Could not find "${cityQuery}".`);
      }
      const data = await res.json();
      setCurrentLocation({
        city: data.city,
        district: data.district || `${data.city} District`,
        state: data.state || '',
        country: data.country || '',
        lat: Number(data.lat),
        lng: Number(data.lng),
        nearbyAreas: Array.isArray(data.nearbyAreas) ? data.nearbyAreas : [],
        formattedAddress: data.formattedAddress || `${data.city}, ${data.state}`,
        source: 'manual',
        lastUpdated: formatNowTime(),
      });
      showToast(`Location set to ${data.city}, ${data.state || data.country}`);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not resolve city location.');
    } finally {
      setDetectingLocation(false);
    }
  };

  // Google Search Grounding: Discover Real Volunteer Opportunities for Respective Location
  const handleDiscoverWebOpportunities = async (keyword = '', silent = false) => {
    setDiscoveringWeb(true);
    try {
      const res = await fetch('/api/discover/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: currentLocation.city,
          district: currentLocation.district,
          state: currentLocation.state,
          lat: currentLocation.lat,
          lng: currentLocation.lng,
          keyword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not search live opportunities.');
      }

      const found: NearbyVolunteerEvent[] = (data.opportunities || []).map((item: any) => ({
        ...item,
        registeredCount: 0,
        submittedBy: userProfile?.uid || 'system_seed',
      }));

      setWebDiscoveredEvents(found);
      if (userProfile && found.length > 0) {
        for (const ev of found.slice(0, 4)) {
          await saveDiscoveredOpportunityToFirestore(userProfile, ev);
        }
      }
      if (!silent) {
        showToast(
          `Discovered ${found.length} upcoming local service opportunities in ${currentLocation.city}.`
        );
      }
    } catch (err: any) {
      if (!silent) {
        setAuthError(err?.message || 'Live Google Search discovery failed.');
      }
    } finally {
      setDiscoveringWeb(false);
    }
  };

  // Automatically load real upcoming local service opportunities whenever the user's respective location changes
  useEffect(() => {
    if (currentLocation.city) {
      handleDiscoverWebOpportunities('', true);
    }
  }, [currentLocation.city, currentLocation.state]);

  // 1. Listen to Firebase Authentication State & Run Automatic Opportunity Validation
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFirebaseUser(currentUser);
      if (currentUser) {
        try {
          const profile = await syncOrFetchUserProfile(currentUser);
          setUserProfile(profile);
          await seedInitialActivitiesIfEmpty(profile);
          await revalidateAndCleanFirestoreOpportunities(profile);
          if (profile.location) {
            handleManualLocationSearch(profile.location.split(',')[0]);
          }
        } catch (err) {
          console.error('Error syncing profile:', err);
        }
      } else {
        setUserProfile(null);
        await revalidateAndCleanFirestoreOpportunities(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Periodic automatic validation & cleanup every 5 minutes
  useEffect(() => {
    const timer = setInterval(() => {
      revalidateAndCleanFirestoreOpportunities(userProfile).catch(() => {});
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [userProfile]);

  // 2. Listen to Public Approved & Completed Volunteering Activities
  useEffect(() => {
    const actQuery = query(
      collection(db, 'activities'),
      where('status', 'in', ['approved', 'completed'])
    );
    const unsubscribe = onSnapshot(
      actQuery,
      (snapshot) => {
        setDbActivities(
          snapshot.docs
            .map((d) => d.data() as VolunteerActivity)
            .filter((a) => !LEGACY_DEMO_ACTIVITY_IDS.has(a.id))
        );
      },
      (error) => {
        console.warn('Public activities listener warning:', error);
      }
    );
    return () => unsubscribe();
  }, [refreshTrigger]);

  // 3. Listen to Nearby Events & Communities (Newspaper sources completely removed)
  useEffect(() => {
    const nearQ = query(
      collection(db, 'nearby_events'),
      where('verificationStatus', 'in', [
        'Confirmed',
        'Organizer-Submitted',
        'Unverified Announcement',
      ])
    );
    const unsubNear = onSnapshot(
      nearQ,
      (snap) => {
        setDbNearbyEvents(
          snap.docs
            .map((d) => d.data() as NearbyVolunteerEvent)
            .filter((ev) => !LEGACY_DEMO_ACTIVITY_IDS.has(ev.id))
        );
      },
      (err) => console.warn('Nearby events listener warning:', err)
    );

    const commQ = query(collection(db, 'communities'), where('status', '==', 'active'));
    const unsubComm = onSnapshot(
      commQ,
      (snap) => {
        setDbCommunities(snap.docs.map((d) => d.data() as VolunteerCommunity));
      },
      (err) => console.warn('Communities listener warning:', err)
    );

    return () => {
      unsubNear();
      unsubComm();
    };
  }, [refreshTrigger]);

  // 4. Listen to Published Feedback
  useEffect(() => {
    const fbQuery = query(collection(db, 'feedback'), where('status', '==', 'published'));
    const unsubscribe = onSnapshot(
      fbQuery,
      (snapshot) => {
        setFeedbacks(snapshot.docs.map((d) => d.data() as ActivityFeedback));
      },
      (error) => {
        console.warn('Feedback listener warning:', error);
      }
    );
    return () => unsubscribe();
  }, [refreshTrigger]);

  // 5. Listen to Authenticated User Registrations, Memberships, Notifications & Hours
  useEffect(() => {
    if (!authReady || !firebaseUser || !userProfile) {
      setRegistrations([]);
      setHourRecords([]);
      setAllUsers([]);
      setCommunityMemberships([]);
      setNearbyRegistrations([]);
      setNotifications([]);
      return;
    }

    const isAdminUser =
      userProfile.role === 'admin' || firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

    const regQuery = isAdminUser
      ? query(collection(db, 'registrations'))
      : userProfile.role === 'organizer'
      ? query(collection(db, 'registrations'), where('organizerId', '==', firebaseUser.uid))
      : query(collection(db, 'registrations'), where('userId', '==', firebaseUser.uid));

    const unsubReg = onSnapshot(
      regQuery,
      (snap) => {
        setRegistrations(snap.docs.map((d) => d.data() as VolunteerRegistration));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'registrations');
      }
    );

    const hoursQuery = isAdminUser
      ? query(collection(db, 'volunteer_hours'))
      : query(collection(db, 'volunteer_hours'), where('userId', '==', firebaseUser.uid));

    const unsubHours = onSnapshot(
      hoursQuery,
      (snap) => {
        setHourRecords(snap.docs.map((d) => d.data() as VolunteerHourRecord));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'volunteer_hours');
      }
    );

    const memQuery = query(
      collection(db, 'community_memberships'),
      where('status', '==', 'joined')
    );
    const unsubMem = onSnapshot(
      memQuery,
      (snap) => {
        setCommunityMemberships(snap.docs.map((d) => d.data() as CommunityMembership));
      },
      (err) => console.warn('Community memberships warning:', err)
    );

    const nearRegQuery = query(
      collection(db, 'event_registrations'),
      where('userId', '==', firebaseUser.uid)
    );
    const unsubNearReg = onSnapshot(
      nearRegQuery,
      (snap) => {
        setNearbyRegistrations(snap.docs.map((d) => d.data() as NearbyEventRegistration));
      },
      (err) => console.warn('Nearby event registrations warning:', err)
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', firebaseUser.uid)
    );
    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        setNotifications(snap.docs.map((d) => d.data() as VolunteerNotification));
      },
      (err) => console.warn('Notifications warning:', err)
    );

    let unsubUsers = () => {};
    if (isAdminUser && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
      unsubUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'users');
        }
      );
    } else {
      setAllUsers([userProfile]);
    }

    return () => {
      unsubReg();
      unsubHours();
      unsubMem();
      unsubNearReg();
      unsubNotif();
      unsubUsers();
    };
  }, [authReady, firebaseUser, userProfile, refreshTrigger]);

  // Merge Firestore nearby events + live web discovered events — strictly verified upcoming & open only
  const nearbyEvents: NearbyVolunteerEvent[] = useMemo(() => {
    const now = new Date();
    const map = new Map<string, NearbyVolunteerEvent>();
    const seenTitleOrg = new Set<string>();

    const addIfUpcoming = (item: NearbyVolunteerEvent) => {
      if (LEGACY_DEMO_ACTIVITY_IDS.has(item.id)) return;
      if (!isUpcomingAndOpenOpportunity(item, now)) return;
      const dedupeKey = `${(item.title || '').toLowerCase().trim()}__${(item.organizerName || '').toLowerCase().trim()}`;
      if (seenTitleOrg.has(dedupeKey)) return;
      seenTitleOrg.add(dedupeKey);
      map.set(item.id, {
        ...item,
        distanceKm: calculateDistanceKm(
          currentLocation.lat,
          currentLocation.lng,
          item.latitude,
          item.longitude
        ),
      });
    };

    for (const item of webDiscoveredEvents) {
      addIfUpcoming(item);
    }
    for (const item of dbNearbyEvents) {
      addIfUpcoming(item);
    }
    return Array.from(map.values()).sort((a, b) => {
      const distDiff = (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
      if (Math.abs(distDiff) > 2) return distDiff;
      return a.eventDate.localeCompare(b.eventDate);
    });
  }, [dbNearbyEvents, webDiscoveredEvents, currentLocation.lat, currentLocation.lng]);

  // Filter & prioritize ONLY verified upcoming local service opportunities within user's preferred radius
  const activities: VolunteerActivity[] = useMemo(() => {
    const now = new Date();
    const cityLower = (currentLocation.city || '').toLowerCase();
    const districtLower = (currentLocation.district || '').toLowerCase();

    const map = new Map<string, VolunteerActivity>();
    const seenTitleOrg = new Set<string>();

    const addActivityIfUpcoming = (act: VolunteerActivity) => {
      if (LEGACY_DEMO_ACTIVITY_IDS.has(act.id)) return;
      if (!isUpcomingAndOpenOpportunity(act, now)) return;
      const dedupeKey = `${(act.title || '').toLowerCase().trim()}__${(act.organizerName || '').toLowerCase().trim()}`;
      if (seenTitleOrg.has(dedupeKey)) return;

      const dist =
        typeof act.latitude === 'number' && typeof act.longitude === 'number'
          ? calculateDistanceKm(
              currentLocation.lat,
              currentLocation.lng,
              act.latitude,
              act.longitude
            )
          : act.distanceKm;

      const locLower = (act.location || '').toLowerCase();
      const matchesCity =
        (cityLower && locLower.includes(cityLower)) ||
        (districtLower && locLower.includes(districtLower));

      if (typeof dist === 'number' && dist > radiusKm && !matchesCity) {
        return;
      }

      seenTitleOrg.add(dedupeKey);
      map.set(act.id, {
        ...act,
        distanceKm: dist,
      });
    };

    // 1. Add verified upcoming location-discovered opportunities
    for (const ev of nearbyEvents) {
      addActivityIfUpcoming(nearbyEventToVolunteerActivity(ev));
    }

    // 2. Add verified upcoming organizer-created Firestore activities
    for (const act of dbActivities) {
      addActivityIfUpcoming(act);
    }

    return Array.from(map.values()).sort((a, b) => {
      const distDiff = (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
      if (Math.abs(distDiff) > 2) return distDiff;
      return a.eventDate.localeCompare(b.eventDate);
    });
  }, [dbActivities, nearbyEvents, currentLocation, radiusKm]);

  // Merge Firestore communities + initial communities
  const communities: VolunteerCommunity[] = useMemo(() => {
    const map = new Map<string, VolunteerCommunity>();
    for (const item of INITIAL_COMMUNITIES) {
      map.set(item.id, item);
    }
    for (const item of dbCommunities) {
      map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [dbCommunities]);

  // Keep selectedActivity synced with real-time updates
  const currentSelectedActivity = useMemo(() => {
    if (!selectedActivity) return null;
    return activities.find((a) => a.id === selectedActivity.id) || selectedActivity;
  }, [selectedActivity, activities]);

  // Google Sign-In Handler (ONLY Authentication Method)
  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const profile = await syncOrFetchUserProfile(credential.user);
      setUserProfile(profile);
      await seedInitialActivitiesIfEmpty(profile);
      if (profile.profileCompleted && profile.department && profile.semester) {
        setActivePage('home');
      }
      showToast(`Signed in as ${profile.fullName}`);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err?.message || 'Google Sign-In failed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setUserProfile(null);
    setActivePage('home');
    showToast('Signed out of VolunteerHub.');
  };

  const handleOnboardingComplete = async (updates: {
    fullName: string;
    department: string;
    semester: string;
    location: string;
    phone: string;
    interests: ActivityCategory[];
    introduction: string;
    role: 'volunteer' | 'organizer' | 'admin';
    profileCompleted: boolean;
  }) => {
    if (!firebaseUser) return;
    await updateUserProfileData(firebaseUser.uid, updates);
    const updated = await syncOrFetchUserProfile(firebaseUser);
    setUserProfile(updated);
    if (updates.location) {
      handleManualLocationSearch(updates.location.split(',')[0]);
    }
    setActivePage('home');
    showToast(
      `Welcome, ${updates.fullName} (${updates.department} · ${updates.semester})! Directing you to Home.`
    );
  };

  const handleViewActivityDetails = async (activity: VolunteerActivity) => {
    setSelectedActivity(activity);
    if (userProfile) {
      await recordRecentlyViewedOpportunity(
        userProfile.uid,
        activity.id,
        userProfile.recentlyViewedIds || []
      );
      if (firebaseUser) {
        const updated = await syncOrFetchUserProfile(firebaseUser);
        setUserProfile(updated);
      }
    }
  };

  const handleVisitOfficialSite = async (activity: VolunteerActivity) => {
    if (userProfile) {
      await recordRecentlyViewedOpportunity(
        userProfile.uid,
        activity.id,
        userProfile.recentlyViewedIds || []
      );
      if (firebaseUser) {
        const updated = await syncOrFetchUserProfile(firebaseUser);
        setUserProfile(updated);
      }
    }
  };

  const handleJoinActivity = async (activity: VolunteerActivity) => {
    if (!userProfile || !firebaseUser) {
      setAuthModalMode('login');
      setAuthModalOpen(true);
      return;
    }
    setBusyActivityId(activity.id);
    try {
      await seedInitialActivitiesIfEmpty(userProfile);
      await registerForActivity(userProfile, activity);
      showToast(`Successfully saved "${activity.title}" to your dashboard!`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not complete registration.');
    } finally {
      setBusyActivityId(null);
    }
  };

  const handleCancelRegistration = async (activity: VolunteerActivity) => {
    if (!userProfile) return;
    setBusyActivityId(activity.id);
    try {
      await cancelActivityRegistration(userProfile.uid, activity);
      showToast(`Cancelled registration for "${activity.title}".`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not cancel registration.');
    } finally {
      setBusyActivityId(null);
    }
  };

  const handleRegisterNearbyEvent = async (event: NearbyVolunteerEvent) => {
    if (!userProfile || !firebaseUser) {
      await handleGoogleSignIn();
      return;
    }
    setBusyActivityId(event.id);
    try {
      await saveDiscoveredOpportunityToFirestore(userProfile, event);
      await registerForNearbyEvent(userProfile, event);
      showToast(`Registered for nearby activity: "${event.title}"!`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not register for nearby event.');
    } finally {
      setBusyActivityId(null);
    }
  };

  const handleCancelNearbyEvent = async (event: NearbyVolunteerEvent) => {
    if (!userProfile) return;
    setBusyActivityId(event.id);
    try {
      await cancelNearbyEventRegistration(userProfile.uid, event);
      showToast(`Cancelled registration for "${event.title}".`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not cancel registration.');
    } finally {
      setBusyActivityId(null);
    }
  };

  const handleReportNearbyEvent = async (event: NearbyVolunteerEvent) => {
    if (!userProfile) {
      await handleGoogleSignIn();
      return;
    }
    try {
      await reportSuspiciousNearbyEvent(event);
      showToast(`Reported "${event.title}" for organizer verification review.`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not report event.');
    }
  };

  const handleCreateNearbyEvent = async (input: {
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
  }) => {
    if (!userProfile || !firebaseUser) {
      await handleGoogleSignIn();
      return;
    }
    try {
      await createNearbyEventInFirestore(userProfile, input);
      showToast(`Saved "${input.title}" to Firebase Firestore at your live location!`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not save nearby event to Firebase.');
    }
  };

  const handleCreateCommunity = async (input: {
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
  }) => {
    if (!userProfile || !firebaseUser) {
      await handleGoogleSignIn();
      return;
    }
    try {
      await createCommunityInFirestore(userProfile, input);
      showToast(`Created community "${input.name}" in Firebase Firestore and joined!`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not create community in Firebase.');
    }
  };

  const handleJoinCommunity = async (community: VolunteerCommunity) => {
    if (!userProfile || !firebaseUser) {
      await handleGoogleSignIn();
      return;
    }
    setBusyCommunityId(community.id);
    try {
      await joinVolunteerCommunity(userProfile, community);
      showToast(`You have joined ${community.name}!`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not join community.');
    } finally {
      setBusyCommunityId(null);
    }
  };

  const handleLeaveCommunity = async (community: VolunteerCommunity) => {
    if (!userProfile) return;
    setBusyCommunityId(community.id);
    try {
      await leaveVolunteerCommunity(userProfile.uid, community);
      showToast(`Left ${community.name}.`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not leave community.');
    } finally {
      setBusyCommunityId(null);
    }
  };

  const handleSubmitFeedback = async (
    activity: VolunteerActivity,
    rating: number,
    comments: string
  ) => {
    if (!userProfile) return;
    await submitActivityFeedback(userProfile, activity, rating, comments);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleUpgradeToOrganizer = async () => {
    if (!userProfile) return;
    await updateUserProfileData(userProfile.uid, { role: 'organizer' });
    const updated = await syncOrFetchUserProfile(firebaseUser!);
    setUserProfile(updated);
    showToast('Organizer role enabled on your account!');
  };

  const uniqueLocations = useMemo(() => {
    const locs = Array.from(
      new Set(
        activities.map((a) => {
          const parts = a.location.split(',');
          return parts[parts.length - 1].trim();
        })
      )
    );
    return ['All', ...locs];
  }, [activities]);

  const filteredActivities = useMemo(() => {
    const now = new Date();
    return activities.filter((act) => {
      if (!isUpcomingAndOpenOpportunity(act, now)) return false;
      if (selectedCategory !== 'All' && act.category !== selectedCategory) return false;
      if (selectedLocation !== 'All' && !act.location.includes(selectedLocation)) return false;
      if (selectedDateFilter && act.eventDate !== selectedDateFilter) return false;
      if (onlyAvailableSlots && act.maxCapacity - act.registeredCount <= 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = act.title.toLowerCase().includes(q);
        const matchDesc = act.description.toLowerCase().includes(q);
        const matchLoc = act.location.toLowerCase().includes(q);
        const matchCat = act.category.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchLoc && !matchCat) return false;
      }
      return true;
    });
  }, [
    activities,
    selectedCategory,
    selectedLocation,
    selectedDateFilter,
    onlyAvailableSlots,
    searchQuery,
  ]);

  const impactStats = useMemo(() => {
    const baseRegistrations =
      activities.reduce((sum, a) => sum + (a.registeredCount || 0), 0) +
      registrations.length +
      nearbyRegistrations.length;
    const communityMembersTotal = communities.reduce((sum, c) => sum + (c.memberCount || 0), 0);
    const verifiedHours = hourRecords
      .filter((h) => h.verificationStatus === 'verified')
      .reduce((sum, h) => sum + Number(h.hoursCompleted || 0), 0);
    return {
      totalVolunteers: Math.max(allUsers.length, baseRegistrations, communityMembersTotal),
      completedActivities: activities.filter((a) => a.status === 'completed').length,
      totalHours: verifiedHours,
      totalEvents: activities.length,
    };
  }, [
    activities,
    registrations.length,
    nearbyRegistrations.length,
    communities,
    allUsers.length,
    hourRecords,
  ]);

  const getRegForUser = (activityId: string) =>
    userProfile
      ? registrations.find(
          (r) => r.userId === userProfile.uid && r.activityId === activityId
        )
      : undefined;

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#14261C]">
      {/* Google Maps Platform Demo Key Quota Warning Banner (Section 8 Case A) */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar Contract: Strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-xs border-b border-[#E2DEC9]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Brand Logo & Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setActivePage('home');
            }}
            className="flex items-center gap-3 text-xl font-bold tracking-tight text-[#14532D] font-display whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-01_at_6.39.01_PM_fca45900.jpeg"
              alt="VolunteerHub Logo"
              className="w-11 h-11 rounded-xl object-contain bg-white border border-[#CBE5D6] shadow-xs p-0.5"
            />
            <span>VolunteerHub</span>
          </a>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#36493E]">
            <button
              type="button"
              onClick={() => setActivePage('home')}
              className={`hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                activePage === 'home'
                  ? 'text-[#14532D] border-b-2 border-[#15803D] font-semibold'
                  : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActivePage('explore')}
              className={`hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                activePage === 'explore'
                  ? 'text-[#14532D] border-b-2 border-[#15803D] font-semibold'
                  : ''
              }`}
            >
              Explore Activities
            </button>
            <button
              type="button"
              onClick={() => setActivePage('near-me')}
              className={`hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                activePage === 'near-me'
                  ? 'text-[#14532D] border-b-2 border-[#15803D] font-semibold'
                  : ''
              }`}
            >
              Volunteer Near Me
            </button>
            <button
              type="button"
              onClick={() => setActivePage('communities')}
              className={`hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                activePage === 'communities'
                  ? 'text-[#14532D] border-b-2 border-[#15803D] font-semibold'
                  : ''
              }`}
            >
              Communities
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {!userProfile ? (
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In / Register
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActivePage('dashboard')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                My Dashboard
              </button>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation Bar */}
        <div className="md:hidden flex items-center justify-around border-t border-[#E2DEC9] bg-white px-2 py-2 text-xs font-medium text-[#36493E] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              activePage === 'home' ? 'text-[#15803D] font-bold' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => setActivePage('explore')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              activePage === 'explore' ? 'text-[#15803D] font-bold' : ''
            }`}
          >
            Explore
          </button>
          <button
            type="button"
            onClick={() => setActivePage('near-me')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              activePage === 'near-me' ? 'text-[#15803D] font-bold' : ''
            }`}
          >
            Near Me
          </button>
          <button
            type="button"
            onClick={() => setActivePage('communities')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              activePage === 'communities' ? 'text-[#15803D] font-bold' : ''
            }`}
          >
            Communities
          </button>
        </div>
      </header>

      {/* Secondary Workspace Navigation & Live Location Status Strip */}
      <div className="bg-[#F3EFE4] border-b border-[#E2DEC9]">
        <div className="max-w-7xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#36493E]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isWatchingLiveLocation
                    ? 'bg-[#15803D] animate-ping'
                    : currentLocation.source === 'gps'
                      ? 'bg-[#15803D]'
                      : 'bg-[#0369A1]'
                }`}
              />
              <MapPin className="w-3.5 h-3.5" />
              <span>
                Live Location: {currentLocation.city}, {currentLocation.state} (
                <span className="font-mono-tabular">
                  {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                </span>{' '}
                · {radiusKm} km)
              </span>
            </span>
            <button
              type="button"
              disabled={detectingLocation}
              onClick={() => handleDetectGpsLocation(false)}
              className="px-2 py-0.5 rounded bg-white border border-[#D8D3C2] hover:border-[#15803D] text-[#14532D] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <LocateFixed className={`w-3 h-3 ${detectingLocation ? 'animate-spin' : ''}`} />
              <span>{detectingLocation ? 'Locating...' : 'Detect Live GPS'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleWatchLiveLocation}
              className={`px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1 cursor-pointer border ${
                isWatchingLiveLocation
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-white text-[#36493E] border-[#D8D3C2] hover:border-[#15803D]'
              }`}
            >
              <Radio className="w-3 h-3" />
              <span>{isWatchingLiveLocation ? 'Live Radar: ON' : 'Live Radar'}</span>
            </button>
            {userProfile && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Signed in: <strong className="text-[#14261C]">{userProfile.fullName}</strong>
                </span>
                {userProfile.department && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#15803D]">{userProfile.department}</span>
                  </>
                )}
                {userProfile.semester && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#14261C]">{userProfile.semester}</span>
                  </>
                )}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {userProfile && (
              <>
                <button
                  type="button"
                  onClick={() => setActivePage('dashboard')}
                  className={`hover:text-[#15803D] font-medium cursor-pointer ${
                    activePage === 'dashboard' ? 'text-[#15803D] font-bold underline' : ''
                  }`}
                >
                  My Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('profile')}
                  className={`hover:text-[#15803D] font-medium cursor-pointer ${
                    activePage === 'profile' ? 'text-[#15803D] font-bold underline' : ''
                  }`}
                >
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('organizer')}
                  className={`hover:text-[#15803D] font-medium cursor-pointer ${
                    activePage === 'organizer' ? 'text-[#15803D] font-bold underline' : ''
                  }`}
                >
                  Organize
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('admin')}
                  className={`hover:text-[#15803D] font-medium cursor-pointer ${
                    activePage === 'admin' ? 'text-[#15803D] font-bold underline' : ''
                  }`}
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(true)}
                  className="hover:text-[#15803D] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Alerts ({unreadNotifCount})</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[#991B1B] hover:underline font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Global Notification / Error Banners */}
      {toastMessage && (
        <div className="max-w-7xl mx-auto w-full px-6 pt-4">
          <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#14532D] text-xs font-semibold flex items-center justify-between">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {authError && (
        <div className="max-w-7xl mx-auto w-full px-6 pt-4">
          <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold flex items-center justify-between">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Page Router */}
      <main className="flex-1">
        {activePage === 'home' && (
          <div>
            {/* SECTION 1: Hero Section – "Make a Difference in Your Community." */}
            <section className="max-w-7xl mx-auto px-6 pt-10 pb-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center space-y-6 pr-0 lg:pr-6">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#15803D] tracking-wide">
                    <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                    <span>Connect. Volunteer. Make a Difference.</span>
                  </div>

                  <h1
                    className="font-display font-bold text-[#14261C] tracking-tight leading-[1.12]"
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
                  >
                    Make a Difference in Your Community.
                  </h1>

                  <p className="text-base md:text-lg text-[#36493E] leading-relaxed max-w-2xl">
                    Discover verified volunteering opportunities near{' '}
                    <strong className="text-[#14532D]">{currentLocation.city}</strong> — from tree
                    planting, neighborhood cleaning, and food distribution to blood donation,
                    elderly care, disaster relief, and official NGO programs.
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setActivePage('near-me')}
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                    >
                      Find Nearby Opportunities ({currentLocation.city})
                    </button>

                    {!userProfile ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalMode('register');
                          setAuthModalOpen(true);
                        }}
                        className="px-6 py-3 text-sm font-semibold text-[#0369A1] bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#7DD3FC] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Become a Volunteer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActivePage('dashboard')}
                        className="px-6 py-3 text-sm font-semibold text-[#0369A1] bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#7DD3FC] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Personalized Dashboard
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowSplash(true)}
                      className="px-4 py-3 text-xs font-semibold text-[#36493E] bg-white border border-[#D8D3C2] hover:bg-[#F3EFE4] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Replay Splash Screen
                    </button>
                  </div>

                  <div className="pt-1 text-xs text-[#5C7065]">
                    Google Sign-In &amp; Email Auth · Direct Redirection to Official NGO Websites ·
                    Firebase Cloud Firestore
                  </div>
                </div>

                <div className="lg:col-span-5 min-h-[300px] lg:min-h-[380px]">
                  <HeroBotanicalIllustration className="w-full h-full rounded-2xl border border-[#D8D3C2]" />
                </div>
              </div>
            </section>

            {/* SECTION 2: Search Nearby Volunteering Opportunities (City or PIN Code + GPS) */}
            <section className="max-w-7xl mx-auto px-6 pb-12">
              <div className="bg-gradient-to-r from-[#ECFDF5] via-white to-[#F0F9FF] border border-[#86EFAC] rounded-2xl p-6 md:p-8 space-y-5 shadow-2xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                      <LocateFixed className="w-3.5 h-3.5" />
                      <span>Location-Based Volunteering Discovery</span>
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-[#14261C] mt-1">
                      Search Nearby Volunteering Opportunities by City, PIN Code, or Live GPS
                    </h2>
                    <p className="text-xs text-[#47594E] mt-0.5">
                      Active Location: <strong>{currentLocation.city}</strong>,{' '}
                      {currentLocation.district}, {currentLocation.state} (
                      <span className="font-mono-tabular">
                        {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                      </span>
                      )
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={detectingLocation}
                      onClick={() => handleDetectGpsLocation(false)}
                      className="px-4 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LocateFixed
                        className={`w-3.5 h-3.5 ${detectingLocation ? 'animate-spin' : ''}`}
                      />
                      <span>
                        {detectingLocation ? 'Detecting GPS...' : 'Detect My Device Location'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage('near-me')}
                      className="px-4 py-2.5 text-xs font-semibold text-[#0369A1] bg-[#E0F2FE] hover:bg-[#BAE6FD] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Interactive Map ({radiusKm} km)</span>
                    </button>
                  </div>
                </div>

                {/* Search Form: City / PIN Code Input + Category Selector */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (homeLocationInput.trim()) {
                      await handleManualLocationSearch(homeLocationInput.trim());
                      setHomeLocationInput('');
                    }
                  }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3"
                >
                  <div className="md:col-span-6 relative">
                    <MapPin className="w-4 h-4 text-[#15803D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={homeLocationInput}
                      onChange={(e) => setHomeLocationInput(e.target.value)}
                      placeholder="Enter City or PIN Code (e.g. Kolar, 563101, Bengaluru, 560001, Mysuru, 570001)..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <select
                      aria-label="Filter by volunteering category"
                      value={homeCategoryFilter}
                      onChange={(e) =>
                        setHomeCategoryFilter(e.target.value as ActivityCategory | 'All')
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="All">All 10 Volunteering Categories</option>
                      {ACTIVITY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors cursor-pointer"
                    >
                      Search Nearby
                    </button>
                  </div>
                </form>

                {/* Quick City & PIN Code Chips + Search Radius Selector */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#47594E] font-medium">Quick City / PIN Search:</span>
                    {[
                      { label: 'Kolar (563101)', q: '563101' },
                      { label: 'Bengaluru (560001)', q: '560001' },
                      { label: 'Mysuru (570001)', q: '570001' },
                      { label: 'Tumakuru (572101)', q: '572101' },
                      { label: 'Chikkaballapur (562101)', q: '562101' },
                      { label: 'Chennai (600001)', q: '600001' },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleManualLocationSearch(chip.q)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#D8D3C2] hover:border-[#15803D] text-[#14261C] font-medium cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#47594E] font-semibold">Search Radius:</span>
                    {RADIUS_OPTIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRadiusKm(r)}
                        className={`px-2.5 py-1 rounded-lg font-mono-tabular font-semibold transition-colors cursor-pointer ${
                          radiusKm === r
                            ? 'bg-[#15803D] text-white'
                            : 'bg-white border border-[#D8D3C2] text-[#36493E] hover:border-[#15803D]'
                        }`}
                      >
                        {r} km
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 3: Recommended Upcoming Volunteering Opportunities (Prioritized by Nearest Distance & Earliest Date) */}
            <section className="bg-[#F4F1E8] border-y border-[#E2DEC9] py-14">
              <div className="max-w-7xl mx-auto px-6 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#15803D] mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        Verified Upcoming Opportunities · Within {radiusKm} km of {currentLocation.city}
                        {currentLocation.state ? `, ${currentLocation.state}` : ''}
                      </span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
                      Upcoming Volunteer Opportunities Near {currentLocation.city}
                    </h2>
                    <p className="text-xs text-[#47594E] mt-1">
                      Showing only verified upcoming events with open registration. Sorted by nearest distance and earliest start date. Click &ldquo;Join Now&rdquo; to open the official registration portal in a new tab.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={discoveringWeb}
                      onClick={() => handleDiscoverWebOpportunities('', false)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {discoveringWeb
                        ? `Discovering in ${currentLocation.city}...`
                        : `Refresh ${currentLocation.city} Opportunities`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage('explore')}
                      className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-white border border-[#D8D3C2] hover:bg-[#FAF8F3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View All {activities.length} Opportunities
                    </button>
                  </div>
                </div>

                {activities.filter(
                  (act) => homeCategoryFilter === 'All' || act.category === homeCategoryFilter
                ).length === 0 ? (
                  <div className="bg-white border border-[#E2DEC9] rounded-2xl p-10 text-center space-y-3">
                    <h3 className="text-base font-bold text-[#14261C]">
                      {discoveringWeb
                        ? `Searching verified upcoming volunteering opportunities near ${currentLocation.city}...`
                        : 'No upcoming volunteer opportunities found near you. Try expanding your search radius or checking again later.'}
                    </h3>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setRadiusKm(50)}
                        className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg cursor-pointer"
                      >
                        Expand Radius to 50 km
                      </button>
                      <button
                        type="button"
                        onClick={() => setRadiusKm(100)}
                        className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg cursor-pointer"
                      >
                        Expand Radius to 100 km
                      </button>
                      <button
                        type="button"
                        disabled={discoveringWeb}
                        onClick={() => handleDiscoverWebOpportunities('', false)}
                        className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-lg cursor-pointer"
                      >
                        {discoveringWeb
                          ? 'Searching...'
                          : `Refresh Opportunities in ${currentLocation.city}`}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activities
                      .filter(
                        (act) =>
                          homeCategoryFilter === 'All' || act.category === homeCategoryFilter
                      )
                      .sort((a, b) => {
                        const distDiff = (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
                        if (Math.abs(distDiff) > 2) return distDiff;
                        const dateDiff = a.eventDate.localeCompare(b.eventDate);
                        if (dateDiff !== 0) return dateDiff;
                        const aMatch = userProfile?.interests?.includes(a.category) ? 0 : 1;
                        const bMatch = userProfile?.interests?.includes(b.category) ? 0 : 1;
                        return aMatch - bMatch;
                      })
                      .slice(0, 6)
                      .map((activity) => (
                        <ActivityCard
                          key={activity.id}
                          activity={activity}
                          distanceKm={activity.distanceKm}
                          userLat={currentLocation.lat}
                          userLng={currentLocation.lng}
                          registration={getRegForUser(activity.id)}
                          onViewDetails={handleViewActivityDetails}
                          onJoinActivity={handleJoinActivity}
                          onCancelRegistration={handleCancelRegistration}
                          onVisitOfficialSite={handleVisitOfficialSite}
                          busyId={busyActivityId}
                        />
                      ))}
                  </div>
                )}
              </div>
            </section>

            {/* SECTION 4: Explore Volunteering Categories (All 10 Categories with Visuals) */}
            <section className="max-w-7xl mx-auto px-6 py-14 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#15803D] mb-1">
                    10 Impact Focus Areas
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
                    Explore Volunteering Categories
                  </h2>
                  <p className="text-xs text-[#47594E] mt-1">
                    Select any volunteering cause to filter opportunities in {currentLocation.city}.
                  </p>
                </div>
                {homeCategoryFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setHomeCategoryFilter('All')}
                    className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                  >
                    Show All 10 Categories
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {ACTIVITY_CATEGORIES.map((category) => {
                  const isSelected = homeCategoryFilter === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(category);
                        setActivePage('explore');
                      }}
                      className={`group text-left bg-white border rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5 cursor-pointer ${
                        isSelected
                          ? 'border-[#15803D] ring-2 ring-[#15803D]/20'
                          : 'border-[#E2DEC9] hover:border-[#15803D]'
                      }`}
                    >
                      <div className="aspect-4/3 w-full overflow-hidden">
                        <ActivityArtwork
                          category={category}
                          title={category}
                          alt={`${category} volunteering visual`}
                          className="w-full h-full group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <div className="p-3.5">
                        <h3 className="text-xs font-bold text-[#14261C] group-hover:text-[#15803D] line-clamp-1">
                          {category}
                        </h3>
                        <p className="text-[11px] text-[#5C7065] mt-0.5">
                          Explore near {currentLocation.city} →
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* SECTION 5: Popular NGOs and Volunteering Organizations (Direct Official Website Redirection) */}
            <section className="bg-[#EFF6FF] border-y border-[#BFDBFE] py-14">
              <div className="max-w-7xl mx-auto px-6 space-y-8">
                <div className="max-w-3xl">
                  <div className="text-xs font-semibold text-[#0284C7] mb-1">
                    Official NGO &amp; Civic Volunteering Partners
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
                    Popular NGOs &amp; Volunteering Organizations
                  </h2>
                  <p className="text-xs md:text-sm text-[#36493E] mt-1 leading-relaxed">
                    VolunteerHub connects you directly to verified national and regional
                    organizations. Click <strong>&ldquo;Join Now&rdquo;</strong> to open the
                    organization&apos;s official volunteering and registration webpage in a new tab.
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
                        className="bg-white border border-[#DBEAFE] hover:border-[#15803D] rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all shadow-2xs"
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

                        <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                          <a
                            href={siteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-mono-tabular text-[#5C7065] hover:text-[#0284C7] underline truncate"
                          >
                            {siteUrl.replace(/^https?:\/\//, '') || ngo.domain}
                          </a>

                          <a
                            href={regUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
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
            </section>

            {/* SECTION 6: How VolunteerHub Works */}
            <section className="max-w-7xl mx-auto px-6 py-16 space-y-12">
              <div className="max-w-2xl">
                <div className="text-xs font-semibold text-[#15803D] mb-1">
                  Simple, Transparent &amp; Location-Aware
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
                  How VolunteerHub Works
                </h2>
                <p className="text-sm text-[#47594E] mt-2 leading-relaxed">
                  From signing in with Google to registering directly on official NGO portals,
                  VolunteerHub makes discovering local community service effortless.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 space-y-3">
                  <div className="text-xs font-mono-tabular font-semibold text-[#15803D]">
                    01. Sign In &amp; Set Preferences
                  </div>
                  <h3 className="text-lg font-bold text-[#14261C]">
                    Google OAuth or Email Registration
                  </h3>
                  <p className="text-sm text-[#47594E] leading-relaxed">
                    Sign in with one click using Google OAuth or create an account with your
                    location, volunteering interests, and preferred activities saved to Firebase.
                  </p>
                </div>

                <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 space-y-3">
                  <div className="text-xs font-mono-tabular font-semibold text-[#0284C7]">
                    02. Discover Nearby Opportunities
                  </div>
                  <h3 className="text-lg font-bold text-[#14261C]">
                    Live GPS, City or PIN Code Search
                  </h3>
                  <p className="text-sm text-[#47594E] leading-relaxed">
                    Automatically detect your device coordinates or enter any City or PIN code to
                    explore verified opportunities across all 10 volunteering categories.
                  </p>
                </div>

                <div className="bg-white border border-[#E2DEC9] rounded-2xl p-6 space-y-3">
                  <div className="text-xs font-mono-tabular font-semibold text-[#15803D]">
                    03. Join Official NGO Communities
                  </div>
                  <h3 className="text-lg font-bold text-[#14261C]">
                    Direct Official Website Redirection
                  </h3>
                  <p className="text-sm text-[#47594E] leading-relaxed">
                    Click &ldquo;Join Community&rdquo; on any opportunity card to go directly to the
                    official volunteering registration page of Robin Hood Army, Bhumi, MAD, Red
                    Cross, or MyBharat.
                  </p>
                </div>
              </div>
            </section>

            {/* SECTION 7: Community Impact Statistics */}
            <section className="bg-[#143D27] text-white py-16">
              <div className="max-w-7xl mx-auto px-6 space-y-10">
                <div className="max-w-2xl">
                  <div className="text-xs font-semibold text-[#86EFAC] mb-1">
                    Measurable Community Service
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
                    Community Impact Statistics
                  </h2>
                  <p className="text-xs md:text-sm text-[#A7F3D0] mt-1">
                    Real-time volunteering participation across local chapters, student batches,
                    and partner NGOs.
                  </p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-[#1A4B31] border border-[#286644] rounded-2xl p-5">
                    <div className="text-xs text-[#A7F3D0] mb-1">Total Registered Volunteers</div>
                    <div className="text-2xl md:text-3xl font-bold text-white font-mono-tabular">
                      {impactStats.totalVolunteers.toLocaleString()}
                    </div>
                    <div className="text-xs text-[#86EFAC] mt-1">
                      Active across 10 service categories
                    </div>
                  </div>

                  <div className="bg-[#1A4B31] border border-[#286644] rounded-2xl p-5">
                    <div className="text-xs text-[#A7F3D0] mb-1">Partner NGOs &amp; Chapters</div>
                    <div className="text-2xl md:text-3xl font-bold text-white font-mono-tabular">
                      {VERIFIED_NGO_DIRECTORY.length + communities.length}
                    </div>
                    <div className="text-xs text-[#86EFAC] mt-1">
                      Direct official registration links
                    </div>
                  </div>

                  <div className="bg-[#1A4B31] border border-[#286644] rounded-2xl p-5">
                    <div className="text-xs text-[#A7F3D0] mb-1">Total Volunteering Hours</div>
                    <div className="text-2xl md:text-3xl font-bold text-[#86EFAC] font-mono-tabular">
                      {impactStats.totalHours.toLocaleString()} hrs
                    </div>
                    <div className="text-xs text-[#ECFDF5] mt-1">
                      Logged in community service
                    </div>
                  </div>

                  <div className="bg-[#1A4B31] border border-[#286644] rounded-2xl p-5">
                    <div className="text-xs text-[#A7F3D0] mb-1">Local Service Opportunities</div>
                    <div className="text-2xl md:text-3xl font-bold text-white font-mono-tabular">
                      {impactStats.totalEvents.toLocaleString()}
                    </div>
                    <div className="text-xs text-[#ECFDF5] mt-1">
                      Verified in {currentLocation.city} &amp; nearby
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* B. Explore Activities Page */}
        {activePage === 'explore' && (
          <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
            <div className="border-b border-[#E2DEC9] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#14261C] tracking-tight">
                  Explore Volunteering Opportunities
                </h1>
                <p className="text-sm text-[#47594E] mt-1">
                  Search and filter verified platform activities by category, location, date, and
                  available capacity.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('near-me')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                Switch to Interactive Near Me Map →
              </button>
            </div>

            {/* Search & Multi-Filter Control Bar */}
            <div className="bg-white border border-[#E2DEC9] rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5 relative">
                  <Search className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by activity title, keyword, or neighborhood..."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  />
                </div>

                <div className="md:col-span-3">
                  <select
                    aria-label="Filter by location"
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D]"
                  >
                    {uniqueLocations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc === 'All' ? 'All Locations' : loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <input
                    type="date"
                    aria-label="Filter by event date"
                    value={selectedDateFilter}
                    onChange={(e) => setSelectedDateFilter(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D8D3C2] rounded-lg focus:outline-none focus:border-[#15803D] font-mono-tabular"
                  />
                </div>

                <div className="md:col-span-2 flex items-center">
                  <button
                    type="button"
                    onClick={() => setOnlyAvailableSlots((prev) => !prev)}
                    className={`w-full py-2 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      onlyAvailableSlots
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#FAF8F3] text-[#36493E] border-[#D8D3C2] hover:border-[#15803D]'
                    }`}
                  >
                    {onlyAvailableSlots ? '✓ Open Slots Only' : 'Open Slots Only'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EFECE2]">
                <span className="text-xs font-semibold text-[#5C7065] mr-2 inline-flex items-center gap-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Category:</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === 'All'
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
                  }`}
                >
                  All Categories
                </button>
                {ACTIVITY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#F4F1E8] text-[#36493E] hover:bg-[#E7E2D4]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                {(selectedCategory !== 'All' ||
                  selectedLocation !== 'All' ||
                  selectedDateFilter !== '' ||
                  onlyAvailableSlots ||
                  searchQuery !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedLocation('All');
                      setSelectedDateFilter('');
                      setOnlyAvailableSlots(false);
                      setSearchQuery('');
                    }}
                    className="ml-auto text-xs font-semibold text-[#991B1B] hover:underline cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {filteredActivities.length === 0 ? (
              <div className="bg-white border border-[#E2DEC9] rounded-2xl p-12 text-center space-y-3">
                <h3 className="text-base font-bold text-[#14261C]">
                  No upcoming volunteer opportunities found near you. Try expanding your search radius or checking again later.
                </h3>
                <p className="text-xs text-[#5C7065] max-w-md mx-auto">
                  Current search radius: {radiusKm} km around {currentLocation.city}. Expand your radius or reset filters to view more verified upcoming opportunities.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setRadiusKm(100)}
                    className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#EAE6D7] hover:bg-[#DDD8C4] rounded-lg cursor-pointer"
                  >
                    Expand Radius to 100 km
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedLocation('All');
                      setSelectedDateFilter('');
                      setOnlyAvailableSlots(false);
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredActivities.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    distanceKm={activity.distanceKm}
                    userLat={currentLocation.lat}
                    userLng={currentLocation.lng}
                    registration={getRegForUser(activity.id)}
                    onViewDetails={handleViewActivityDetails}
                    onJoinActivity={handleJoinActivity}
                    onCancelRegistration={handleCancelRegistration}
                    onVisitOfficialSite={handleVisitOfficialSite}
                    busyId={busyActivityId}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* C. Volunteer Near Me Page (Google Maps + Places API + Google Search Discovery) */}
        {activePage === 'near-me' && (
          <VolunteerNearMeView
            userProfile={userProfile}
            currentLocation={currentLocation}
            radiusKm={radiusKm}
            nearbyEvents={nearbyEvents}
            nearbyRegistrations={nearbyRegistrations}
            communities={communities}
            onRadiusChange={setRadiusKm}
            onDetectGpsLocation={() => handleDetectGpsLocation(false)}
            isWatchingLiveLocation={isWatchingLiveLocation}
            onToggleWatchLiveLocation={handleToggleWatchLiveLocation}
            onManualLocationSearch={handleManualLocationSearch}
            onDiscoverWebOpportunities={handleDiscoverWebOpportunities}
            onRegisterNearbyEvent={handleRegisterNearbyEvent}
            onCancelNearbyEvent={handleCancelNearbyEvent}
            onReportNearbyEvent={handleReportNearbyEvent}
            onCreateNearbyEvent={handleCreateNearbyEvent}
            onNavigateCommunities={(cityFilter) => {
              if (cityFilter) setCommunitiesCityFilter(cityFilter);
              setActivePage('communities');
            }}
            detectingLocation={detectingLocation}
            discoveringWeb={discoveringWeb}
            busyEventId={busyActivityId}
          />
        )}

        {/* D. Local Volunteer Communities Page */}
        {activePage === 'communities' && (
          <CommunitiesView
            userProfile={userProfile}
            currentLocation={currentLocation}
            communities={communities}
            memberships={communityMemberships}
            nearbyEvents={nearbyEvents}
            onJoinCommunity={handleJoinCommunity}
            onLeaveCommunity={handleLeaveCommunity}
            onCreateCommunity={handleCreateCommunity}
            onNavigateNearMe={() => setActivePage('near-me')}
            busyCommunityId={busyCommunityId}
            initialCityFilter={communitiesCityFilter}
          />
        )}

        {/* F. Volunteer Dashboard */}
        {activePage === 'dashboard' && userProfile && (
          <VolunteerDashboardView
            profile={userProfile}
            activities={activities}
            registrations={registrations}
            hourRecords={hourRecords}
            communityMemberships={communityMemberships}
            nearbyRegistrations={nearbyRegistrations}
            onViewDetails={handleViewActivityDetails}
            onJoinActivity={handleJoinActivity}
            onCancelRegistration={handleCancelRegistration}
            onVisitOfficialSite={handleVisitOfficialSite}
            onNavigateProfile={() => setActivePage('profile')}
            onNavigateExplore={() => setActivePage('explore')}
            onNavigateNearMe={() => setActivePage('near-me')}
            onNavigateCommunities={() => setActivePage('communities')}
            onLogout={handleSignOut}
            busyActivityId={busyActivityId}
          />
        )}

        {/* G. Organizer & Activity Management */}
        {activePage === 'organizer' && userProfile && (
          <OrganizerPortal
            user={userProfile}
            activities={activities}
            registrations={registrations}
            onUpgradeToOrganizer={handleUpgradeToOrganizer}
            onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
          />
        )}

        {/* H. User Profile */}
        {activePage === 'profile' && userProfile && (
          <UserProfileView
            profile={userProfile}
            registrations={registrations}
            hourRecords={hourRecords}
            onRefreshProfile={async () => {
              if (firebaseUser) {
                const updated = await syncOrFetchUserProfile(firebaseUser);
                setUserProfile(updated);
              }
            }}
            onAccountDeleted={handleSignOut}
          />
        )}

        {/* I. Admin Dashboard */}
        {activePage === 'admin' && userProfile && (
          <AdminPortal
            currentUser={userProfile}
            users={allUsers}
            activities={activities}
            registrations={registrations}
            hourRecords={hourRecords}
            feedbacks={feedbacks}
            onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
          />
        )}
      </main>

      {/* Professional Splash Screen (Tagline: "Connect. Volunteer. Make a Difference.") */}
      {showSplash && (
        <SplashScreen
          isAuthenticated={Boolean(userProfile)}
          userName={userProfile?.fullName}
          city={currentLocation.city || 'Kolar'}
          onEnterHome={() => {
            setShowSplash(false);
          }}
          onOpenAuth={() => {
            setShowSplash(false);
            setAuthModalMode('login');
            setAuthModalOpen(true);
          }}
        />
      )}

      {/* Login & Registration Portal Modal (Google Sign-In Primary + Email/Password + Forgot Password) */}
      {authModalOpen && (
        <AuthPortalModal
          initialMode={authModalMode}
          currentLocation={currentLocation}
          signingInWithGoogle={signingIn}
          onGoogleSignIn={async () => {
            await handleGoogleSignIn();
            setAuthModalOpen(false);
          }}
          onEmailLogin={async (email, password) => {
            const prof = await loginWithEmailAndPassword(email, password);
            setUserProfile(prof);
            await seedInitialActivitiesIfEmpty(prof);
            showToast(`Signed in as ${prof.fullName}`);
            setAuthModalOpen(false);
          }}
          onEmailRegister={async (input) => {
            const prof = await registerWithEmailAndPassword({
              fullName: input.fullName,
              email: input.email,
              password: input.password,
              department: input.department,
              semester: input.semester,
              age: input.age,
              location: input.location,
              latitude: input.latitude,
              longitude: input.longitude,
              photoURL: input.photoURL,
              interests: input.interests,
              preferredActivities: input.preferredActivities,
            });
            if (input.profileFile) {
              try {
                const uploadedUrl = await uploadProfilePicture(prof.uid, input.profileFile);
                await updateUserProfileData(prof.uid, { photoURL: uploadedUrl });
                prof.photoURL = uploadedUrl;
              } catch {
                // Non-blocking storage upload fallback
              }
            }
            setUserProfile(prof);
            await seedInitialActivitiesIfEmpty(prof);
            showToast(`Welcome to VolunteerHub, ${prof.fullName}!`);
            setAuthModalOpen(false);
          }}
          onPasswordReset={async (email) => {
            await sendUserPasswordReset(email);
          }}
          onDetectGps={() => handleDetectGpsLocation(false)}
          onClose={() => setAuthModalOpen(false)}
        />
      )}

      {/* First-Time or Incomplete Profile Onboarding Modal (Asks Name, Department, and Semester before directing to Home) */}
      {!showSplash &&
        userProfile &&
        (!userProfile.profileCompleted || !userProfile.department || !userProfile.semester) && (
          <OnboardingModal profile={userProfile} onComplete={handleOnboardingComplete} />
        )}

      {/* Activity Details & Registration Modal */}
      {currentSelectedActivity && (
        <ActivityDetailModal
          activity={currentSelectedActivity}
          user={userProfile}
          registration={getRegForUser(currentSelectedActivity.id)}
          feedbacks={feedbacks}
          userLat={currentLocation.lat}
          userLng={currentLocation.lng}
          onClose={() => setSelectedActivity(null)}
          onJoin={handleJoinActivity}
          onCancel={handleCancelRegistration}
          onSubmitFeedback={handleSubmitFeedback}
          onRequireSignIn={() => {
            setSelectedActivity(null);
            setAuthModalMode('login');
            setAuthModalOpen(true);
          }}
          onVisitOfficialSite={handleVisitOfficialSite}
          busy={busyActivityId === currentSelectedActivity.id}
        />
      )}

      {/* Community Notifications Drawer */}
      <NotificationsDrawer
        open={notificationsOpen}
        notifications={notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkAsRead={async (id) => {
          await markNotificationAsRead(id);
        }}
        onMarkAllAsRead={async () => {
          for (const n of notifications.filter((item) => !item.read)) {
            await markNotificationAsRead(n.id);
          }
        }}
      />

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-[#E2DEC9] mt-16">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-01_at_6.39.01_PM_fca45900.jpeg"
              alt="VolunteerHub Logo"
              className="w-14 h-14 rounded-xl object-contain bg-white border border-[#CBE5D6] shadow-xs p-1 shrink-0"
            />
            <div className="space-y-1">
              <div className="text-lg font-bold text-[#14532D] font-display">VolunteerHub</div>
              <p className="text-xs text-[#5C7065]">
                Community Volunteer Coordination Platform · Connecting local volunteers with verified
                civic & environmental causes.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#36493E]">
            <button
              type="button"
              onClick={() => setActivePage('home')}
              className="hover:text-[#15803D] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActivePage('explore')}
              className="hover:text-[#15803D] cursor-pointer"
            >
              Explore Activities
            </button>
            <button
              type="button"
              onClick={() => setActivePage('near-me')}
              className="hover:text-[#15803D] cursor-pointer"
            >
              Volunteer Near Me
            </button>
            <button
              type="button"
              onClick={() => setActivePage('communities')}
              className="hover:text-[#15803D] cursor-pointer"
            >
              Communities
            </button>
            <button
              type="button"
              onClick={() => (userProfile ? setActivePage('dashboard') : handleGoogleSignIn())}
              className="hover:text-[#15803D] cursor-pointer"
            >
              My Dashboard
            </button>
            <button
              type="button"
              onClick={() => (userProfile ? setActivePage('profile') : handleGoogleSignIn())}
              className="hover:text-[#15803D] cursor-pointer"
            >
              My Profile
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
