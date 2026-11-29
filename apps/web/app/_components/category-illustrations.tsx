import React from 'react';

export const AcIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Background geometric accents */}
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    <path d="M50 200L350 200" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" opacity="0.2" />
    <path d="M200 50L200 350" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" opacity="0.2" />
    
    {/* Main AC Unit */}
    <rect x="80" y="120" width="240" height="100" rx="12" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="8" />
    <rect x="90" y="140" width="160" height="20" rx="4" fill="currentColor" opacity="0.2" />
    <rect x="90" y="170" width="220" height="8" rx="4" fill="currentColor" opacity="0.4" />
    <rect x="90" y="190" width="220" height="8" rx="4" fill="currentColor" opacity="0.4" />
    <circle cx="290" cy="150" r="12" fill="currentColor" opacity="0.3" />
    
    {/* Cold Air Waves */}
    <path d="M120 250Q150 280 120 310" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    <path d="M200 250Q230 290 200 330" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    <path d="M280 250Q310 280 280 310" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    
    {/* Thermostat/Remote */}
    <rect x="320" y="240" width="40" height="80" rx="6" stroke="currentColor" strokeWidth="6" fill="none" />
    <rect x="330" y="250" width="20" height="20" rx="4" fill="currentColor" opacity="0.4" />
    <circle cx="340" cy="290" r="6" fill="currentColor" opacity="0.5" />
    <circle cx="340" cy="310" r="4" fill="currentColor" opacity="0.5" />
  </svg>
);

export const PlumbingIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Large Pipes */}
    <path d="M60 150L150 150A40 40 0 0 1 190 190L190 340" stroke="currentColor" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" opacity="0.15" />
    <path d="M60 150L150 150A40 40 0 0 1 190 190L190 340" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    
    {/* Pipe Joints */}
    <rect x="170" y="220" width="40" height="20" fill="currentColor" opacity="0.4" />
    <rect x="130" y="130" width="20" height="40" fill="currentColor" opacity="0.4" />
    
    {/* Valve Wheel */}
    <circle cx="280" cy="150" r="40" stroke="currentColor" strokeWidth="8" fill="none" />
    <circle cx="280" cy="150" r="12" fill="currentColor" opacity="0.3" />
    <path d="M240 150L320 150" stroke="currentColor" strokeWidth="8" />
    <path d="M280 110L280 190" stroke="currentColor" strokeWidth="8" />
    <path d="M190 150L240 150" stroke="currentColor" strokeWidth="12" opacity="0.5" />
    
    {/* Water Drops */}
    <path d="M190 360C190 370 180 380 190 390C200 380 190 370 190 360Z" fill="currentColor" opacity="0.6" />
    <path d="M150 360C150 365 145 370 150 375C155 370 150 365 150 360Z" fill="currentColor" opacity="0.4" />
    
    {/* Wrench */}
    <path d="M250 300L330 220" stroke="currentColor" strokeWidth="16" strokeLinecap="round" />
    <path d="M330 220A20 20 0 0 0 360 190L340 170A20 20 0 0 0 310 200Z" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="6" />
  </svg>
);

export const ElectricIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Light Bulb */}
    <path d="M200 60C160 60 130 90 130 130C130 160 150 185 170 200V240H230V200C250 185 270 160 270 130C270 90 240 60 200 60Z" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="8" />
    <rect x="170" y="250" width="60" height="15" rx="4" fill="currentColor" opacity="0.3" />
    <rect x="175" y="275" width="50" height="15" rx="4" fill="currentColor" opacity="0.3" />
    <path d="M185 300L215 300L200 320Z" fill="currentColor" opacity="0.5" />
    
    {/* Lightning Bolt */}
    <path d="M210 90L170 150H210L190 210L230 140H190L210 90Z" fill="currentColor" opacity="0.6" stroke="currentColor" strokeWidth="4" />
    
    {/* Power Plug & Wire */}
    <path d="M70 280C100 280 120 320 150 320C180 320 180 280 210 280" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
    <rect x="40" y="260" width="40" height="40" rx="8" stroke="currentColor" strokeWidth="6" fill="none" />
    <path d="M20 270H40M20 290H40" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    
    {/* Socket */}
    <rect x="280" y="200" width="60" height="80" rx="8" stroke="currentColor" strokeWidth="6" fill="none" />
    <circle cx="310" cy="230" r="6" fill="currentColor" opacity="0.5" />
    <circle cx="310" cy="260" r="6" fill="currentColor" opacity="0.5" />
  </svg>
);

