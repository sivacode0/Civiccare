import React from 'react';
export function SkylineSilhouette() {
  // Generate some random glowing windows
  const windows = Array.from({
    length: 40
  }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    opacity: Math.random() > 0.5 ? 0.8 : 0.2,
    color: Math.random() > 0.8 ? '#a855f7' : '#22d3ee'
  }));
  return (
    <div className="absolute bottom-0 left-0 right-0 h-[30vh] z-10 pointer-events-none">
      <svg
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 1000 200"
        xmlns="http://www.w3.org/2000/svg">
        
        <defs>
          <linearGradient id="skyline-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a1535" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#02060f" stopOpacity="1" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background Buildings */}
        <path
          d="M0,200 L0,150 L30,150 L30,120 L70,120 L70,160 L120,160 L120,90 L160,90 L160,140 L220,140 L220,70 L260,70 L260,130 L320,130 L320,100 L370,100 L370,150 L430,150 L430,60 L480,60 L480,140 L540,140 L540,80 L590,80 L590,160 L650,160 L650,110 L700,110 L700,150 L770,150 L770,50 L820,50 L820,130 L880,130 L880,90 L930,90 L930,160 L1000,160 L1000,200 Z"
          fill="#050b1e"
          opacity="0.6" />
        

        {/* Foreground Buildings */}
        <path
          d="M0,200 L0,170 L40,170 L40,130 L90,130 L90,180 L140,180 L140,100 L190,100 L190,160 L250,160 L250,80 L300,80 L300,150 L360,150 L360,110 L410,110 L410,170 L470,170 L470,70 L520,70 L520,160 L580,160 L580,90 L630,90 L630,180 L700,180 L700,120 L750,120 L750,170 L820,170 L820,60 L870,60 L870,150 L940,150 L940,100 L990,100 L990,200 Z"
          fill="url(#skyline-grad)"
          stroke="#1e3a8a"
          strokeWidth="1" />
        

        {/* Glowing Windows mapped to foreground buildings roughly */}
        <g filter="url(#glow)">
          {windows.map((w) =>
          <rect
            key={w.id}
            x={`${w.x * 10}`}
            y={`${100 + w.y}`}
            width="3"
            height="4"
            fill={w.color}
            opacity={w.opacity} />

          )}
        </g>

        {/* Antennas / Tech Details */}
        <path
          d="M165,100 L165,70 M275,80 L275,40 M495,70 L495,30 M845,60 L845,20"
          stroke="#3b82f6"
          strokeWidth="1"
          opacity="0.5" />
        
        <circle cx="275" cy="40" r="2" fill="#ef4444" opacity="0.8" />
        <circle cx="845" cy="20" r="2" fill="#ef4444" opacity="0.8" />
      </svg>

      {/* Bottom gradient fade to blend with edge */}
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#02060f] to-transparent" />
    </div>);

}