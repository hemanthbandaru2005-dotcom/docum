import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Palette,
  Presentation,
  Save,
} from 'lucide-react';
import { CjitsCrestSvg } from './CjitsCrestSvg';
import { getPptTheme, PPT_THEMES } from '../engine/pptThemes';

const CLASSIC_TITLE_COLORS = {
  red: '#C00000',
  navy: '#002060',
  orange: '#C55A11',
  green: '#548235',
};

export function PptPreview({
  deck,
  onUpdateDeck,
  onExportPptx,
  onSaveToActivity,
  exporting,
  savedNotice,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [editing, setEditing] = useState(false);

  if (!deck || !deck.slides?.length) return null;

  const activeThemeId = deck.themeId || 'classic';
  const theme = getPptTheme(activeThemeId);
  const isClassic = theme.id === 'classic';

  const slide = deck.slides[activeIdx] || deck.slides[0];
  const headingHex = isClassic
    ? CLASSIC_TITLE_COLORS[slide.headingColor] || '#C00000'
    : `#${theme.accent}`;
  const secondaryHex = isClassic ? '#2F5597' : `#${theme.secondary}`;
  const inkHex = `#${theme.ink}`;
  const mutedHex = `#${theme.muted}`;

  const selectTheme = (themeId) => {
    onUpdateDeck({ ...deck, themeId });
  };

  const updateCurrentSlide = (patch) => {
    const nextSlides = deck.slides.map((s, i) => (i === activeIdx ? { ...s, ...patch } : s));
    onUpdateDeck({ ...deck, slides: nextSlides });
  };

  return (
    <div className="space-y-4 animate-view-in">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <Presentation className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
              {deck.title}
            </h3>
            <p className="text-xs text-slate-500">
              {deck.slides.length} Slides • Theme: {theme.name} • Embedded CJITS Logo &amp; Diagrams
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-[#EA580C] transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editing ? 'Done Editing' : 'Edit Slide'}</span>
          </button>
          <button
            type="button"
            onClick={onSaveToActivity}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-[#EA580C] transition cursor-pointer"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'Saved!' : 'Save to Hub'}</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => onExportPptx(theme.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#FB923C] to-[#EA580C] text-white shadow-[0_6px_16px_-4px_rgba(249,115,22,0.55)] hover:brightness-105 disabled:opacity-60 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export .PPTX'}</span>
          </button>
        </div>
      </div>

      {/* PowerPoint Slide Design Theme Selector */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2 mb-2.5">
          <Palette className="w-4 h-4 text-[#F97316]" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Slide Design Theme (PowerPoint Design)
          </span>
          <span className="text-[11px] text-slate-400">
            — Choose a visual style for your slides &amp; exported .PPTX
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {PPT_THEMES.map((t) => {
            const active = t.id === theme.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTheme(t.id)}
                className={`group text-left rounded-xl p-2 border transition cursor-pointer ${
                  active
                    ? 'border-[#F97316] bg-orange-50/60 ring-2 ring-[#F97316]/25'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                {/* Mini PowerPoint design swatch */}
                <div
                  className="relative h-10 w-full rounded-lg border border-slate-200/80 overflow-hidden mb-1.5 flex items-center px-2"
                  style={{ backgroundColor: t.previewColors[0] }}
                >
                  {t.id === 'crimson' || t.id === 'midnight' ? (
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1.5"
                      style={{ backgroundColor: t.previewColors[1] }}
                    />
                  ) : t.id !== 'classic' ? (
                    <div
                      className="absolute top-0 left-0 right-0 h-1.5"
                      style={{ backgroundColor: t.previewColors[1] }}
                    />
                  ) : null}
                  <div className="space-y-1 pl-1">
                    <div
                      className="h-1.5 w-10 rounded-full"
                      style={{ backgroundColor: t.previewColors[1] }}
                    />
                    <div
                      className="h-1 w-14 rounded-full opacity-75"
                      style={{ backgroundColor: t.previewColors[2] }}
                    />
                  </div>
                </div>
                <p className="text-[11.5px] font-bold text-slate-800 truncate">{t.name}</p>
                <p className="text-[10px] text-slate-500 truncate">{t.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Slide Strip + Main 16:9 Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-3 space-y-1.5 max-h-[68vh] overflow-y-auto shadow-xs">
          {deck.slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setEditing(false);
              }}
              className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                idx === activeIdx
                  ? 'border-[#F97316] bg-orange-50/70 shadow-xs'
                  : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-400">
                <span>SLIDE {idx + 1}</span>
                <span className="uppercase text-[#EA580C]">{s.type}</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-slate-800 line-clamp-1">
                {s.title}
              </p>
            </button>
          ))}
        </aside>

        <div className="lg:col-span-9 space-y-4">
          {/* 16:9 Slide Stage styled dynamically by active PPT theme */}
          <div
            className="relative aspect-[16/9] w-full rounded-2xl p-6 sm:p-10 flex flex-col justify-between overflow-hidden shadow-xl border border-slate-200 transition-colors duration-300"
            style={{
              backgroundColor: `#${theme.bg}`,
              color: inkHex,
              fontFamily:
                theme.fontFace === 'Georgia'
                  ? 'Georgia, "Times New Roman", serif'
                  : '"Plus Jakarta Sans", Arial, sans-serif',
            }}
          >
            {/* Theme Accent Bars */}
            {!isClassic && (theme.id === 'crimson' || theme.id === 'midnight') && (
              <>
                <div
                  className="absolute left-0 top-0 bottom-0 w-3"
                  style={{ backgroundColor: `#${theme.bandColor}` }}
                />
                <div
                  className="absolute left-3 top-0 bottom-0 w-1"
                  style={{ backgroundColor: `#${theme.secondary}` }}
                />
              </>
            )}
            {!isClassic && theme.id !== 'crimson' && theme.id !== 'midnight' && (
              <>
                <div
                  className="absolute top-0 left-0 right-0 h-2.5"
                  style={{ backgroundColor: `#${theme.bandColor}` }}
                />
                <div
                  className="absolute bottom-0 left-0 right-0 h-2"
                  style={{ backgroundColor: `#${theme.secondary}` }}
                />
              </>
            )}

            {slide.type === 'cjits-title' && (
              <div className="relative z-10 h-full flex flex-col justify-between">
                <div className="flex items-center gap-4">
                  <CjitsCrestSvg className="w-14 h-14 sm:w-20 sm:h-20 shrink-0 bg-white p-0.5" />
                  <div className="flex-1 text-center">
                    <p
                      className="text-sm sm:text-xl font-bold leading-tight"
                      style={{ color: isClassic ? '#FF0000' : headingHex }}
                    >
                      {slide.collegeName}
                    </p>
                    <p
                      className="text-xs sm:text-sm font-bold mt-0.5"
                      style={{ color: secondaryHex }}
                    >
                      {slide.affiliation}
                    </p>
                  </div>
                </div>

                <div className="text-center space-y-1 my-auto">
                  <p className="text-xs sm:text-base font-bold" style={{ color: inkHex }}>
                    {slide.department}
                  </p>
                  <p className="text-xs sm:text-sm font-medium" style={{ color: mutedHex }}>
                    {slide.presentationKind}
                  </p>
                  <p className="text-xs sm:text-sm font-medium" style={{ color: mutedHex }}>
                    ON
                  </p>
                  <h2
                    className="text-sm sm:text-xl font-bold pt-1"
                    style={{ color: isClassic ? '#002060' : headingHex }}
                  >
                    {slide.title}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-4 items-end text-xs sm:text-sm">
                  <div>
                    <p
                      className="font-bold mb-1"
                      style={{ color: isClassic ? '#C00000' : secondaryHex }}
                    >
                      Presented by:
                    </p>
                    {(slide.members || []).map((m, i) => (
                      <p key={i} className="leading-snug" style={{ color: inkHex }}>
                        {m}
                      </p>
                    ))}
                  </div>
                  <div className="text-center pb-2">
                    <p
                      className="font-bold"
                      style={{ color: isClassic ? '#C00000' : secondaryHex }}
                    >
                      Under the esteemed guidance of:
                    </p>
                    <p className="mt-0.5" style={{ color: inkHex }}>
                      {slide.guideLine}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {slide.type === 'two-col-list' && (
              <div className="relative z-10 my-auto">
                <h2 className="text-xl sm:text-2xl font-bold mb-5" style={{ color: headingHex }}>
                  {slide.title}
                </h2>
                <div className="grid grid-cols-2 gap-8 text-xs sm:text-base">
                  <ul className="list-disc pl-5 space-y-1.5">
                    {(slide.leftBullets || []).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <ul className="list-disc pl-5 space-y-1.5">
                    {(slide.rightBullets || []).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {slide.type === 'prose' && (
              <div className="relative z-10 my-auto space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold" style={{ color: headingHex }}>
                  {slide.title}
                </h2>
                <div className="space-y-4 text-xs sm:text-[15.5px] leading-relaxed text-justify">
                  {(slide.paragraphs || []).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            )}

            {slide.type === 'literature' && (
              <div className="relative z-10 my-auto space-y-3">
                <h2 className="text-xl sm:text-2xl font-bold text-center" style={{ color: headingHex }}>
                  {slide.title}
                </h2>
                <p className="text-xs sm:text-[15px] leading-relaxed text-justify">{slide.intro}</p>
                <p className="text-sm sm:text-base font-bold pt-1" style={{ color: secondaryHex }}>
                  {slide.subHeading}
                </p>
                <ul className="list-disc pl-6 space-y-1.5 text-xs sm:text-[15px]">
                  {(slide.bullets || []).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {slide.type === 'reqs' && (
              <div className="relative z-10 my-auto space-y-3">
                <h2 className="text-xl sm:text-2xl font-bold" style={{ color: headingHex }}>
                  {slide.title}
                </h2>
                <div>
                  <p className="text-sm sm:text-base font-bold mb-1" style={{ color: secondaryHex }}>
                    Functional Requirements:
                  </p>
                  <ul className="space-y-1 text-xs sm:text-[14.5px] pl-2">
                    {(slide.funcBullets || []).map((b, i) => (
                      <li key={i}>➢ {b}</li>
                    ))}
                  </ul>
                </div>
                <div className="pt-1">
                  <p className="text-sm sm:text-base font-bold mb-1" style={{ color: secondaryHex }}>
                    Non-Functional Requirements:
                  </p>
                  <ul className="space-y-1 text-xs sm:text-[14.5px] pl-2">
                    {(slide.nonFuncBullets || []).map((b, i) => (
                      <li key={i}>➢ {b}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {slide.type === 'diagram-bottom' && (
              <div className="relative z-10 h-full flex flex-col justify-between">
                <div>
                  <h2 className="text-lg sm:text-2xl font-bold mb-2" style={{ color: headingHex }}>
                    {slide.title}
                  </h2>
                  <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm">
                    {(slide.bullets || []).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
                {slide.diagram?.svg && (
                  <div
                    className="mt-2 max-h-[210px] rounded-xl bg-white p-2 flex justify-center overflow-hidden [&>svg]:max-h-[195px] [&>svg]:w-auto"
                    dangerouslySetInnerHTML={{ __html: slide.diagram.svg }}
                  />
                )}
              </div>
            )}

            {slide.type === 'diagram-right' && (
              <div className="relative z-10 my-auto grid grid-cols-12 gap-4 items-center">
                <div className="col-span-5 space-y-3">
                  <h2 className="text-lg sm:text-2xl font-bold" style={{ color: headingHex }}>
                    {slide.title}
                  </h2>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
                    {(slide.bullets || []).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-7 rounded-xl bg-white p-2 flex justify-center overflow-hidden">
                  {slide.diagram?.svg && (
                    <div
                      className="max-h-[290px] [&>svg]:max-h-[280px] [&>svg]:w-auto"
                      dangerouslySetInnerHTML={{ __html: slide.diagram.svg }}
                    />
                  )}
                </div>
              </div>
            )}

            {slide.type === 'diagram-center' && (
              <div className="relative z-10 h-full flex flex-col items-center justify-center">
                <h2 className="text-lg sm:text-2xl font-bold mb-3" style={{ color: headingHex }}>
                  {slide.title}
                </h2>
                {slide.diagram?.svg && (
                  <div
                    className="rounded-xl bg-white p-3 max-h-[300px] flex justify-center overflow-hidden [&>svg]:max-h-[280px] [&>svg]:w-auto"
                    dangerouslySetInnerHTML={{ __html: slide.diagram.svg }}
                  />
                )}
              </div>
            )}

            {slide.type === 'screens' && (
              <div className="relative z-10 h-full flex flex-col justify-center">
                <h2 className="text-lg sm:text-2xl font-bold text-center mb-4" style={{ color: headingHex }}>
                  {slide.title}
                </h2>
                {slide.screenshots?.length ? (
                  <div className="grid grid-cols-2 gap-4 items-center">
                    {slide.screenshots.slice(0, 2).map((sc, i) => (
                      <img
                        key={i}
                        src={sc.dataUrl}
                        alt={sc.caption || sc.name}
                        className="max-h-64 w-full object-contain bg-white border border-slate-200 rounded"
                      />
                    ))}
                  </div>
                ) : (
                  <ul className="list-disc pl-8 space-y-2.5 text-xs sm:text-base">
                    {(slide.fallbackSummary || []).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {slide.type === 'thankyou' && (
              <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
                <p className="text-4xl sm:text-5xl font-bold italic" style={{ color: headingHex }}>
                  Thank You
                </p>
                <p className="mt-3 text-sm sm:text-base font-medium" style={{ color: secondaryHex }}>
                  {slide.subtitle}
                </p>
              </div>
            )}

            {slide.type === 'content' && (
              <div className="relative z-10 my-auto space-y-4">
                <h2
                  className={`text-xl sm:text-2xl font-bold ${
                    slide.alignTitle === 'right'
                      ? 'text-right'
                      : slide.headingColor === 'green' && isClassic
                      ? 'text-center'
                      : 'text-left'
                  }`}
                  style={{ color: headingHex }}
                >
                  {slide.title}
                </h2>
                <ul className="list-disc pl-7 space-y-2 text-xs sm:text-[15.5px]">
                  {(slide.bullets || []).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {!isClassic && slide.type !== 'cjits-title' && (
              <div className="relative z-10 text-right text-[10px] pt-1" style={{ color: mutedHex }}>
                {deck.projectName} | Slide {activeIdx + 1}
              </div>
            )}
          </div>

          {/* Slide Navigation + Inline Editor / Speaker Notes */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={activeIdx === 0}
                onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-xs font-semibold text-slate-500">
                Slide {activeIdx + 1} / {deck.slides.length}
              </span>
              <button
                type="button"
                disabled={activeIdx === deck.slides.length - 1}
                onClick={() => setActiveIdx((i) => Math.min(deck.slides.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {editing ? (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Slide Title
                  </label>
                  <input
                    type="text"
                    value={slide.title}
                    onChange={(e) => updateCurrentSlide({ title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
                {slide.bullets && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Slide Bullets (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={(slide.bullets || []).join('\n')}
                      onChange={(e) =>
                        updateCurrentSlide({
                          bullets: e.target.value.split(/\r?\n/).filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                )}
                {slide.paragraphs && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Slide Paragraphs (blank line between paragraphs)
                    </label>
                    <textarea
                      rows={4}
                      value={(slide.paragraphs || []).join('\n\n')}
                      onChange={(e) =>
                        updateCurrentSlide({
                          paragraphs: e.target.value.split(/\n{2,}/).filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                )}
              </div>
            ) : null}

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Presenter / Viva Notes
              </label>
              <textarea
                rows={2}
                value={slide.notes || ''}
                onChange={(e) => updateCurrentSlide({ notes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
