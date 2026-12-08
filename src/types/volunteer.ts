/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'volunteer' | 'organizer' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export type ActivityCategory =
  | 'Tree Planting & Environment'
  | 'Neighborhood Cleaning'
  | 'Elderly Care'
  | 'Food Distribution'
  | 'Blood Donation'
  | 'Animal Welfare'
  | 'Educational Support'
  | 'Community Support'
  | 'Disaster Relief'
  | 'NGO Volunteering';

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Tree Planting & Environment',
  'Neighborhood Cleaning',
  'Elderly Care',
  'Food Distribution',
  'Blood Donation',
  'Animal Welfare',
  'Educational Support',
  'Community Support',
  'Disaster Relief',
  'NGO Volunteering',
];

export const PREFERRED_ACTIVITY_OPTIONS: string[] = [
  'Weekend Tree Sapling Drives',
  'Lake & Neighborhood Cleanups',
  'Surplus Food & Meal Distribution',
  'Teaching Underprivileged Children',
  'Voluntary Blood Donation Camps',
  'Senior Citizen Companionship',
  'Animal Rescue & Shelter Care',
  'Emergency & Disaster Relief',
  'NGO Field & Digital Coordination',
];

export type ActivityStatus = 'approved' | 'pending' | 'completed' | 'rejected' | 'cancelled';
export type ParticipationStatus = 'registered' | 'cancelled' | 'completed';
export type AttendanceStatus = 'pending' | 'present' | 'absent';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type SourceVerificationStatus =
  | 'Confirmed'
  | 'Organizer-Submitted'
  | 'Unverified Announcement'
  | 'Reported';

export type RadiusKm = 5 | 10 | 25 | 50 | 100;
export const RADIUS_OPTIONS: RadiusKm[] = [5, 10, 25, 50, 100];

export const DEPARTMENT_OPTIONS = [
  'Computer Science & Engineering',
  'Information Science & Engineering',
  'Electronics & Communication Engineering',
  'Electrical & Electronics Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
  'Biotechnology',
  'Business Administration (BBA/MBA)',
  'Arts, Science & Humanities',
];

export const SEMESTER_OPTIONS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
];

export interface DetectedLocation {
  city: string;
  district: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  nearbyAreas: string[];
  formattedAddress: string;
  source: 'gps' | 'ip' | 'manual' | 'default';
  accuracyMeters?: number;
  lastUpdated?: string;
}

export interface UserProfile {
  uid: string;
  googleId: string;
  fullName: string;
  department: string;
  semester: string;
  email: string;
  photoURL: string;
  location: string;
  phone: string;
  interests: ActivityCategory[];
  introduction: string;
  role: UserRole;
  totalHours: number;
  accountStatus: AccountStatus;
  profileCompleted: boolean;
  age?: number;
  latitude?: number;
  longitude?: number;
  preferredActivities?: string[];
  recentlyViewedIds?: string[];
  lastLoginAt?: any;
  createdAt: any;
  updatedAt: any;
}

export interface VolunteerActivity {
  id: string;
  title: string;
  description: string;
  category: ActivityCategory;
  location: string;
  eventDate: string;
  endDate?: string;
  startTime: string;
  endTime: string;
  registrationDeadline?: string;
  maxCapacity: number;
  registeredCount: number;
  organizerId: string;
  organizerName: string;
  imageUrl: string;
  status: ActivityStatus;
  officialUrl?: string;
  sourceWebsite?: string;
  lastVerifiedAt?: string;
  latitude?: number;
  longitude?: number;
  eligibility?: string;
  distanceKm?: number;
  verificationStatus?: SourceVerificationStatus;
  createdAt: any;
  updatedAt: any;
}

export interface VolunteerRegistration {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhoto: string;
  activityId: string;
  activityTitle: string;
  activityDate: string;
  activityLocation: string;
  organizerId: string;
  participationStatus: ParticipationStatus;
  attendanceStatus: AttendanceStatus;
  hoursLogged: number;
  createdAt: any;
  updatedAt: any;
}

export interface VolunteerHourRecord {
  id: string;
  userId: string;
  userName: string;
  activityId: string;
  activityTitle: string;
  organizerId: string;
  hoursCompleted: number;
  verificationStatus: VerificationStatus;
  createdAt: any;
  updatedAt: any;
}

export interface ActivityFeedback {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  activityId: string;
  activityTitle: string;
  rating: number;
  comments: string;
  status: 'published' | 'flagged';
  createdAt: any;
  updatedAt: any;
}

export interface NearbyVolunteerEvent {
  id: string;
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
  endDate?: string;
  startTime: string;
  endTime: string;
  availablePositions: number;
  registeredCount: number;
  registrationDeadline: string;
  registrationInfo: string;
  contactDetails: string;
  sourceWebsite: string;
  publishedDate: string;
  sourceUrl: string;
  officialUrl?: string;
  imageUrl?: string;
  eventStatus?: 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'closed';
  lastVerifiedAt?: string;
  verificationStatus: SourceVerificationStatus;
  submittedBy: string;
  eligibility?: string;
  createdAt?: any;
  updatedAt?: any;
  distanceKm?: number;
}

