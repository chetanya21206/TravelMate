import React from 'react';
import { motion } from 'framer-motion';
import type { IllustrationType } from '../types/travel';

export const FloatingWorldBackdrop: React.FC<{ isLowBudget?: boolean }> = ({
  isLowBudget = false,
}) => {
  const rayFill = isLowBudget ? '#EF4444' : '#FACC15';
  const sunFill = isLowBudget ? '#FCA5A5' : '#FDE047';
  const strokeInk = isLowBudget ? '#7F1D1D' : '#0F172A';
  const cloudFill = isLowBudget ? '#FFE4E6' : '#FFFFFF';
  const balloonMain = isLowBudget ? '#DC2626' : '#FB7185';
  const balloonStripe = isLowBudget ? '#FCA5A5' : '#FACC15';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Sun (Alert Beacon in Low Budget Mode) */}
      <div className="absolute -top-6 right-6 sm:right-14 w-24 h-24 sm:w-32 sm:h-32 opacity-85 animate-spin-slow">
        <svg viewBox="0 0 120 120" className="w-full h-full">
          {Array.from({ length: 10 }).map((_, i) => (
            <rect
              key={i}
              x="56"
              y="4"
              width="8"
              height="16"
              rx="4"
              fill={rayFill}
              stroke={strokeInk}
              strokeWidth="2.5"
              transform={`rotate(${i * 36} 60 60)`}
            />
          ))}
          <circle
            cx="60"
            cy="60"
            r="32"
            fill={sunFill}
            stroke={strokeInk}
            strokeWidth="3.5"
          />
        </svg>
      </div>

      {/* Static sun face */}
      <div className="absolute -top-6 right-6 sm:right-14 w-24 h-24 sm:w-32 sm:h-32 flex items-center justify-center opacity-85">
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <circle cx="50" cy="56" r="3" fill={strokeInk} />
          <circle cx="70" cy="56" r="3" fill={strokeInk} />
          {isLowBudget ? (
            <>
              <path d="M44 50 L54 53" stroke={strokeInk} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M76 50 L66 53" stroke={strokeInk} strokeWidth="2.5" strokeLinecap="round" />
              <path
                d="M51 70 Q60 63 69 70"
                fill="none"
                stroke={strokeInk}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <circle cx="44" cy="63" r="3.5" fill="#FB7185" opacity="0.65" />
              <circle cx="76" cy="63" r="3.5" fill="#FB7185" opacity="0.65" />
              <path
                d="M52 66 Q60 73 68 66"
                fill="none"
                stroke={strokeInk}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
      </div>

      {/* Drifting Cloud Left */}
      <div className="absolute top-12 -left-16 w-40 sm:w-52 opacity-50 animate-drift-cloud">
        <svg viewBox="0 0 220 100" className="w-full">
          <path
            d="M40 80 H175 C195 80 205 66 202 52 C199 38 184 32 172 35 C166 16 142 8 122 16 C108 6 82 10 74 28 C58 24 40 34 38 50 C24 52 18 66 26 75 C30 79 35 80 40 80 Z"
            fill={cloudFill}
            stroke={strokeInk}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Floating Hot Air Balloon (outer wide margin only so it never overlaps text) */}
      <div className="hidden 2xl:block absolute top-28 left-4 w-14 opacity-65 animate-float-slow">
        <svg viewBox="0 0 80 110" className="w-full">
          <path
            d="M40 8 C16 8 8 28 12 48 C15 62 28 72 32 78 H48 C52 72 65 62 68 48 C72 28 64 8 40 8 Z"
            fill={balloonMain}
            stroke={strokeInk}
            strokeWidth="3"
          />
          <path
            d="M40 8 C28 14 25 46 35 78 H45 C55 46 52 14 40 8 Z"
            fill={balloonStripe}
            stroke={strokeInk}
            strokeWidth="2.5"
          />
          <line x1="33" y1="78" x2="35" y2="88" stroke={strokeInk} strokeWidth="2" />
          <line x1="47" y1="78" x2="45" y2="88" stroke={strokeInk} strokeWidth="2" />
          <rect
            x="32"
            y="88"
            width="16"
            height="12"
            rx="3"
            fill="#D97706"
            stroke={strokeInk}
            strokeWidth="2.5"
          />
        </svg>
      </div>
    </div>
  );
};

