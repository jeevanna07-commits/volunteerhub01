/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  LocateFixed,
  Lock,
  Mail,
  MapPin,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  DEPARTMENT_OPTIONS,
  DetectedLocation,
  PREFERRED_ACTIVITY_OPTIONS,
  SEMESTER_OPTIONS,
} from '../types/volunteer';

interface AuthPortalModalProps {
  initialMode?: 'login' | 'register' | 'forgot';
  currentLocation: DetectedLocation;
  signingInWithGoogle: boolean;
  onGoogleSignIn: () => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onEmailRegister: (input: {
    fullName: string;
    email: string;
    password: string;
    department?: string;
    semester?: string;
    age?: number;
    location: string;
    latitude?: number;
    longitude?: number;
    photoURL?: string;
    profileFile?: File | null;
    interests: ActivityCategory[];
    preferredActivities: string[];
  }) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onDetectGps: () => void;
  onClose: () => void;
}

export const AuthPortalModal: React.FC<AuthPortalModalProps> = ({
  initialMode = 'login',
  currentLocation,
  signingInWithGoogle,
  onGoogleSignIn,
  onEmailLogin,
  onEmailRegister,
  onPasswordReset,
  onDetectGps,
  onClose,
}) => {
  const safeLocation: DetectedLocation = currentLocation || {
    city: 'Kolar',
    district: 'Kolar District',
    state: 'Karnataka',
    country: 'India',
    lat: 13.1367,
    lng: 78.1292,
    nearbyAreas: [],
    formattedAddress: 'Kolar, Karnataka, India',
    source: 'default',
  };

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [department, setDepartment] = useState(DEPARTMENT_OPTIONS[0]);
  const [semester, setSemester] = useState(SEMESTER_OPTIONS[0]);
  const [locationText, setLocationText] = useState(
    `${safeLocation.city}, ${safeLocation.state || 'Karnataka'}, ${
      safeLocation.country || 'India'
    }`
  );
  const [includeCoordinates, setIncludeCoordinates] = useState(true);
  const [photoURL, setPhotoURL] = useState('');
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [interests, setInterests] = useState<ActivityCategory[]>([
    'Tree Planting & Environment',
    'Neighborhood Cleaning',
  ]);
  const [preferredActivities, setPreferredActivities] = useState<string[]>([
    'Weekend Tree Sapling Drives',
    'Lake & Neighborhood Cleanups',
  ]);

  const toggleInterest = (cat: ActivityCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const togglePreferredActivity = (act: string) => {
    setPreferredActivities((prev) =>
      prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
    );
  };

  const formatFirebaseAuthError = (err: any): string => {
    const code = String(err?.code || err?.message || '');
    if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password')) {
      return 'Invalid email or password. Please check your credentials or use Google Sign-In.';
    }
    if (code.includes('auth/user-not-found')) {
      return 'No account found with this email. Please create a new account first.';
    }
    if (code.includes('auth/email-already-in-use')) {
      return 'This email is already registered. Please sign in or reset your password.';
    }
    if (code.includes('auth/weak-password')) {
      return 'Password should be at least 6 characters long.';
    }
    if (code.includes('auth/operation-not-allowed')) {
      return 'Email/Password provider is not enabled in Firebase Console yet. Please use "Continue with Google" above for instant sign-in.';
    }
    return err?.message || 'Authentication failed. Please try again.';
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Please enter your password (at least 6 characters).');
      return;
    }

    setBusy(true);
    try {
      await onEmailLogin(email.trim(), password);
      onClose();
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (!locationText.trim()) {
      setErrorMsg('Please enter your city or location.');
      return;
    }
    if (interests.length === 0) {
      setErrorMsg('Please select at least one volunteering interest.');
      return;
    }

    setBusy(true);
    try {
      const parsedAge = age.trim() ? Number(age) : undefined;
      await onEmailRegister({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        department,
        semester,
        age: parsedAge && parsedAge > 0 ? parsedAge : undefined,
        location: locationText.trim(),
        latitude: includeCoordinates ? safeLocation.lat : undefined,
        longitude: includeCoordinates ? safeLocation.lng : undefined,
        photoURL: photoURL.trim(),
        profileFile,
        interests,
        preferredActivities,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter the email address associated with your account.');
      return;
    }

    setBusy(true);
    try {
      await onPasswordReset(email.trim());
      setSuccessMsg(
        `Password reset link sent to ${email.trim()}. Please check your inbox and spam folder.`
      );
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-portal-title"
    >
      <div className="bg-white border border-[#CBE5D6] rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl my-8 max-h-[92vh] flex flex-col">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-[#14532D] via-[#15803D] to-[#0284C7] text-white px-6 py-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-01_at_6.39.01_PM_fca45900.jpeg"
              alt="VolunteerHub Logo"
              className="w-12 h-12 rounded-xl object-contain bg-white p-0.5 shadow-sm shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-[#BAE6FD]">
                VolunteerHub · Secure Firebase Authentication
              </div>
              <h2 id="auth-portal-title" className="text-xl font-bold tracking-tight mt-0.5">
                {mode === 'login' && 'Sign In to VolunteerHub'}
                {mode === 'register' && 'Create Your Volunteer Account'}
                {mode === 'forgot' && 'Reset Your Password'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Primary & Most Prominent Option: Continue with Google */}
          <div className="bg-[#F0FDF4] border-2 border-[#15803D]/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#14532D]">
                Recommended · Instant One-Click Authentication
              </span>
              <span className="text-[#0284C7] font-semibold">Google OAuth 2.0</span>
            </div>

            <button
              type="button"
              disabled={signingInWithGoogle || busy}
              onClick={async () => {
                await onGoogleSignIn();
                onClose();
              }}
              className="w-full py-3.5 px-5 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white font-bold text-sm flex items-center justify-center gap-3 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
            >
              <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>
                {signingInWithGoogle
                  ? 'Connecting with Google...'
                  : 'Continue with Google (Primary Sign-In)'}
              </span>
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-2 p-1 bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#14532D] shadow-xs'
                  : 'text-[#335C47] hover:text-[#14532D]'
              }`}
            >
              Email Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#14532D] shadow-xs'
                  : 'text-[#335C47] hover:text-[#14532D]'
              }`}
            >
              Create New Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'forgot'
                  ? 'bg-white text-[#0284C7] shadow-xs'
                  : 'text-[#335C47] hover:text-[#0284C7]'
              }`}
            >
              Forgot Password
            </button>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-[#86EFAC] text-[#14532D] text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. EMAIL LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14261C] mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#14261C]">Password *</label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  New volunteer? Create an account →
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Signing In...' : 'Sign In with Email'}
                </button>
              </div>
            </form>
          )}

          {/* 2. REGISTRATION FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Prajwal K B"
                      className="w-full pl-10 pr-3.5 py-2 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3.5 py-2 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Create Password * (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Age (Optional)
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={110}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g., 20"
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D] font-mono-tabular"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Department (Optional / Student)
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  >
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Semester (Optional / Student)
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  >
                    {SEMESTER_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Location & GPS Permission */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#14261C]">
                    Location (City, State, Country) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      onDetectGps();
                      setLocationText(
                        `${safeLocation.city}, ${safeLocation.state || 'Karnataka'}, ${
                          safeLocation.country || 'India'
                        }`
                      );
                    }}
                    className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    <span>Detect My Live GPS</span>
                  </button>
                </div>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="e.g., Kolar, Karnataka, India"
                    className="w-full pl-10 pr-3.5 py-2 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#36493E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCoordinates}
                    onChange={(e) => setIncludeCoordinates(e.target.checked)}
                    className="rounded border-[#CBE5D6] text-[#15803D]"
                  />
                  <span>
                    Save my coordinates ({safeLocation.lat.toFixed(4)},{' '}
                    {safeLocation.lng.toFixed(4)}) to recommend nearby volunteer opportunities
                  </span>
                </label>
              </div>

              {/* Optional Profile Picture Upload (Firebase Storage) or URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Upload Profile Picture (Optional)
                  </label>
                  <label className="flex items-center gap-2 px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl cursor-pointer hover:border-[#15803D]">
                    <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                    <span className="truncate">
                      {profileFile ? profileFile.name : 'Choose image file...'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setProfileFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#14261C] mb-1">
                    Or Profile Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={photoURL}
                    onChange={(e) => setPhotoURL(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 text-xs bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>

              {/* Volunteering Interests (10 Categories) */}
              <div>
                <label className="block text-xs font-semibold text-[#14261C] mb-1.5">
                  Interests in Volunteering *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ACTIVITY_CATEGORIES.map((cat) => {
                    const active = interests.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleInterest(cat)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#15803D] text-white border-[#15803D]'
                            : 'bg-[#FAF8F3] text-[#36493E] border-[#CBE5D6] hover:border-[#15803D]'
                        }`}
                      >
                        {active ? `✓ ${cat}` : cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Volunteer Activities */}
              <div>
                <label className="block text-xs font-semibold text-[#14261C] mb-1.5">
                  Preferred Volunteer Activities
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PREFERRED_ACTIVITY_OPTIONS.map((act) => {
                    const active = preferredActivities.includes(act);
                    return (
                      <button
                        key={act}
                        type="button"
                        onClick={() => togglePreferredActivity(act)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0284C7] text-white border-[#0284C7]'
                            : 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD] hover:border-[#0284C7]'
                        }`}
                      >
                        {active ? `✓ ${act}` : act}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E2DEC9]">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                >
                  Already have an account? Sign In
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Creating Account...' : 'Complete Registration'}
                </button>
              </div>
            </form>
          )}

          {/* 3. FORGOT PASSWORD FORM */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <p className="text-xs text-[#47594E] leading-relaxed">
                Enter your registered email address below. We will send you a secure Firebase
                password reset link immediately.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#14261C] mb-1">
                  Registered Email Address *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#5C7065] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FAF8F3] border border-[#CBE5D6] rounded-xl focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                >
                  ← Back to Sign In
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Sending Reset Link...' : 'Send Password Reset Email'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