export interface VolunteerCommunity {
  id: string;
  name: string;
  category: ActivityCategory;
  city: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  description: string;
  organizerName: string;
  memberCount: number;
  announcement: string;
  upcomingEventSummary: string;
  status: 'active' | 'archived';
  createdBy: string;
  createdAt?: any;
  updatedAt?: any;
  distanceKm?: number;
}

export interface CommunityMembership {
  id: string;
  userId: string;
  userName: string;
  userDepartment: string;
  userSemester: string;
  userPhoto: string;
  communityId: string;
  communityName: string;
  communityCity: string;
  status: 'joined' | 'left';
  createdAt?: any;
  updatedAt?: any;
}

export interface NearbyEventRegistration {
  id: string;
  userId: string;
  userName: string;
  eventId: string;
  eventTitle: string;
  eventLocation: string;
  eventDate: string;
  sourceUrl: string;
  status: 'registered' | 'cancelled';
  createdAt?: any;
  updatedAt?: any;
}

export interface NewsAnnouncement {
  id: string;
  headline: string;
  publisherName: string;
  publishedDate: string;
  summary: string;
  location: string;
  category: string;
  articleUrl: string;
  sourceTitle?: string;
  savedBy?: string;
  status?: 'published' | 'archived';
  createdAt?: any;
}

export interface VolunteerNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | 'nearby_opportunity'
    | 'community_update'
    | 'registration_confirmation'
    | 'schedule_update';
  read: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface VerifiedNgoPartner {
  id: string;
  name: string;
  shortName: string;
  badge: string;
  category: ActivityCategory;
  description: string;
  focusArea: string;
  eligibility: string;
  officialWebsite: string;
  officialUrl: string;
  volunteerRegistrationUrl: string;
  registrationUrl: string;
  domain: string;
  headquartersOrChapters: string;
}

