import React from "react";

export function CreatorCrewMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="creatorcrew-mark-svg"
      aria-hidden="true"
    >
      <defs>
        {/* Laser Cyan Gradient for the primary 'P' Mark */}
        <linearGradient id="piCyanGrad" x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00e5ff" />
          <stop offset="1" stopColor="#00a8cc" />
        </linearGradient>
        {/* Crimson Rush for High-Stakes Kinetic Action */}
        <linearGradient id="piCrimsonGrad" x1="14" y1="11" x2="22" y2="17" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff4569" />
          <stop offset="1" stopColor="#ff1744" />
        </linearGradient>
      </defs>

      {/* Deep Obsidian Black Base with Laser Cyan Border */}
      <rect width="36" height="36" rx="10" fill="#04080d" stroke="rgba(0, 229, 255, 0.45)" strokeWidth="1.2" />

      {/* Dynamic Stylized "P" for Pocket Influencer in Laser Cyan */}
      <path
        d="M11 9V27M11 9H19C22.3 9 24.5 11.2 24.5 14C24.5 16.8 22.3 19 19 19H11"
        stroke="url(#piCyanGrad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Energetic Play Action Triangle inside the 'P' loop in Crimson Rush */}
      <path
        d="M15 11.5L19.5 14L15 16.5V11.5Z"
        fill="url(#piCrimsonGrad)"
      />

      {/* Spark Dot in Volt Green (Healthy / Active On-Field Director) */}
      <circle cx="26" cy="24" r="1.8" fill="#00f076" />
    </svg>
  );
}

export function CreatorCrewLogo({
  size = 34,
  showText = true,
}: {
  size?: number;
  showText?: boolean;
}) {
  return (
    <span className="creatorcrew-logo-lockup">
      <CreatorCrewMark size={size} />
      {showText && (
        <span className="creatorcrew-logo-text">
          <span className="logo-text-creator">pocket</span>
          <span className="logo-text-crew-wrap">
            <span className="logo-text-crew">influencer</span>
            <span className="logo-text-badge">AI</span>
          </span>
        </span>
      )}
    </span>
  );
}

// Aliases for new brand identity
export const PocketInfluencerMark = CreatorCrewMark;
export const PocketInfluencerLogo = CreatorCrewLogo;
export const ViralStudioMark = CreatorCrewMark;
export const ViralStudioLogo = CreatorCrewLogo;
export const ViralInfluencersMark = CreatorCrewMark;
export const ViralInfluencersLogo = CreatorCrewLogo;


