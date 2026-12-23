import React, { useState } from 'react';
import {
  ChevronDown,
  List,
  ListOrdered,
} from 'lucide-react';

const FONT_FAMILIES = [
  { label: 'Times New Roman', value: "'Times New Roman',Times,serif" },
  { label: 'Calibri', value: 'Calibri,Arial,sans-serif' },
  { label: 'Arial', value: 'Arial,Helvetica,sans-serif' },
  { label: 'Georgia', value: 'Georgia,serif' },
  { label: 'Cambria', value: 'Cambria,Georgia,serif' },
  { label: 'Verdana', value: 'Verdana,sans-serif' },
  { label: 'Courier New', value: "'Courier New',monospace" },
];

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36];

const HIGHLIGHT_SWATCHES = [
  { label: 'Yellow', color: '#ffff00' },
  { label: 'Bright Green', color: '#00ff00' },
  { label: 'Turquoise', color: '#00ffff' },
  { label: 'Pink', color: '#ff99cc' },
  { label: 'Orange', color: '#fed7aa' },
  { label: 'Light Blue', color: '#bfdbfe' },
  { label: 'No Color', color: 'transparent' },
];

const TEXT_COLOR_SWATCHES = [
  '#000000', '#1f2937', '#334155', '#64748b',
  '#c00000', '#ff0000', '#ea580c', '#d97706',
  '#ca8a04', '#16a34a', '#0284c7', '#1d4ed8',
  '#2b579a', '#4338ca', '#7e22ce', '#be185d',
];

const STYLE_PRESETS = [
  { id: 'normal', label: 'Normal', previewStyle: 'text-[11px] text-slate-800' },
  { id: 'nospacing', label: 'No Spacing', previewStyle: 'text-[11px] text-slate-800 leading-none' },
  { id: 'chapter', label: 'Heading 1', previewStyle: 'text-[12px] font-bold text-[#2B579A] uppercase' },
  { id: 'section', label: 'Heading 2', previewStyle: 'text-[11.5px] font-bold text-[#2F5597]' },
  { id: 'subsection', label: 'Heading 3', previewStyle: 'text-[11px] font-semibold text-[#1F3864]' },
  { id: 'quote', label: 'Quote', previewStyle: 'text-[11px] italic text-slate-600' },
];

/**
 * Exact Microsoft Word 2-row white Mini Toolbar popup rendered above selected text.
 * Uses savedSelection helpers so clicking any dropdown never drops the highlight.
 */