export const VERIFIED_NGO_DIRECTORY: VerifiedNgoPartner[] = [
  {
    id: 'ngo_robin_hood_army',
    name: 'Robin Hood Army',
    shortName: 'RHA',
    badge: 'Zero-Funds Food Drive',
    category: 'Food Distribution',
    description:
      'Zero-funds volunteer organization redistributing surplus food from restaurants and community kitchens to less fortunate people and running street academy classes.',
    focusArea:
      'Surplus food redistribution from restaurants and community kitchens to less fortunate citizens and street academy mentoring.',
    eligibility: 'Open to all citizens & students (16+ years) · Weekend & evening drives',
    officialWebsite: 'https://robinhoodarmy.com/',
    officialUrl: 'https://robinhoodarmy.com/',
    volunteerRegistrationUrl: 'https://robinhoodarmy.com/join-now',
    registrationUrl: 'https://robinhoodarmy.com/join-now',
    domain: 'robinhoodarmy.com',
    headquartersOrChapters: 'Active City & District Chapters Nationwide',
  },
  {
    id: 'ngo_make_a_difference',
    name: 'Make A Difference (MAD)',
    shortName: 'MAD',
    badge: 'Youth Shelter Mentoring',
    category: 'Educational Support',
    description:
      'Youth-driven non-profit empowering children in shelter homes and vulnerable communities with academic mentoring, foundational literacy, and career transition support.',
    focusArea:
      'Empowering children in shelter homes with academic mentoring, foundational literacy, and career transition support.',
    eligibility: 'College students & young professionals (18+ years) · Weekend teaching',
    officialWebsite: 'https://makeadiff.in/',
    officialUrl: 'https://makeadiff.in/',
    volunteerRegistrationUrl: 'https://makeadiff.in/',
    registrationUrl: 'https://makeadiff.in/',
    domain: 'makeadiff.in',
    headquartersOrChapters: 'Bengaluru, Mysuru, Chennai, Hyderabad & 20+ Cities',
  },
  {
    id: 'ngo_bhumi',
    name: 'Bhumi',
    shortName: 'Bhumi',
    badge: 'Eco-Champs & Education',
    category: 'Tree Planting & Environment',
    description:
      'One of India’s largest independent youth volunteer non-profits leading Catalyse Eco-Champs tree plantation, lake restoration, and Ignite after-school education.',
    focusArea:
      'Catalyse Eco-Champs tree plantation drives, urban lake restoration, seed-ball workshops, and Ignite youth education.',
    eligibility: 'Open to students & citizens aged 16+ · Orientation provided online',
    officialWebsite: 'https://www.bhumi.ngo/',
    officialUrl: 'https://www.bhumi.ngo/',
    volunteerRegistrationUrl: 'https://www.bhumi.ngo/volunteer/',
    registrationUrl: 'https://www.bhumi.ngo/volunteer/',
    domain: 'bhumi.ngo',
    headquartersOrChapters: 'Pan-India Chapters (Bengaluru, Chennai, Hyderabad, Delhi)',
  },
  {
    id: 'ngo_teach_for_india',
    name: 'Teach For India',
    shortName: 'TFI',
    badge: 'Educational Equity',
    category: 'Educational Support',
    description:
      'Nationwide education movement connecting classroom volunteers and fellows with under-resourced government and low-income schools to build student literacy and STEM skills.',
    focusArea:
      'Connecting classroom volunteers and fellows with under-resourced schools to build student literacy and STEM skills.',
    eligibility: 'Graduates, college students & working professionals · Classroom & digital',
    officialWebsite: 'https://www.teachforindia.org/',
    officialUrl: 'https://www.teachforindia.org/',
    volunteerRegistrationUrl: 'https://www.teachforindia.org/',
    registrationUrl: 'https://www.teachforindia.org/',
    domain: 'teachforindia.org',
    headquartersOrChapters: 'Bengaluru, Hyderabad, Chennai, Mumbai, Delhi, Pune',
  },
  {
    id: 'ngo_give_india',
    name: 'GiveIndia',
    shortName: 'GiveIndia',
    badge: 'Verified NGO Network',
    category: 'NGO Volunteering',
    description:
      'Trusted social impact platform connecting volunteers and donors with 2,800+ verified grassroots NGOs across rural livelihood, child welfare, and healthcare.',
    focusArea:
      'Connecting volunteers with 2,800+ verified grassroots NGOs across rural livelihood, child welfare, and healthcare.',
    eligibility: 'Open to all verified volunteers · Field & skill-based NGO support',
    officialWebsite: 'https://www.giveindia.org/',
    officialUrl: 'https://www.giveindia.org/',
    volunteerRegistrationUrl: 'https://www.giveindia.org/',
    registrationUrl: 'https://www.giveindia.org/',
    domain: 'giveindia.org',
    headquartersOrChapters: 'Bengaluru HQ · Verified Grassroots NGO Network',
  },
  {
    id: 'ngo_nss_mybharat',
    name: 'National Service Scheme (NSS – MyBharat)',
    shortName: 'NSS',
    badge: 'Govt Youth Portal',
    category: 'Neighborhood Cleaning',
    description:
      'Ministry of Youth Affairs & Sports youth volunteering network organizing Swachhata public cleanups, Amrit Vatika tree plantations, and rural community development camps.',
    focusArea:
      'Swachhata public cleanups, Amrit Vatika tree plantations, and university rural community service camps.',
    eligibility: 'College & university students and youth volunteers (15–29 years)',
    officialWebsite: 'https://mybharat.gov.in/',
    officialUrl: 'https://mybharat.gov.in/',
    volunteerRegistrationUrl: 'https://mybharat.gov.in/',
    registrationUrl: 'https://mybharat.gov.in/',
    domain: 'mybharat.gov.in',
    headquartersOrChapters: 'All District & University NSS Units (Kolar, Bengaluru & Nationwide)',
  },
  {
    id: 'ngo_indian_red_cross',
    name: 'Indian Red Cross Society',
    shortName: 'IRCS',
    badge: 'Humanitarian & Blood Relief',
    category: 'Blood Donation',
    description:
      'Voluntary humanitarian organization coordinating district blood donation camps, Youth Red Cross wings, first-aid training, and emergency health relief.',
    focusArea:
      'Voluntary district blood donation camps, Youth Red Cross wings, first-aid training, and emergency medical relief.',
    eligibility: 'Blood donors (18–65 years) & student camp coordinators (16+ years)',
    officialWebsite: 'https://www.indianredcross.org/',
    officialUrl: 'https://www.indianredcross.org/',
    volunteerRegistrationUrl: 'https://redcrosskarnataka.org/',
    registrationUrl: 'https://redcrosskarnataka.org/',
    domain: 'redcrosskarnataka.org',
    headquartersOrChapters: 'District Red Cross Branches across Karnataka & India',
  },
  {
    id: 'ngo_helpage_india',
    name: 'HelpAge India',
    shortName: 'HelpAge',
    badge: 'Senior Citizen Care',
    category: 'Elderly Care',
    description:
      'Leading charity working with disadvantaged elderly senior citizens through mobile healthcare units, cataract camps, digital literacy workshops, and senior companionship.',
    focusArea:
      'Supporting senior citizens through mobile healthcare units, digital literacy workshops, and weekend companionship visits.',
    eligibility: 'Compassionate students & citizens aged 16+ · Weekend senior care visits',
    officialWebsite: 'https://www.helpageindia.org/',
    officialUrl: 'https://www.helpageindia.org/',
    volunteerRegistrationUrl: 'https://www.helpageindia.org/get-involved/volunteer/',
    registrationUrl: 'https://www.helpageindia.org/get-involved/volunteer/',
    domain: 'helpageindia.org',
    headquartersOrChapters: 'State & District Senior Care Chapters',
  },
  {
    id: 'ngo_goonj',
    name: 'Goonj (Rahat Disaster Relief)',
    shortName: 'Goonj',
    badge: 'Disaster Relief & Rural Dev',
    category: 'Disaster Relief',
    description:
      'Humanitarian relief and circular community development organization mobilizing urban collection camps, flood relief kits, and rural infrastructure rehabilitation.',
    focusArea:
      'Mobilizing disaster relief kits, urban material collection camps, and rural infrastructure rehabilitation.',
    eligibility: 'Open to all volunteers · Relief kit sorting & collection drives',
    officialWebsite: 'https://goonj.org/',
    officialUrl: 'https://goonj.org/',
    volunteerRegistrationUrl: 'https://goonj.org/volunteer/',
    registrationUrl: 'https://goonj.org/volunteer/',
    domain: 'goonj.org',
    headquartersOrChapters: 'Bengaluru, Chennai, Hyderabad, Delhi, Mumbai Processing Hubs',
  },
  {
    id: 'ngo_cupa_pfa',
    name: 'People For Animals (PFA) & CUPA',
    shortName: 'PFA / CUPA',
    badge: 'Animal Rescue & Welfare',
    category: 'Animal Welfare',
    description:
      'Wildlife and urban animal rescue network operating trauma shelters, anti-rabies vaccination drives, stray hydration campaigns, and weekend shelter care.',
    focusArea:
      'Operating animal trauma shelters, anti-rabies vaccination drives, stray hydration bowls, and weekend rescue care.',
    eligibility: 'Volunteers aged 16+ · Animal handling orientation provided at shelter',
    officialWebsite: 'https://cupabangalore.org/',
    officialUrl: 'https://cupabangalore.org/',
    volunteerRegistrationUrl: 'https://cupabangalore.org/volunteer/',
    registrationUrl: 'https://cupabangalore.org/volunteer/',
    domain: 'cupabangalore.org',
    headquartersOrChapters: 'Bengaluru, Kolar & Regional Animal Rescue Shelters',
  },
];

