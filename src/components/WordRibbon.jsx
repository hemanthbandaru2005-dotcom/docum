import React, { useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ArrowUpAZ,
  BookOpen,
  Calendar,
  CaseSensitive,
  Check,
  ChevronDown,
  ClipboardPaste,
  Columns2,
  Copy,
  Download,
  Edit3,
  Eraser,
  Eye,
  FileBarChart,
  FileCheck,
  FileDown,
  FilePlus,
  GripVertical,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Omega,
  PaintBucket,
  PanelLeft,
  Pilcrow,
  Printer,
  Redo2,
  Replace,
  Ruler,
  Save,
  Scissors,
  ScissorsLineDashed,
  Search,
  Sparkles,
  SpellCheck,
  Square,
  Stamp,
  Subscript,
  Superscript,
  Table2,
  Trash2,
  Undo2,
  WrapText,
  ZoomIn,
  ZoomOut,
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

const HIGHLIGHT_OPTIONS = [
  { label: 'Yellow', color: '#ffff00' },
  { label: 'Green', color: '#bbf7d0' },
  { label: 'Cyan', color: '#bae6fd' },
  { label: 'Orange', color: '#fed7aa' },
  { label: 'Pink', color: '#fbcfe8' },
  { label: 'No Color', color: 'transparent' },
];

const SHADING_OPTIONS = [
  { label: 'None', color: 'transparent' },
  { label: 'Light Gray', color: '#f1f5f9' },
  { label: 'Soft Blue', color: '#eff6ff' },
  { label: 'Soft Amber', color: '#fffbeb' },
  { label: 'Soft Green', color: '#f0fdf4' },
];

const SYMBOLS = ['α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'π', 'σ', 'Ω', '→', '←', '↔', '≤', '≥', '≠', '±', '×', '÷', '°', '©', '®', '™', '•', '✓', '§'];

const STYLE_GALLERY = [
  { id: 'normal', name: 'Normal', cls: 'text-[12px] text-slate-800 font-serif' },
  { id: 'nospacing', name: 'No Spacing', cls: 'text-[12px] text-slate-800 leading-none font-serif' },
  { id: 'chapter', name: 'Heading 1', cls: 'text-[13px] font-bold text-[#2B579A] uppercase font-serif' },
  { id: 'section', name: 'Heading 2', cls: 'text-[12px] font-bold text-[#2F5597] font-serif' },
  { id: 'subsection', name: 'Heading 3', cls: 'text-[11.5px] font-bold text-[#1F3864] font-serif' },
  { id: 'quote', name: 'Quote', cls: 'text-[11.5px] italic text-slate-600 font-serif' },
];

const DOC_THEMES = [
  { id: 'classic', label: 'Academic', colors: ['#111827', '#334155', '#64748b'], accent: '#111827' },
  { id: 'wordblue', label: 'Word Blue', colors: ['#2B579A', '#2F5597', '#5B9BD5'], accent: '#2B579A' },
  { id: 'slate', label: 'Executive', colors: ['#0F172A', '#334155', '#EA580C'], accent: '#0F172A' },
  { id: 'emerald', label: 'Forest', colors: ['#064E3B', '#047857', '#10B981'], accent: '#065F46' },
];

function Group({ label, children }) {
  return (
    <div className="flex flex-col justify-between px-2.5 border-r border-[#D8E0EB] last:border-r-0 shrink-0">
      <div className="flex items-center gap-1 min-h-[54px]">{children}</div>
      <div className="text-[10px] text-[#64748B] text-center leading-tight pt-0.5 select-none">
        {label}
      </div>
    </div>
  );
}

/**
 * Classic Microsoft Word Blue Title Bar + Full Grouped White Ribbon.
 * Keeps every control crisp, calm, and grouped like MS Word (zero visual clutter).
 */
export function WordRibbon({
  title,
  pageCount,
  wordCount,
  isEditMode,
  ribbonTab,
  setRibbonTab,
  savedNotice,
  exportingKind,
  fontFamily,
  fontSize,
  lineSpacing,
  blockStyle,
  textColor,
  highlightColor,
  activeFormats,
  formatPainterActive,
  dragMode,
  orientation,
  marginsPreset,
  columnsCount,
  pageBorderStyle,
  pageBorderColor,
  pageColor,
  watermarkText,
  runningHeader,
  runningFooter,
  pageNumPosition,
  showFormattingMarks,
  showRuler,
  showNavPane,
  spellCheckOn,
  docThemeId,
  zoom,
  canUndoCleanup,
  findQuery,
  replaceQuery,
  replaceNotice,
  insideTableEl,
  selectedFigureEl,
  selectedBlockKind,
  selectedFigureScale,
  selectedFigureWrap,
  selectedFigureCrop,
  onToggleEditMode,
  onSave,
  onPrint,
  onOpenPdfModal,
  onExportDocx,
  onExportPdf,
  onExecFormat,
  onPaste,
  onStylePatch,
  onBlockStyle,
  onCycleCase,
  onToggleFormatPainter,
  onSetHighlight,
  onSetTextColor,
  onSetShading,
  onSetParaBorder,
  onSortSelection,
  onToggleFormattingMarks,
  onToggleDragMode,
  onRemoveExtraSpaces,
  onUndoRemoveSpaces,
  onSelectAll,
  onInsertPageBreak,
  onInsertBlankPage,
  onInsertSectionBreak,
  onInsertImage,
  onInsertTableSize,
  onInsertTextBox,
  onInsertDateTime,
  onInsertSymbol,
  onOpenHyperlink,
  onSetOrientation,
  onSetMarginsPreset,
  onSetColumnsCount,
  onSetPageBorderStyle,
  onSetPageBorderColor,
  onSetPageColor,
  onSetWatermarkText,
  onSetRunningHeader,
  onSetRunningFooter,
  onSetPageNumPosition,
  onSetDocTheme,
  onUpdateToc,
  onUpdateLof,
  onInsertCitation,
  onInsertCaption,
  onToggleSpellCheck,
  onOpenStats,
  onSetFindQuery,
  onSetReplaceQuery,
  onFindNext,
  onReplaceAll,
  onInsertComment,
  onToggleNavPane,
  onToggleRuler,
  onSetZoom,
  onAddTableRow,
  onDeleteTableRow,
  onAddTableColumn,
  onDeleteTableColumn,
  onMergeTableCellRight,
  onSplitTableCell,
  onDeleteSelectedBlock,
  onMoveSelectedBlock,
  onSetFigureWrap,
  onSetFigureCrop,
  onResizeSelectedFigure,
  onFitDiagramToPage,
  onRestoreSelection,
}) {
  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [symbolMenuOpen, setSymbolMenuOpen] = useState(false);
  const [hoverTable, setHoverTable] = useState({ r: 3, c: 3 });

  const stop = (e) => e.preventDefault();

  const TABS = [
    { id: 'file', label: 'FILE' },
    { id: 'home', label: 'HOME' },
    { id: 'insert', label: 'INSERT' },
    { id: 'design', label: 'DESIGN' },
    { id: 'layout', label: 'PAGE LAYOUT' },
    { id: 'references', label: 'REFERENCES' },
    { id: 'review', label: 'REVIEW' },
    { id: 'view', label: 'VIEW' },
  ];

  const handleGrowFont = (e) => {
    stop(e);
    onRestoreSelection?.();
    const cur = Math.round(fontSize || 12);
    const next = FONT_SIZES.find((s) => s > cur) || Math.min(72, cur + 2);
    onStylePatch({ fontSize: next });
  };

  const handleShrinkFont = (e) => {
    stop(e);
    onRestoreSelection?.();
    const cur = Math.round(fontSize || 12);
    const prev = [...FONT_SIZES].reverse().find((s) => s < cur) || Math.max(8, cur - 1);
    onStylePatch({ fontSize: prev });
  };

  const smallBtn = (active = false) =>
    `h-[24px] px-1.5 inline-flex items-center justify-center rounded-[2px] border border-transparent text-[#1F2937] transition cursor-pointer ${
      active
        ? 'bg-[#C5D8F1] border-[#8FAAD4] text-[#1D3F72]'
        : 'hover:bg-[#D5E1F2] hover:border-[#B6C8E3]'
    }`;

  const bigBtn = (active = false) =>
    `h-[52px] min-w-[46px] px-2 flex flex-col items-center justify-center gap-0.5 rounded-[2px] border border-transparent text-[11px] leading-tight text-[#1F2937] transition cursor-pointer ${
      active
        ? 'bg-[#C5D8F1] border-[#8FAAD4] text-[#1D3F72]'
        : 'hover:bg-[#D5E1F2] hover:border-[#B6C8E3]'
    }`;

  return (
    <div
      data-word-ribbon="true"
      className="sticky top-0 z-30 border border-[#C6CFD9] rounded-[3px] shadow-md overflow-visible bg-[#FFFFFF]"
      style={{ fontFamily: "'Segoe UI', Inter, system-ui, sans-serif" }}
    >
      {/* Classic MS Word Blue Title Bar */}
      <div className="bg-[#2B579A] text-white h-[34px] px-3 flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onSave}
            title="Save (Ctrl+S)"
            className="w-6 h-6 rounded-[2px] hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!isEditMode}
            onMouseDown={(e) => {
              stop(e);
              onExecFormat('undo');
            }}
            title="Undo (Ctrl+Z)"
            className="w-6 h-6 rounded-[2px] hover:bg-white/15 disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!isEditMode}
            onMouseDown={(e) => {
              stop(e);
              onExecFormat('redo');
            }}
            title="Redo (Ctrl+Y)"
            className="w-6 h-6 rounded-[2px] hover:bg-white/15 disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onPrint}
            title="Print (Ctrl+P)"
            className="w-6 h-6 rounded-[2px] hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="text-[12px] font-normal truncate px-2 text-white/95">
          {title} — Microsoft Word Studio ({pageCount} Pages • {wordCount.toLocaleString()} words)
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {savedNotice && (
            <span className="text-[11px] font-semibold bg-emerald-500/25 border border-emerald-300/40 px-2 py-0.5 rounded-[2px]">
              Saved
            </span>
          )}
          <button
            type="button"
            onClick={onToggleEditMode}
            className={`h-[24px] px-3 rounded-[2px] text-[11.5px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
              isEditMode
                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                : 'bg-white text-[#2B579A] hover:bg-blue-50'
            }`}
          >
            {isEditMode ? (
              <>
                <Check className="w-3 h-3" />
                <span>Done</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3 h-3" />
                <span>Edit</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* MS Word Tab Strip */}
      <div className="bg-[#2B579A] px-1 pt-0.5 flex items-center gap-0.5 overflow-x-auto select-none">
        {TABS.map((t) => {
          const isFile = t.id === 'file';
          const isActive = ribbonTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setRibbonTab(t.id)}
              className={`px-3 py-1.5 text-[11.5px] tracking-wide whitespace-nowrap transition cursor-pointer ${
                isFile
                  ? isActive
                    ? 'bg-white text-[#2B579A] font-semibold'
                    : 'bg-[#1D4073] text-white hover:bg-[#17335D] font-semibold'
                  : isActive
                  ? 'bg-white text-[#2B579A] font-semibold rounded-t-[2px]'
                  : 'text-white/90 hover:bg-white/15 font-normal rounded-t-[2px]'
              }`}
            >
              {t.label}
            </button>
          );
        })}

        <div className="ml-auto flex items-center gap-1 pr-2 pb-1 shrink-0">
          <button
            type="button"
            onClick={onOpenPdfModal}
            className="h-[22px] px-2 rounded-[2px] bg-white/15 hover:bg-white/25 text-white text-[11px] inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            <span className="hidden sm:inline">Preview PDF</span>
          </button>
          <button
            type="button"
            disabled={exportingKind === 'docx'}
            onClick={onExportDocx}
            className="h-[22px] px-2 rounded-[2px] bg-white/15 hover:bg-white/25 text-white text-[11px] inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          >
            <FileDown className="w-3 h-3" />
            <span>{exportingKind === 'docx' ? '...' : '.DOCX'}</span>
          </button>
          <button
            type="button"
            disabled={exportingKind === 'pdf'}
            onClick={onExportPdf}
            className="h-[22px] px-2 rounded-[2px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>{exportingKind === 'pdf' ? '...' : '.PDF'}</span>
          </button>
        </div>
      </div>

      {/* Ribbon Content Area */}
      <div className="bg-[#FFFFFF] border-b border-[#C6CFD9] px-1 py-1.5 min-h-[82px] flex items-stretch overflow-x-auto">
        {ribbonTab === 'file' ? (
          <div className="flex items-center gap-2 px-3 py-1">
            <button type="button" onClick={onSave} className={bigBtn()}>
              <Save className="w-5 h-5 text-[#2B579A]" />
              <span>Save</span>
            </button>
            <button type="button" onClick={onPrint} className={bigBtn()}>
              <Printer className="w-5 h-5 text-[#2B579A]" />
              <span>Print</span>
            </button>
            <button type="button" onClick={onOpenPdfModal} className={bigBtn()}>
              <Eye className="w-5 h-5 text-[#2B579A]" />
              <span>PDF Check</span>
            </button>
            <button
              type="button"
              disabled={exportingKind === 'docx'}
              onClick={onExportDocx}
              className={bigBtn()}
            >
              <FileDown className="w-5 h-5 text-[#2B579A]" />
              <span>Export DOCX</span>
            </button>
            <button
              type="button"
              disabled={exportingKind === 'pdf'}
              onClick={onExportPdf}
              className={bigBtn()}
            >
              <Download className="w-5 h-5 text-[#C00000]" />
              <span>Export PDF</span>
            </button>
            <div className="pl-4 ml-2 border-l border-[#D8E0EB] text-[11.5px] text-slate-600 space-y-0.5">
              <p><strong className="text-slate-800">Document:</strong> {title}</p>
              <p><strong className="text-slate-800">Paper:</strong> A4 (210 × 297 mm) • Academic 1.5&quot; left binding margin</p>
              <p><strong className="text-slate-800">Stats:</strong> {pageCount} pages • {wordCount.toLocaleString()} words • Status: {isEditMode ? 'Editing' : 'Read-only'}</p>
            </div>
          </div>
        ) : ribbonTab === 'view' ? (
          <>
            <Group label="Views">
              <button
                type="button"
                onClick={() => isEditMode && onToggleEditMode()}
                className={bigBtn(!isEditMode)}
              >
                <BookOpen className="w-5 h-5 text-[#2B579A]" />
                <span>Read Mode</span>
              </button>
              <button
                type="button"
                onClick={() => !isEditMode && onToggleEditMode()}
                className={bigBtn(isEditMode)}
              >
                <Edit3 className="w-5 h-5 text-[#2B579A]" />
                <span>Print Layout</span>
              </button>
            </Group>
            <Group label="Show">
              <button
                type="button"
                onClick={onToggleRuler}
                className={bigBtn(showRuler)}
              >
                <Ruler className="w-5 h-5 text-[#2B579A]" />
                <span>Ruler</span>
              </button>
              <button
                type="button"
                onClick={onToggleNavPane}
                className={bigBtn(showNavPane)}
              >
                <PanelLeft className="w-5 h-5 text-[#2B579A]" />
                <span>Nav Pane</span>
              </button>
              <button
                type="button"
                onClick={onToggleFormattingMarks}
                className={bigBtn(showFormattingMarks)}
              >
                <Pilcrow className="w-5 h-5 text-[#2B579A]" />
                <span>Marks (¶)</span>
              </button>
            </Group>
            <Group label="Zoom">
              <button
                type="button"
                onClick={() => onSetZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                className={bigBtn()}
              >
                <ZoomOut className="w-5 h-5 text-[#2B579A]" />
                <span>Out</span>
              </button>
              <button type="button" onClick={() => onSetZoom(1)} className={bigBtn(zoom === 1)}>
                <span className="text-[13px] font-bold text-[#2B579A]">{Math.round(zoom * 100)}%</span>
                <span>100%</span>
              </button>
              <button
                type="button"
                onClick={() => onSetZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                className={bigBtn()}
              >
                <ZoomIn className="w-5 h-5 text-[#2B579A]" />
                <span>In</span>
              </button>
              <button type="button" onClick={() => onSetZoom(0.9)} className={bigBtn()}>
                <Maximize2 className="w-4 h-4 text-[#2B579A]" />
                <span>Fit Width</span>
              </button>
            </Group>
          </>
        ) : !isEditMode ? (
          <div className="flex items-center justify-between gap-4 px-4 w-full">
            <div className="text-[12.5px] text-slate-600">
              Document is in <strong className="text-slate-900">Read-only</strong> mode so nothing is changed accidentally. Click <strong className="text-[#2B579A]">Edit</strong> to use all Microsoft Word tools, edit front pages, resize diagrams/images, and type.
            </div>
            <button
              type="button"
              onClick={onToggleEditMode}
              className="px-4 py-2 rounded-[2px] bg-[#2B579A] hover:bg-[#1E4278] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Enable Editing</span>
            </button>
          </div>
        ) : (
          <>
            {ribbonTab === 'home' && (
              <>
                <Group label="Clipboard">
                  <button type="button" onMouseDown={onPaste} className={bigBtn()}>
                    <ClipboardPaste className="w-5 h-5 text-[#D97706]" />
                    <span>Paste</span>
                  </button>
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        stop(e);
                        onRestoreSelection?.();
                        onExecFormat('cut');
                      }}
                      className={smallBtn()}
                      title="Cut (Ctrl+X)"
                    >
                      <Scissors className="w-3.5 h-3.5 mr-1 text-slate-600" />
                      <span className="text-[11px]">Cut</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        stop(e);
                        onRestoreSelection?.();
                        onExecFormat('copy');
                      }}
                      className={smallBtn()}
                      title="Copy (Ctrl+C)"
                    >
                      <Copy className="w-3.5 h-3.5 mr-1 text-slate-600" />
                      <span className="text-[11px]">Copy</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      stop(e);
                      onToggleFormatPainter?.();
                    }}
                    className={bigBtn(formatPainterActive)}
                    title="Copy formatting from current selection and paint on next click"
                  >
                    <svg viewBox="0 0 18 18" className="w-5 h-5" fill="none">
                      <path d="M10.5 2L16 7.5L14 9.5L8.5 4L10.5 2Z" fill="#D97706" stroke="#92400E" strokeWidth="0.8" />
                      <path d="M8.5 4L4.5 8L10 13.5L14 9.5" fill="#FDE68A" stroke="#92400E" strokeWidth="0.8" />
                      <path d="M4.5 8L2 14.5L3.5 16L10 13.5" fill="#94A3B8" stroke="#475569" strokeWidth="0.8" />
                    </svg>
                    <span>Painter</span>
                  </button>
                </Group>

                <Group label="Font">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-0.5">
                      <select
                        value={
                          FONT_FAMILIES.find((f) => f.value === fontFamily)?.value ||
                          fontFamily ||
                          FONT_FAMILIES[0].value
                        }
                        onMouseDown={() => onRestoreSelection?.()}
                        onChange={(e) => {
                          onRestoreSelection?.();
                          onStylePatch({ fontFamily: e.target.value });
                        }}
                        className="h-[24px] px-1.5 text-[11.5px] border border-[#C6CFD9] rounded-[1px] bg-white max-w-[132px] cursor-pointer"
                        title="Font Family"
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
                        className="h-[24px] w-[46px] px-1 text-[11.5px] border border-[#C6CFD9] rounded-[1px] bg-white cursor-pointer"
                        title="Font Size"
                      >
                        {FONT_SIZES.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                      <button type="button" onMouseDown={handleGrowFont} className={smallBtn()} title="Increase Font Size">
                        <span className="font-semibold text-[12px]">A<sup className="text-[8px]">^</sup></span>
                      </button>
                      <button type="button" onMouseDown={handleShrinkFont} className={smallBtn()} title="Decrease Font Size">
                        <span className="font-semibold text-[11px]">A<sup className="text-[7px]">v</sup></span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onCycleCase();
                        }}
                        className={smallBtn()}
                        title="Change Case (UPPER / lower / Title)"
                      >
                        <CaseSensitive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('removeFormat');
                        }}
                        className={smallBtn()}
                        title="Clear All Formatting"
                      >
                        <Eraser className="w-3.5 h-3.5 text-[#C00000]" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('bold');
                        }}
                        className={`${smallBtn(activeFormats?.bold)} w-[24px] font-bold font-serif`}
                        title="Bold (Ctrl+B)"
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('italic');
                        }}
                        className={`${smallBtn(activeFormats?.italic)} w-[24px] italic font-serif`}
                        title="Italic (Ctrl+I)"
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('underline');
                        }}
                        className={`${smallBtn(activeFormats?.underline)} w-[24px] underline font-serif`}
                        title="Underline (Ctrl+U)"
                      >
                        U
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('strikeThrough');
                        }}
                        className={`${smallBtn(activeFormats?.strikeThrough)} w-[24px] line-through font-serif`}
                        title="Strikethrough"
                      >
                        ab
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('subscript');
                        }}
                        className={smallBtn()}
                        title="Subscript"
                      >
                        <Subscript className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('superscript');
                        }}
                        className={smallBtn()}
                        title="Superscript"
                      >
                        <Superscript className="w-3.5 h-3.5" />
                      </button>

                      <select
                        value={highlightColor}
                        onMouseDown={() => onRestoreSelection?.()}
                        onChange={(e) => {
                          onRestoreSelection?.();
                          onSetHighlight(e.target.value);
                        }}
                        className="h-[24px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white cursor-pointer"
                        title="Text Highlight Color"
                      >
                        {HIGHLIGHT_OPTIONS.map((h) => (
                          <option key={h.label} value={h.color}>
                            Hi: {h.label}
                          </option>
                        ))}
                      </select>

                      <label
                        className="h-[24px] px-1 inline-flex items-center gap-1 border border-[#C6CFD9] rounded-[1px] bg-white cursor-pointer"
                        title="Font Color"
                      >
                        <span className="font-serif font-bold text-[12px] leading-none" style={{ borderBottom: `3px solid ${textColor}` }}>
                          A
                        </span>
                        <input
                          type="color"
                          value={textColor}
                          onChange={(e) => {
                            onRestoreSelection?.();
                            onSetTextColor(e.target.value);
                          }}
                          className="w-3.5 h-3.5 p-0 border-0 cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                </Group>

                <Group label="Paragraph">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('insertUnorderedList');
                        }}
                        className={smallBtn()}
                        title="Bullets"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('insertOrderedList');
                        }}
                        className={smallBtn()}
                        title="Numbering"
                      >
                        <ListOrdered className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('outdent');
                        }}
                        className={smallBtn()}
                        title="Decrease Indent"
                      >
                        <IndentDecrease className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onExecFormat('indent');
                        }}
                        className={smallBtn()}
                        title="Increase Indent"
                      >
                        <IndentIncrease className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onSortSelection();
                        }}
                        className={smallBtn()}
                        title="Sort selected list / lines A→Z"
                      >
                        <ArrowUpAZ className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onToggleFormattingMarks();
                        }}
                        className={smallBtn(showFormattingMarks)}
                        title="Show/Hide Formatting Marks (¶)"
                      >
                        <Pilcrow className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {[
                        { id: 'left', icon: AlignLeft, title: 'Align Left' },
                        { id: 'center', icon: AlignCenter, title: 'Center' },
                        { id: 'right', icon: AlignRight, title: 'Align Right' },
                        { id: 'justify', icon: AlignJustify, title: 'Justify' },
                      ].map((al) => {
                        const Icon = al.icon;
                        return (
                          <button
                            key={al.id}
                            type="button"
                            onMouseDown={(e) => {
                              stop(e);
                              onRestoreSelection?.();
                              onStylePatch({ align: al.id });
                            }}
                            className={smallBtn()}
                            title={al.title}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                      <select
                        value={lineSpacing}
                        onMouseDown={() => onRestoreSelection?.()}
                        onChange={(e) => {
                          onRestoreSelection?.();
                          onStylePatch({ lineSpacing: Number(e.target.value) });
                        }}
                        className="h-[24px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white cursor-pointer"
                        title="Line Spacing"
                      >
                        {[1.0, 1.15, 1.5, 2.0, 2.5].map((ls) => (
                          <option key={ls} value={ls}>
                            {ls}
                          </option>
                        ))}
                      </select>
                      <select
                        defaultValue="transparent"
                        onChange={(e) => onSetShading(e.target.value)}
                        className="h-[24px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white cursor-pointer"
                        title="Paragraph Shading"
                      >
                        {SHADING_OPTIONS.map((sh) => (
                          <option key={sh.label} value={sh.color}>
                            Fill: {sh.label}
                          </option>
                        ))}
                      </select>
                      <select
                        defaultValue="none"
                        onChange={(e) => onSetParaBorder(e.target.value)}
                        className="h-[24px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white cursor-pointer"
                        title="Paragraph Border"
                      >
                        <option value="none">Border: None</option>
                        <option value="bottom">Bottom</option>
                        <option value="box">Outside Box</option>
                      </select>
                    </div>
                  </div>
                </Group>

                <Group label="Styles">
                  <div className="flex items-center gap-1">
                    {STYLE_GALLERY.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onMouseDown={(e) => {
                          stop(e);
                          onRestoreSelection?.();
                          onBlockStyle(st.id);
                        }}
                        className={`h-[48px] w-[72px] px-1.5 rounded-[2px] border flex flex-col items-center justify-center text-center transition cursor-pointer ${
                          blockStyle === st.id
                            ? 'bg-[#EAF1FA] border-[#2B579A]'
                            : 'bg-white border-[#D8E0EB] hover:bg-[#F1F5FB] hover:border-[#8FAAD4]'
                        }`}
                      >
                        <span className={`${st.cls} truncate max-w-full`}>AaBbCc</span>
                        <span className="text-[9.5px] text-slate-600 mt-0.5 truncate max-w-full">
                          {st.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </Group>

                <Group label="Editing">
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => setRibbonTab('review')}
                      className={smallBtn()}
                      title="Find & Replace (Ctrl+F)"
                    >
                      <Search className="w-3.5 h-3.5 mr-1 text-[#2B579A]" />
                      <span className="text-[11px]">Find / Replace</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        stop(e);
                        onSelectAll();
                      }}
                      className={smallBtn()}
                      title="Select All in current sheet"
                    >
                      <Square className="w-3 h-3 mr-1 text-slate-600" />
                      <span className="text-[11px]">Select All</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      stop(e);
                      onRemoveExtraSpaces();
                    }}
                    className={bigBtn()}
                    title="Remove repeated spaces and repeated blank lines"
                  >
                    <Sparkles className="w-4 h-4 text-[#EA580C]" />
                    <span>Clean</span>
                  </button>
                  {canUndoCleanup && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        stop(e);
                        onUndoRemoveSpaces();
                      }}
                      className="h-[52px] px-2 rounded-[2px] border border-amber-300 bg-amber-50 text-amber-800 text-[11px] font-semibold flex flex-col items-center justify-center cursor-pointer"
                    >
                      <Undo2 className="w-4 h-4" />
                      <span>Undo</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onToggleDragMode}
                    className={bigBtn(dragMode)}
                    title="Drag paragraphs or headings across A4 pages"
                  >
                    <GripVertical className="w-4 h-4 text-[#2B579A]" />
                    <span>{dragMode ? 'Drag ON' : 'Drag Text'}</span>
                  </button>
                </Group>
              </>
            )}

            {ribbonTab === 'insert' && (
              <>
                <Group label="Pages">
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertBlankPage(); }} className={bigBtn()}>
                    <FilePlus className="w-5 h-5 text-[#2B579A]" />
                    <span>Blank Page</span>
                  </button>
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertPageBreak(); }} className={bigBtn()}>
                    <ScissorsLineDashed className="w-5 h-5 text-[#2B579A]" />
                    <span>Page Break</span>
                  </button>
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertSectionBreak(); }} className={bigBtn()}>
                    <FileCheck className="w-5 h-5 text-[#2B579A]" />
                    <span>Section</span>
                  </button>
                </Group>

                <Group label="Tables">
                  <div className="relative">
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        stop(e);
                        setTableMenuOpen((v) => !v);
                      }}
                      className={bigBtn(tableMenuOpen)}
                    >
                      <Table2 className="w-5 h-5 text-[#2B579A]" />
                      <span className="inline-flex items-center gap-0.5">
                        Table <ChevronDown className="w-2.5 h-2.5" />
                      </span>
                    </button>
                    {tableMenuOpen && (
                      <div className="absolute top-full left-0 mt-1 z-50 bg-white border border-[#B8C4D4] shadow-lg rounded-[2px] p-2 w-[158px]">
                        <p className="text-[10.5px] font-semibold text-slate-600 mb-1">
                          Insert {hoverTable.r} × {hoverTable.c} Table
                        </p>
                        <div className="grid grid-cols-6 gap-1">
                          {Array.from({ length: 6 }).map((_, rIdx) =>
                            Array.from({ length: 6 }).map((__, cIdx) => {
                              const active = rIdx < hoverTable.r && cIdx < hoverTable.c;
                              return (
                                <button
                                  key={`${rIdx}-${cIdx}`}
                                  type="button"
                                  onMouseEnter={() => setHoverTable({ r: rIdx + 1, c: cIdx + 1 })}
                                  onMouseDown={(e) => {
                                    stop(e);
                                    onInsertTableSize(rIdx + 1, cIdx + 1);
                                    setTableMenuOpen(false);
                                  }}
                                  className={`w-5 h-5 border cursor-pointer ${
                                    active
                                      ? 'bg-[#D5E1F2] border-[#2B579A]'
                                      : 'bg-white border-slate-300'
                                  }`}
                                />
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </Group>

                <Group label="Illustrations">
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertImage(); }} className={bigBtn()}>
                    <ImagePlus className="w-5 h-5 text-[#2B579A]" />
                    <span>Picture</span>
                  </button>
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertTextBox(); }} className={bigBtn()}>
                    <Square className="w-5 h-5 text-[#2B579A]" />
                    <span>Text Box</span>
                  </button>
                </Group>

                <Group label="Links & Text">
                  <button type="button" onMouseDown={(e) => { stop(e); onOpenHyperlink(); }} className={bigBtn()}>
                    <Link2 className="w-5 h-5 text-[#2B579A]" />
                    <span>Link</span>
                  </button>
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertDateTime(); }} className={bigBtn()}>
                    <Calendar className="w-5 h-5 text-[#2B579A]" />
                    <span>Date/Time</span>
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        stop(e);
                        setSymbolMenuOpen((v) => !v);
                      }}
                      className={bigBtn(symbolMenuOpen)}
                    >
                      <Omega className="w-5 h-5 text-[#2B579A]" />
                      <span className="inline-flex items-center gap-0.5">
                        Symbol <ChevronDown className="w-2.5 h-2.5" />
                      </span>
                    </button>
                    {symbolMenuOpen && (
                      <div className="absolute top-full left-0 mt-1 z-50 bg-white border border-[#B8C4D4] shadow-lg rounded-[2px] p-1.5 grid grid-cols-7 gap-0.5 w-[210px]">
                        {SYMBOLS.map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            onMouseDown={(e) => {
                              stop(e);
                              onInsertSymbol(sym);
                              setSymbolMenuOpen(false);
                            }}
                            className="w-7 h-7 text-[14px] hover:bg-[#D5E1F2] rounded-[2px] cursor-pointer"
                          >
                            {sym}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </Group>

                <Group label="Header & Footer">
                  <div className="flex flex-col gap-1">
                    <input
                      type="text"
                      value={runningHeader}
                      onChange={(e) => onSetRunningHeader(e.target.value)}
                      placeholder="Header text..."
                      className="h-[22px] px-2 text-[11px] border border-[#C6CFD9] rounded-[1px] w-[140px]"
                    />
                    <input
                      type="text"
                      value={runningFooter}
                      onChange={(e) => onSetRunningFooter(e.target.value)}
                      placeholder="Footer text..."
                      className="h-[22px] px-2 text-[11px] border border-[#C6CFD9] rounded-[1px] w-[140px]"
                    />
                  </div>
                  <select
                    value={pageNumPosition}
                    onChange={(e) => onSetPageNumPosition(e.target.value)}
                    className="h-[24px] px-1.5 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white"
                    title="Page Number Position"
                  >
                    <option value="center">Page #: Center</option>
                    <option value="right">Page #: Right</option>
                    <option value="none">Page #: Hidden</option>
                  </select>
                </Group>
              </>
            )}

            {ribbonTab === 'design' && (
              <>
                <Group label="Document Formatting">
                  <div className="flex items-center gap-1.5">
                    {DOC_THEMES.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => onSetDocTheme(th.id, th.accent)}
                        className={`h-[48px] px-2.5 rounded-[2px] border flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          docThemeId === th.id
                            ? 'bg-[#EAF1FA] border-[#2B579A]'
                            : 'bg-white border-[#D8E0EB] hover:bg-[#F1F5FB]'
                        }`}
                      >
                        <div className="flex gap-0.5">
                          {th.colors.map((c) => (
                            <span key={c} className="w-3.5 h-3.5 rounded-[1px]" style={{ backgroundColor: c }} />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-700 font-medium">{th.label}</span>
                      </button>
                    ))}
                  </div>
                </Group>

                <Group label="Page Background">
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <Stamp className="w-3.5 h-3.5 text-[#2B579A]" />
                        <select
                          value={
                            ['', 'DRAFT', 'CONFIDENTIAL', 'SAMPLE', 'APPROVED'].includes(watermarkText)
                              ? watermarkText
                              : 'CUSTOM'
                          }
                          onChange={(e) =>
                            onSetWatermarkText(e.target.value === 'CUSTOM' ? 'PROJECT REPORT' : e.target.value)
                          }
                          className="h-[23px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white"
                        >
                          <option value="">Watermark: None</option>
                          <option value="DRAFT">DRAFT</option>
                          <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                          <option value="SAMPLE">SAMPLE</option>
                          <option value="APPROVED">APPROVED</option>
                          <option value="CUSTOM">Custom...</option>
                        </select>
                      </div>
                      {watermarkText && (
                        <input
                          type="text"
                          value={watermarkText}
                          onChange={(e) => onSetWatermarkText(e.target.value)}
                          placeholder="Custom watermark"
                          className="h-[22px] px-1.5 text-[11px] border border-[#C6CFD9] rounded-[1px] w-[140px]"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <PaintBucket className="w-3.5 h-3.5 text-[#2B579A]" />
                      <select
                        value={pageColor}
                        onChange={(e) => onSetPageColor(e.target.value)}
                        className="h-[23px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white"
                        title="Page Color"
                      >
                        <option value="#ffffff">Page: White</option>
                        <option value="#fffdf7">Page: Ivory</option>
                        <option value="#f8fafc">Page: Soft Gray</option>
                        <option value="#f0f9ff">Page: Pale Sky</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <select
                        value={pageBorderStyle}
                        onChange={(e) => onSetPageBorderStyle(e.target.value)}
                        className="h-[23px] px-1 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white"
                        title="Page Borders"
                      >
                        <option value="none">Borders: None</option>
                        <option value="solid">Thin Solid</option>
                        <option value="double">Double Classic</option>
                        <option value="thick">Thick Box</option>
                      </select>
                      {pageBorderStyle !== 'none' && (
                        <input
                          type="color"
                          value={pageBorderColor}
                          onChange={(e) => onSetPageBorderColor(e.target.value)}
                          className="w-6 h-6 rounded-[1px] border border-[#C6CFD9] cursor-pointer"
                        />
                      )}
                    </div>
                  </div>
                </Group>
              </>
            )}

            {ribbonTab === 'layout' && (
              <>
                <Group label="Page Setup">
                  <select
                    value={marginsPreset}
                    onChange={(e) => onSetMarginsPreset(e.target.value)}
                    className="h-[26px] px-1.5 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white"
                  >
                    <option value="academic">Margins: Academic (1.5&quot; L)</option>
                    <option value="normal">Margins: Normal (1&quot; All)</option>
                    <option value="narrow">Margins: Narrow (0.5&quot;)</option>
                    <option value="wide">Margins: Wide (1.5&quot; L/R)</option>
                  </select>
                  <select
                    value={orientation}
                    onChange={(e) => onSetOrientation(e.target.value)}
                    className="h-[26px] px-1.5 text-[11px] border border-[#C6CFD9] rounded-[1px] bg-white"
                  >
                    <option value="portrait">Portrait (21 × 29.7 cm)</option>
                    <option value="landscape">Landscape (29.7 × 21 cm)</option>
                  </select>
                  <div className="inline-flex items-center gap-1 h-[26px] px-1.5 border border-[#C6CFD9] rounded-[1px] bg-white">
                    <Columns2 className="w-3.5 h-3.5 text-[#2B579A]" />
                    <select
                      value={columnsCount}
                      onChange={(e) => onSetColumnsCount(Number(e.target.value))}
                      className="text-[11px] bg-transparent outline-none"
                    >
                      <option value={1}>1 Column</option>
                      <option value={2}>2 Columns</option>
                      <option value={3}>3 Columns</option>
                    </select>
                  </div>
                </Group>
                <Group label="Breaks">
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertPageBreak(); }} className={bigBtn()}>
                    <ScissorsLineDashed className="w-4 h-4 text-[#2B579A]" />
                    <span>Page Break</span>
                  </button>
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertSectionBreak(); }} className={bigBtn()}>
                    <FileCheck className="w-4 h-4 text-[#2B579A]" />
                    <span>Section</span>
                  </button>
                </Group>
              </>
            )}

            {ribbonTab === 'references' && (
              <>
                <Group label="Table of Contents">
                  <button type="button" onClick={onUpdateToc} className={bigBtn()}>
                    <BookOpen className="w-5 h-5 text-[#2B579A]" />
                    <span>Update TOC</span>
                  </button>
                  <button type="button" onClick={onUpdateLof} className={bigBtn()}>
                    <FileBarChart className="w-5 h-5 text-[#2B579A]" />
                    <span>Update Figures</span>
                  </button>
                </Group>
                <Group label="Citations & Captions">
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertCitation(); }} className={bigBtn()}>
                    <FileCheck className="w-5 h-5 text-[#2B579A]" />
                    <span>Citation</span>
                  </button>
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertCaption(); }} className={bigBtn()}>
                    <MessageSquarePlus className="w-5 h-5 text-[#2B579A]" />
                    <span>Caption</span>
                  </button>
                </Group>
              </>
            )}

            {ribbonTab === 'review' && (
              <>
                <Group label="Proofing">
                  <button type="button" onClick={onToggleSpellCheck} className={bigBtn(spellCheckOn)}>
                    <SpellCheck className="w-5 h-5 text-[#2B579A]" />
                    <span>Spelling</span>
                  </button>
                  <button type="button" onClick={onOpenStats} className={bigBtn()}>
                    <FileBarChart className="w-5 h-5 text-[#2B579A]" />
                    <span>Word Count</span>
                  </button>
                </Group>
                <Group label="Find & Replace">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={findQuery}
                      onChange={(e) => onSetFindQuery(e.target.value)}
                      placeholder="Find..."
                      className="h-[24px] px-2 text-[11px] border border-[#C6CFD9] rounded-[1px] w-[125px]"
                    />
                    <button type="button" onClick={onFindNext} className={smallBtn()} title="Find Next">
                      <Search className="w-3.5 h-3.5 mr-0.5 text-[#2B579A]" />
                      <span className="text-[11px]">Next</span>
                    </button>
                    <input
                      type="text"
                      value={replaceQuery}
                      onChange={(e) => onSetReplaceQuery(e.target.value)}
                      placeholder="Replace with..."
                      className="h-[24px] px-2 text-[11px] border border-[#C6CFD9] rounded-[1px] w-[125px]"
                    />
                    <button
                      type="button"
                      onClick={onReplaceAll}
                      className="h-[24px] px-2.5 rounded-[2px] bg-[#2B579A] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#1E4278]"
                    >
                      <Replace className="w-3 h-3" />
                      <span>Replace All</span>
                    </button>
                    {replaceNotice && (
                      <span className="text-[11px] font-semibold text-emerald-700 pl-1">
                        {replaceNotice}
                      </span>
                    )}
                  </div>
                </Group>
                <Group label="Comments">
                  <button type="button" onMouseDown={(e) => { stop(e); onInsertComment(); }} className={bigBtn()}>
                    <MessageSquarePlus className="w-5 h-5 text-[#2B579A]" />
                    <span>New Note</span>
                  </button>
                </Group>
              </>
            )}

            {/* Contextual Table Tools */}
            {insideTableEl && (
              <Group label="Table Tools">
                <div className="flex flex-wrap items-center gap-0.5">
                  <button type="button" onMouseDown={(e) => { stop(e); onAddTableRow(); }} className={smallBtn()}>+Row</button>
                  <button type="button" onMouseDown={(e) => { stop(e); onDeleteTableRow(); }} className={smallBtn()}>-Row</button>
                  <button type="button" onMouseDown={(e) => { stop(e); onAddTableColumn(); }} className={smallBtn()}>+Col</button>
                  <button type="button" onMouseDown={(e) => { stop(e); onDeleteTableColumn(); }} className={smallBtn()}>-Col</button>
                  <button type="button" onMouseDown={(e) => { stop(e); onMergeTableCellRight(); }} className={smallBtn()}>Merge</button>
                  <button type="button" onMouseDown={(e) => { stop(e); onSplitTableCell(); }} className={smallBtn()}>Split</button>
                </div>
              </Group>
            )}

            {/* Contextual Figure / Diagram / Image Tools */}
            {selectedFigureEl && (
              <Group label={selectedBlockKind ? `${selectedBlockKind.toUpperCase()} Format` : 'Format'}>
                <div className="flex flex-wrap items-center gap-1">
                  <button type="button" onClick={() => onMoveSelectedBlock(-1)} className={smallBtn()} title="Move to Previous Page">
                    <ArrowUp className="w-3 h-3 mr-0.5" />Prev
                  </button>
                  <button type="button" onClick={() => onMoveSelectedBlock(1)} className={smallBtn()} title="Move to Next Page">
                    <ArrowDown className="w-3 h-3 mr-0.5" />Next
                  </button>
                  {(selectedBlockKind === 'diagram' || selectedBlockKind === 'screenshot') && (
                    <>
                      <WrapText className="w-3.5 h-3.5 text-[#2B579A]" />
                      <select
                        value={selectedFigureWrap}
                        onChange={(e) => onSetFigureWrap(e.target.value)}
                        className="h-[22px] text-[11px] bg-white border border-[#C6CFD9] rounded-[1px] px-1"
                      >
                        <option value="inline">Inline Center</option>
                        <option value="left">Wrap Left</option>
                        <option value="right">Wrap Right</option>
                      </select>
                      <select
                        value={selectedFigureCrop}
                        onChange={(e) => onSetFigureCrop(e.target.value)}
                        className="h-[22px] text-[11px] bg-white border border-[#C6CFD9] rounded-[1px] px-1"
                      >
                        <option value="auto">Crop: Auto</option>
                        <option value="16/9">16:9</option>
                        <option value="4/3">4:3</option>
                        <option value="1/1">1:1</option>
                      </select>
                      <button type="button" onClick={() => onResizeSelectedFigure(-0.1)} className={smallBtn()} title="Shrink">
                        <Minimize2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-bold text-[#2B579A]">
                        {Math.round(selectedFigureScale * 100)}%
                      </span>
                      <button type="button" onClick={() => onResizeSelectedFigure(0.1)} className={smallBtn()} title="Enlarge">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                      {selectedBlockKind === 'diagram' && (
                        <button
                          type="button"
                          onClick={onFitDiagramToPage}
                          className="h-[22px] px-2 rounded-[2px] border border-[#2B579A] bg-[#EAF1FA] text-[#2B579A] text-[11px] font-semibold hover:bg-[#D5E1F2] cursor-pointer"
                        >
                          Fit to remaining space
                        </button>
                      )}
                    </>
                  )}
                  {(selectedBlockKind === 'screenshot' || selectedBlockKind === 'table') && (
                    <button type="button" onClick={onDeleteSelectedBlock} className={`${smallBtn()} text-[#C00000]`} title="Delete selected">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </Group>
            )}
          </>
        )}
      </div>
    </div>
  );
}
