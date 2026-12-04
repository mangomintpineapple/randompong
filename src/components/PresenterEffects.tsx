import React, { useId } from 'react';
import { motion } from 'motion/react';

interface FlowerIconProps {
  petalColor: string;
  centerColor?: string;
  size?: number;
}

const FlowerSvg: React.FC<FlowerIconProps> = ({
  petalColor,
  centerColor = '#FBBF24',
  size = 18,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    {/* 5 petals */}
    <circle cx="12" cy="5.5" r="3.6" fill={petalColor} stroke="#FFFFFF" strokeWidth="1" />
    <circle cx="18.2" cy="10" r="3.6" fill={petalColor} stroke="#FFFFFF" strokeWidth="1" />
    <circle cx="15.8" cy="17.2" r="3.6" fill={petalColor} stroke="#FFFFFF" strokeWidth="1" />
    <circle cx="8.2" cy="17.2" r="3.6" fill={petalColor} stroke="#FFFFFF" strokeWidth="1" />
    <circle cx="5.8" cy="10" r="3.6" fill={petalColor} stroke="#FFFFFF" strokeWidth="1" />
    {/* Center */}
    <circle cx="12" cy="12" r="3.2" fill={centerColor} stroke="#FFFFFF" strokeWidth="0.9" />
  </svg>
);

interface PresenterEffectsProps {
  sessionId: number;
  accentColor: string;
  large?: boolean;
}

export const PresenterEffects: React.FC<PresenterEffectsProps> = ({
  sessionId,
  accentColor,
  large = false,
}) => {
  const uniqueId = useId();
  const patternId = `droplets-${uniqueId}`;
  const flowerSize = large ? 24 : 18;
  const smallFlowerSize = large ? 19 : 14;

  return (
    <>
      {/* Inner clipped layer: water droplet pattern + shimmering light sweep */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl overflow-hidden"
      >
        {/* Soft water-droplet / bubble pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-70"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id={patternId}
              width="32"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="7" cy="8" r="3.2" fill="rgba(255,255,255,0.52)" />
              <circle cx="6" cy="7" r="1" fill="rgba(255,255,255,0.9)" />
              <circle cx="22" cy="6" r="2" fill="rgba(255,255,255,0.45)" />
              <circle cx="16" cy="19" r="3.8" fill="rgba(255,255,255,0.46)" />
              <circle cx="14.8" cy="17.8" r="1.2" fill="rgba(255,255,255,0.88)" />
              <circle cx="28" cy="21" r="2.2" fill="rgba(255,255,255,0.42)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>

        {/* Sweeping bright shimmer light ("뾰로롱~") */}
        <motion.div
          key={`shimmer-${sessionId}`}
          initial={{ x: '-120%', opacity: 0.9 }}
          animate={{ x: '240%', opacity: 0 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />
      </div>

      {/* Blooming flowers peeking around the card edges */}
      <motion.div
        key={`fl-tl-${sessionId}`}
        initial={{ scale: 0, rotate: -40, opacity: 0 }}
        animate={{ scale: 1, rotate: -10, opacity: 1 }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 15,
          delay: 0.04,
        }}
        className="pointer-events-none absolute -top-2.5 -left-2.5 z-10 drop-shadow-xs"
      >
        <FlowerSvg petalColor="#F9A8D4" size={flowerSize} />
      </motion.div>

      <motion.div
        key={`fl-tr-${sessionId}`}
        initial={{ scale: 0, rotate: 35, opacity: 0 }}
        animate={{ scale: 1, rotate: 12, opacity: 1 }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 15,
          delay: 0.12,
        }}
        className="pointer-events-none absolute -top-2 -right-2 z-10 drop-shadow-xs"
      >
        <FlowerSvg petalColor="#FDE68A" centerColor={accentColor} size={smallFlowerSize} />
      </motion.div>

      <motion.div
        key={`fl-br-${sessionId}`}
        initial={{ scale: 0, rotate: -30, opacity: 0 }}
        animate={{ scale: 1, rotate: 8, opacity: 1 }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 15,
          delay: 0.2,
        }}
        className="pointer-events-none absolute -bottom-2.5 -right-2 z-10 drop-shadow-xs"
      >
        <FlowerSvg petalColor="#BAE6FD" size={flowerSize} />
      </motion.div>

      <motion.div
        key={`fl-bl-${sessionId}`}
        initial={{ scale: 0, rotate: 40, opacity: 0 }}
        animate={{ scale: 1, rotate: -15, opacity: 1 }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 15,
          delay: 0.28,
        }}
        className="pointer-events-none absolute -bottom-2 -left-2 z-10 drop-shadow-xs"
      >
        <FlowerSvg petalColor="#DDD6FE" size={smallFlowerSize} />
      </motion.div>
    </>
  );
};
