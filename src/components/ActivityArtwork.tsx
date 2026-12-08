/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ActivityCategory } from '../types/volunteer';

interface ActivityArtworkProps {
  category: ActivityCategory;
  imageUrl?: string;
  alt: string;
  className?: string;
}

export const HeroBotanicalIllustration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`relative overflow-hidden bg-[#133A25] ${className}`}>
    <svg
      viewBox="0 0 800 500"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover"
      role="img"
      aria-label="Community volunteers planting trees in a sunlit botanical park"
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B4D32" />
          <stop offset="55%" stopColor="#266340" />
          <stop offset="100%" stopColor="#123522" />
        </linearGradient>
        <linearGradient id="sunGlow" x1="580" y1="70" x2="580" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hillBack" x1="0" y1="240" x2="800" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E5235" />
          <stop offset="100%" stopColor="#133823" />
        </linearGradient>
        <linearGradient id="hillFront" x1="0" y1="310" x2="800" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#154229" />
          <stop offset="100%" stopColor="#0C2918" />
        </linearGradient>
      </defs>

      {/* Sky & Golden Sun */}
      <rect width="800" height="500" fill="url(#skyGrad)" />
      <circle cx="610" cy="145" r="145" fill="url(#sunGlow)" />
      <circle cx="610" cy="145" r="52" fill="#FEF3C7" fillOpacity="0.88" />

      {/* Distant Rolling Hills */}
      <path d="M0 320 Q220 230 460 295 T800 265 L800 500 L0 500 Z" fill="url(#hillBack)" />
      <path d="M0 365 Q280 295 540 355 T800 330 L800 500 L0 500 Z" fill="url(#hillFront)" />

      {/* Winding Park Trail */}
      <path
        d="M360 500 C375 430 445 395 490 355 C520 330 505 310 535 290 L575 292 C548 315 565 340 535 370 C495 410 445 445 435 500 Z"
        fill="#D6C7B2"
        fillOpacity="0.32"
      />

      {/* Mature Native Trees Left */}
      <g transform="translate(85, 115)">
        <rect x="44" y="140" width="14" height="95" rx="4" fill="#5C4033" />
        <circle cx="51" cy="105" r="58" fill="#2D7A4D" />
        <circle cx="25" cy="125" r="42" fill="#23633E" />
        <circle cx="78" cy="122" r="44" fill="#348C58" />
        <circle cx="51" cy="70" r="40" fill="#43A069" />
      </g>

      <g transform="translate(210, 155)">
        <rect x="34" y="110" width="11" height="75" rx="3" fill="#5C4033" />
        <circle cx="40" cy="85" r="44" fill="#348C58" />
        <circle cx="20" cy="100" r="32" fill="#286E45" />
        <circle cx="62" cy="96" r="34" fill="#46A76E" />
      </g>

      {/* Mature Trees Right */}
      <g transform="translate(655, 140)">
        <rect x="38" y="130" width="12" height="85" rx="4" fill="#5C4033" />
        <circle cx="44" cy="95" r="50" fill="#2D7A4D" />
        <circle cx="68" cy="110" r="38" fill="#3E9B64" />
        <circle cx="22" cy="112" r="36" fill="#1E5635" />
      </g>

      {/* Newly Planted Young Sapling in Center Foreground */}
      <g transform="translate(385, 255)">
        <ellipse cx="35" cy="168" rx="44" ry="12" fill="#091E12" />
        <rect x="32" y="88" width="6" height="80" rx="3" fill="#8B5A2B" />
        <path d="M35 118 Q12 98 8 76 Q28 82 35 106 Z" fill="#6EE7B7" />
        <path d="M35 102 Q58 82 64 60 Q42 68 35 92 Z" fill="#34D399" />
        <path d="M35 86 Q20 62 35 38 Q50 62 35 86 Z" fill="#A7F3D0" />
      </g>

      {/* Volunteer Silhouettes / Stylistic Figures Collaborating */}
      <g transform="translate(295, 295)">
        {/* Volunteer 1 kneeling by sapling */}
        <circle cx="38" cy="24" r="14" fill="#FDE68A" />
        <path d="M18 46 C18 38 58 38 58 46 L66 98 L12 98 Z" fill="#E2E8F0" />
        <path d="M22 98 L56 98 L62 135 L18 135 Z" fill="#1E293B" />
      </g>

      <g transform="translate(465, 275)">
        {/* Volunteer 2 holding watering can / spade */}
        <circle cx="34" cy="22" r="14" fill="#FCD34D" />
        <path d="M14 44 C14 36 54 36 54 44 L60 105 L10 105 Z" fill="#34D399" />
        <path d="M16 105 L52 105 L56 155 L14 155 Z" fill="#0F172A" />
      </g>

      {/* Subtle Foreground Foliage */}
      <path d="M0 455 Q120 430 240 465 T520 460 T800 445 L800 500 L0 500 Z" fill="#091E12" />
    </svg>
    <div className="absolute inset-0 bg-gradient-to-t from-[#0C2918]/75 via-transparent to-transparent pointer-events-none" />
  </div>
);

