/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  ActivityCategory,
  ActivityStatus,
  AttendanceStatus,
  CommunityMembership,
  getOfficialUrlForOpportunity,
  INITIAL_COMMUNITIES,
  isNewspaperOrMediaSource,
  isUpcomingAndOpenOpportunity,
  LEGACY_DEMO_ACTIVITY_IDS,
  NearbyEventRegistration,
  NearbyVolunteerEvent,
  NewsAnnouncement,
  ParticipationStatus,
  SourceVerificationStatus,
  UserProfile,
  UserRole,
  VolunteerActivity,
  VolunteerCommunity,
  VolunteerNotification,
  VolunteerRegistration,
} from '../types/volunteer';

// Defensive sanitization helpers matching firebase-blueprint.json bounds
function sanitizeString(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function sanitizeId(val: string): string {
  return (val || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}

export async function syncOrFetchUserProfile(firebaseUser: User): Promise<UserProfile> {
  const uid = sanitizeId(firebaseUser.uid);
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existingData = snap.data() as UserProfile;
      try {
        await updateDoc(userRef, {
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking last login timestamp update
      }
      return {
        ...existingData,
        department: existingData.department || '',
        semester: existingData.semester || '',
        preferredActivities: existingData.preferredActivities || [],
        recentlyViewedIds: existingData.recentlyViewedIds || [],
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const googleProviderData = firebaseUser.providerData.find((p) => p.providerId === 'google.com');
  const googleId = sanitizeString(googleProviderData?.uid || firebaseUser.uid, 128);
  const fullName = sanitizeString(firebaseUser.displayName || 'Community Volunteer', 100);
  const email = sanitizeString(firebaseUser.email || 'volunteer@example.com', 150);
  const photoURL = sanitizeString(firebaseUser.photoURL || '', 500);
  const isBootstrappedAdmin =
    firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL && firebaseUser.emailVerified;

  const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt' | 'lastLoginAt'> = {
    uid,
    googleId,
    fullName,
    department: '',
    semester: '',
    email,
    photoURL,
    location: '',
    phone: '',
    interests: [],
    preferredActivities: [],
    recentlyViewedIds: [],
    introduction: '',
    role: isBootstrappedAdmin ? 'admin' : 'volunteer',
    totalHours: 0,
    accountStatus: 'active',
    profileCompleted: false,
  };

  try {
    await setDoc(userRef, {
      ...newProfile,
      lastLoginAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const freshSnap = await getDoc(userRef);
    return freshSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

export async function updateUserProfileData(
  uid: string,
  updates: Partial<{
    fullName: string;
    department: string;
    semester: string;
    photoURL: string;
    age: number;
    location: string;
    latitude: number;
    longitude: number;
    phone: string;
    interests: ActivityCategory[];
    preferredActivities: string[];
    recentlyViewedIds: string[];
    introduction: string;
    profileCompleted: boolean;
    role: UserRole;
    accountStatus: 'active' | 'suspended';
  }>
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const userRef = doc(db, 'users', cleanUid);
  const payload: Record<string, any> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.fullName !== undefined) {
    payload.fullName = sanitizeString(updates.fullName, 100) || 'Volunteer';
  }
  if (updates.department !== undefined) {
    payload.department = sanitizeString(updates.department, 100);
  }
  if (updates.semester !== undefined) {
    payload.semester = sanitizeString(updates.semester, 40);
  }
  if (updates.photoURL !== undefined) {
    payload.photoURL = sanitizeString(updates.photoURL, 500);
  }
  if (updates.age !== undefined && Number.isFinite(updates.age) && updates.age > 0) {
    payload.age = Math.max(1, Math.min(120, Math.round(Number(updates.age))));
  }
  if (updates.location !== undefined) {
    payload.location = sanitizeString(updates.location, 120);
  }
  if (updates.latitude !== undefined && Number.isFinite(updates.latitude)) {
    payload.latitude = Math.max(-90, Math.min(90, Number(updates.latitude)));
  }
  if (updates.longitude !== undefined && Number.isFinite(updates.longitude)) {
    payload.longitude = Math.max(-180, Math.min(180, Number(updates.longitude)));
  }
  if (updates.phone !== undefined) {
    payload.phone = sanitizeString(updates.phone, 40);
  }
  if (updates.interests !== undefined) {
    payload.interests = updates.interests.slice(0, 10);
  }
  if (updates.preferredActivities !== undefined) {
    payload.preferredActivities = updates.preferredActivities
      .map((a) => sanitizeString(a, 60))
      .slice(0, 15);
  }
  if (updates.recentlyViewedIds !== undefined) {
    payload.recentlyViewedIds = updates.recentlyViewedIds
      .map((id) => sanitizeId(id))
      .slice(0, 25);
  }
  if (updates.introduction !== undefined) {
    payload.introduction = sanitizeString(updates.introduction, 600);
  }
  if (updates.profileCompleted !== undefined) {
    payload.profileCompleted = Boolean(updates.profileCompleted);
  }
  if (updates.role !== undefined) {
    payload.role = updates.role;
  }
  if (updates.accountStatus !== undefined) {
    payload.accountStatus = updates.accountStatus;
  }

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${cleanUid}`);
  }
}

export async function seedInitialActivitiesIfEmpty(organizerProfile: UserProfile): Promise<void> {
  try {
    // Purge any legacy demo activities that were previously seeded
    for (const demoId of Array.from(LEGACY_DEMO_ACTIVITY_IDS)) {
      const actRef = doc(db, 'activities', demoId);
      const actSnap = await getDoc(actRef);
      if (actSnap.exists() && actSnap.data().organizerId === organizerProfile.uid) {
        await deleteDoc(actRef);
      }
      const nearRef = doc(db, 'nearby_events', demoId);
      const nearSnap = await getDoc(nearRef);
      if (nearSnap.exists() && nearSnap.data().submittedBy === organizerProfile.uid) {
        await deleteDoc(nearRef);
      }
    }

    // Seed initial communities if empty
    const commQ = query(collection(db, 'communities'), where('status', '==', 'active'));
    const commSnap = await getDocs(commQ);
    if (commSnap.empty) {
      for (const comm of INITIAL_COMMUNITIES) {
        const cId = sanitizeId(comm.id);
        await setDoc(doc(db, 'communities', cId), {
          ...comm,
          id: cId,
          createdBy: organizerProfile.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    console.warn('Seed check skipped:', error);
  }
}

export async function createVolunteerActivity(
  organizer: UserProfile,
  input: {
    title: string;
    description: string;
    category: ActivityCategory;
    location: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    maxCapacity: number;
    imageUrl: string;
  }
): Promise<string> {
  const id = sanitizeId(`act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const actRef = doc(db, 'activities', id);

  const maxCap = Math.max(1, Math.min(5000, Number(input.maxCapacity) || 20));
  const payload = {
    id,
    title: sanitizeString(input.title, 140),
    description: sanitizeString(input.description, 2000),
    category: input.category,
    location: sanitizeString(input.location, 150),
    eventDate: sanitizeString(input.eventDate, 20),
    startTime: sanitizeString(input.startTime, 20),
    endTime: sanitizeString(input.endTime, 20),
    maxCapacity: maxCap,
    registeredCount: 0,
    organizerId: organizer.uid,
    organizerName: sanitizeString(organizer.fullName, 100),
    imageUrl: sanitizeString(input.imageUrl || 'preset:tree-planting', 1000),
    status: 'approved' as ActivityStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(actRef, payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activities/${id}`);
  }
}

export async function updateVolunteerActivity(
  activityId: string,
  updates: Partial<{
    title: string;
    description: string;
    category: ActivityCategory;
    location: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    maxCapacity: number;
    imageUrl: string;
    status: ActivityStatus;
  }>
): Promise<void> {
  const cleanId = sanitizeId(activityId);
  const actRef = doc(db, 'activities', cleanId);
  const payload: Record<string, any> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.title !== undefined) payload.title = sanitizeString(updates.title, 140);
  if (updates.description !== undefined) payload.description = sanitizeString(updates.description, 2000);
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.location !== undefined) payload.location = sanitizeString(updates.location, 150);
  if (updates.eventDate !== undefined) payload.eventDate = sanitizeString(updates.eventDate, 20);
  if (updates.startTime !== undefined) payload.startTime = sanitizeString(updates.startTime, 20);
  if (updates.endTime !== undefined) payload.endTime = sanitizeString(updates.endTime, 20);
  if (updates.maxCapacity !== undefined) {
    payload.maxCapacity = Math.max(1, Math.min(5000, Number(updates.maxCapacity) || 20));
  }
  if (updates.imageUrl !== undefined) payload.imageUrl = sanitizeString(updates.imageUrl, 1000);
  if (updates.status !== undefined) payload.status = updates.status;

  try {
    await updateDoc(actRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `activities/${cleanId}`);
  }
}

export async function registerForActivity(
  user: UserProfile,
  activity: VolunteerActivity
): Promise<void> {
  const registrationId = sanitizeId(`${user.uid}_${activity.id}`);
  const regRef = doc(db, 'registrations', registrationId);
  const actRef = doc(db, 'activities', activity.id);

  try {
    const existingSnap = await getDoc(regRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as VolunteerRegistration;
      if (existingData.participationStatus === 'registered') {
        throw new Error('You are already registered for this activity.');
      }
      await updateDoc(regRef, {
        participationStatus: 'registered',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(regRef, {
        id: registrationId,
        userId: user.uid,
        userName: sanitizeString(user.fullName, 100),
        userEmail: sanitizeString(user.email, 150),
        userPhoto: sanitizeString(user.photoURL, 500),
        activityId: activity.id,
        activityTitle: sanitizeString(activity.title, 140),
        activityDate: sanitizeString(activity.eventDate, 20),
        activityLocation: sanitizeString(activity.location, 150),
        organizerId: activity.organizerId,
        participationStatus: 'registered' as ParticipationStatus,
        attendanceStatus: 'pending' as AttendanceStatus,
        hoursLogged: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const actSnap = await getDoc(actRef);
    if (actSnap.exists()) {
      const currentCount = Number(actSnap.data().registeredCount || 0);
      const maxCap = Number(actSnap.data().maxCapacity || 50);
      if (currentCount < maxCap) {
        await updateDoc(actRef, {
          registeredCount: currentCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      // Persist live location-discovered opportunity into activities collection
      await setDoc(actRef, {
        id: sanitizeId(activity.id),
        title: sanitizeString(activity.title, 140),
        description: sanitizeString(activity.description, 2000),
        category: activity.category,
        location: sanitizeString(activity.location, 150),
        eventDate: sanitizeString(activity.eventDate, 20),
        startTime: sanitizeString(activity.startTime || '09:00', 20),
        endTime: sanitizeString(activity.endTime || '13:00', 20),
        maxCapacity: Math.max(1, Math.min(5000, Number(activity.maxCapacity) || 50)),
        registeredCount: 1,
        organizerId: user.uid,
        organizerName: sanitizeString(activity.organizerName || user.fullName, 100),
        imageUrl: sanitizeString(activity.imageUrl || 'preset:community', 1000),
        status: 'approved' as ActivityStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await createUserNotification(user.uid, {
      title: `Registration Confirmed: ${activity.title}`,
      message: `Your slot is confirmed for ${activity.eventDate} at ${activity.location}.`,
      type: 'registration_confirmation',
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already registered')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `registrations/${registrationId}`);
  }
}

export async function cancelActivityRegistration(
  userUid: string,
  activity: VolunteerActivity
): Promise<void> {
  const registrationId = sanitizeId(`${userUid}_${activity.id}`);
  const regRef = doc(db, 'registrations', registrationId);
  const actRef = doc(db, 'activities', activity.id);

  try {
    await updateDoc(regRef, {
      participationStatus: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    const actSnap = await getDoc(actRef);
    if (actSnap.exists()) {
      const currentCount = Number(actSnap.data().registeredCount || 0);
      if (currentCount > 0) {
        await updateDoc(actRef, {
          registeredCount: currentCount - 1,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${registrationId}`);
  }
}

export async function verifyParticipantAttendanceAndHours(
  registration: VolunteerRegistration,
  attendance: AttendanceStatus,
  hoursToVerify: number
): Promise<void> {
  const regRef = doc(db, 'registrations', registration.id);
  const hoursClean = Math.max(0, Math.min(200, Number(hoursToVerify) || 0));
  const newPartStatus: ParticipationStatus =
    attendance === 'present' && hoursClean > 0 ? 'completed' : 'registered';

  try {
    await updateDoc(regRef, {
      attendanceStatus: attendance,
      participationStatus: newPartStatus,
      hoursLogged: hoursClean,
      updatedAt: serverTimestamp(),
    });

    if (attendance === 'present' && hoursClean > 0) {
      const hourRecordId = sanitizeId(`hr_${registration.id}`);
      const hourRef = doc(db, 'volunteer_hours', hourRecordId);
      await setDoc(hourRef, {
        id: hourRecordId,
        userId: registration.userId,
        userName: sanitizeString(registration.userName, 100),
        activityId: registration.activityId,
        activityTitle: sanitizeString(registration.activityTitle, 140),
        organizerId: registration.organizerId,
        hoursCompleted: hoursClean,
        verificationStatus: 'verified',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const userRef = doc(db, 'users', registration.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const existingHours = Number(userSnap.data().totalHours || 0);
        await updateDoc(userRef, {
          totalHours: existingHours + hoursClean,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `registrations/${registration.id}`);
  }
}

export async function submitActivityFeedback(
  user: UserProfile,
  activity: VolunteerActivity,
  rating: number,
  comments: string
): Promise<void> {
  const feedbackId = sanitizeId(`fb_${user.uid}_${activity.id}`);
  const fbRef = doc(db, 'feedback', feedbackId);
  const cleanRating = Math.max(1, Math.min(5, Math.round(rating)));
  const cleanComments = sanitizeString(comments, 1000);

  try {
    await setDoc(fbRef, {
      id: feedbackId,
      userId: user.uid,
      userName: sanitizeString(user.fullName, 100),
      userPhoto: sanitizeString(user.photoURL, 500),
      activityId: activity.id,
      activityTitle: sanitizeString(activity.title, 140),
      rating: cleanRating,
      comments: cleanComments,
      status: 'published',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `feedback/${feedbackId}`);
  }
}

export async function deleteFeedbackItem(feedbackId: string): Promise<void> {
  const cleanId = sanitizeId(feedbackId);
  try {
    await deleteDoc(doc(db, 'feedback', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `feedback/${cleanId}`);
  }
}

// ============================================================================
// NEW UPGRADE SERVICES: Nearby Events, Communities, News & Notifications
// ============================================================================

export async function saveDiscoveredOpportunityToFirestore(
  user: UserProfile,
  item: Omit<NearbyVolunteerEvent, 'createdAt' | 'updatedAt' | 'submittedBy' | 'registeredCount'>
): Promise<void> {
  // Never store past, closed, or newspaper-based opportunities
  if (!isUpcomingAndOpenOpportunity(item)) {
    return;
  }

  const official = getOfficialUrlForOpportunity({
    officialUrl: item.officialUrl,
    sourceUrl: item.sourceUrl,
    sourceWebsite: item.sourceWebsite,
    organizerName: item.organizerName,
    category: item.category,
  });

  if (!official.isValid) {
    return;
  }

  const cleanId = sanitizeId(item.id);
  const eventRef = doc(db, 'nearby_events', cleanId);
  const nowIso = new Date().toISOString();

  try {
    const existing = await getDoc(eventRef);
    if (existing.exists()) {
      const existingData = existing.data();
      if (existingData.submittedBy === user.uid) {
        await updateDoc(eventRef, {
          eventDate: sanitizeString(item.eventDate, 60),
          endDate: sanitizeString(item.endDate || item.eventDate, 60),
          registrationDeadline: sanitizeString(item.registrationDeadline || item.eventDate, 60),
          officialUrl: sanitizeString(official.url, 1000),
          eventStatus: 'upcoming',
          lastVerifiedAt: sanitizeString(item.lastVerifiedAt || nowIso, 60),
          verificationStatus: 'Confirmed' as SourceVerificationStatus,
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    await setDoc(eventRef, {
      id: cleanId,
      title: sanitizeString(item.title, 160),
      description: sanitizeString(item.description, 2000),
      category: sanitizeString(item.category, 60),
      organizerName: sanitizeString(item.organizerName || official.orgName, 120),
      location: sanitizeString(item.location, 200),
      city: sanitizeString(item.city || 'Kolar', 80),
      district: sanitizeString(item.district || '', 80),
      state: sanitizeString(item.state || 'Karnataka', 80),
      latitude: Number(item.latitude) || 13.1367,
      longitude: Number(item.longitude) || 78.1292,
      eventDate: sanitizeString(item.eventDate, 60),
      endDate: sanitizeString(item.endDate || item.eventDate, 60),
      startTime: sanitizeString(item.startTime || '09:00', 30),
      endTime: sanitizeString(item.endTime || '13:00', 30),
      availablePositions: Math.max(1, Math.min(10000, Number(item.availablePositions) || 25)),
      registeredCount: 0,
      registrationDeadline: sanitizeString(item.registrationDeadline || item.eventDate, 60),
      registrationInfo: sanitizeString(
        item.registrationInfo || `Official registration at ${official.domainLabel}`,
        500
      ),
      contactDetails: sanitizeString(
        item.contactDetails || `Official Portal · ${official.domainLabel}`,
        300
      ),
      sourceWebsite: sanitizeString(official.domainLabel, 160),
      publishedDate: sanitizeString(item.publishedDate || nowIso.slice(0, 10), 40),
      sourceUrl: sanitizeString(official.url, 1000),
      officialUrl: sanitizeString(official.url, 1000),
      imageUrl: sanitizeString(item.imageUrl || `preset:${item.category}`, 1000),
      eventStatus: 'upcoming',
      lastVerifiedAt: sanitizeString(item.lastVerifiedAt || nowIso, 60),
      verificationStatus: 'Confirmed' as SourceVerificationStatus,
      submittedBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not persist discovered opportunity:', error);
  }
}

export async function revalidateAndCleanFirestoreOpportunities(
  userProfile: UserProfile | null
): Promise<void> {
  if (!userProfile) return;
  const now = new Date();
  try {
    // 1. Inspect nearby_events submitted by this user and remove newspaper or expired web events
    const nearSnap = await getDocs(
      query(collection(db, 'nearby_events'), where('submittedBy', '==', userProfile.uid))
    );
    for (const d of nearSnap.docs) {
      const data = d.data() as NearbyVolunteerEvent;
      if (
        isNewspaperOrMediaSource(data.id) ||
        isNewspaperOrMediaSource(data.sourceUrl) ||
        isNewspaperOrMediaSource(data.sourceWebsite) ||
        data.verificationStatus === 'Unverified Announcement'
      ) {
        await deleteDoc(doc(db, 'nearby_events', d.id));
        continue;
      }
      if (!isUpcomingAndOpenOpportunity(data, now) && data.eventStatus !== 'completed') {
        await updateDoc(doc(db, 'nearby_events', d.id), {
          eventStatus: 'completed',
          lastVerifiedAt: now.toISOString(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 2. Inspect activities organized by this user and transition past approved activities to 'completed'
    const actSnap = await getDocs(
      query(collection(db, 'activities'), where('organizerId', '==', userProfile.uid))
    );
    for (const d of actSnap.docs) {
      const act = d.data() as VolunteerActivity;
      if (act.status === 'approved' && !isUpcomingAndOpenOpportunity(act, now)) {
        await updateDoc(doc(db, 'activities', d.id), {
          status: 'completed',
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    console.warn('Periodic Firestore revalidation check skipped:', err);
  }
}

export async function registerForNearbyEvent(
  user: UserProfile,
  event: NearbyVolunteerEvent
): Promise<void> {
  const cleanEventId = sanitizeId(event.id);
  const regId = sanitizeId(`${user.uid}_${cleanEventId}`);
  const regRef = doc(db, 'event_registrations', regId);
  const eventRef = doc(db, 'nearby_events', cleanEventId);

  try {
    const existingSnap = await getDoc(regRef);
    if (existingSnap.exists()) {
      const data = existingSnap.data() as NearbyEventRegistration;
      if (data.status === 'registered') {
        throw new Error('You have already registered for this nearby activity.');
      }
      await updateDoc(regRef, {
        status: 'registered',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(regRef, {
        id: regId,
        userId: user.uid,
        userName: sanitizeString(user.fullName, 100),
        eventId: cleanEventId,
        eventTitle: sanitizeString(event.title, 160),
        eventLocation: sanitizeString(event.location, 200),
        eventDate: sanitizeString(event.eventDate, 60),
        sourceUrl: sanitizeString(event.sourceUrl || '', 1000),
        status: 'registered',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const evSnap = await getDoc(eventRef);
    if (evSnap.exists()) {
      const current = Number(evSnap.data().registeredCount || 0);
      await updateDoc(eventRef, {
        registeredCount: current + 1,
        updatedAt: serverTimestamp(),
      });
    }

    await createUserNotification(user.uid, {
      title: `Joined Nearby Activity: ${event.title}`,
      message: `You are registered for "${event.title}" in ${event.location} (${event.eventDate}).`,
      type: 'registration_confirmation',
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already registered')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `event_registrations/${regId}`);
  }
}

export async function cancelNearbyEventRegistration(
  userUid: string,
  event: NearbyVolunteerEvent
): Promise<void> {
  const cleanEventId = sanitizeId(event.id);
  const regId = sanitizeId(`${userUid}_${cleanEventId}`);
  const regRef = doc(db, 'event_registrations', regId);
  const eventRef = doc(db, 'nearby_events', cleanEventId);

  try {
    await updateDoc(regRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    const evSnap = await getDoc(eventRef);
    if (evSnap.exists()) {
      const current = Number(evSnap.data().registeredCount || 0);
      if (current > 0) {
        await updateDoc(eventRef, {
          registeredCount: current - 1,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `event_registrations/${regId}`);
  }
}

export async function reportSuspiciousNearbyEvent(event: NearbyVolunteerEvent): Promise<void> {
  const cleanEventId = sanitizeId(event.id);
  const eventRef = doc(db, 'nearby_events', cleanEventId);

  try {
    const snap = await getDoc(eventRef);
    if (snap.exists()) {
      await updateDoc(eventRef, {
        verificationStatus: 'Reported',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `nearby_events/${cleanEventId}`);
  }
}

export async function joinVolunteerCommunity(
  user: UserProfile,
  community: VolunteerCommunity
): Promise<void> {
  const cleanCommId = sanitizeId(community.id);
  const membershipId = sanitizeId(`${user.uid}_${cleanCommId}`);
  const memRef = doc(db, 'community_memberships', membershipId);
  const commRef = doc(db, 'communities', cleanCommId);

  try {
    // Ensure community doc exists in Firestore first
    const commSnap = await getDoc(commRef);
    if (!commSnap.exists()) {
      await setDoc(commRef, {
        id: cleanCommId,
        name: sanitizeString(community.name, 120),
        category: sanitizeString(community.category, 60),
        city: sanitizeString(community.city, 80),
        district: sanitizeString(community.district, 80),
        state: sanitizeString(community.state, 80),
        latitude: Number(community.latitude) || 13.1367,
        longitude: Number(community.longitude) || 78.1292,
        description: sanitizeString(community.description, 1200),
        organizerName: sanitizeString(community.organizerName, 100),
        memberCount: Number(community.memberCount) || 100,
        announcement: sanitizeString(community.announcement, 600),
        upcomingEventSummary: sanitizeString(community.upcomingEventSummary, 300),
        status: 'active',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const existingMem = await getDoc(memRef);
    if (existingMem.exists()) {
      const memData = existingMem.data() as CommunityMembership;
      if (memData.status === 'joined') {
        throw new Error(`You are already a member of ${community.name}.`);
      }
      await updateDoc(memRef, {
        status: 'joined',
        userDepartment: sanitizeString(user.department, 100),
        userSemester: sanitizeString(user.semester, 40),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(memRef, {
        id: membershipId,
        userId: user.uid,
        userName: sanitizeString(user.fullName, 100),
        userDepartment: sanitizeString(user.department, 100),
        userSemester: sanitizeString(user.semester, 40),
        userPhoto: sanitizeString(user.photoURL, 500),
        communityId: cleanCommId,
        communityName: sanitizeString(community.name, 120),
        communityCity: sanitizeString(community.city, 80),
        status: 'joined',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const freshCommSnap = await getDoc(commRef);
    if (freshCommSnap.exists()) {
      const currentMembers = Number(freshCommSnap.data().memberCount || 0);
      await updateDoc(commRef, {
        memberCount: currentMembers + 1,
        updatedAt: serverTimestamp(),
      });
    }

    await createUserNotification(user.uid, {
      title: `Welcome to ${community.name}`,
      message: `You joined ${community.name} (${community.city}). Next activity: ${community.upcomingEventSummary}.`,
      type: 'community_update',
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already a member')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `community_memberships/${membershipId}`);
  }
}

export async function leaveVolunteerCommunity(
  userUid: string,
  community: VolunteerCommunity
): Promise<void> {
  const cleanCommId = sanitizeId(community.id);
  const membershipId = sanitizeId(`${userUid}_${cleanCommId}`);
  const memRef = doc(db, 'community_memberships', membershipId);
  const commRef = doc(db, 'communities', cleanCommId);

  try {
    await updateDoc(memRef, {
      status: 'left',
      updatedAt: serverTimestamp(),
    });

    const commSnap = await getDoc(commRef);
    if (commSnap.exists()) {
      const currentMembers = Number(commSnap.data().memberCount || 1);
      if (currentMembers > 0) {
        await updateDoc(commRef, {
          memberCount: currentMembers - 1,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `community_memberships/${membershipId}`);
  }
}

export async function saveNewsArticleToFirestore(
  user: UserProfile,
  article: NewsAnnouncement
): Promise<void> {
  const cleanId = sanitizeId(article.id || `news_${Date.now()}`);
  const newsRef = doc(db, 'news_sources', cleanId);

  try {
    const snap = await getDoc(newsRef);
    if (snap.exists()) return;

    await setDoc(newsRef, {
      id: cleanId,
      headline: sanitizeString(article.headline, 200),
      publisherName: sanitizeString(article.publisherName, 120),
      publishedDate: sanitizeString(article.publishedDate, 60),
      summary: sanitizeString(article.summary, 1000),
      location: sanitizeString(article.location, 120),
      category: sanitizeString(article.category, 60),
      articleUrl: sanitizeString(article.articleUrl, 1000),
      savedBy: user.uid,
      status: 'published',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not save news article:', error);
  }
}

export async function createUserNotification(
  userId: string,
  input: {
    title: string;
    message: string;
    type:
      | 'nearby_opportunity'
      | 'community_update'
      | 'registration_confirmation'
      | 'schedule_update';
  }
): Promise<void> {
  const cleanUserId = sanitizeId(userId);
  const notifId = sanitizeId(`notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const notifRef = doc(db, 'notifications', notifId);

  try {
    await setDoc(notifRef, {
      id: notifId,
      userId: cleanUserId,
      title: sanitizeString(input.title, 140),
      message: sanitizeString(input.message, 600),
      type: input.type,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Notification creation skipped:', error);
  }
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const cleanId = sanitizeId(notificationId);
  try {
    await updateDoc(doc(db, 'notifications', cleanId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${cleanId}`);
  }
}

export async function syncLiveLocationToUserProfile(
  uid: string,
  city: string,
  state: string,
  lat: number,
  lng: number
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const formattedLoc = sanitizeString(
    `${city}, ${state} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    120
  );
  try {
    await updateDoc(doc(db, 'users', cleanUid), {
      location: formattedLoc,
      latitude: Math.max(-90, Math.min(90, Number(lat))),
      longitude: Math.max(-180, Math.min(180, Number(lng))),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking if user document is still initializing
  }
}

export async function uploadProfilePicture(uid: string, file: File): Promise<string> {
  const cleanUid = sanitizeId(uid);
  try {
    const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
    const storageRef = ref(storage, `profile_pictures/${cleanUid}/avatar_${Date.now()}.${ext}`);
    await uploadBytes(storageRef, file);
    const downloadUrl = await getDownloadURL(storageRef);
    return sanitizeString(downloadUrl, 500);
  } catch {
    return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanUid)}`;
  }
}

export async function registerWithEmailAndPassword(input: {
  fullName: string;
  email: string;
  password: string;
  department?: string;
  semester?: string;
  age?: number;
  location: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  photoURL?: string;
  interests: ActivityCategory[];
  preferredActivities: string[];
  introduction?: string;
}): Promise<UserProfile> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email.trim(),
    input.password
  );
  const fbUser = credential.user;

  try {
    await updateProfile(fbUser, {
      displayName: sanitizeString(input.fullName, 100),
      photoURL: input.photoURL ? sanitizeString(input.photoURL, 500) : undefined,
    });
  } catch {
    // Ignore non-critical displayName update failure
  }

  const uid = sanitizeId(fbUser.uid);
  const userRef = doc(db, 'users', uid);

  const profilePayload: Record<string, any> = {
    uid,
    googleId: uid,
    fullName: sanitizeString(input.fullName || 'Community Volunteer', 100),
    department: sanitizeString(input.department || 'General Community Wing', 100),
    semester: sanitizeString(input.semester || 'Community Member', 40),
    email: sanitizeString(fbUser.email || input.email, 150),
    photoURL: sanitizeString(input.photoURL || '', 500),
    location: sanitizeString(input.location || 'Kolar, Karnataka, India', 120),
    phone: sanitizeString(input.phone || '', 40),
    interests: (input.interests || []).slice(0, 10),
    preferredActivities: (input.preferredActivities || [])
      .map((a) => sanitizeString(a, 60))
      .slice(0, 15),
    recentlyViewedIds: [],
    introduction: sanitizeString(input.introduction || '', 600),
    role: 'volunteer' as UserRole,
    totalHours: 0,
    accountStatus: 'active',
    profileCompleted: true,
    lastLoginAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.age !== undefined && Number.isFinite(input.age) && input.age > 0) {
    profilePayload.age = Math.max(1, Math.min(120, Math.round(Number(input.age))));
  }
  if (input.latitude !== undefined && Number.isFinite(input.latitude)) {
    profilePayload.latitude = Math.max(-90, Math.min(90, Number(input.latitude)));
  }
  if (input.longitude !== undefined && Number.isFinite(input.longitude)) {
    profilePayload.longitude = Math.max(-180, Math.min(180, Number(input.longitude)));
  }

  try {
    await setDoc(userRef, profilePayload);
    const snap = await getDoc(userRef);
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

export async function loginWithEmailAndPassword(
  email: string,
  password: string
): Promise<UserProfile> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return await syncOrFetchUserProfile(credential.user);
}

export async function sendUserPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function recordRecentlyViewedOpportunity(
  uid: string,
  opportunityId: string,
  existingIds: string[] = []
): Promise<string[]> {
  const cleanUid = sanitizeId(uid);
  const cleanOppId = sanitizeId(opportunityId);
  if (!cleanOppId) return existingIds;

  const updated = [cleanOppId, ...existingIds.filter((id) => id !== cleanOppId)].slice(0, 12);
  try {
    await updateDoc(doc(db, 'users', cleanUid), {
      recentlyViewedIds: updated,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking update
  }
  return updated;
}

export async function deleteUserAccountAndData(uid: string): Promise<void> {
  const cleanUid = sanitizeId(uid);
  try {
    const regSnap = await getDocs(
      query(collection(db, 'registrations'), where('userId', '==', cleanUid))
    );
    for (const d of regSnap.docs) {
      await deleteDoc(doc(db, 'registrations', d.id));
    }

    const memSnap = await getDocs(
      query(collection(db, 'community_memberships'), where('userId', '==', cleanUid))
    );
    for (const d of memSnap.docs) {
      await deleteDoc(doc(db, 'community_memberships', d.id));
    }

    const notifSnap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', cleanUid))
    );
    for (const d of notifSnap.docs) {
      await deleteDoc(doc(db, 'notifications', d.id));
    }

    await deleteDoc(doc(db, 'users', cleanUid));

    if (auth.currentUser && auth.currentUser.uid === cleanUid) {
      try {
        await deleteUser(auth.currentUser);
      } catch {
        // Firestore personal data is already deleted
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${cleanUid}`);
  }
}

export async function createNearbyEventInFirestore(
  user: UserProfile,
  input: {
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
  }
): Promise<string> {
  const eventId = sanitizeId(`near_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const eventRef = doc(db, 'nearby_events', eventId);

  const payload = {
    id: eventId,
    title: sanitizeString(input.title, 160),
    description: sanitizeString(input.description, 2000),
    category: sanitizeString(input.category, 60),
    organizerName: sanitizeString(input.organizerName || user.fullName, 120),
    location: sanitizeString(input.location || `${input.city}, ${input.state}`, 200),
    city: sanitizeString(input.city || 'Kolar', 80),
    district: sanitizeString(input.district || `${input.city} District`, 80),
    state: sanitizeString(input.state || 'Karnataka', 80),
    latitude: Math.max(-90, Math.min(90, Number(input.latitude) || 13.1367)),
    longitude: Math.max(-180, Math.min(180, Number(input.longitude) || 78.1292)),
    eventDate: sanitizeString(input.eventDate || new Date().toISOString().slice(0, 10), 60),
    startTime: sanitizeString(input.startTime || '09:00', 30),
    endTime: sanitizeString(input.endTime || '13:00', 30),
    availablePositions: Math.max(1, Math.min(10000, Number(input.availablePositions) || 30)),
    registeredCount: 0,
    registrationDeadline: sanitizeString(input.registrationDeadline || input.eventDate, 60),
    registrationInfo: sanitizeString(
      input.registrationInfo || 'Register directly on VolunteerHub or contact organizer.',
      500
    ),
    contactDetails: sanitizeString(input.contactDetails || user.email, 300),
    sourceWebsite: sanitizeString(input.sourceWebsite || 'VolunteerHub Community Organizer', 160),
    publishedDate: new Date().toISOString().slice(0, 10),
    sourceUrl: sanitizeString(input.sourceUrl || 'https://mybharat.gov.in/', 1000),
    verificationStatus: 'Organizer-Submitted' as SourceVerificationStatus,
    submittedBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(eventRef, payload);
    await createUserNotification(user.uid, {
      title: `Published Nearby Event: ${payload.title}`,
      message: `Your nearby volunteering activity at ${payload.location} (${payload.latitude.toFixed(4)}, ${payload.longitude.toFixed(4)}) is now live on Firebase and Google Maps.`,
      type: 'nearby_opportunity',
    });
    return eventId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `nearby_events/${eventId}`);
  }
}

export async function createCommunityInFirestore(
  user: UserProfile,
  input: {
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
  }
): Promise<string> {
  const commId = sanitizeId(`comm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const commRef = doc(db, 'communities', commId);

  const commPayload = {
    id: commId,
    name: sanitizeString(input.name, 120),
    category: sanitizeString(input.category, 60),
    city: sanitizeString(input.city || 'Kolar', 80),
    district: sanitizeString(input.district || `${input.city} District`, 80),
    state: sanitizeString(input.state || 'Karnataka', 80),
    latitude: Math.max(-90, Math.min(90, Number(input.latitude) || 13.1367)),
    longitude: Math.max(-180, Math.min(180, Number(input.longitude) || 78.1292)),
    description: sanitizeString(input.description, 1200),
    organizerName: sanitizeString(input.organizerName || user.fullName, 100),
    memberCount: 1,
    announcement: sanitizeString(
      input.announcement || `Welcome to ${input.name}! Join our upcoming local service drives.`,
      600
    ),
    upcomingEventSummary: sanitizeString(
      input.upcomingEventSummary || `Weekend Community Drive in ${input.city}`,
      300
    ),
    status: 'active' as const,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(commRef, commPayload);
    const membershipId = sanitizeId(`${user.uid}_${commId}`);
    await setDoc(doc(db, 'community_memberships', membershipId), {
      id: membershipId,
      userId: user.uid,
      userName: sanitizeString(user.fullName, 100),
      userDepartment: sanitizeString(user.department, 100),
      userSemester: sanitizeString(user.semester, 40),
      userPhoto: sanitizeString(user.photoURL, 500),
      communityId: commId,
      communityName: commPayload.name,
      communityCity: commPayload.city,
      status: 'joined',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return commId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `communities/${commId}`);
  }
}

