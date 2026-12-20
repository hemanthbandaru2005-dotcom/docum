import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Presentation,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EmptyFolderArt,
  HeroGraduationArt,
  PptDocIcon,
  ProjectReportIcon,
} from './BrandArtwork';
import { Reveal } from './Reveal';
import { formatRelativeTime } from '../storage/documentStore';

export function StudentHubHome({
  documents,
  onOpenReportStudio,
  onOpenPptStudio,
  onOpenSavedDocument,
  onDeleteDocument,
  onDownloadSavedDocument,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllActivity, setShowAllActivity] = useState(false);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) =>
        (d.title || '').toLowerCase().includes(q) ||
        (d.kind || '').toLowerCase().includes(q) ||
        (d.techSummary || '').toLowerCase().includes(q)
    );
  }, [documents, searchQuery]);

  const visibleDocs = showAllActivity ? filteredDocs : filteredDocs.slice(0, 5);

  return (
    <div className="animate-view-in space-y-6">
      {/* Top Search Pill */}
      <div className="animate-fade-up flex items-center justify-between gap-4">
        <div className="relative w-full max-w-[430px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for documents..."
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-slate-200/80 text-sm text-slate-800 placeholder:text-slate-400 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316] transition"
          />
        </div>
      </div>

      {/* Dark Obsidian & Orange Hero Banner */}
      <Reveal delay={40}>
        <section className="relative overflow-hidden rounded-[22px] bg-[#0B0B0F] text-white shadow-[0_20px_45px_-15px_rgba(15,23,42,0.42)] min-h-[210px] flex items-center">
          {/* Smooth glowing orange ribbon swirls behind illustration */}
          <svg
            viewBox="0 0 1100 260"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="hero-swirl-1" x1="420" y1="260" x2="1080" y2="10" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F97316" stopOpacity="0" />
                <stop offset="55%" stopColor="#EA580C" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FB923C" stopOpacity="0.88" />
              </linearGradient>
              <linearGradient id="hero-swirl-2" x1="560" y1="260" x2="1100" y2="140" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F97316" stopOpacity="0" />
                <stop offset="65%" stopColor="#C2410C" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#FDBA74" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            <path
              d="M420 260 C600 180, 740 40, 1100 0 L1100 260 Z"
              fill="url(#hero-swirl-1)"
            />
            <path
              d="M520 260 C720 220, 880 185, 1100 115 L1100 260 Z"
              fill="url(#hero-swirl-2)"
            />
          </svg>

          <div className="relative z-10 w-full grid grid-cols-1 md:grid-cols-12 items-center gap-4 px-7 py-7 md:px-10 md:py-6">
            <div className="md:col-span-7 space-y-2.5">
              <h1 className="font-display text-[28px] sm:text-[34px] lg:text-[38px] font-bold tracking-tight leading-[1.14]">
                <span className="text-white">Student </span>
                <span className="text-[#F97316]">Documentation Hub</span>
              </h1>
              <p className="text-sm sm:text-[15.5px] text-zinc-300 max-w-md leading-relaxed">
                Access and manage your academic documents with ease.
              </p>
            </div>

            <div className="md:col-span-5 flex justify-center md:justify-end">
              <div className="w-[270px] sm:w-[320px] h-[168px] animate-float-gentle">
                <HeroGraduationArt />
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Primary Two Feature Cards: Project Report & PPT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Project Report Card */}
        <Reveal delay={110}>
          <div className="group relative overflow-hidden rounded-[22px] bg-white border border-slate-200/75 p-6 sm:p-7 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_38px_-12px_rgba(249,115,22,0.18)] hover:-translate-y-0.5 transition-all duration-300">
            {/* Subtle warm orange bottom-right wave accent */}
            <svg
              viewBox="0 0 220 120"
              fill="none"
              className="pointer-events-none absolute -bottom-1 -right-1 w-44 h-24 opacity-90 transition-transform duration-500 group-hover:scale-105"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="card-wave-a" x1="40" y1="120" x2="220" y2="10" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.1" />
                  <stop offset="60%" stopColor="#FB923C" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#EA580C" stopOpacity="0.95" />
                </linearGradient>
              </defs>
              <path d="M10 120 C95 105, 140 50, 220 12 L220 120 Z" fill="url(#card-wave-a)" />
            </svg>

            <div className="relative z-10 flex items-center gap-5 sm:gap-6">
              <ProjectReportIcon className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 transition-transform duration-300 group-hover:scale-[1.03]" />

              <div className="flex-1 min-w-0">
                <h2 className="font-display text-[21px] sm:text-[23px] font-bold text-slate-900 tracking-tight">
                  Project Report
                </h2>
                <p className="mt-1.5 text-[13.5px] sm:text-sm text-slate-500 leading-snug">
                  Upload, view and manage your project report.
                </p>
                <button
                  type="button"
                  onClick={onOpenReportStudio}
                  className="btn-open-dark mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold cursor-pointer"
                >
                  <span>Open</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        {/* PPT Card */}
        <Reveal delay={170}>
          <div className="group relative overflow-hidden rounded-[22px] bg-white border border-slate-200/75 p-6 sm:p-7 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_38px_-12px_rgba(249,115,22,0.18)] hover:-translate-y-0.5 transition-all duration-300">
            {/* Subtle warm orange bottom-right wave accent */}
            <svg
              viewBox="0 0 220 120"
              fill="none"
              className="pointer-events-none absolute -bottom-1 -right-1 w-44 h-24 opacity-90 transition-transform duration-500 group-hover:scale-105"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="card-wave-b" x1="40" y1="120" x2="220" y2="10" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.1" />
                  <stop offset="60%" stopColor="#FB923C" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#EA580C" stopOpacity="0.95" />
                </linearGradient>
              </defs>
              <path d="M10 120 C95 105, 140 50, 220 12 L220 120 Z" fill="url(#card-wave-b)" />
            </svg>

            <div className="relative z-10 flex items-center gap-5 sm:gap-6">
              <PptDocIcon className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 transition-transform duration-300 group-hover:scale-[1.03]" />

              <div className="flex-1 min-w-0">
                <h2 className="font-display text-[21px] sm:text-[23px] font-bold text-slate-900 tracking-tight">
                  PPT
                </h2>
                <p className="mt-1.5 text-[13.5px] sm:text-sm text-slate-500 leading-snug">
                  Upload, view and manage your PPT presentations.
                </p>
                <button
                  type="button"
                  onClick={onOpenPptStudio}
                  className="btn-open-dark mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold cursor-pointer"
                >
                  <span>Open</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Recent Activity Card */}
      <Reveal delay={230}>
        <section className="rounded-[22px] bg-white border border-slate-200/75 p-6 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-orange-50 text-[#F97316] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <h2 className="font-display text-[17px] font-bold text-slate-900">
                Recent Activity
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowAllActivity((prev) => !prev)}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316] hover:text-[#EA580C] transition cursor-pointer"
            >
              <span>{showAllActivity ? 'Show Less' : 'View All'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {visibleDocs.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <EmptyFolderArt className="w-20 h-16 mb-3" />
              <p className="text-[15px] font-semibold text-slate-700">
                {searchQuery.trim() ? 'No matching documents found' : 'No recent activity yet'}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {searchQuery.trim()
                  ? 'Try clearing your search filter or create a new document above.'
                  : 'Your documents will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {visibleDocs.map((doc) => {
                const isPpt = doc.kind === 'ppt';
                return (
                  <div
                    key={doc.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/75 -mx-2 px-2 rounded-xl transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isPpt ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-[#F97316]'
                        }`}
                      >
                        {isPpt ? <Presentation className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenSavedDocument(doc)}
                            className="font-semibold text-sm text-slate-900 hover:text-[#F97316] truncate text-left cursor-pointer"
                          >
                            {doc.title}
                          </button>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              isPpt
                                ? 'bg-red-50 text-red-600 border border-red-200/70'
                                : 'bg-orange-50 text-[#EA580C] border border-orange-200/70'
                            }`}
                          >
                            {isPpt ? 'PPT' : 'Project Report'}
                          </span>
                          {doc.isUploadedFile && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              Uploaded
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {doc.techSummary || doc.fileName || 'Academic document'} • Updated{' '}
                          {formatRelativeTime(doc.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSavedDocument(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-[#F97316] transition cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadSavedDocument(doc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-[#EA580C] transition cursor-pointer"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDocument(doc.id)}
                        className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </Reveal>
    </div>
  );
}