export const ActivityArtwork: React.FC<ActivityArtworkProps> = ({
  category,
  imageUrl,
  alt,
  className = 'w-full h-48',
}) => {
  const [imgError, setImgError] = useState(false);

  const isCustomHttpUrl =
    imageUrl &&
    !imageUrl.startsWith('preset:') &&
    (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:image/'));

  if (isCustomHttpUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#E9E4D8] ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const getCategoryTheme = (cat: ActivityCategory) => {
    switch (cat) {
      case 'Tree Planting & Environment':
        return {
          bgFrom: '#0F4C2A',
          bgTo: '#06371E',
          sceneLabel: 'Volunteers Planting Native Saplings',
          renderGraphic: () => (
            <g>
              <circle cx="330" cy="58" r="34" fill="#FDE68A" fillOpacity="0.88" />
              <path d="M0 175 Q140 130 270 165 T400 148 L400 240 L0 240 Z" fill="#065F46" />
              <path d="M0 198 Q180 165 400 192 L400 240 L0 240 Z" fill="#043F2E" />
              {/* Mature Canopy Tree */}
              <g transform="translate(62, 46)">
                <rect x="28" y="74" width="10" height="62" rx="3" fill="#78350F" />
                <circle cx="33" cy="50" r="34" fill="#22C55E" />
                <circle cx="14" cy="66" r="24" fill="#16A34A" />
                <circle cx="52" cy="64" r="26" fill="#4ADE80" />
              </g>
              {/* Two Volunteers Planting a Young Sapling */}
              <g transform="translate(178, 86)">
                {/* Volunteer 1 kneeling */}
                <circle cx="24" cy="36" r="12" fill="#FDE68A" />
                <path d="M8 94 C8 62 40 62 40 94 Z" fill="#38BDF8" />
                {/* Sapling in soil mound */}
                <ellipse cx="64" cy="96" rx="26" ry="9" fill="#5C2D0C" />
                <path d="M64 94 V50" stroke="#86EFAC" strokeWidth="4" strokeLinecap="round" />
                <path d="M64 68 C48 62 46 48 60 46 C64 56 64 68 64 68 Z" fill="#4ADE80" />
                <path d="M64 60 C80 54 82 40 68 38 C64 48 64 60 64 60 Z" fill="#22C55E" />
                {/* Volunteer 2 watering */}
                <circle cx="104" cy="30" r="12" fill="#FED7AA" />
                <path d="M88 94 C88 56 120 56 120 94 Z" fill="#34D399" />
              </g>
            </g>
          ),
        };
      case 'Neighborhood Cleaning':
        return {
          bgFrom: '#0369A1',
          bgTo: '#0F766E',
          sceneLabel: 'Public Space & Lake Clean-Up Drive',
          renderGraphic: () => (
            <g>
              <circle cx="72" cy="54" r="28" fill="#BAE6FD" fillOpacity="0.7" />
              <path d="M0 168 Q180 138 400 165 L400 240 L0 240 Z" fill="#115E59" />
              <path d="M0 198 Q200 176 400 202 L400 240 L0 240 Z" fill="#0284C7" fillOpacity="0.45" />
              {/* Recycling & Eco Bins */}
              <rect x="74" y="114" width="34" height="52" rx="5" fill="#22C55E" stroke="#DCFCE7" strokeWidth="2" />
              <rect x="116" y="114" width="34" height="52" rx="5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
              {/* Volunteers with eco bags & litter pickers */}
              <circle cx="215" cy="92" r="13" fill="#FDE68A" />
              <path d="M196 168 C196 124 234 124 234 168 Z" fill="#CCFBF1" />
              <circle cx="285" cy="96" r="13" fill="#FED7AA" />
              <path d="M266 168 C266 128 304 128 304 168 Z" fill="#7DD3FC" />
              <circle cx="250" cy="148" r="18" fill="#14B8A6" stroke="#99F6E4" strokeWidth="2" />
            </g>
          ),
        };
      case 'Elderly Care':
        return {
          bgFrom: '#1E3A8A',
          bgTo: '#155E75',
          sceneLabel: 'Volunteers Assisting Senior Citizens',
          renderGraphic: () => (
            <g>
              <circle cx="320" cy="64" r="36" fill="#FDE68A" fillOpacity="0.65" />
              <path d="M0 182 Q200 154 400 184 L400 240 L0 240 Z" fill="#0F3A4D" />
              {/* Garden Bench & Senior Companionship Scene */}
              <rect x="110" y="142" width="180" height="10" rx="4" fill="#D97706" />
              <rect x="125" y="152" width="8" height="28" fill="#92400E" />
              <rect x="267" y="152" width="8" height="28" fill="#92400E" />
              {/* Senior Citizen */}
              <circle cx="168" cy="86" r="15" fill="#E2E8F0" />
              <path d="M144 148 C144 112 192 112 192 148 Z" fill="#FCD34D" />
              {/* Young Volunteer reading / assisting */}
              <circle cx="228" cy="84" r="14" fill="#FDE68A" />
              <path d="M206 148 C206 112 250 112 250 148 Z" fill="#34D399" />
              {/* Heart emblem above */}
              <path
                d="M198 58 C198 48 184 42 178 50 C172 42 158 48 158 58 C158 72 178 82 178 82 C178 82 198 72 198 58 Z"
                fill="#7DD3FC"
                transform="translate(20, -10)"
              />
            </g>
          ),
        };
      case 'Food Distribution':
        return {
          bgFrom: '#14532D',
          bgTo: '#0F766E',
          sceneLabel: 'Community Food & Meal Distribution',
          renderGraphic: () => (
            <g>
              <circle cx="70" cy="58" r="30" fill="#A7F3D0" fillOpacity="0.4" />
              <path d="M0 185 Q200 162 400 185 L400 240 L0 240 Z" fill="#064E3B" />
              {/* Community Distribution Table & Meal Boxes */}
              <rect x="85" y="136" width="230" height="12" rx="4" fill="#FDE68A" />
              <rect x="102" y="148" width="10" height="40" fill="#B45309" />
              <rect x="288" y="148" width="10" height="40" fill="#B45309" />
              {/* Warm Meal Packages on Table */}
              <rect x="125" y="114" width="32" height="22" rx="4" fill="#34D399" stroke="#ECFDF5" strokeWidth="2" />
              <rect x="165" y="110" width="36" height="26" rx="4" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
              <rect x="209" y="114" width="32" height="22" rx="4" fill="#4ADE80" stroke="#ECFDF5" strokeWidth="2" />
              {/* Volunteers behind table */}
              <circle cx="152" cy="76" r="14" fill="#FDE68A" />
              <path d="M130 114 C130 92 174 92 174 114 Z" fill="#22C55E" />
              <circle cx="238" cy="76" r="14" fill="#FED7AA" />
              <path d="M216 114 C216 92 260 92 260 114 Z" fill="#0284C7" />
            </g>
          ),
        };
      case 'Educational Support':
        return {
          bgFrom: '#0369A1',
          bgTo: '#1E3A8A',
          sceneLabel: 'Volunteers Teaching Children',
          renderGraphic: () => (
            <g>
              {/* Classroom Chalkboard */}
              <rect x="115" y="42" width="170" height="86" rx="8" fill="#064E3B" stroke="#BAE6FD" strokeWidth="4" />
              <path d="M138 68 H210 M138 86 H245 M138 104 H190" stroke="#A7F3D0" strokeWidth="3.5" strokeLinecap="round" />
              {/* Volunteer Mentor & Students */}
              <circle cx="92" cy="96" r="14" fill="#FDE68A" />
              <path d="M70 176 C70 132 114 132 114 176 Z" fill="#34D399" />
              <circle cx="185" cy="146" r="11" fill="#BAE6FD" />
              <path d="M168 188 C168 164 202 164 202 188 Z" fill="#7DD3FC" />
              <circle cx="235" cy="146" r="11" fill="#DCFCE7" />
              <path d="M218 188 C218 164 252 164 252 188 Z" fill="#86EFAC" />
              <circle cx="285" cy="146" r="11" fill="#FEF08A" />
              <path d="M268 188 C268 164 302 164 302 188 Z" fill="#38BDF8" />
              <path d="M0 186 Q200 166 400 186 L400 240 L0 240 Z" fill="#0C4A6E" />
            </g>
          ),
        };
      case 'Blood Donation':
        return {
          bgFrom: '#881337',
          bgTo: '#0F4C5C',
          sceneLabel: 'Voluntary Blood Donation Camp',
          renderGraphic: () => (
            <g>
              <circle cx="200" cy="108" r="62" fill="#FDA4AF" fillOpacity="0.18" />
              {/* Medical Cross Emblem & Blood Drop */}
              <rect x="142" y="54" width="116" height="96" rx="12" fill="#FFFFFF" fillOpacity="0.92" />
              <path
                d="M200 68 C200 68 176 98 176 116 C176 130 187 140 200 140 C213 140 224 130 224 116 C224 98 200 68 200 68 Z"
                fill="#E11D48"
              />
              <path d="M192 116 H208 M200 108 V124" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              {/* Volunteer Coordinator & Donor Figures */}
              <circle cx="96" cy="108" r="13" fill="#FDE68A" />
              <path d="M76 172 C76 136 116 136 116 172 Z" fill="#38BDF8" />
              <circle cx="304" cy="108" r="13" fill="#A7F3D0" />
              <path d="M284 172 C284 136 324 136 324 172 Z" fill="#22C55E" />
              <path d="M0 184 Q200 162 400 184 L400 240 L0 240 Z" fill="#4C0519" fillOpacity="0.55" />
            </g>
          ),
        };
      case 'Animal Welfare':
        return {
          bgFrom: '#166534',
          bgTo: '#0369A1',
          sceneLabel: 'Animal Rescue & Sanctuary Care',
          renderGraphic: () => (
            <g>
              <circle cx="320" cy="60" r="30" fill="#BAE6FD" fillOpacity="0.6" />
              <path d="M0 180 Q200 150 400 180 L400 240 L0 240 Z" fill="#14532D" />
              {/* Volunteer caring for rescued dog */}
              <circle cx="145" cy="88" r="14" fill="#FDE68A" />
              <path d="M122 172 C122 124 168 124 168 172 Z" fill="#38BDF8" />
              {/* Rescued Dog Silhouette & Paw */}
              <ellipse cx="235" cy="144" rx="28" ry="18" fill="#FCD34D" />
              <circle cx="262" cy="122" r="14" fill="#FDE68A" />
              <path d="M256 110 L264 98 L270 112 Z" fill="#D97706" />
              <rect x="214" y="156" width="7" height="22" rx="3" fill="#FCD34D" />
              <rect x="248" y="156" width="7" height="22" rx="3" fill="#FCD34D" />
              {/* Paw Print */}
              <circle cx="318" cy="120" r="10" fill="#BBF7D0" fillOpacity="0.8" />
              <circle cx="306" cy="104" r="4.5" fill="#BBF7D0" />
              <circle cx="318" cy="100" r="4.5" fill="#BBF7D0" />
              <circle cx="330" cy="104" r="4.5" fill="#BBF7D0" />
            </g>
          ),
        };
      case 'Disaster Relief':
        return {
          bgFrom: '#0C4A6E',
          bgTo: '#14532D',
          sceneLabel: 'Emergency & Disaster Relief Support',
          renderGraphic: () => (
            <g>
              <path d="M0 182 Q200 154 400 182 L400 240 L0 240 Z" fill="#082F49" />
              {/* Relief Tent & Supply Kits */}
              <path d="M110 168 L175 82 L240 168 Z" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="3" />
              <rect x="255" y="124" width="48" height="42" rx="6" fill="#22C55E" stroke="#BBF7D0" strokeWidth="2" />
              <path d="M271 145 H287 M279 137 V153" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          ),
        };
      case 'NGO Volunteering':
        return {
          bgFrom: '#15803D',
          bgTo: '#0284C7',
          sceneLabel: 'Verified NGO Partner Initiative',
          renderGraphic: () => (
            <g>
              <circle cx="200" cy="104" r="54" fill="#FFFFFF" fillOpacity="0.14" />
              <circle cx="155" cy="94" r="14" fill="#DCFCE7" />
              <path d="M133 158 C133 124 177 124 177 158 Z" fill="#86EFAC" />
              <circle cx="200" cy="86" r="16" fill="#FFFFFF" />
              <path d="M174 158 C174 118 226 118 226 158 Z" fill="#BAE6FD" />
              <circle cx="245" cy="94" r="14" fill="#E0F2FE" />
              <path d="M223 158 C223 124 267 124 267 158 Z" fill="#7DD3FC" />
              <path d="M0 185 Q200 160 400 185 L400 240 L0 240 Z" fill="#064E3B" fillOpacity="0.6" />
            </g>
          ),
        };
      default:
        return {
          bgFrom: '#14532D',
          bgTo: '#0369A1',
          sceneLabel: 'Community Development & Welfare',
          renderGraphic: () => (
            <g>
              <circle cx="165" cy="92" r="18" fill="#BBF7D0" />
              <circle cx="235" cy="92" r="18" fill="#BAE6FD" />
              <path d="M135 162 C135 128 195 128 195 162" fill="#86EFAC" />
              <path d="M205 162 C205 128 265 128 265 162" fill="#7DD3FC" />
              <path d="M0 188 Q200 162 400 188 L400 240 L0 240 Z" fill="#052E16" fillOpacity="0.55" />
            </g>
          ),
        };
    }
  };

  const theme = getCategoryTheme(category);
  const gradId = `grad_${category.replace(/[^a-zA-Z]/g, '')}`;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 400 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        role="img"
        aria-label={alt || `${category} – ${theme.sceneLabel}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="400" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={theme.bgFrom} />
            <stop offset="100%" stopColor={theme.bgTo} />
          </linearGradient>
        </defs>
        <rect width="400" height="240" fill={`url(#${gradId})`} />
        {theme.renderGraphic()}
      </svg>
      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-white/95 bg-black/35 backdrop-blur-xs rounded-lg px-2.5 py-1">
        <span className="truncate">{theme.sceneLabel}</span>
        <span className="text-[#BAE6FD] shrink-0 ml-2">{category}</span>
      </div>
    </div>
  );
};

