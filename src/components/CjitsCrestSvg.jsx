import React from 'react';
import cjitsLogoUrl from '../assets/cjits-logo.jpg';

export function CjitsCrestSvg({ className = 'w-20 h-20' }) {
  return (
    <img
      src={cjitsLogoUrl}
      alt="Christu Jyothi Institute of Technology & Science Emblem"
      className={`object-contain rounded-full ${className}`}
    />
  );
}
