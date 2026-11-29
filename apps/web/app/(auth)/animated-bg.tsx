'use client';

import { useEffect, useState } from 'react';

const SVGS = [
  // SVG 1: The current one
  (
    <svg key="svg1" className="w-full h-full" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="grid1" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#2A1B12" strokeWidth="2" strokeOpacity="0.3"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid1)" />
      <circle cx="200" cy="200" r="150" fill="#F2A23C" stroke="#2A1B12" strokeWidth="8" />
      <rect x="500" y="450" width="250" height="250" fill="#3F8E6A" stroke="#2A1B12" strokeWidth="8" transform="rotate(15 625 575)" />
      <path d="M -50 600 Q 200 400 450 700 T 900 500 L 900 900 L -50 900 Z" fill="#FBF3E2" stroke="#2A1B12" strokeWidth="8" />
      <circle cx="650" cy="150" r="80" fill="#E9B7B0" stroke="#2A1B12" strokeWidth="8" />
      <path d="M 100 750 L 300 550 L 350 800 Z" fill="#1F3A8A" stroke="#2A1B12" strokeWidth="8" />
      <circle cx="400" cy="400" r="300" fill="none" stroke="#2A1B12" strokeWidth="8" strokeDasharray="20, 20" />
      <circle cx="400" cy="400" r="60" fill="#2A1B12" />
    </svg>
  ),
  // SVG 2: Variation with different geometry
  (
    <svg key="svg2" className="w-full h-full" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="grid2" width="60" height="60" patternUnits="userSpaceOnUse">
          <circle cx="30" cy="30" r="2" fill="#2A1B12" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid2)" />
      <rect x="100" y="100" width="300" height="200" fill="#1F3A8A" stroke="#2A1B12" strokeWidth="8" />
      <circle cx="600" cy="300" r="200" fill="#F2A23C" stroke="#2A1B12" strokeWidth="8" />
      <path d="M 0 500 L 800 300 L 800 800 L 0 800 Z" fill="#3F8E6A" stroke="#2A1B12" strokeWidth="8" />
      <circle cx="250" cy="650" r="100" fill="#E9B7B0" stroke="#2A1B12" strokeWidth="8" />
      <rect x="600" y="600" width="150" height="150" fill="#FBF3E2" stroke="#2A1B12" strokeWidth="8" transform="rotate(-20 675 675)" />
      <path d="M 400 100 L 500 200 L 300 200 Z" fill="#D14B2C" stroke="#2A1B12" strokeWidth="8" />
    </svg>
  ),
  // SVG 3: Another variation
  (
    <svg key="svg3" className="w-full h-full" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="grid3" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M 0 40 L 80 40 M 40 0 L 40 80" fill="none" stroke="#2A1B12" strokeWidth="1" strokeOpacity="0.5"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid3)" />
      <path d="M 100 0 L 300 800 L -100 800 Z" fill="#E9B7B0" stroke="#2A1B12" strokeWidth="8" />
      <circle cx="500" cy="200" r="120" fill="#3F8E6A" stroke="#2A1B12" strokeWidth="8" />
      <rect x="400" y="400" width="300" height="300" fill="#F2A23C" stroke="#2A1B12" strokeWidth="8" />
      <path d="M 700 100 Q 600 300 800 500" fill="none" stroke="#2A1B12" strokeWidth="16" strokeDasharray="30 15" />
      <circle cx="200" cy="400" r="50" fill="#1F3A8A" stroke="#2A1B12" strokeWidth="8" />
      <rect x="250" y="550" width="100" height="100" fill="#D14B2C" stroke="#2A1B12" strokeWidth="8" transform="rotate(45 300 600)" />
      <circle cx="550" cy="550" r="80" fill="#FBF3E2" stroke="#2A1B12" strokeWidth="8" />
    </svg>
  ),
];

export function AnimatedBackground() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % SVGS.length);
    }, 4000); // Change every 4 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 z-0">
      {SVGS.map((svg, i) => (
        <div
          key={i}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            i === index ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {svg}
        </div>
      ))}
    </div>
  );
}