export const CleaningIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Sparkles */}
    <path d="M100 80L110 110L140 120L110 130L100 160L90 130L60 120L90 110Z" fill="currentColor" opacity="0.5" />
    <path d="M300 280L305 300L325 305L305 310L300 330L295 310L275 305L295 300Z" fill="currentColor" opacity="0.4" />
    
    {/* Spray Bottle */}
    <rect x="230" y="160" width="60" height="100" rx="12" fill="currentColor" opacity="0.15" stroke="currentColor" strokeWidth="8" />
    <path d="M250 160V120H270V160" fill="currentColor" opacity="0.3" />
    <path d="M270 130L300 130L290 150H270" fill="currentColor" opacity="0.4" stroke="currentColor" strokeWidth="4" />
    <path d="M250 120L220 140" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    
    {/* Broom/Mop */}
    <path d="M160 80L100 280" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
    <path d="M60 280H140L150 320H50L60 280Z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
    <path d="M70 320V340M90 320V340M110 320V340M130 320V340" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
    
    {/* Bubbles */}
    <circle cx="160" cy="220" r="16" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
    <circle cx="190" cy="260" r="10" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
    <circle cx="130" cy="250" r="12" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const BuilderIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Brick Wall */}
    <rect x="80" y="150" width="160" height="120" stroke="currentColor" strokeWidth="8" fill="currentColor" opacity="0.1" />
    <path d="M80 190H240M80 230H240" stroke="currentColor" strokeWidth="6" />
    <path d="M130 150V190M190 150V190M100 190V230M160 190V230M220 190V230M130 230V270M190 230V270" stroke="currentColor" strokeWidth="6" />
    
    {/* Trowel */}
    <path d="M260 220L340 180L320 260Z" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
    <path d="M300 220L280 260L240 280" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="220" y="270" width="40" height="16" rx="8" fill="currentColor" opacity="0.5" transform="rotate(25 220 270)" />
    
    {/* Helmet */}
    <path d="M100 110C100 70 140 50 180 50C220 50 260 70 260 110" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="8" />
    <path d="M80 110H280" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
    <rect x="160" y="50" width="40" height="10" rx="4" fill="currentColor" opacity="0.4" />
  </svg>
);

export const PaintingIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Paint Roller */}
    <rect x="100" y="80" width="120" height="40" rx="10" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="6" />
    <path d="M100 100H60V200H120V260" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="105" y="260" width="30" height="80" rx="8" fill="currentColor" opacity="0.4" />
    
    {/* Paint Stripes */}
    <path d="M120 120V200" stroke="currentColor" strokeWidth="20" strokeLinecap="round" opacity="0.15" />
    <path d="M160 120V240" stroke="currentColor" strokeWidth="20" strokeLinecap="round" opacity="0.15" />
    <path d="M200 120V180" stroke="currentColor" strokeWidth="20" strokeLinecap="round" opacity="0.15" />
    
    {/* Paint Bucket */}
    <path d="M240 220L220 320H340L320 220Z" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
    <ellipse cx="280" cy="220" rx="40" ry="15" fill="none" stroke="currentColor" strokeWidth="8" />
    <ellipse cx="280" cy="220" rx="30" ry="8" fill="currentColor" opacity="0.3" />
    <path d="M230 250Q280 270 330 240" stroke="currentColor" strokeWidth="4" opacity="0.4" />
    
    {/* Splatter */}
    <circle cx="320" cy="140" r="8" fill="currentColor" opacity="0.5" />
    <circle cx="340" cy="160" r="4" fill="currentColor" opacity="0.4" />
    <circle cx="300" cy="170" r="6" fill="currentColor" opacity="0.6" />
  </svg>
);

export const GardenIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Potted Plant */}
    <path d="M120 240L140 320H220L240 240Z" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
    <rect x="110" y="220" width="140" height="20" rx="4" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="4" />
    
    {/* Plant Leaves */}
    <path d="M180 220Q140 160 100 180Q130 130 180 220" fill="currentColor" opacity="0.4" stroke="currentColor" strokeWidth="4" />
    <path d="M180 220Q180 120 220 80Q200 140 180 220" fill="currentColor" opacity="0.5" stroke="currentColor" strokeWidth="4" />
    <path d="M180 220Q240 150 280 170Q240 120 180 220" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="4" />
    
    {/* Watering Can */}
    <path d="M260 280C260 260 320 260 320 280V320C320 340 260 340 260 320Z" fill="currentColor" opacity="0.15" stroke="currentColor" strokeWidth="6" />
    <path d="M320 290L360 260" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
    <circle cx="360" cy="260" r="8" fill="currentColor" opacity="0.4" />
    <path d="M260 280C240 280 240 320 260 320" stroke="currentColor" strokeWidth="6" strokeLinecap="round" fill="none" />
    
    {/* Water Drops */}
    <path d="M370 280L380 290" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
    <path d="M380 270L390 280" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
    <path d="M355 285L365 295" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
  </svg>
);

export const MovingIllustration = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 400 400" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity="0.3" />
    
    {/* Delivery Truck */}
    <path d="M60 160H220V260H60V160Z" fill="currentColor" opacity="0.15" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
    <path d="M220 180H280L310 210V260H220V180Z" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
    <rect x="230" y="190" width="40" height="30" rx="4" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="4" />
    
    {/* Wheels */}
    <circle cx="110" cy="260" r="20" fill="currentColor" opacity="0.8" stroke="currentColor" strokeWidth="6" />
    <circle cx="110" cy="260" r="8" fill="currentColor" opacity="0.3" />
    <circle cx="270" cy="260" r="20" fill="currentColor" opacity="0.8" stroke="currentColor" strokeWidth="6" />
    <circle cx="270" cy="260" r="8" fill="currentColor" opacity="0.3" />
    
    {/* Motion Lines */}
    <path d="M40 220H20M40 240H10" stroke="currentColor" strokeWidth="6" strokeLinecap="round" opacity="0.4" />
    
    {/* Stacked Boxes */}
    <rect x="250" y="100" width="60" height="60" rx="4" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="6" />
    <path d="M250 130H310" stroke="currentColor" strokeWidth="4" opacity="0.4" />
    <path d="M280 100V130" stroke="currentColor" strokeWidth="4" opacity="0.4" />
    
    <rect x="300" y="130" width="50" height="50" rx="4" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="6" />
    <path d="M300 155H350" stroke="currentColor" strokeWidth="4" opacity="0.4" />
    <path d="M325 130V155" stroke="currentColor" strokeWidth="4" opacity="0.4" />
  </svg>
);