// Blocklist of newspaper, news media, and general search engines that must NEVER be used as volunteer opportunities
const NEWSPAPER_AND_MEDIA_PATTERNS = [
  'news.google.',
  'google.com/search',
  'google.co.in/search',
  'timesofindia',
  'indiatimes.com',
  'thehindu.com',
  'deccanherald.com',
  'newindianexpress.com',
  'indianexpress.com',
  'hindustantimes.com',
  'prajavani.net',
  'vijaykarnataka.com',
  'udayavani.com',
  'kannadaprabha.com',
  'varthabharati.in',
  'daijiworld.com',
  'deccanchronicle.com',
  'ndtv.com',
  'indiatoday.in',
  'livemint.com',
  'business-standard.com',
  'economictimes',
  'scroll.in',
  'thewire.in',
  'theprint.in',
  'news18.com',
  'firstpost.com',
  'zeenews.india',
  'oneindia.com',
  'aniin.com',
  'ptinews.com',
  'msn.com/en-in/news',
  'yahoo.com/news',
];

export function isNewspaperOrMediaSource(input?: string): boolean {
  if (!input) return false;
  const lower = input.toLowerCase().trim();
  if (lower.startsWith('rss_opp_') || lower.startsWith('rss_news_') || lower.startsWith('news_')) {
    return true;
  }
  for (const pat of NEWSPAPER_AND_MEDIA_PATTERNS) {
    if (lower.includes(pat)) return true;
  }
  if (
    lower.includes('newspaper') ||
    lower.includes('press network') ||
    lower.includes('news desk') ||
    lower.includes('reported by ')
  ) {
    return true;
  }
  return false;
}