export const TravelMateMascot: React.FC<{
  className?: string;
  isLowBudget?: boolean;
}> = ({ className = 'w-20 h-20', isLowBudget = false }) => {
  const hatTop = isLowBudget ? '#EF4444' : '#FBBF24';
  const hatBrim = isLowBudget ? '#DC2626' : '#F59E0B';
  const globeFill = isLowBudget ? '#FDA4AF' : '#38BDF8';
  const strokeInk = isLowBudget ? '#7F1D1D' : '#0F172A';

  return (
    <motion.div
      className={className}
      animate={{ y: [0, -6, 0], rotate: [-2, 2, -2] }}
      transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm">
        {/* Little Explorer Hat */}
        <path
          d="M28 34 Q60 12 92 34 Z"
          fill={hatTop}
          stroke={strokeInk}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <ellipse
          cx="60"
          cy="35"
          rx="42"
          ry="8"
          fill={hatBrim}
          stroke={strokeInk}
          strokeWidth="3.5"
        />
        {/* Globe Body */}
        <circle
          cx="60"
          cy="68"
          r="34"
          fill={globeFill}
          stroke={strokeInk}
          strokeWidth="4"
        />
        {/* Continents */}
        <path
          d="M36 56 Q46 48 54 58 Q58 68 46 74 Q36 70 36 56 Z"
          fill={isLowBudget ? '#FCA5A5' : '#4ADE80'}
          stroke={strokeInk}
          strokeWidth="2.5"
        />
        <path
          d="M72 48 Q84 52 86 64 Q80 76 70 70 Q66 58 72 48 Z"
          fill={isLowBudget ? '#FCA5A5' : '#4ADE80'}
          stroke={strokeInk}
          strokeWidth="2.5"
        />
        {/* Blinking Cute Eyes */}
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{ duration: 3.8, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
          style={{ transformOrigin: '60px 64px' }}
        >
          <circle cx="49" cy="64" r="4" fill={strokeInk} />
          <circle cx="71" cy="64" r="4" fill={strokeInk} />
          <circle cx="47.5" cy="62.5" r="1.4" fill="#FFFFFF" />
          <circle cx="69.5" cy="62.5" r="1.4" fill="#FFFFFF" />
        </motion.g>
        {isLowBudget ? (
          <>
            {/* Worried eyebrows & mouth + sweat drop */}
            <path d="M43 56 L54 59" stroke={strokeInk} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M77 56 L66 59" stroke={strokeInk} strokeWidth="2.8" strokeLinecap="round" />
            <path
              d="M50 79 Q60 72 70 79"
              fill="none"
              stroke={strokeInk}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M84 44 C88 50 88 56 84 56 C80 56 80 50 84 44 Z"
              fill="#FFFFFF"
              stroke={strokeInk}
              strokeWidth="2"
            />
          </>
        ) : (
          <>
            {/* Cheeks & Smile */}
            <circle cx="42" cy="71" r="4" fill="#FB7185" opacity="0.7" />
            <circle cx="78" cy="71" r="4" fill="#FB7185" opacity="0.7" />
            <path
              d="M52 74 Q60 82 68 74"
              fill="none"
              stroke={strokeInk}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        )}
        {/* Little Waving Hand */}
        <motion.path
          d="M94 68 Q108 58 106 48"
          fill="none"
          stroke={strokeInk}
          strokeWidth="4"
          strokeLinecap="round"
          animate={{ rotate: [0, 14, -6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          style={{ transformOrigin: '94px 68px' }}
        />
        <circle
          cx="106"
          cy="47"
          r="5"
          fill={isLowBudget ? '#FCA5A5' : '#FDE047'}
          stroke={strokeInk}
          strokeWidth="2.5"
        />
      </svg>
    </motion.div>
  );
};

export const HeroFlightScene: React.FC = () => {
  return (
    <div className="relative w-full max-w-lg mx-auto">
      <div className="cartoon-card rounded-[2rem] bg-gradient-to-b from-sky-200 via-sky-100 to-amber-50 p-5 overflow-hidden relative">
        {/* Top Postcard Header */}
        <div className="flex items-center justify-between mb-2 relative z-10">
          <span className="cartoon-pill bg-yellow-300 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide uppercase">
            ✈️ World Explorer Mode
          </span>
          <span className="cartoon-pill bg-white px-3 py-1 rounded-full text-xs font-extrabold text-rose-500">
            PASSPORT READY
          </span>
        </div>

        {/* Animated Cartoon World Scene */}
        <svg viewBox="0 0 420 260" className="w-full h-auto overflow-visible">
          {/* Sky Sparkles */}
          <motion.path
            d="M60 40 L64 50 L74 54 L64 58 L60 68 L56 58 L46 54 L56 50 Z"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="2"
            animate={{ scale: [0.85, 1.15, 0.85], rotate: [0, 20, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{ transformOrigin: '60px 54px' }}
          />
          <motion.path
            d="M350 32 L353 39 L360 42 L353 45 L350 52 L347 45 L340 42 L347 39 Z"
            fill="#FB7185"
            stroke="#0F172A"
            strokeWidth="2"
            animate={{ scale: [1, 0.75, 1] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            style={{ transformOrigin: '350px 42px' }}
          />

          {/* Curved Dashed Flight Path */}
          <path
            d="M52 175 C110 75, 250 45, 365 115"
            fill="none"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeDasharray="9 9"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Rolling Green Hills & Ocean */}
          <path
            d="M0 215 Q95 170 210 205 Q325 240 420 190 L420 260 L0 260 Z"
            fill="#4ADE80"
            stroke="#0F172A"
            strokeWidth="3.5"
          />
          <path
            d="M160 220 Q280 185 420 215 L420 260 L150 260 Z"
            fill="#38BDF8"
            stroke="#0F172A"
            strokeWidth="3.5"
          />

          {/* Cartoon Mountain Left */}
          <path
            d="M35 205 L95 115 L155 205 Z"
            fill="#A78BFA"
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M75 145 L95 115 L115 145 L103 138 L95 147 L86 138 Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Cute Suitcase on Island */}
          <g transform="translate(275, 165)">
            <rect
              x="8"
              y="0"
              width="20"
              height="10"
              rx="4"
              fill="none"
              stroke="#0F172A"
              strokeWidth="3"
            />
            <rect
              x="0"
              y="8"
              width="36"
              height="28"
              rx="6"
              fill="#FB923C"
              stroke="#0F172A"
              strokeWidth="3"
            />
            <rect x="8" y="8" width="5" height="28" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
            <rect x="23" y="8" width="5" height="28" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
          </g>

          {/* Palm Tree */}
          <g transform="translate(345, 125)">
            <path
              d="M10 68 Q18 35 12 12"
              fill="none"
              stroke="#92400E"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <motion.g
              animate={{ rotate: [-3, 3, -3] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '12px 12px' }}
            >
              <path
                d="M12 12 Q-12 4 -18 22 Q-2 18 12 12 Z"
                fill="#22C55E"
                stroke="#0F172A"
                strokeWidth="2.5"
              />
              <path
                d="M12 12 Q34 2 42 20 Q24 18 12 12 Z"
                fill="#22C55E"
                stroke="#0F172A"
                strokeWidth="2.5"
              />
              <path
                d="M12 12 Q10 -14 28 -8 Q22 6 12 12 Z"
                fill="#4ADE80"
                stroke="#0F172A"
                strokeWidth="2.5"
              />
            </motion.g>
          </g>

          {/* Animated Cartoon Airplane */}
          <motion.g
            animate={{
              x: [0, 14, 0, -10, 0],
              y: [0, -10, -4, 6, 0],
              rotate: [-8, -2, -10, -4, -8],
            }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '215px 88px' }}
          >
            <g transform="translate(175, 58)">
              {/* Plane Body */}
              <path
                d="M10 28 C25 18 65 18 78 26 C84 30 82 36 74 37 L20 37 L6 22 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Red stripe */}
              <path d="M22 30 H72" stroke="#FB7185" strokeWidth="4" strokeLinecap="round" />
              {/* Tail fin */}
              <path
                d="M12 24 L2 10 L16 10 L22 24 Z"
                fill="#FACC15"
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Wing */}
              <path
                d="M36 28 L52 46 L62 46 L50 28 Z"
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Windows */}
              <circle cx="46" cy="26" r="3" fill="#0F172A" />
              <circle cx="56" cy="26" r="3" fill="#0F172A" />
              <circle cx="66" cy="26" r="3" fill="#0F172A" />
            </g>
          </motion.g>

          {/* Pin Markers */}
          <motion.g
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <circle cx="52" cy="175" r="8" fill="#FB7185" stroke="#0F172A" strokeWidth="3" />
            <circle cx="52" cy="175" r="3" fill="#FFFFFF" />
          </motion.g>
          <motion.g
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.7 }}
          >
            <circle cx="365" cy="115" r="8" fill="#FACC15" stroke="#0F172A" strokeWidth="3" />
            <circle cx="365" cy="115" r="3" fill="#FFFFFF" />
          </motion.g>
        </svg>

        {/* Bottom Caption Pill */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 bg-white border-2 border-slate-900 rounded-2xl px-3.5 py-2 text-xs font-bold">
          <span>🌍 21+ Global Cities</span>
          <span>🎟️ Real Ticket Prices</span>
          <span>🗓️ Day Planner</span>
        </div>
      </div>
    </div>
  );
};

export const DestinationIllustration: React.FC<{
  type: IllustrationType;
}> = ({ type }) => {
  switch (type) {
    case 'kyoto':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#FFE4E6" />
          {/* Soft Mt Fuji */}
          <path d="M135 125 L195 45 L255 125 Z" fill="#93C5FD" stroke="#0F172A" strokeWidth="3" />
          <path d="M175 72 L195 45 L215 72 L203 65 L195 74 L186 65 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          {/* Pink Sun */}
          <circle cx="205" cy="36" r="16" fill="#FB7185" stroke="#0F172A" strokeWidth="3" />
          {/* Ground */}
          <rect x="0" y="120" width="260" height="30" fill="#86EFAC" stroke="#0F172A" strokeWidth="3" />
          {/* Torii Gate */}
          <g transform="translate(55, 42)">
            <rect x="16" y="18" width="10" height="62" fill="#EF4444" stroke="#0F172A" strokeWidth="3" />
            <rect x="74" y="18" width="10" height="62" fill="#EF4444" stroke="#0F172A" strokeWidth="3" />
            <path d="M2 14 Q50 24 98 14 L94 24 Q50 31 6 24 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="3" />
            <rect x="10" y="34" width="80" height="8" rx="3" fill="#EF4444" stroke="#0F172A" strokeWidth="2.5" />
          </g>
          {/* Floating Sakura Petals */}
          <motion.circle
            cx="42"
            cy="35"
            r="4.5"
            fill="#F472B6"
            stroke="#0F172A"
            strokeWidth="1.5"
            animate={{ y: [0, 45, 0], x: [0, 12, 0] }}
            transition={{ duration: 4.5, repeat: Infinity }}
          />
          <motion.circle
            cx="155"
            cy="28"
            r="4"
            fill="#F472B6"
            stroke="#0F172A"
            strokeWidth="1.5"
            animate={{ y: [0, 55, 0], x: [0, -10, 0] }}
            transition={{ duration: 5.5, repeat: Infinity }}
          />
        </svg>
      );

    case 'bali':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#D1FAE5" />
          <circle cx="52" cy="36" r="18" fill="#FACC15" stroke="#0F172A" strokeWidth="3" />
          {/* Volcano */}
          <path d="M120 125 L178 48 L235 125 Z" fill="#34D399" stroke="#0F172A" strokeWidth="3" />
          {/* Rice Terrace Hills */}
          <path d="M0 105 Q70 85 140 112 Q205 130 260 105 L260 150 L0 150 Z" fill="#4ADE80" stroke="#0F172A" strokeWidth="3" />
          <path d="M0 124 Q80 108 160 128 Q210 138 260 124" fill="none" stroke="#0F172A" strokeWidth="2.5" />
          {/* Bali Split Temple Gate */}
          <g transform="translate(88, 52)">
            <path d="M12 68 L18 12 L32 22 L32 68 Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="3" />
            <path d="M68 68 L62 12 L48 22 L48 68 Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="3" />
          </g>
          {/* Animated Palm Leaves */}
          <motion.g
            animate={{ rotate: [-4, 4, -4] }}
            transition={{ duration: 3.8, repeat: Infinity }}
            style={{ transformOrigin: '220px 110px' }}
          >
            <path d="M220 115 Q225 80 218 55" stroke="#78350F" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M218 55 Q195 45 188 64 Q205 60 218 55 Z" fill="#16A34A" stroke="#0F172A" strokeWidth="2.5" />
            <path d="M218 55 Q242 45 248 65 Q232 60 218 55 Z" fill="#16A34A" stroke="#0F172A" strokeWidth="2.5" />
          </motion.g>
        </svg>
      );

    case 'santorini':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#E0F2FE" />
          {/* Sea */}
          <rect x="0" y="102" width="260" height="48" fill="#0EA5E9" stroke="#0F172A" strokeWidth="3" />
          {/* Sun */}
          <circle cx="48" cy="36" r="17" fill="#FDE047" stroke="#0F172A" strokeWidth="3" />
          {/* White Houses & Blue Domes */}
          <rect x="78" y="64" width="46" height="44" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
          <path d="M78 64 C78 40 124 40 124 64 Z" fill="#2563EB" stroke="#0F172A" strokeWidth="3" />
          <rect x="130" y="52" width="54" height="56" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
          <path d="M134 52 C134 26 180 26 180 52 Z" fill="#3B82F6" stroke="#0F172A" strokeWidth="3" />
          <rect x="148" y="76" width="16" height="32" rx="8" fill="#38BDF8" stroke="#0F172A" strokeWidth="2.5" />
          {/* Bobbing Sailboat */}
          <motion.g
            animate={{ y: [0, -4, 0], rotate: [-2, 2, -2] }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{ transformOrigin: '215px 115px' }}
          >
            <path d="M196 116 H236 L228 128 H204 Z" fill="#FB7185" stroke="#0F172A" strokeWidth="2.5" />
            <path d="M216 116 L216 88 L233 112 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          </motion.g>
        </svg>
      );

    case 'zermatt':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#E0E7FF" />
          {/* Matterhorn Peak */}
          <path d="M90 122 L152 24 L218 122 Z" fill="#94A3B8" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M126 66 L152 24 L179 66 L163 58 L152 70 L140 58 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          {/* Snowy Slope */}
          <path d="M0 112 Q125 96 260 116 L260 150 L0 150 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
          {/* Cozy Chalet */}
          <g transform="translate(42, 76)">
            <rect x="8" y="18" width="44" height="28" fill="#D97706" stroke="#0F172A" strokeWidth="3" />
            <path d="M0 20 L30 0 L60 20 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="3" />
            <rect x="24" y="28" width="12" height="18" fill="#FDE047" stroke="#0F172A" strokeWidth="2.5" />
          </g>
          {/* Red Swiss Train */}
          <motion.g
            animate={{ x: [-8, 12, -8] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <rect x="148" y="106" width="66" height="22" rx="6" fill="#EF4444" stroke="#0F172A" strokeWidth="3" />
            <rect x="156" y="111" width="12" height="8" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
            <rect x="174" y="111" width="12" height="8" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
            <rect x="192" y="111" width="12" height="8" rx="2" fill="#BAE6FD" stroke="#0F172A" strokeWidth="2" />
          </motion.g>
        </svg>
      );

    case 'marrakech':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#FEF3C7" />
          {/* Desert Sun */}
          <circle cx="195" cy="40" r="20" fill="#FB923C" stroke="#0F172A" strokeWidth="3" />
          {/* Golden Dunes */}
          <path d="M0 108 Q80 80 165 112 Q215 128 260 104 L260 150 L0 150 Z" fill="#FBBF24" stroke="#0F172A" strokeWidth="3" />
          {/* Terracotta Arch */}
          <g transform="translate(46, 44)">
            <rect x="0" y="0" width="76" height="72" rx="6" fill="#F97316" stroke="#0F172A" strokeWidth="3" />
            <path d="M18 72 V34 C18 16 58 16 58 34 V72 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="3" />
            {/* Hanging Lantern */}
            <motion.g
              animate={{ rotate: [-6, 6, -6] }}
              transition={{ duration: 3.2, repeat: Infinity }}
              style={{ transformOrigin: '38px 20px' }}
            >
              <line x1="38" y1="20" x2="38" y2="34" stroke="#FACC15" strokeWidth="2" />
              <polygon points="38,32 45,42 38,52 31,42" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            </motion.g>
          </g>
          {/* Cute Cactus */}
          <path d="M214 114 V82 M204 94 H214 M214 98 H224" stroke="#15803D" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case 'reykjavik':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#0F172A" />
          {/* Dancing Aurora Ribbons */}
          <motion.path
            d="M15 44 Q75 18 135 46 Q195 70 245 28"
            fill="none"
            stroke="#34D399"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.85"
            animate={{ d: [
              'M15 44 Q75 18 135 46 Q195 70 245 28',
              'M15 32 Q75 62 135 34 Q195 16 245 48',
              'M15 44 Q75 18 135 46 Q195 70 245 28',
            ] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M35 64 Q105 34 175 64 Q220 82 250 52"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.7"
            animate={{ opacity: [0.4, 0.9, 0.4] }}
            transition={{ duration: 3.5, repeat: Infinity }}
          />
          {/* Snowy Mountain & Hot Lagoon */}
          <path d="M0 116 L60 72 L120 116 Z" fill="#64748B" stroke="#0F172A" strokeWidth="3" />
          <rect x="0" y="114" width="260" height="36" fill="#38BDF8" stroke="#0F172A" strokeWidth="3" />
          {/* Rising Steam */}
          <motion.path
            d="M165 112 Q160 98 168 88"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />
          <motion.path
            d="M185 112 Q192 98 184 86"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            animate={{ y: [0, -10, 0], opacity: [0.3, 0.95, 0.3] }}
            transition={{ duration: 3, repeat: Infinity, delay: 0.6 }}
          />
          {/* Tiny Cozy Red Cabin */}
          <rect x="44" y="92" width="32" height="22" fill="#EF4444" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M38 94 L60 78 L82 94 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="2.5" />
        </svg>
      );

    case 'cusco':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#ECFCCB" />
          {/* Rainbow Arc */}
          <path d="M40 115 A85 85 0 0 1 220 115" fill="none" stroke="#FB7185" strokeWidth="6" />
          <path d="M48 115 A77 77 0 0 1 212 115" fill="none" stroke="#FACC15" strokeWidth="6" />
          <path d="M56 115 A69 69 0 0 1 204 115" fill="none" stroke="#38BDF8" strokeWidth="6" />
          {/* Peaks */}
          <path d="M10 130 L85 52 L155 130 Z" fill="#4ADE80" stroke="#0F172A" strokeWidth="3" />
          <path d="M105 130 L175 45 L250 130 Z" fill="#22C55E" stroke="#0F172A" strokeWidth="3" />
          {/* Cute Cartoon Alpaca */}
          <motion.g
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2.2, repeat: Infinity }}
            transform="translate(155, 76)"
          >
            <rect x="12" y="28" width="6" height="18" rx="3" fill="#FFFBEB" stroke="#0F172A" strokeWidth="2.5" />
            <rect x="28" y="28" width="6" height="18" rx="3" fill="#FFFBEB" stroke="#0F172A" strokeWidth="2.5" />
            <rect x="8" y="16" width="30" height="18" rx="9" fill="#FFFBEB" stroke="#0F172A" strokeWidth="2.5" />
            <rect x="26" y="0" width="12" height="22" rx="6" fill="#FFFBEB" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="34" cy="7" r="1.8" fill="#0F172A" />
          </motion.g>
        </svg>
      );

    case 'amalfi':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full">
          <rect width="260" height="150" fill="#FEF9C3" />
          {/* Blue Sea */}
          <rect x="0" y="108" width="260" height="42" fill="#06B6D4" stroke="#0F172A" strokeWidth="3" />
          {/* Pastel Cliff Houses */}
          <path d="M0 112 L0 48 Q65 40 120 112 Z" fill="#FDBA74" stroke="#0F172A" strokeWidth="3" />
          <rect x="18" y="64" width="28" height="26" fill="#FDA4AF" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="52" y="76" width="30" height="26" fill="#FDE047" stroke="#0F172A" strokeWidth="2.5" />
          {/* Giant Cartoon Lemons */}
          <motion.g
            animate={{ rotate: [-5, 5, -5] }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{ transformOrigin: '198px 54px' }}
          >
            <ellipse cx="198" cy="54" rx="18" ry="14" fill="#FACC15" stroke="#0F172A" strokeWidth="3" />
            <path d="M198 40 Q210 26 220 36 Q208 44 198 40 Z" fill="#22C55E" stroke="#0F172A" strokeWidth="2.5" />
          </motion.g>
          {/* Cute Red Vespa / Boat */}
          <motion.g
            animate={{ x: [0, 12, 0] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
            transform="translate(148, 108)"
          >
            <path d="M0 8 H42 L34 20 H8 Z" fill="#FB7185" stroke="#0F172A" strokeWidth="2.5" />
          </motion.g>
        </svg>
      );
  }
};
