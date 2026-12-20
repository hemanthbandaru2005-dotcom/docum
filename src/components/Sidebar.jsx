import React from 'react';
import { GraduationCap, Menu, X } from 'lucide-react';
import { DocuHubLogoIcon } from './BrandArtwork';

export function Sidebar({ activeView, onGoHome, mobileOpen, setMobileOpen }) {
  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3 bg-[#09090D] text-white border-b border-white/10">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left"
        >
          <DocuHubLogoIcon className="w-8 h-8" />
          <span className="font-display font-bold text-lg tracking-tight">
            Docu<span className="text-[#F97316]">Hub</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Backdrop for mobile drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Fixed Obsidian Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-[228px] bg-[#08080B] text-white flex flex-col justify-between overflow-hidden select-none transition-transform duration-300 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Ambient fiery orange wave glow at bottom of sidebar */}
        <svg
          viewBox="0 0 240 420"
          fill="none"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-[360px] opacity-90"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sb-wave-1" x1="0" y1="120" x2="220" y2="410" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#EA580C" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="sb-wave-2" x1="20" y1="220" x2="240" y2="420" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB923C" stopOpacity="0.04" />
              <stop offset="65%" stopColor="#C2410C" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#FDBA74" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <path
            d="M-20 180 C60 220, 145 270, 215 395 L240 420 L-20 420 Z"
            fill="url(#sb-wave-1)"
          />
          <path
            d="M-30 275 C70 295, 165 340, 250 420 L-30 420 Z"
            fill="url(#sb-wave-2)"
          />
        </svg>

        {/* Top Logo + Single Student Pill */}
        <div className="relative z-10 px-4 pt-6">
          <button
            type="button"
            onClick={() => {
              onGoHome();
              setMobileOpen(false);
            }}
            className="w-full flex flex-col items-center text-center group focus:outline-none"
          >
            <div className="transition-transform duration-300 group-hover:scale-105">
              <DocuHubLogoIcon className="w-12 h-12" />
            </div>
            <div className="mt-2 font-display text-[21px] font-bold tracking-tight leading-none">
              <span className="text-white">Docu</span>
              <span className="text-[#F97316]">Hub</span>
            </div>
            <p className="mt-1.5 text-[10.5px] font-medium tracking-wide text-zinc-400">
              Manage • Create • Share
            </p>
          </button>

          <nav className="mt-7">
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14.5px] font-semibold transition-all duration-200 ${
                activeView === 'home'
                  ? 'bg-gradient-to-r from-[#FB923C] via-[#F97316] to-[#EA580C] text-white shadow-[0_8px_22px_-4px_rgba(249,115,22,0.75)]'
                  : 'bg-gradient-to-r from-[#FB923C]/90 to-[#EA580C]/90 text-white/95 hover:brightness-110 shadow-[0_6px_18px_-4px_rgba(249,115,22,0.5)]'
              }`}
            >
              <GraduationCap className="w-5 h-5 shrink-0" />
              <span>Student</span>
            </button>
          </nav>
        </div>

        {/* Bottom subtle footer marker */}
        <div className="relative z-10 px-5 pb-5 text-[11px] text-orange-100/75 font-medium">
          Academic Studio
        </div>
      </aside>
    </>
  );
}