export function isValidExternalUrl(urlStr?: string): boolean {
  if (!urlStr) return false;
  const trimmed = urlStr.trim();
  if (isNewspaperOrMediaSource(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host.includes('google.com') &&
      (parsed.pathname.includes('/search') || host.startsWith('news.'))
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface OfficialRegistrationTarget {
  isValid: boolean;
  url: string;
  domain: string;
  domainLabel: string;
  orgName: string;
  ngoName: string;
  verificationBadge: string;
  unavailableReason?: string;
}

export function getOfficialUrlForOpportunity(item: {
  officialUrl?: string;
  sourceUrl?: string;
  sourceWebsite?: string;
  organizerName?: string;
  category?: ActivityCategory;
}): OfficialRegistrationTarget {
  const rawUrl = (item.officialUrl || item.sourceUrl || '').trim();
  const orgLower = (item.organizerName || '').toLowerCase();
  const sourceLower = (item.sourceWebsite || '').toLowerCase();

  // Reject any newspaper/media source immediately
  if (
    isNewspaperOrMediaSource(rawUrl) ||
    isNewspaperOrMediaSource(orgLower) ||
    isNewspaperOrMediaSource(sourceLower)
  ) {
    return {
      isValid: false,
      url: '',
      domain: '',
      domainLabel: 'Unverified Source',
      orgName: item.organizerName || 'Organization',
      ngoName: item.organizerName || 'Organization',
      verificationBadge: 'Unverified Link',
      unavailableReason: 'Registration link currently unavailable.',
    };
  }

  // 1. Check if organizer or URL matches one of our verified NGO partners for their exact registration page
  for (const ngo of VERIFIED_NGO_DIRECTORY) {
    const domainRoot = ngo.domain.split('.')[0].toLowerCase();
    if (
      orgLower.includes(ngo.name.toLowerCase()) ||
      orgLower.includes(ngo.shortName.toLowerCase()) ||
      orgLower.includes(domainRoot) ||
      rawUrl.toLowerCase().includes(ngo.domain.toLowerCase())
    ) {
      const targetUrl =
        isValidExternalUrl(rawUrl) &&
        rawUrl.toLowerCase().includes(ngo.domain.toLowerCase()) &&
        rawUrl.length > ngo.officialWebsite.length
          ? rawUrl
          : ngo.volunteerRegistrationUrl;

      return {
        isValid: true,
        url: targetUrl,
        domain: ngo.domain,
        domainLabel: ngo.domain,
        orgName: item.organizerName || ngo.name,
        ngoName: ngo.name,
        verificationBadge: 'Verified Official Registration Portal',
      };
    }
  }

  // Additional known verified Indian & international volunteering / NGO portals
  const additionalVerifiedPortals: Array<{
    match: string[];
    name: string;
    domain: string;
    regUrl: string;
  }> = [
    {
      match: ['saytrees', 'say trees'],
      name: 'SayTrees Environmental Trust',
      domain: 'saytrees.org',
      regUrl: 'https://saytrees.org/volunteer',
    },
    {
      match: ['youth for seva', 'youthforseva', 'yfs'],
      name: 'Youth For Seva',
      domain: 'youthforseva.org',
      regUrl: 'https://www.youthforseva.org/volunteer-with-us/',
    },
    {
      match: ['akshaya patra', 'akshayapatra'],
      name: 'The Akshaya Patra Foundation',
      domain: 'akshayapatra.org',
      regUrl: 'https://www.akshayapatra.org/get-involved',
    },
    {
      match: ['sankalpindia', 'sankalp india'],
      name: 'Sankalp India Foundation (Blood Donation)',
      domain: 'sankalpindia.net',
      regUrl: 'https://www.sankalpindia.net/join-us',
    },
    {
      match: ['eraktkosh', 'e-raktkosh'],
      name: 'e-RaktKosh National Blood Portal',
      domain: 'eraktkosh.mohfw.gov.in',
      regUrl: 'https://eraktkosh.mohfw.gov.in/',
    },
    {
      match: ['united way', 'unitedway'],
      name: 'United Way Bengaluru',
      domain: 'uwbengaluru.org',
      regUrl: 'https://www.uwbengaluru.org/volunteer',
    },
  ];

  for (const portal of additionalVerifiedPortals) {
    if (
      portal.match.some(
        (m) => orgLower.includes(m) || rawUrl.toLowerCase().includes(m) || sourceLower.includes(m)
      )
    ) {
      return {
        isValid: true,
        url: portal.regUrl,
        domain: portal.domain,
        domainLabel: portal.domain,
        orgName: item.organizerName || portal.name,
        ngoName: portal.name,
        verificationBadge: 'Verified Official Registration Portal',
      };
    }
  }

  // 2. If the opportunity provides a valid non-newspaper external URL from an official org/gov/edu/ngo domain
  if (isValidExternalUrl(rawUrl)) {
    try {
      const u = new URL(rawUrl);
      const cleanDomain = u.hostname.replace(/^www\./, '');
      const cleanOrg = item.organizerName || cleanDomain;
      return {
        isValid: true,
        url: rawUrl,
        domain: cleanDomain,
        domainLabel: cleanDomain,
        orgName: cleanOrg,
        ngoName: cleanOrg,
        verificationBadge: 'Verified Official Source',
      };
    } catch {
      // fall through
    }
  }

  // 3. If no valid official registration URL exists, do NOT redirect to an unrelated homepage
  return {
    isValid: false,
    url: '',
    domain: '',
    domainLabel: 'Unavailable',
    orgName: item.organizerName || 'Community Organizer',
    ngoName: item.organizerName || 'Community Organizer',
    verificationBadge: 'Registration Link Unavailable',
    unavailableReason: 'Registration link currently unavailable.',
  };
}

/**
 * Helper to generate upcoming YYYY-MM-DD dates relative to today so verified recurring/upcoming NGO drives
 * always have exact, verifiable future dates and registration deadlines.
 */
export function getUpcomingIsoDate(daysAhead: number, baseDate = new Date()): string {
  const d = new Date(baseDate.getTime() + daysAhead * 86400000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNextDayOfWeekIsoDate(targetDay: number, baseDate = new Date()): string {
  const d = new Date(baseDate.getTime());
  const currentDay = d.getDay();
  let daysToAdd = (targetDay - currentDay + 7) % 7;
  if (daysToAdd === 0) daysToAdd = 7; // Always strictly in the future
  return getUpcomingIsoDate(daysToAdd, baseDate);
}

/**
 * Parses an ISO YYYY-MM-DD date string and optional HH:MM time into a Date object.
 * Returns null if the date string is unverified, vague, or cannot be parsed.
 */
export function parseStrictEventDateTime(
  dateStr?: string,
  timeStr = '09:00',
  endOfDay = false
): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();

  // Match explicit YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    if (endOfDay) {
      return new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 59, 999);
    }
    const timeMatch = (timeStr || '09:00').trim().match(/^(\d{1,2}):(\d{2})/);
    const hours = timeMatch ? Math.min(23, Math.max(0, Number(timeMatch[1]))) : 9;
    const mins = timeMatch ? Math.min(59, Math.max(0, Number(timeMatch[2]))) : 0;
    return new Date(Number(y), Number(m) - 1, Number(d), hours, mins, 0, 0);
  }

  return null;
}

/**
 * Formats YYYY-MM-DD into a human-friendly date string with ISO date, e.g. "Sat, Nov 7, 2026 (2026-11-07)"
 */
export function formatDisplayDate(dateStr?: string): string {
  const parsed = parseStrictEventDateTime(dateStr, '09:00', false);
  if (!parsed) return dateStr || 'Date Unverified';
  try {
    const formatted = parsed.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${formatted} (${dateStr})`;
  } catch {
    return dateStr || '';
  }
}

/**
 * Strict Event Validation (Requirements 1, 2, 3, 4, 6):
 * Returns true ONLY if:
 * 1. The opportunity is NOT from a newspaper or news article source.
 * 2. The event status is approved/upcoming (not completed, cancelled, rejected, closed, or reported).
 * 3. The event has a valid, parseable YYYY-MM-DD start date and start time that has NOT yet started.
 * 4. The event's registration deadline has NOT passed.
 * 5. The event has available volunteer positions (> 0).
 * 6. The event has a verified official source / registration link.
 */
export function isUpcomingAndOpenOpportunity(
  item: {
    id?: string;
    title?: string;
    eventDate?: string;
    startTime?: string;
    registrationDeadline?: string;
    status?: string;
    eventStatus?: string;
    verificationStatus?: string;
    maxCapacity?: number;
    availablePositions?: number;
    registeredCount?: number;
    officialUrl?: string;
    sourceUrl?: string;
    sourceWebsite?: string;
    organizerName?: string;
    category?: ActivityCategory;
  },
  now = new Date()
): boolean {
  if (!item || !item.title) return false;
  if (item.id && LEGACY_DEMO_ACTIVITY_IDS.has(item.id)) return false;

  // 1. Block all newspaper-based suggestions
  if (
    isNewspaperOrMediaSource(item.id) ||
    isNewspaperOrMediaSource(item.sourceUrl) ||
    isNewspaperOrMediaSource(item.officialUrl) ||
    isNewspaperOrMediaSource(item.sourceWebsite) ||
    isNewspaperOrMediaSource(item.organizerName)
  ) {
    return false;
  }

  // 2. Reject completed, cancelled, rejected, closed, reported, or unverified announcements
  const statusLower = (item.status || '').toLowerCase();
  const evStatusLower = (item.eventStatus || '').toLowerCase();
  const verStatus = item.verificationStatus || '';

  if (
    statusLower === 'completed' ||
    statusLower === 'cancelled' ||
    statusLower === 'rejected' ||
    statusLower === 'closed' ||
    evStatusLower === 'completed' ||
    evStatusLower === 'cancelled' ||
    evStatusLower === 'closed' ||
    verStatus === 'Reported' ||
    verStatus === 'Unverified Announcement'
  ) {
    return false;
  }

  // 3. Check registration availability (slots > 0)
  const capacity = Number(item.maxCapacity ?? item.availablePositions ?? 50);
  const registered = Number(item.registeredCount ?? 0);
  if (capacity - registered <= 0) {
    return false;
  }

  // 4. Verify actual start date and start time have NOT yet started
  const startDateTime = parseStrictEventDateTime(item.eventDate, item.startTime || '09:00', false);
  if (!startDateTime || isNaN(startDateTime.getTime())) {
    return false;
  }
  if (startDateTime.getTime() <= now.getTime()) {
    return false;
  }

  // 5. Verify registration deadline has NOT passed
  const deadlineStr = item.registrationDeadline || item.eventDate;
  const deadlineDateTime = parseStrictEventDateTime(deadlineStr, '23:59', true);
  if (!deadlineDateTime || isNaN(deadlineDateTime.getTime())) {
    return false;
  }
  if (deadlineDateTime.getTime() < now.getTime()) {
    return false;
  }

  // 6. Verify official source/registration URL
  const official = getOfficialUrlForOpportunity({
    officialUrl: item.officialUrl,
    sourceUrl: item.sourceUrl,
    sourceWebsite: item.sourceWebsite,
    organizerName: item.organizerName,
    category: item.category,
  });
  if (!official.isValid) {
    return false;
  }

  return true;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function getGoogleMapsDirectionsUrl(
  destLat?: number,
  destLng?: number,
  destLocationText?: string,
  originLat?: number,
  originLng?: number
): string {
  const originParam =
    typeof originLat === 'number' &&
    typeof originLng === 'number' &&
    Number.isFinite(originLat) &&
    Number.isFinite(originLng)
      ? `&origin=${encodeURIComponent(`${originLat},${originLng}`)}`
      : '';

  if (
    typeof destLat === 'number' &&
    typeof destLng === 'number' &&
    Number.isFinite(destLat) &&
    Number.isFinite(destLng)
  ) {
    return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent(
      `${destLat},${destLng}`
    )}&travelmode=driving`;
  }

  return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent(
    destLocationText || 'Volunteer Center'
  )}&travelmode=driving`;
}

export const LEGACY_DEMO_ACTIVITY_IDS: Set<string> = new Set([
  'act_greenbelt_oak_restoration',
  'act_riverside_park_cleanup',
  'act_sunnyside_senior_garden',
  'act_stem_reading_mentors',
  'act_lifeline_blood_drive',
  'act_paws_shelter_enrichment',
  'act_harvest_pantry_distribution',
  'near_kolar_antaragange_plantation',
  'near_kolar_ammanikere_cleanup',
  'near_kolar_redcross_blood_camp',
  'near_kolar_rural_school_stem',
  'near_bangalore_ulsoor_lake_drive',
  'near_bangalore_cupa_animal_care',
]);

export function nearbyEventToVolunteerActivity(ev: NearbyVolunteerEvent): VolunteerActivity {
  const official = getOfficialUrlForOpportunity({
    officialUrl: ev.officialUrl,
    sourceUrl: ev.sourceUrl,
    sourceWebsite: ev.sourceWebsite,
    organizerName: ev.organizerName,
    category: ev.category,
  });
  return {
    id: ev.id,
    title: ev.title,
    description: ev.description,
    category: ev.category,
    location: ev.location || `${ev.city}, ${ev.state}`,
    eventDate: ev.eventDate,
    endDate: ev.endDate || ev.eventDate,
    startTime: ev.startTime || '09:00',
    endTime: ev.endTime || '13:00',
    registrationDeadline: ev.registrationDeadline || ev.eventDate,
    maxCapacity: ev.availablePositions || 50,
    registeredCount: ev.registeredCount || 0,
    organizerId: ev.submittedBy || 'system_seed',
    organizerName: ev.organizerName || official.orgName,
    imageUrl: ev.imageUrl || 'preset:community',
    status: 'approved',
    officialUrl: official.isValid ? official.url : '',
    sourceWebsite: ev.sourceWebsite || official.domainLabel,
    lastVerifiedAt: ev.lastVerifiedAt || new Date().toISOString(),
    latitude: ev.latitude,
    longitude: ev.longitude,
    verificationStatus: ev.verificationStatus || 'Confirmed',
    eligibility:
      ev.eligibility ||
      ev.registrationInfo ||
      'Open to community volunteers & students (16+ years)',
    distanceKm: ev.distanceKm,
    createdAt: ev.createdAt || null,
    updatedAt: ev.updatedAt || null,
  };
}

export const INITIAL_SHOWCASE_ACTIVITIES: Omit<VolunteerActivity, 'createdAt' | 'updatedAt'>[] = [];

export const INITIAL_COMMUNITIES: Omit<VolunteerCommunity, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'comm_kolar_volunteer',
    name: 'Kolar Volunteer Community',
    category: 'Community Support',
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    latitude: 13.1367,
    longitude: 78.1292,
    description:
      'District-wide civic action network uniting students, NSS volunteers, and citizens across Kolar, Bangarapet, Malur, and Mulbagal for lake restoration, tree plantation, and rural outreach.',
    organizerName: 'Kolar Civic Action Collective',
    memberCount: 248,
    announcement:
      'Upcoming Sunday: Kolar Ammanikere Lake bund sapling care and plastic-free awareness walk at 7:30 AM.',
    upcomingEventSummary: 'Antaragange Foothills Native Tree Plantation & Clean-Up Drive',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_bangalore_volunteer',
    name: 'Bangalore Volunteer Community',
    category: 'Community Support',
    city: 'Bengaluru',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    latitude: 12.9716,
    longitude: 77.5946,
    description:
      'Metropolitan volunteer coordination chapter connecting neighbourhood groups, student volunteers, and NGOs across Bengaluru for weekend lake cleanups, literacy mentoring, and civic welfare.',
    organizerName: 'Bengaluru Civic Changemakers',
    memberCount: 615,
    announcement:
      'Weekend volunteer orientation for new college semester cohorts open every Saturday morning.',
    upcomingEventSummary: 'Cubbon Park & Ulsoor Lake Eco-Stewardship Morning',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_environmental_protection',
    name: 'Environmental Protection Volunteers',
    category: 'Tree Planting & Environment',
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    latitude: 13.142,
    longitude: 78.118,
    description:
      'Dedicated to watershed rejuvenation, biodiversity surveys, plastic-free hill campaigns, and environmental education in schools across Karnataka.',
    organizerName: 'Green Karnataka Eco Foundation',
    memberCount: 184,
    announcement:
      'Seed-ball preparation workshop scheduled for Friday afternoon at the District Science Centre.',
    upcomingEventSummary: 'Antaragange Hill Range Biodiversity & Sapling Protection Drive',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_tree_plantation',
    name: 'Tree Plantation Volunteers',
    category: 'Tree Planting & Environment',
    city: 'Bengaluru',
    district: 'Bengaluru Rural & Kolar',
    state: 'Karnataka',
    latitude: 13.072,
    longitude: 77.798,
    description:
      'Hands-on afforestation and urban Miyawaki forest volunteers planting native Pongamia, Neem, Peepal, and Jamun saplings along highways, campuses, and village tank bunds.',
    organizerName: 'Hasiru Canopy Trust',
    memberCount: 312,
    announcement:
      'Over 4,200 native saplings planted this academic year with 89% survival tracking.',
    upcomingEventSummary: 'NH-75 Hoskote–Kolar Green Corridor Sapling Drive',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_community_cleaning',
    name: 'Community Cleaning Volunteers',
    category: 'Neighborhood Cleaning',
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    latitude: 13.131,
    longitude: 78.135,
    description:
      'Neighborhood Swachhata squads organizing weekly public park, bus stand, heritage temple tank (Kalyani), and market waste-segregation cleanups.',
    organizerName: 'Swachh Kolar & Youth NSS Forum',
    memberCount: 167,
    announcement:
      'Gloves, litter pickers, and colour-coded dry/wet waste bags are distributed at the clock tower meetup point.',
    upcomingEventSummary: 'Kolaramma Temple Tank & Old Bus Stand Heritage Clean-Up',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_animal_welfare',
    name: 'Animal Welfare Volunteers',
    category: 'Animal Welfare',
    city: 'Bengaluru',
    district: 'Bengaluru & Kolar',
    state: 'Karnataka',
    latitude: 12.985,
    longitude: 77.64,
    description:
      'Compassionate rescue, anti-rabies vaccination camp support, summer water-bowl placement for stray animals, and weekend shelter socialization.',
    organizerName: 'Karuna Paws & Wildlife Care',
    memberCount: 229,
    announcement:
      'Register to volunteer at our Sunday community street-dog vaccination and reflective collar camp.',
    upcomingEventSummary: 'Weekend Shelter Care & Stray Hydration Bowl Drive',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_blood_donation',
    name: 'Blood Donation Volunteers',
    category: 'Blood Donation',
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    latitude: 13.129,
    longitude: 78.152,
    description:
      'Emergency blood donor network and voluntary blood donation camp coordinators partnering with Red Cross Society and district teaching hospitals.',
    organizerName: 'Indian Red Cross & Youth Lifeline Wing',
    memberCount: 390,
    announcement:
      'Urgent need for O-Negative and B-Positive student coordinators for the upcoming inter-collegiate blood camp.',
    upcomingEventSummary: 'District Red Cross Voluntary Blood Donation & Thalassemia Camp',
    status: 'active',
    createdBy: 'system_seed',
  },
  {
    id: 'comm_elderly_helping_hands',
    name: 'Helping Hands for Elderly People',
    category: 'Elderly Care',
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    latitude: 13.14,
    longitude: 78.125,
    description:
      'Intergenerational companionship, health check-up assistance, digital banking literacy for seniors, and weekend visits to senior citizen homes.',
    organizerName: 'Seva Hiriya Citizens Foundation',
    memberCount: 142,
    announcement:
      'Volunteers needed this Saturday for eye-screening camp registration and reading sessions.',
    upcomingEventSummary: 'Senior Citizens Digital Literacy & Health Check-Up Support',
    status: 'active',
    createdBy: 'system_seed',
  },
];

export const INITIAL_NEARBY_EVENTS: Omit<NearbyVolunteerEvent, 'createdAt' | 'updatedAt'>[] = [];