export function WordMiniToolbar({
  pos,
  fontFamily,
  fontSize,
  textColor,
  highlightColor,
  activeFormats,
  formatPainterActive,
  onFormat,
  onStylePatch,
  onBlockStyle,
  onChangeTextColor,
  onChangeHighlight,
  onToggleFormatPainter,
  onRestoreSelection,
}) {
  const [openMenu, setOpenMenu] = useState(null); // null | 'highlight' | 'color' | 'styles'

  if (!pos) return null;

  const stop = (e) => e.preventDefault();

  const handleGrow = (e) => {
    e.preventDefault();
    onRestoreSelection?.();
    const cur = Math.round(fontSize || 12);
    const next = FONT_SIZES.find((s) => s > cur) || Math.min(72, cur + 2);
    onStylePatch({ fontSize: next });
  };

  const handleShrink = (e) => {
    e.preventDefault();
    onRestoreSelection?.();
    const cur = Math.round(fontSize || 12);
    const smaller = [...FONT_SIZES].reverse().find((s) => s < cur);
    const next = smaller || Math.max(8, cur - 1);
    onStylePatch({ fontSize: next });
  };

  const activeFontLabel =
    FONT_FAMILIES.find((f) => f.value === fontFamily)?.value || fontFamily || FONT_FAMILIES[0].value;

  return (
    <div
      data-mini-toolbar="true"
      className="floating-toolbar-anim fixed z-[9999] bg-white border border-[#B8C4D4] shadow-[0_6px_20px_rgba(15,23,42,0.18)] rounded-[2px] select-none flex items-stretch text-[#1F2937]"
      style={{
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        transform: 'translateX(-50%)',
        fontFamily: "'Segoe UI', Inter, system-ui, sans-serif",
      }}
      onMouseDown={(e) => {
        if (e.target.tagName !== 'SELECT' && e.target.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }}
    >
      {/* Left 2-row formatting area */}
      <div className="flex flex-col">
        {/* Row 1: Font | Size | A^ | Av | Format Painter */}
        <div className="flex items-center gap-0.5 px-1.5 pt-1 pb-0.5 border-b border-[#E5E9F0]">
          <select
            value={activeFontLabel}
            onMouseDown={() => onRestoreSelection?.()}
            onChange={(e) => {
              onRestoreSelection?.();
              onStylePatch({ fontFamily: e.target.value });
            }}
            title="Font"
            className="h-[22px] px-1 text-[11.5px] bg-white border border-[#C6CFD9] rounded-[1px] hover:border-[#2B579A] focus:outline-none focus:border-[#2B579A] max-w-[116px] cursor-pointer"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            value={FONT_SIZES.includes(Math.round(fontSize)) ? Math.round(fontSize) : 12}
            onMouseDown={() => onRestoreSelection?.()}
            onChange={(e) => {
              onRestoreSelection?.();
              onStylePatch({ fontSize: Number(e.target.value) });
            }}
            title="Font Size"
            className="h-[22px] w-[42px] px-0.5 text-[11.5px] bg-white border border-[#C6CFD9] rounded-[1px] hover:border-[#2B579A] focus:outline-none focus:border-[#2B579A] cursor-pointer"
          >
            {FONT_SIZES.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>

          <button
            type="button"
            onMouseDown={handleGrow}
            title="Increase Font Size"
            className="h-[22px] w-[24px] flex items-center justify-center rounded-[2px] hover:bg-[#D5E1F2] text-[12px] font-semibold cursor-pointer"
          >
            A<sup className="text-[8px] leading-none -ml-[1px]">^</sup>
          </button>

          <button
            type="button"
            onMouseDown={handleShrink}
            title="Decrease Font Size"
            className="h-[22px] w-[24px] flex items-center justify-center rounded-[2px] hover:bg-[#D5E1F2] text-[10.5px] font-semibold cursor-pointer"
          >
            A<sup className="text-[7px] leading-none -ml-[1px]">v</sup>
          </button>

          <button
            type="button"
            onMouseDown={(e) => {
              stop(e);
              onToggleFormatPainter?.();
            }}
            title="Format Painter (copy formatting to next click)"
            className={`h-[22px] w-[24px] flex items-center justify-center rounded-[2px] cursor-pointer ${
              formatPainterActive ? 'bg-[#C5D8F1] ring-1 ring-[#2B579A]' : 'hover:bg-[#D5E1F2]'
            }`}
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none">
              <path d="M9.5 2L14 6.5L12.5 8L8 3.5L9.5 2Z" fill="#D97706" stroke="#92400E" strokeWidth="0.7" />
              <path d="M8 3.5L4.5 7L9 11.5L12.5 8" fill="#FDE68A" stroke="#92400E" strokeWidth="0.7" />
              <path d="M4.5 7L2 13L3 14L9 11.5" fill="#94A3B8" stroke="#475569" strokeWidth="0.7" />
            </svg>
          </button>
        </div>

        {/* Row 2: B | I | U | Highlight | Font Color | Bullets | Numbering */}
        <div className="flex items-center gap-0.5 px-1.5 pt-0.5 pb-1 relative">
          <button
            type="button"
            onMouseDown={(e) => {
              stop(e);
              onRestoreSelection?.();
              onFormat('bold');
            }}
            title="Bold (Ctrl+B)"
            className={`h-[22px] w-[23px] flex items-center justify-center rounded-[2px] font-bold text-[12px] font-serif cursor-pointer ${
              activeFormats?.bold ? 'bg-[#C5D8F1] text-[#1D3F72]' : 'hover:bg-[#D5E1F2]'
            }`}
          >
            B
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              stop(e);
              onRestoreSelection?.();
              onFormat('italic');
            }}
            title="Italic (Ctrl+I)"
            className={`h-[22px] w-[23px] flex items-center justify-center rounded-[2px] italic text-[12px] font-serif cursor-pointer ${
              activeFormats?.italic ? 'bg-[#C5D8F1] text-[#1D3F72]' : 'hover:bg-[#D5E1F2]'
            }`}
          >
            I
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              stop(e);
              onRestoreSelection?.();
              onFormat('underline');
            }}
            title="Underline (Ctrl+U)"
            className={`h-[22px] w-[23px] flex items-center justify-center rounded-[2px] underline text-[12px] font-serif cursor-pointer ${
              activeFormats?.underline ? 'bg-[#C5D8F1] text-[#1D3F72]' : 'hover:bg-[#D5E1F2]'
            }`}
          >
            U
          </button>

          {/* Highlight split button */}
          <div className="relative flex items-center">
            <button
              type="button"
              onMouseDown={(e) => {
                stop(e);
                onRestoreSelection?.();
                const col = highlightColor && highlightColor !== 'transparent' ? highlightColor : '#ffff00';
                onChangeHighlight(col);
              }}
              title="Text Highlight Color"
              className="h-[22px] w-[22px] flex flex-col items-center justify-center rounded-l-[2px] hover:bg-[#D5E1F2] cursor-pointer"
            >
              <span className="text-[10px] font-bold leading-none">ab</span>
              <span
                className="w-3.5 h-[3px] mt-[1px]"
                style={{
                  backgroundColor:
                    highlightColor && highlightColor !== 'transparent' ? highlightColor : '#ffff00',
                }}
              />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                stop(e);
                setOpenMenu((m) => (m === 'highlight' ? null : 'highlight'));
              }}
              title="More highlight colors"
              className="h-[22px] w-[12px] flex items-center justify-center rounded-r-[2px] hover:bg-[#D5E1F2] cursor-pointer"
            >
              <ChevronDown className="w-2.5 h-2.5 text-slate-600" />
            </button>
            {openMenu === 'highlight' && (
              <div className="absolute top-[24px] left-0 z-50 bg-white border border-[#B8C4D4] shadow-lg rounded-[2px] p-1.5 grid grid-cols-4 gap-1 w-[112px]">
                {HIGHLIGHT_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    title={sw.label}
                    onMouseDown={(e) => {
                      stop(e);
                      onRestoreSelection?.();
                      onChangeHighlight(sw.color);
                      setOpenMenu(null);
                    }}
                    className="w-5 h-5 border border-slate-300 hover:scale-110 transition cursor-pointer"
                    style={{
                      backgroundColor: sw.color === 'transparent' ? '#ffffff' : sw.color,
                      backgroundImage:
                        sw.color === 'transparent'
                          ? 'linear-gradient(135deg, transparent 45%, #ef4444 45%, #ef4444 55%, transparent 55%)'
                          : undefined,
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Font Color split button */}
          <div className="relative flex items-center">
            <button
              type="button"
              onMouseDown={(e) => {
                stop(e);
                onRestoreSelection?.();
                onChangeTextColor(textColor || '#c00000');
              }}
              title="Font Color"
              className="h-[22px] w-[22px] flex flex-col items-center justify-center rounded-l-[2px] hover:bg-[#D5E1F2] cursor-pointer"
            >
              <span className="text-[11px] font-bold leading-none font-serif">A</span>
              <span
                className="w-3.5 h-[3px] mt-[1px]"
                style={{ backgroundColor: textColor || '#c00000' }}
              />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                stop(e);
                setOpenMenu((m) => (m === 'color' ? null : 'color'));
              }}
              title="More font colors"
              className="h-[22px] w-[12px] flex items-center justify-center rounded-r-[2px] hover:bg-[#D5E1F2] cursor-pointer"
            >
              <ChevronDown className="w-2.5 h-2.5 text-slate-600" />
            </button>
            {openMenu === 'color' && (
              <div className="absolute top-[24px] left-0 z-50 bg-white border border-[#B8C4D4] shadow-lg rounded-[2px] p-1.5 w-[118px] space-y-1.5">
                <div className="grid grid-cols-4 gap-1">
                  {TEXT_COLOR_SWATCHES.map((col) => (
                    <button
                      key={col}
                      type="button"
                      title={col}
                      onMouseDown={(e) => {
                        stop(e);
                        onRestoreSelection?.();
                        onChangeTextColor(col);
                        setOpenMenu(null);
                      }}
                      className="w-5 h-5 border border-slate-200 hover:scale-110 transition cursor-pointer"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between text-[10.5px] text-slate-600 pt-1 border-t border-slate-100 cursor-pointer">
                  <span>Custom...</span>
                  <input
                    type="color"
                    value={textColor || '#000000'}
                    onChange={(e) => {
                      onRestoreSelection?.();
                      onChangeTextColor(e.target.value);
                      setOpenMenu(null);
                    }}
                    className="w-4 h-4 border-0 p-0 cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>

          <span className="w-px h-4 bg-[#D8E0EB] mx-0.5" />

          <button
            type="button"
            onMouseDown={(e) => {
              stop(e);
              onRestoreSelection?.();
              onFormat('insertUnorderedList');
            }}
            title="Bullets"
            className="h-[22px] w-[23px] flex items-center justify-center rounded-[2px] hover:bg-[#D5E1F2] cursor-pointer"
          >
            <List className="w-3.5 h-3.5 text-slate-700" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => {
              stop(e);
              onRestoreSelection?.();
              onFormat('insertOrderedList');
            }}
            title="Numbering"
            className="h-[22px] w-[23px] flex items-center justify-center rounded-[2px] hover:bg-[#D5E1F2] cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5 text-slate-700" />
          </button>
        </div>
      </div>

      {/* Right tall Styles button matching exact MS Word Mini Toolbar */}
      <div className="relative border-l border-[#D8E0EB] flex items-center">
        <button
          type="button"
          onMouseDown={(e) => {
            stop(e);
            setOpenMenu((m) => (m === 'styles' ? null : 'styles'));
          }}
          title="Styles"
          className="h-full px-2 flex flex-col items-center justify-center hover:bg-[#D5E1F2] rounded-r-[2px] cursor-pointer"
        >
          <span className="text-[19px] leading-none font-serif font-semibold text-[#2B579A]">A</span>
          <span className="flex items-center gap-0.5 text-[10px] text-slate-700 mt-0.5">
            <span>Styles</span>
            <ChevronDown className="w-2.5 h-2.5" />
          </span>
        </button>

        {openMenu === 'styles' && (
          <div className="absolute top-full right-0 mt-1 z-50 bg-white border border-[#B8C4D4] shadow-lg rounded-[2px] p-1 w-[138px] space-y-0.5">
            {STYLE_PRESETS.map((st) => (
              <button
                key={st.id}
                type="button"
                onMouseDown={(e) => {
                  stop(e);
                  onRestoreSelection?.();
                  onBlockStyle?.(st.id);
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2 py-1 rounded-[2px] hover:bg-[#D5E1F2] flex items-center justify-between cursor-pointer"
              >
                <span className={st.previewStyle}>{st.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
