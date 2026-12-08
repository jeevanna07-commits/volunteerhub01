/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, HeartHandshake, Leaf, ShieldCheck, Users } from 'lucide-react';

interface SplashScreenProps {
  isAuthenticated: boolean;
  userName?: string;
  city: string;
  onEnterHome: () => void;
  onOpenAuth: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  isAuthenticated,
  userName,
  city,
  onEnterHome,
  onOpenAuth,
}) => {
  const [progress, setProgress] = useState(18);
  const [statusStep, setStatusStep] = useState('Initializing VolunteerHub Platform...');

  useEffect(() => {
    const t1 = setTimeout(() => {
      setProgress(52);
      setStatusStep('Connecting Firebase Authentication & User Database...');
    }, 550);
    const t2 = setTimeout(() => {
      setProgress(86);
      setStatusStep(`Discovering verified NGO opportunities near ${city}...`);
    }, 1150);
    const t3 = setTimeout(() => {
      setProgress(100);
      setStatusStep(
        isAuthenticated
          ? `Welcome back, ${userName || 'Volunteer'}! Redirecting to your community hub...`
          : 'Ready! Redirecting to VolunteerHub...'
      );
    }, 1750);
    const t4 = setTimeout(() => {
      onEnterHome();
    }, 2400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [city, isAuthenticated, userName, onEnterHome]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-br from-[#F0FDF4] via-[#FFFFFF] to-[#E0F2FE] px-6 py-8 text-[#0F291E]">
      {/* Top Trust Header */}
      <div className="w-full max-w-5xl flex items-center justify-between text-xs text-[#335C47]">
        <div className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <img
            src="/assets/aistudio/WhatsApp_Image_2026-11-01_at_6.39.01_PM_fca45900.jpeg"
            alt="VolunteerHub Logo"
            className="w-7 h-7 rounded-full object-contain bg-white border border-[#CBE5D6]"
          />
          <span>VolunteerHub · Community Volunteer Coordination Platform</span>
        </div>
        <span className="hidden sm:inline font-mono-tabular">
          Verified NGO Network · {city}
        </span>
      </div>

      {/* Center Animated Logo, Tagline & Volunteering Scene */}
      <div className="my-auto w-full max-w-3xl flex flex-col items-center text-center space-y-6 py-6">
        {/* Animated Official Logo */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="relative flex items-center justify-center"
        >
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-white shadow-xl flex items-center justify-center border-2 border-[#BBF7D0] p-2 overflow-hidden">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-01_at_6.39.01_PM_fca45900.jpeg"
              alt="VolunteerHub Official Logo"
              className="w-full h-full object-contain"
            />
          </div>
        </motion.div>

        {/* Brand Title & Required Tagline */}
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="space-y-2.5"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#14532D]">
            Volunteer<span className="text-[#0284C7]">Hub</span>
          </h1>
          <p className="text-lg sm:text-xl font-semibold text-[#0F291E] tracking-tight">
            Connect. Volunteer. Make a Difference.
          </p>
          <p className="text-xs sm:text-sm text-[#3B5949] max-w-xl mx-auto leading-relaxed">
            Discover verified tree planting, neighborhood cleaning, senior care, food distribution,
            youth education, and NGO service opportunities near you.
          </p>
        </motion.div>

        {/* Illustrated Volunteering Panorama (Tree Planting, Cleaning, Helping People, Community) */}
        <motion.div
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.2 }}
          className="w-full max-w-2xl rounded-2xl bg-white/90 border border-[#CBE5D6] p-4 shadow-sm"
        >
          <svg
            viewBox="0 0 680 170"
            className="w-full h-32 sm:h-36 rounded-xl"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Illustration of community volunteers planting trees, assisting seniors, and supporting local causes"
          >
            <defs>
              <linearGradient id="splashSky" x1="0" y1="0" x2="680" y2="170" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ECFDF5" />
                <stop offset="50%" stopColor="#F0F9FF" />
                <stop offset="100%" stopColor="#DCFCE7" />
              </linearGradient>
            </defs>
            <rect width="680" height="170" rx="12" fill="url(#splashSky)" />
            {/* Sun & Clouds */}
            <circle cx="590" cy="42" r="24" fill="#BAE6FD" fillOpacity="0.7" />
            <circle cx="590" cy="42" r="15" fill="#38BDF8" fillOpacity="0.45" />
            {/* Rolling Green & Light-Blue Hills */}
            <path
              d="M0 132 Q150 96 340 124 T680 112 L680 170 L0 170 Z"
              fill="#BBF7D0"
              fillOpacity="0.65"
            />
            <path
              d="M0 146 Q220 118 450 142 T680 132 L680 170 L0 170 Z"
              fill="#15803D"
              fillOpacity="0.85"
            />
            {/* Scene 1: Tree Planting (Left) */}
            <g transform="translate(65, 42)">
              <rect x="36" y="52" width="8" height="44" rx="3" fill="#78350F" />
              <circle cx="40" cy="38" r="24" fill="#16A34A" />
              <circle cx="26" cy="46" r="16" fill="#22C55E" />
              <circle cx="54" cy="46" r="16" fill="#15803D" />
              {/* Volunteer planting sapling */}
              <circle cx="88" cy="58" r="9" fill="#0284C7" />
              <path d="M76 94 C76 74 100 74 100 94" fill="#0369A1" />
              <path d="M112 94 V72 M112 76 C104 68 102 60 112 58 C122 60 120 68 112 76" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
            </g>
            {/* Scene 2: Helping People & Senior Care (Center) */}
            <g transform="translate(275, 48)">
              <circle cx="45" cy="46" r="10" fill="#15803D" />
              <path d="M31 88 C31 66 59 66 59 88" fill="#166534" />
              <circle cx="85" cy="48" r="10" fill="#0284C7" />
              <path d="M71 88 C71 68 99 68 99 88" fill="#0369A1" />
              {/* Heart & Connection Arch */}
              <path
                d="M52 30 C52 23 65 20 65 28 C65 20 78 23 78 30 C78 39 65 46 65 46 C65 46 52 39 52 30 Z"
                fill="#0284C7"
              />
            </g>
            {/* Scene 3: Community Education & Food Sharing (Right) */}
            <g transform="translate(475, 46)">
              <rect x="20" y="64" width="76" height="26" rx="5" fill="#0284C7" fillOpacity="0.18" stroke="#0284C7" strokeWidth="2" />
              <circle cx="38" cy="44" r="9" fill="#15803D" />
              <path d="M26 64 C26 52 50 52 50 64" fill="#15803D" />
              <circle cx="78" cy="44" r="9" fill="#0284C7" />
              <path d="M66 64 C66 52 90 52 90 64" fill="#0284C7" />
            </g>
          </svg>

          <div className="grid grid-cols-3 gap-2 pt-3 text-xs text-[#2B4C3B]">
            <div className="flex items-center justify-center gap-1.5 font-medium">
              <Leaf className="w-3.5 h-3.5 text-[#15803D]" />
              <span>Tree Planting & Eco Care</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 font-medium">
              <HeartHandshake className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>Helping People & Seniors</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 font-medium">
              <Users className="w-3.5 h-3.5 text-[#15803D]" />
              <span>Verified NGO Chapters</span>
            </div>
          </div>
        </motion.div>

        {/* Loading Progress Bar & Status */}
        <div className="w-full max-w-md space-y-2 pt-1">
          <div className="h-2 w-full rounded-full bg-[#DCECE3] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#15803D] to-[#0284C7]"
              initial={{ width: '15%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#3B5949]">
            <span>{statusStep}</span>
            <span className="font-mono-tabular font-semibold">{progress}%</span>
          </div>
        </div>

        {/* Immediate Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {!isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <span>Sign In / Register</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onEnterHome}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0369A1] bg-[#E0F2FE] hover:bg-[#BAE6FD] rounded-xl transition-colors cursor-pointer"
              >
                Explore Opportunities First
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onEnterHome}
              className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#14532D] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Continue as {userName}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Footer Note */}
      <div className="w-full max-w-5xl flex items-center justify-center gap-2 text-xs text-[#476656]">
        <ShieldCheck className="w-4 h-4 text-[#15803D]" />
        <span>
          Secured with Firebase Authentication & Cloud Firestore · Direct Official NGO Redirection
        </span>
      </div>
    </div>
  );
};
