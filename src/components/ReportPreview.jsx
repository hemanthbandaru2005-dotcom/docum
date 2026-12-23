import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link2, Loader2, X } from 'lucide-react';
import { WordRibbon } from './WordRibbon';
import { WordMiniToolbar } from './WordMiniToolbar';
import { CjitsCrestSvg } from './CjitsCrestSvg';
import { extractChaptersFromSheetBodies } from '../engine/wordDocSerializer';
import { paginateReportIntoA4Sheets } from '../engine/a4Paginator';
import {
  clampDiagramScale,
  computeDiagramBox,
  computeScaleForRemainingHeight,
  MAX_DIAGRAM_SCALE,
  MIN_DIAGRAM_SCALE,
  PT_TO_PX,
  WRAP_GAP_PT,
} from '../engine/diagramLayout';
import { exportReportToPdf } from '../exporters/exportPdf';

function applySvgCropAttr(svgEl, crop) {
  if (!svgEl) return;
  if (crop && crop !== 'auto') {
    svgEl.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  } else {
    svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  }
}

function isResizableFigureRole(role) {
  return role === 'diagram' || role === 'screenshot';
}

function applyDiagramDomLayout(figEl, scale, wrap, crop) {
  if (!figEl) return null;
  const imgEl = figEl.querySelector('img');
  const isDiag = figEl.getAttribute('data-role') === 'diagram';
  const natW =
    parseFloat(figEl.getAttribute('data-nat-w') || '') ||
    (imgEl?.naturalWidth || 0) ||
    (isDiag ? 560 : 640);
  const natH =
    parseFloat(figEl.getAttribute('data-nat-h') || '') ||
    (imgEl?.naturalHeight || 0) ||
    (isDiag ? 300 : 360);
  const box = computeDiagramBox({ scale, width: natW, height: natH, wrap, crop });

  figEl.setAttribute('data-nat-w', String(natW));
  figEl.setAttribute('data-nat-h', String(natH));
  figEl.setAttribute('data-scale', String(box.scale));
  figEl.setAttribute('data-wrap', box.wrap);
  figEl.setAttribute('data-crop', box.crop);

  // Outer container holds media frame + separate fixed-size caption below (never overlaps or splits)
  if (box.wrap === 'left') {
    figEl.style.float = 'left';
    figEl.style.margin = `4pt ${WRAP_GAP_PT}pt 8pt 0`;
    figEl.style.width = `${box.widthPx}px`;
  } else if (box.wrap === 'right') {
    figEl.style.float = 'right';
    figEl.style.margin = `4pt 0 8pt ${WRAP_GAP_PT}pt`;
    figEl.style.width = `${box.widthPx}px`;
  } else {
    figEl.style.float = 'none';
    figEl.style.margin = '8pt auto';
    figEl.style.width = '100%';
  }
  figEl.style.maxWidth = '100%';
  figEl.style.textAlign = 'center';
  figEl.style.boxSizing = 'border-box';
  figEl.style.display = 'flex';
  figEl.style.flexDirection = 'column';
  figEl.style.alignItems = 'center';

  // Resize ONLY the image/diagram frame — caption stays outside at fixed 10.5pt font size
  const mediaFrame = figEl.querySelector('.word-media-frame');
  if (mediaFrame) {
    mediaFrame.style.width = `${box.widthPx}px`;
    mediaFrame.style.height = `${box.heightPx}px`;
    mediaFrame.style.maxWidth = '100%';
    mediaFrame.style.flexShrink = '0';
  }

  const svgWrap = figEl.querySelector('.word-svg-wrap');
  if (svgWrap) {
    svgWrap.style.width = '100%';
    svgWrap.style.height = '100%';
    svgWrap.style.maxWidth = '100%';
    svgWrap.style.margin = '0 auto';
    svgWrap.style.overflow = box.crop !== 'auto' ? 'hidden' : '';
    svgWrap.classList.toggle('is-cropped', box.crop !== 'auto');
    applySvgCropAttr(svgWrap.querySelector('svg'), box.crop);
  }
  if (imgEl) {
    imgEl.style.width = '100%';
    imgEl.style.height = '100%';
    imgEl.style.maxWidth = '100%';
    imgEl.style.maxHeight = 'none';
    imgEl.style.objectFit = box.crop !== 'auto' ? 'cover' : 'contain';
    imgEl.style.display = 'block';
  }
  return box;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSheetBlocksHtml(blocks) {
  const parts = [];
  for (const blk of blocks || []) {
    if (blk.type === 'chapter-heading') {
      parts.push(
        `<h2 data-role="chapter"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } style="font-family:'Times New Roman',Times,serif;font-size:16pt;font-weight:700;text-transform:uppercase;text-align:center;margin:0 0 14pt 0;">${escapeHtml(
          blk.text
        )}</h2>`
      );
      continue;
    }

    if (blk.type === 'section-heading') {
      parts.push(
        `<h3 data-role="section" data-sec-id="${escapeHtml(blk.secId)}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } style="font-family:'Times New Roman',Times,serif;font-size:14pt;font-weight:700;text-align:left;margin:10pt 0 6pt 0;">${escapeHtml(
          blk.text
        )}</h3>`
      );
      continue;
    }

    if (blk.type === 'subsection-heading') {
      parts.push(
        `<h4 data-role="subsection" data-sub-id="${escapeHtml(blk.subId)}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } style="font-family:'Times New Roman',Times,serif;font-size:12pt;font-weight:700;text-align:left;margin:8pt 0 5pt 0;">${escapeHtml(
          blk.text
        )}</h4>`
      );
      continue;
    }

    if (blk.type === 'paragraph') {
      const st = blk.style || {};
      const bodyHtml = st.html
        ? st.html
        : !blk.text || !blk.text.trim()
        ? '<br />'
        : escapeHtml(blk.text);
      const fontFam = st.fontFamily || "'Times New Roman',Times,serif";
      const pullAttr =
        st.pageFlow === 'pull' || blk.pageFlow === 'pull' ? ' data-pull="true"' : '';
      const contAttr = st.isContinuation ? ' data-continuation="true"' : '';
      const extraWeight = st.fontWeight ? `;font-weight:${st.fontWeight}` : '';
      const extraStyle = st.fontStyle ? `;font-style:${st.fontStyle}` : '';
      const extraColor = st.color ? `;color:${st.color}` : '';
      const extraBg = st.backgroundColor ? `;background-color:${st.backgroundColor}` : '';
      const extraBorder = st.border ? `;border:${st.border}` : '';
      const extraBorderB = st.borderBottom ? `;border-bottom:${st.borderBottom}` : '';
      const extraBorderL = st.borderLeft ? `;border-left:${st.borderLeft}` : '';
      const extraPad = st.padding ? `;padding:${st.padding}` : '';
      const extraPadL = st.paddingLeft ? `;padding-left:${st.paddingLeft}` : '';
      parts.push(
        `<p${pullAttr}${contAttr} style="font-family:${fontFam};font-size:${
          st.fontSize || 12
        }pt;line-height:${st.lineSpacing || 1.5};text-align:${
          st.align || 'justify'
        };margin:0 0 8pt 0${extraWeight}${extraStyle}${extraColor}${extraBg}${extraBorder}${extraBorderB}${extraBorderL}${extraPad}${extraPadL};">${bodyHtml}</p>`
      );
      continue;
    }

    if (blk.type === 'diagram' && blk.diagram?.svg) {
      const diag = blk.diagram;
      const natW = diag.width || 560;
      const natH = diag.height || 300;
      const wrap = diag.wrap || 'inline';
      const crop = diag.crop || 'auto';
      const box = computeDiagramBox({ scale: diag.scale || 1, width: natW, height: natH, wrap, crop });
      const key = blk.subId
        ? `${blk.chapterNum}:${blk.secId}:${blk.subId}`
        : `${blk.chapterNum}:${blk.secId}`;
      const wrapStyle =
        wrap === 'left'
          ? `float:left;margin:4pt ${WRAP_GAP_PT}pt 8pt 0;width:${box.widthPx}px;max-width:100%;text-align:center;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;`
          : wrap === 'right'
          ? `float:right;margin:4pt 0 8pt ${WRAP_GAP_PT}pt;width:${box.widthPx}px;max-width:100%;text-align:center;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;`
          : `margin:8pt auto;text-align:center;width:100%;max-width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;`;
      const isCropped = crop !== 'auto';
      const svgMarkup = isCropped
        ? diag.svg.replace(/preserveAspectRatio="[^"]*"/g, '').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')
        : diag.svg.replace(/preserveAspectRatio="[^"]*"/g, '').replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" ');
      parts.push(
        `<div data-role="diagram" data-diagram-id="${escapeHtml(
          diag.id
        )}" data-diagram-key="${escapeHtml(key)}" data-nat-w="${natW}" data-nat-h="${natH}" data-scale="${box.scale}" data-wrap="${wrap}" data-crop="${crop}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } draggable="true" contenteditable="false" class="word-figure-box" style="${wrapStyle}cursor:grab;"><div class="word-media-frame" style="width:${box.widthPx}px;height:${box.heightPx}px;max-width:100%;flex-shrink:0;overflow:hidden;margin:0 auto;line-height:0;"><div class="word-svg-wrap${isCropped ? ' is-cropped' : ''}" style="width:100%;height:100%;${isCropped ? 'overflow:hidden;' : ''}">${svgMarkup}</div></div><p class="a4-caption" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;line-height:1.3;text-align:center;margin:6pt auto 0 auto;max-width:100%;flex-shrink:0;">${escapeHtml(
          `${diag.figureNumber}: ${diag.title}`
        )}</p></div>`
      );
      continue;
    }

    if (blk.type === 'table' && blk.table) {
      const tbl = blk.table;
      const key = `${blk.chapterNum}:${blk.secId}`;
      const ths = (tbl.headers || [])
        .map(
          (h) =>
            `<th style="border:1px solid #475569;padding:4pt 6pt;background:#f1f5f9;text-align:left;font-weight:700;font-family:'Times New Roman',Times,serif;">${escapeHtml(
              h
            )}</th>`
        )
        .join('');
      const trs = (tbl.rows || [])
        .map(
          (row) =>
            `<tr>${row
              .map(
                (cell) =>
                  `<td style="border:1px solid #475569;padding:4pt 6pt;vertical-align:top;font-family:'Times New Roman',Times,serif;">${escapeHtml(
                    cell
                  )}</td>`
              )
              .join('')}</tr>`
        )
        .join('');
      parts.push(
        `<div data-role="table" data-table-key="${escapeHtml(key)}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } style="margin:8pt 0;">${
          tbl.caption
            ? `<p data-table-caption="true" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;font-weight:700;text-align:center;margin:2pt 0 5pt 0;">${escapeHtml(
                tbl.caption
              )}</p>`
            : ''
        }<table style="width:100%;border-collapse:collapse;font-family:'Times New Roman',Times,serif;font-size:9.5pt;line-height:1.15;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`
      );
      continue;
    }

    if (blk.type === 'code' && blk.codeBlock) {
      const cb = blk.codeBlock;
      const key = `${blk.chapterNum}:${blk.secId}:${blk.codeIdx ?? 0}`;
      parts.push(
        `<div data-role="code" data-code-key="${escapeHtml(key)}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } style="margin:8pt 0;"><p data-code-title="true" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;font-weight:700;margin:0 0 4pt 0;">${escapeHtml(
          cb.title
        )}</p><pre class="a4-code">${escapeHtml(cb.code)}</pre></div>`
      );
      continue;
    }

    if (blk.type === 'screenshot' && blk.screenshot) {
      const sc = blk.screenshot;
      const scIdx = blk.scIdx ?? 0;
      const natW = sc.width || 640;
      const natH = sc.height || 360;
      const wrap = sc.wrap || 'inline';
      const crop = sc.crop || 'auto';
      const box = computeDiagramBox({ scale: sc.scale || 1, width: natW, height: natH, wrap, crop });
      const key = `${blk.chapterNum}:${blk.secId}:${scIdx}`;
      const wrapStyle =
        wrap === 'left'
          ? `float:left;margin:4pt ${WRAP_GAP_PT}pt 8pt 0;width:${box.widthPx}px;max-width:100%;text-align:center;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;`
          : wrap === 'right'
          ? `float:right;margin:4pt 0 8pt ${WRAP_GAP_PT}pt;width:${box.widthPx}px;max-width:100%;text-align:center;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;`
          : `margin:8pt auto;text-align:center;width:100%;max-width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;`;
      const fitCss = crop !== 'auto' ? 'object-fit:cover;' : 'object-fit:contain;';
      parts.push(
        `<div data-role="screenshot" data-screenshot-key="${escapeHtml(
          key
        )}" data-nat-w="${natW}" data-nat-h="${natH}" data-scale="${box.scale}" data-wrap="${wrap}" data-crop="${crop}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } draggable="true" contenteditable="false" class="word-figure-box" style="${wrapStyle}cursor:grab;"><div class="word-media-frame" style="width:${box.widthPx}px;height:${box.heightPx}px;max-width:100%;flex-shrink:0;overflow:hidden;margin:0 auto;line-height:0;"><img src="${
          sc.dataUrl
        }" alt="${escapeHtml(sc.caption || sc.name)}" style="width:100%;height:100%;max-width:100%;${fitCss}display:block;border:1px solid #cbd5e1;border-radius:4px;box-sizing:border-box;" /></div><p class="a4-caption" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;line-height:1.3;text-align:center;margin:6pt auto 0 auto;max-width:100%;flex-shrink:0;">Fig 8.1.${
          scIdx + 1
        }: ${escapeHtml(sc.caption || sc.name || 'Output Screen')}</p></div>`
      );
    }
  }
  return parts.join('');
}

export function ReportPreview({
  report,
  onUpdateReport,
  onExportDocx,
  onExportPdf,
  onSaveToActivity,
  exportingKind,
  savedNotice,
}) {
  const [zoom, setZoom] = useState(0.9);
  const [isEditMode, setIsEditMode] = useState(false);
  const [ribbonTab, setRibbonTab] = useState('home');
  const [fontSize, setFontSize] = useState(12);
  const [fontFamily, setFontFamily] = useState("'Times New Roman',Times,serif");
  const [lineSpacing, setLineSpacing] = useState(1.5);
  const [blockStyle, setBlockStyle] = useState('normal');
  const [textColor, setTextColor] = useState('#0f172a');
  const [highlightColor, setHighlightColor] = useState('transparent');
  const [dragMode, setDragMode] = useState(false);

  // Page Layout, Borders, Watermark, Columns, Header & Footer (MS Word 15-task suite)
  const [orientation, setOrientation] = useState('portrait');
  const [marginsPreset, setMarginsPreset] = useState('academic');
  const [columnsCount, setColumnsCount] = useState(1);
  const [pageBorderStyle, setPageBorderStyle] = useState('none');
  const [pageBorderColor, setPageBorderColor] = useState('#334155');
  const [watermarkText, setWatermarkText] = useState('');
  const [runningHeader, setRunningHeader] = useState('');
  const [runningFooter, setRunningFooter] = useState('');
  const [pageNumPosition, setPageNumPosition] = useState('center');

  // Contextual figure / table / hyperlink states
  const [selectedFigureEl, setSelectedFigureEl] = useState(null);
  const [selectedBlockKind, setSelectedBlockKind] = useState('');
  const [selectedFigureScale, setSelectedFigureScale] = useState(1);
  const [selectedFigureWrap, setSelectedFigureWrap] = useState('inline');
  const [selectedFigureCrop, setSelectedFigureCrop] = useState('auto');
  const [insideTableEl, setInsideTableEl] = useState(null);
  const [activeCellEl, setActiveCellEl] = useState(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkLabel, setLinkLabel] = useState('');
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [replaceNotice, setReplaceNotice] = useState('');
  const [cleanupNotice, setCleanupNotice] = useState('');
  const [canUndoCleanup, setCanUndoCleanup] = useState(false);
  const [fitNotice, setFitNotice] = useState(null); // { tone: 'ok' | 'warn', text: string }
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [pdfPreviewLoading, setPdfPreviewLoading] = useState(false);
  const [hydrateNonce, setHydrateNonce] = useState(0);
  const [resizeOverlayRect, setResizeOverlayRect] = useState(null);
  const [pageColor, setPageColor] = useState('#ffffff');
  const [showFormattingMarks, setShowFormattingMarks] = useState(false);
  const [showRuler, setShowRuler] = useState(true);
  const [showNavPane, setShowNavPane] = useState(true);
  const [spellCheckOn, setSpellCheckOn] = useState(true);
  const [docThemeId, setDocThemeId] = useState('classic');
  const [statsOpen, setStatsOpen] = useState(false);
  const [formatPainterActive, setFormatPainterActive] = useState(false);
  const [floatBarPos, setFloatBarPos] = useState(null); // { top, left } above selected text
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
  });

  const deskRef = useRef(null);
  const resizeDragRef = useRef(null);
  const selectedDiagramKeyRef = useRef('');
  const cleanupSnapshotRef = useRef(null);
  const lastActiveParagraphRef = useRef(null);
  const formatPainterStyleRef = useRef(null);
  const savedSelRangeRef = useRef(null);
  const syncTimerRef = useRef(null);
  const pendingSyncedRef = useRef(null);
  const sheetCardRefs = useRef({});
  const sheetBodyRefs = useRef({});
  const frontPageRefs = useRef({});
  const tocCardRefs = useRef({});
  const lofCardRef = useRef(null);
  const tocDirtyRef = useRef(false);
  const lofDirtyRef = useRef(false);
  const [tocRevision, setTocRevision] = useState(0);
  const [lofRevision, setLofRevision] = useState(0);
  const activeSheetIdRef = useRef(null);
  const hydratedSigRef = useRef('');
  const pendingFocusRef = useRef(null);
  const inputRafRef = useRef(null);
  const imageInputRef = useRef(null);
  const draggedBlockRef = useRef(null);
  const savedRangeRef = useRef(null);

  const sheets = useMemo(() => (report ? paginateReportIntoA4Sheets(report) : []), [report]);
  const chapterSheets = useMemo(
    () => sheets.filter((s) => s.kind === 'chapter-body'),
    [sheets]
  );
  const sheetSignature = useMemo(
    () => chapterSheets.map((s) => `${s.id}:${(s.blocks || []).length}`).join('|'),
    [chapterSheets]
  );
  const wordCount = useMemo(() => {
    if (!report) return 0;
    let words = 0;
    (report.chapters || []).forEach((ch) => {
      words += String(ch.heading || '').split(/\s+/).filter(Boolean).length;
      (ch.sections || []).forEach((sec) => {
        words += String(sec.heading || '').split(/\s+/).filter(Boolean).length;
        (sec.paragraphs || []).forEach((p) => {
          words += String(p || '').split(/\s+/).filter(Boolean).length;
        });
        (sec.subsections || []).forEach((sub) => {
          words += String(sub.heading || '').split(/\s+/).filter(Boolean).length;
          (sub.paragraphs || []).forEach((p) => {
            words += String(p || '').split(/\s+/).filter(Boolean).length;
          });
        });
      });
    });
    return words;
  }, [report]);

  // Hydrate discrete A4 sheet bodies when report loads, structure changes, or split/merge occurs
  useEffect(() => {
    if (!report) return;
    const sig = `${report.title}__${report.generatedAt || 'init'}__${hydrateNonce}__${sheetSignature}`;
    if (hydratedSigRef.current === sig) return;
    hydratedSigRef.current = sig;

    for (const sheet of chapterSheets) {
      const el = sheetBodyRefs.current[sheet.id];
      if (!el) continue;
      el.innerHTML = buildSheetBlocksHtml(sheet.blocks);
      const explicit = sheet.blocks?.[0]?.pageFlow === 'next';
      const autoBrk = !explicit && Boolean(sheet.isAutoBreak || sheet.blocks?.[0]?.autoBreak);
      el.setAttribute('data-explicit-break', explicit ? 'true' : 'false');
      el.setAttribute('data-auto-break', autoBrk ? 'true' : 'false');
    }

    const focusReq = pendingFocusRef.current;
    if (focusReq) {
      pendingFocusRef.current = null;
      requestAnimationFrame(() => {
        let targetNode = null;
        if (focusReq.matchText) {
          for (const s of chapterSheets) {
            const el = sheetBodyRefs.current[s.id];
            if (!el) continue;
            const found = Array.from(el.children).find((c) =>
              c.textContent?.trim().startsWith(focusReq.matchText)
            );
            if (found) {
              targetNode = found;
              activeSheetIdRef.current = s.id;
              break;
            }
          }
        }
        if (!targetNode && typeof focusReq.sheetIdx === 'number') {
          const targetSheet =
            chapterSheets[Math.min(Math.max(0, focusReq.sheetIdx), chapterSheets.length - 1)];
          const sheetEl = targetSheet ? sheetBodyRefs.current[targetSheet.id] : null;
          if (sheetEl) {
            activeSheetIdRef.current = targetSheet.id;
            const idx = Math.min(
              Math.max(0, focusReq.childIdx || 0),
              Math.max(0, sheetEl.children.length - 1)
            );
            targetNode = sheetEl.children[idx] || sheetEl;
          }
        }
        if (targetNode) {
          const parentSheet = targetNode.closest?.('.a4-sheet-body') || targetNode;
          parentSheet.focus?.({ preventScroll: true });
          if (typeof focusReq.charOffset === 'number') {
            setCaretAtCharOffset(targetNode, focusReq.charOffset);
          } else {
            const sel = window.getSelection();
            if (sel) {
              const range = document.createRange();
              try {
                if (focusReq.atEnd) {
                  range.selectNodeContents(targetNode);
                  range.collapse(false);
                } else {
                  range.setStart(targetNode, 0);
                  range.collapse(true);
                }
                sel.removeAllRanges();
                sel.addRange(range);
              } catch {
                // ignore non-selectable target
              }
            }
          }
          targetNode.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }
  }, [report, chapterSheets, hydrateNonce, sheetSignature]);

  // Toggle draggable state & caption contentEditable strictly with Edit mode
  useEffect(() => {
    chapterSheets.forEach((s) => {
      const sheetEl = sheetBodyRefs.current[s.id];
      if (!sheetEl) return;
      Array.from(sheetEl.children).forEach((child) => {
        const role = child.getAttribute?.('data-role') || '';
        const isMedia = ['diagram', 'screenshot', 'table', 'code'].includes(role);
        if (isEditMode && (isMedia || dragMode)) {
          child.setAttribute('draggable', 'true');
          child.style.cursor = isMedia ? 'grab' : 'grab';
        } else {
          child.removeAttribute('draggable');
          child.style.cursor = '';
        }
      });
      sheetEl.querySelectorAll('.a4-caption').forEach((cap) => {
        cap.setAttribute('contenteditable', isEditMode ? 'true' : 'false');
        cap.style.cursor = isEditMode ? 'text' : 'default';
      });
    });
  }, [dragMode, isEditMode, chapterSheets, hydrateNonce]);

  // Keep corner drag-resize overlay synced with the currently selected diagram or image (outside contentEditable)
  useEffect(() => {
    const updateOverlay = () => {
      const deskEl = deskRef.current;
      let targetEl = selectedFigureEl;
      const isResizable = isResizableFigureRole(selectedBlockKind);
      if (
        (!targetEl || !targetEl.isConnected) &&
        isResizable &&
        selectedDiagramKeyRef.current &&
        deskEl
      ) {
        const keyAttr =
          selectedBlockKind === 'diagram' ? 'data-diagram-key' : 'data-screenshot-key';
        const rebound = deskEl.querySelector(
          `[data-role="${selectedBlockKind}"][${keyAttr}="${CSS.escape(selectedDiagramKeyRef.current)}"]`
        );
        if (rebound) {
          const ringEl = rebound.querySelector('.word-media-frame') || rebound;
          ringEl.classList.add('ring-2', 'ring-[#2B579A]');
          targetEl = rebound;
          setSelectedFigureEl(rebound);
          setSelectedFigureScale(parseFloat(rebound.getAttribute('data-scale') || '1') || 1);
          setSelectedFigureWrap(rebound.getAttribute('data-wrap') || 'inline');
          setSelectedFigureCrop(rebound.getAttribute('data-crop') || 'auto');
        }
      }
      if (!deskEl || !targetEl || !targetEl.isConnected || !isResizable) {
        setResizeOverlayRect(null);
        return;
      }
      // Measure ONLY the image/diagram frame so handles & border never include the caption below
      const measureEl = targetEl.querySelector('.word-media-frame') || targetEl;
      const deskRect = deskEl.getBoundingClientRect();
      const figRect = measureEl.getBoundingClientRect();
      setResizeOverlayRect({
        left: figRect.left - deskRect.left + deskEl.scrollLeft,
        top: figRect.top - deskRect.top + deskEl.scrollTop,
        width: figRect.width,
        height: figRect.height,
      });
    };

    const rafId = requestAnimationFrame(updateOverlay);
    const deskEl = deskRef.current;
    window.addEventListener('resize', updateOverlay);
    deskEl?.addEventListener('scroll', updateOverlay, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateOverlay);
      deskEl?.removeEventListener('scroll', updateOverlay);
    };
  }, [
    selectedFigureEl,
    selectedBlockKind,
    selectedFigureScale,
    selectedFigureWrap,
    selectedFigureCrop,
    zoom,
    hydrateNonce,
    orientation,
    marginsPreset,
  ]);

  // Track text selection inside editable sheets to position MS Word 2-row Mini Toolbar
  useEffect(() => {
    if (!isEditMode) {
      setFloatBarPos(null);
      return;
    }
    const updateFloatingBar = () => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.closest?.('[data-mini-toolbar="true"]') ||
          activeEl.closest?.('[data-word-ribbon="true"]'))
      ) {
        return; // Keep saved selection & toolbar open while interacting with dropdowns/inputs
      }
      const sel = window.getSelection();
      const deskEl = deskRef.current;
      if (!sel || sel.rangeCount === 0 || !deskEl) {
        setFloatBarPos(null);
        return;
      }
      const anchor = sel.anchorNode;
      if (!anchor || !deskEl.contains(anchor)) {
        return;
      }
      try {
        savedSelRangeRef.current = sel.getRangeAt(0).cloneRange();
      } catch {
        // ignore invalid range
      }
      try {
        setActiveFormats({
          bold: document.queryCommandState('bold'),
          italic: document.queryCommandState('italic'),
          underline: document.queryCommandState('underline'),
          strikeThrough: document.queryCommandState('strikeThrough'),
        });
      } catch {
        // ignore queryCommandState failures
      }
      const pEl = (anchor.nodeType === 1 ? anchor : anchor.parentElement)?.closest?.(
        'p, h2, h3, h4, li, div[data-fp-field], span[data-toc-text], span[data-toc-page], td[data-lof-sl], td[data-lof-content], td[data-lof-page]'
      );
      if (pEl && deskEl.contains(pEl)) {
        lastActiveParagraphRef.current = pEl;
      }
      if (pEl && pEl.style) {
        if (pEl.style.fontSize) setFontSize(parseFloat(pEl.style.fontSize) || 12);
        if (pEl.style.lineHeight) setLineSpacing(parseFloat(pEl.style.lineHeight) || 1.5);
        if (pEl.style.fontFamily) setFontFamily(pEl.style.fontFamily);
      }
      if (sel.isCollapsed || !sel.toString().trim()) {
        setFloatBarPos(null);
        return;
      }
      const range = sel.getRangeAt(0);
      let rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        const rects = range.getClientRects?.();
        rect = rects && rects.length > 0 ? rects[0] : null;
      }
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setFloatBarPos(null);
        return;
      }
      const clampedLeft = Math.min(Math.max(190, rect.left + rect.width / 2), window.innerWidth - 190);
      const topAbove = rect.top - 64;
      const top = topAbove >= 10 ? topAbove : Math.min(window.innerHeight - 72, rect.bottom + 8);
      setFloatBarPos({ top, left: clampedLeft });
    };

    const handleMouseUpInDesk = () => {
      requestAnimationFrame(updateFloatingBar);
    };

    const handleOutsideClick = (e) => {
      if (
        !e.target.closest?.('[data-mini-toolbar="true"]') &&
        !e.target.closest?.('[data-word-ribbon="true"]') &&
        !deskRef.current?.contains(e.target)
      ) {
        setFloatBarPos(null);
      }
    };

    const deskElForEvents = deskRef.current;
    document.addEventListener('selectionchange', updateFloatingBar);
    document.addEventListener('mousedown', handleOutsideClick);
    deskElForEvents?.addEventListener('mouseup', handleMouseUpInDesk);
    window.addEventListener('scroll', updateFloatingBar, { passive: true });
    window.addEventListener('resize', updateFloatingBar);
    return () => {
      document.removeEventListener('selectionchange', updateFloatingBar);
      document.removeEventListener('mousedown', handleOutsideClick);
      deskElForEvents?.removeEventListener('mouseup', handleMouseUpInDesk);
      window.removeEventListener('scroll', updateFloatingBar);
      window.removeEventListener('resize', updateFloatingBar);
    };
  }, [isEditMode]);

  // Cleanup pending debounced sync timer on unmount
  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      if (inputRafRef.current) cancelAnimationFrame(inputRafRef.current);
    };
  }, []);

  // Global keyboard shortcuts (Ctrl+S save, Ctrl+F Find & Replace)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (syncTimerRef.current) {
          clearTimeout(syncTimerRef.current);
          syncTimerRef.current = null;
        }
        const latest = pendingSyncedRef.current || report;
        pendingSyncedRef.current = null;
        if (latest) onSaveToActivity(latest);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setRibbonTab('review');
        setFindOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [report, onSaveToActivity]);

    // Print only the live .a4-page sheets (including latest unsaved edits) via #print-root
  useEffect(() => {
    const cleanupPrintRoot = () => {
      const existing = document.getElementById('print-root');
      if (existing) existing.remove();
    };

    const handleBeforePrint = () => {
      cleanupPrintRoot();
      const deskEl = deskRef.current;
      if (!deskEl) return;
      const liveSheets = Array.from(deskEl.querySelectorAll('.a4-page'));
      if (!liveSheets.length) return;

      const printRoot = document.createElement('div');
      printRoot.id = 'print-root';

      liveSheets.forEach((sheet) => {
        const clone = sheet.cloneNode(true);
        clone.removeAttribute('id');
        clone.removeAttribute('tabindex');
        clone.style.transform = 'none';
        clone.style.margin = '0';
        clone.style.boxShadow = 'none';

        clone.querySelectorAll('[contenteditable]').forEach((el) => {
          el.removeAttribute('contenteditable');
        });
        clone.querySelectorAll('[draggable]').forEach((el) => {
          el.removeAttribute('draggable');
        });
        clone.classList.remove('show-marks');
        clone.querySelectorAll('.show-marks').forEach((el) => el.classList.remove('show-marks'));
        clone.querySelectorAll('.ring-2, [class*="ring-"]').forEach((el) => {
          el.classList.remove('ring-2', 'ring-[#F97316]', 'ring-[#2B579A]');
        });
        clone.querySelectorAll('[style*="cursor"]').forEach((el) => {
          el.style.cursor = 'default';
        });
        clone.querySelectorAll('[data-resize-handle="true"], [data-ui-control="true"]').forEach((el) => {
          el.remove();
        });

        printRoot.appendChild(clone);
      });

      document.body.appendChild(printRoot);
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', cleanupPrintRoot);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', cleanupPrintRoot);
      cleanupPrintRoot();
    };
  }, []);

  if (!report) return null;

  const getOrderedSheetBodyEls = () =>
    chapterSheets.map((s) => sheetBodyRefs.current[s.id]).filter(Boolean);

  const extractFrontPagesFromDom = (baseFrontPages) => {
    if (!Array.isArray(baseFrontPages)) return baseFrontPages;
    return baseFrontPages.map((fp) => {
      const cardEl = frontPageRefs.current[fp.id];
      if (!cardEl) return fp;

      const updated = { ...fp };
      const titleEl = cardEl.querySelector('[data-fp-title="true"]');
      if (titleEl) {
        const t = (titleEl.textContent || '').trim();
        if (t) updated.title = t;
      }

      if (fp.data) {
        const nextData = { ...fp.data };
        cardEl.querySelectorAll('[data-fp-field]').forEach((el) => {
          const key = el.getAttribute('data-fp-field');
          if (key) nextData[key] = (el.textContent || '').trim();
        });

        if (Array.isArray(fp.data.members)) {
          nextData.members = fp.data.members.map((m, mi) => {
            const nameEl = cardEl.querySelector(`[data-fp-member-name="${mi}"]`);
            const rollEl = cardEl.querySelector(`[data-fp-member-roll="${mi}"]`);
            return {
              ...m,
              name: nameEl ? (nameEl.textContent || '').trim() : m.name,
              roll: rollEl ? (rollEl.textContent || '').trim() : m.roll,
            };
          });
        }

        if (Array.isArray(fp.data.missions)) {
          nextData.missions = fp.data.missions.map((m, i) => {
            const el = cardEl.querySelector(`[data-fp-mission="${i}"]`);
            return el ? (el.textContent || '').trim() : m;
          });
        }

        if (Array.isArray(fp.data.visionBullets)) {
          nextData.visionBullets = fp.data.visionBullets.map((b, i) => {
            const el = cardEl.querySelector(`[data-fp-vision-bullet="${i}"]`);
            return el ? (el.textContent || '').trim() : b;
          });
        }

        if (Array.isArray(fp.data.missionBullets)) {
          nextData.missionBullets = fp.data.missionBullets.map((b, i) => {
            const el = cardEl.querySelector(`[data-fp-mission-bullet="${i}"]`);
            return el ? (el.textContent || '').trim() : b;
          });
        }

        if (Array.isArray(fp.data.peos)) {
          nextData.peos = fp.data.peos.map((item, i) => {
            const codeEl = cardEl.querySelector(`[data-fp-peo-code="${i}"]`);
            const textEl = cardEl.querySelector(`[data-fp-peo-text="${i}"]`);
            return {
              code: codeEl ? (codeEl.textContent || '').trim() : item.code,
              text: textEl ? (textEl.textContent || '').trim() : item.text,
            };
          });
        }

        if (Array.isArray(fp.data.psos)) {
          nextData.psos = fp.data.psos.map((item, i) => {
            const codeEl = cardEl.querySelector(`[data-fp-pso-code="${i}"]`);
            const textEl = cardEl.querySelector(`[data-fp-pso-text="${i}"]`);
            return {
              code: codeEl ? (codeEl.textContent || '').trim() : item.code,
              text: textEl ? (textEl.textContent || '').trim() : item.text,
            };
          });
        }

        if (Array.isArray(fp.data.pos)) {
          nextData.pos = fp.data.pos.map((po, i) => {
            const codeEl = cardEl.querySelector(`[data-fp-po-code="${i}"]`);
            const textEl = cardEl.querySelector(`[data-fp-po-text="${i}"]`);
            return {
              code: codeEl ? (codeEl.textContent || '').trim() : po.code,
              text: textEl ? (textEl.textContent || '').trim() : po.text,
            };
          });
        }

        updated.data = nextData;
      }

      if (Array.isArray(fp.paragraphs)) {
        const paraEls = cardEl.querySelectorAll('[data-fp-para]');
        if (paraEls.length > 0) {
          updated.paragraphs = Array.from(paraEls).map((el) => (el.textContent || '').trim());
        }
      }

      if (Array.isArray(fp.members)) {
        updated.members = fp.members.map((m, mi) => {
          const nameEl = cardEl.querySelector(`[data-fp-member-name="${mi}"]`);
          const rollEl = cardEl.querySelector(`[data-fp-member-roll="${mi}"]`);
          return {
            ...m,
            name: nameEl ? (nameEl.textContent || '').trim() : m.name,
            roll: rollEl ? (rollEl.textContent || '').trim() : m.roll,
          };
        });
      }

      return updated;
    });
  };

  const extractTocAndLofFromDom = (baseReport) => {
    const out = {};

    const tocSheetsOrdered = sheets
      .filter((s) => s.kind === 'toc' || s.kind === 'toc-cont')
      .map((s) => tocCardRefs.current[s.id])
      .filter(Boolean);
    if (tocSheetsOrdered.length && (tocDirtyRef.current || Array.isArray(baseReport.customTocRows))) {
      const titleEl = tocSheetsOrdered[0].querySelector('[data-toc-title="true"]');
      if (titleEl) {
        const t = (titleEl.textContent || '').trim();
        if (t) out.tocTitle = t;
      }
      const rows = [];
      tocSheetsOrdered.forEach((cardEl) => {
        cardEl.querySelectorAll('[data-toc-row="true"]').forEach((rowEl) => {
          const textEl = rowEl.querySelector('[data-toc-text="true"]');
          const pageEl = rowEl.querySelector('[data-toc-page="true"]');
          const level = parseInt(rowEl.getAttribute('data-toc-level') || '0', 10) || 0;
          const text = (textEl?.textContent || '').trim();
          const pageRaw = (pageEl?.textContent || '').trim();
          const pageNum = /^\d+$/.test(pageRaw) ? Number(pageRaw) : pageRaw;
          rows.push({ text, page: pageNum, level });
        });
      });
      if (rows.length) out.customTocRows = rows;
    }

    const lofEl = lofCardRef.current;
    if (lofEl && (lofDirtyRef.current || Array.isArray(baseReport.customLofRows))) {
      const titleEl = lofEl.querySelector('[data-lof-title="true"]');
      if (titleEl) {
        const t = (titleEl.textContent || '').trim();
        if (t) out.lofTitle = t;
      }
      const rows = [];
      lofEl.querySelectorAll('[data-lof-row="true"]').forEach((tr) => {
        const slEl = tr.querySelector('[data-lof-sl="true"]');
        const contentEl = tr.querySelector('[data-lof-content="true"]');
        const pageEl = tr.querySelector('[data-lof-page="true"]');
        rows.push([
          (slEl?.textContent || '').trim(),
          (contentEl?.textContent || '').trim(),
          (pageEl?.textContent || '').trim(),
        ]);
      });
      if (rows.length) out.customLofRows = rows;
    }

    return out;
  };

  const buildSyncedReportFromDomList = (domList) => {
    const updatedFrontPages = extractFrontPagesFromDom(report.frontPages);
    const tocLofPatch = extractTocAndLofFromDom(report);
    if (!domList?.length) return { ...report, frontPages: updatedFrontPages, ...tocLofPatch };
    const updatedChapters = extractChaptersFromSheetBodies(domList, report);
    return { ...report, frontPages: updatedFrontPages, chapters: updatedChapters, ...tocLofPatch };
  };

  const buildSyncedReport = () => buildSyncedReportFromDomList(getOrderedSheetBodyEls());

  const cancelPendingSync = () => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    pendingSyncedRef.current = null;
  };

  const scheduleStateSync = (synced) => {
    pendingSyncedRef.current = synced;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      const latest = pendingSyncedRef.current;
      pendingSyncedRef.current = null;
      if (latest) onUpdateReport(latest);
    }, 240);
  };

  const restoreSavedSelection = () => {
    const range = savedSelRangeRef.current;
    if (!range) return;
    const deskEl = deskRef.current;
    if (!deskEl || !deskEl.contains(range.startContainer)) return;
    const sel = window.getSelection();
    if (!sel) return;
    try {
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {
      // ignore detached range
    }
  };

  const showTransientNotice = (msg, ms = 2600) => {
    setCleanupNotice(msg);
    setTimeout(() => setCleanupNotice(''), ms);
  };

  const handleToggleEditMode = () => {
    if (!isEditMode) {
      setIsEditMode(true);
      return;
    }
    // "Done": flush pending timer + blur active field + save front-page & chapter edits immediately
    cancelPendingSync();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onSaveToActivity(synced);
    if (selectedFigureEl) {
      const prevRing = selectedFigureEl.querySelector('.word-media-frame') || selectedFigureEl;
      prevRing.classList.remove('ring-2', 'ring-[#F97316]', 'ring-[#2B579A]');
    }
    setSelectedFigureEl(null);
    setSelectedBlockKind('');
    selectedDiagramKeyRef.current = '';
    setResizeOverlayRect(null);
    setInsideTableEl(null);
    setActiveCellEl(null);
    setLinkModalOpen(false);
    setDragMode(false);
    setFloatBarPos(null);
    setFormatPainterActive(false);
    formatPainterStyleRef.current = null;
    lastActiveParagraphRef.current = null;
    setIsEditMode(false);
  };

  const commitChaptersAndMaybeReflow = (synced, forceRehydrate = false) => {
    cancelPendingSync();
    onUpdateReport(synced);
    if (forceRehydrate) {
      setHydrateNonce((n) => n + 1);
      return;
    }
    const nextSheets = paginateReportIntoA4Sheets(synced);
    const nextChapterSig = nextSheets
      .filter((s) => s.kind === 'chapter-body')
      .map((s) => `${s.id}:${(s.blocks || []).length}`)
      .join('|');
    if (nextChapterSig !== sheetSignature) {
      setHydrateNonce((n) => n + 1);
    }
  };

  const handleSave = () => {
    cancelPendingSync();
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onSaveToActivity(synced);
  };

  const handlePrint = () => {
    cancelPendingSync();
    const synced = buildSyncedReport();
    onUpdateReport(synced);
    requestAnimationFrame(() => window.print());
  };

  const handleDocx = () => {
    cancelPendingSync();
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onExportDocx(synced);
  };

  const handlePdf = () => {
    cancelPendingSync();
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onExportPdf(synced);
  };

  const handleOpenPdfModal = async () => {
    cancelPendingSync();
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    setPdfModalOpen(true);
    setPdfPreviewLoading(true);
    try {
      const blob = await exportReportToPdf(synced);
      setPdfPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } finally {
      setPdfPreviewLoading(false);
    }
  };

  const findActiveSheetEl = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const anchor = sel.anchorNode;
      for (const s of chapterSheets) {
        const el = sheetBodyRefs.current[s.id];
        if (el && el.contains(anchor)) return el;
      }
    }
    if (activeSheetIdRef.current && sheetBodyRefs.current[activeSheetIdRef.current]) {
      return sheetBodyRefs.current[activeSheetIdRef.current];
    }
    return getOrderedSheetBodyEls()[0] || null;
  };

  const execFormat = (cmd, value = null) => {
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const isInsideFront = Boolean(
      anchor &&
        Object.values(frontPageRefs.current).some((card) => card && card.contains(anchor))
    );
    document.execCommand(cmd, false, value);
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
      });
    } catch {
      // ignore
    }
    if (!isInsideFront) {
      const sheetEl = findActiveSheetEl();
      sheetEl?.focus?.({ preventScroll: true });
      if (sheetEl) {
        const orderedEls = getOrderedSheetBodyEls();
        const sIdx = orderedEls.indexOf(sheetEl);
        if (sIdx !== -1 && (cmd === 'insertUnorderedList' || cmd === 'insertOrderedList' || cmd === 'removeFormat')) {
          const cur = getLiveCursorInfo(sheetEl);
          reflowLiveDom(sIdx, cur ? { sheetIdx: sIdx, ...cur } : null);
        } else {
          const synced = buildSyncedReport();
          const nextSheets = paginateReportIntoA4Sheets(synced);
          const nextChapterSig = nextSheets
            .filter((s) => s.kind === 'chapter-body')
            .map((s) => `${s.id}:${(s.blocks || []).length}`)
            .join('|');
          hydratedSigRef.current = `${synced.title}__${synced.generatedAt || 'init'}__${hydrateNonce}__${nextChapterSig}`;
          scheduleStateSync(synced);
        }
      }
    }
  };

  const getCursorParagraphEl = () => {
    const sel = window.getSelection();
    const deskEl = deskRef.current;
    if (sel && sel.rangeCount > 0) {
      let node = sel.anchorNode;
      while (node && node !== deskEl) {
        if (node.nodeType === 1 && ['P', 'H2', 'H3', 'H4'].includes(node.tagName)) {
          lastActiveParagraphRef.current = node;
          return node;
        }
        node = node.parentNode;
      }
    }
    if (lastActiveParagraphRef.current && lastActiveParagraphRef.current.isConnected) {
      return lastActiveParagraphRef.current;
    }
    return null;
  };

  const applyInlineSpanStyle = (cssProp, cssValue) => {
    restoreSavedSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
    const range = sel.getRangeAt(0);
    if (!deskRef.current?.contains(range.commonAncestorContainer)) return false;
    try {
      const span = document.createElement('span');
      span.style[cssProp] = cssValue;
      const frag = range.extractContents();
      span.appendChild(frag);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedSelRangeRef.current = nextRange.cloneRange();
      return true;
    } catch {
      return false;
    }
  };

  const applyParagraphStyleAtCursor = (patch) => {
    restoreSavedSelection();
    const sel = window.getSelection();
    const hasSelection = Boolean(
      sel && sel.rangeCount > 0 && !sel.isCollapsed && sel.toString().trim()
    );
    let touchedEl = getCursorParagraphEl();

    if (patch.fontFamily) {
      setFontFamily(patch.fontFamily);
      if (hasSelection && applyInlineSpanStyle('fontFamily', patch.fontFamily)) {
        touchedEl = touchedEl || lastActiveParagraphRef.current;
      } else if (touchedEl) {
        touchedEl.style.fontFamily = patch.fontFamily;
      }
    }
    if (patch.fontSize) {
      setFontSize(patch.fontSize);
      if (hasSelection && applyInlineSpanStyle('fontSize', `${patch.fontSize}pt`)) {
        touchedEl = touchedEl || lastActiveParagraphRef.current;
      } else if (touchedEl) {
        touchedEl.style.fontSize = `${patch.fontSize}pt`;
      }
    }
    if (patch.align && touchedEl) {
      touchedEl.style.textAlign = patch.align;
    }
    if (patch.lineSpacing && touchedEl) {
      touchedEl.style.lineHeight = String(patch.lineSpacing);
      setLineSpacing(patch.lineSpacing);
    }

    const sheetEl = touchedEl?.closest?.('.a4-sheet-body');
    if (sheetEl) {
      const orderedEls = getOrderedSheetBodyEls();
      const sIdx = orderedEls.indexOf(sheetEl);
      if (sIdx !== -1) {
        const cur = getLiveCursorInfo(sheetEl);
        reflowLiveDom(sIdx, cur ? { sheetIdx: sIdx, ...cur } : null);
      }
    } else {
      scheduleStateSync(buildSyncedReport());
    }
  };

  const getTopLevelChildInSheet = (sheetEl, node, offset = 0) => {
    if (!sheetEl || !node) return null;
    // Chrome sometimes places the caret directly on the sheetEl container instead of inside a child <p>
    if (node === sheetEl) {
      const count = sheetEl.children.length;
      if (count === 0) return null;
      return sheetEl.children[Math.min(Math.max(0, offset), count - 1)] || null;
    }
    let cur = node;
    while (cur && cur.parentNode !== sheetEl) {
      cur = cur.parentNode;
    }
    return cur || null;
  };

  const insertPageBreakAtCursor = () => {
    const sel = window.getSelection();
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;

    const orderedEls = getOrderedSheetBodyEls();
    const sheetIdx = orderedEls.indexOf(sheetEl);
    if (sheetIdx === -1) return;

    let topChild =
      sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
        ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
        : null;

    if (!topChild) {
      topChild = sheetEl.lastElementChild;
    }
    if (!topChild) return;

    // If caret is mid-paragraph, split the paragraph at caret first
    if (
      sel &&
      sel.rangeCount > 0 &&
      topChild.tagName === 'P' &&
      !topChild.getAttribute('data-role')
    ) {
      const range = sel.getRangeAt(0);
      if (topChild.contains(range.startContainer)) {
        const beforeRange = document.createRange();
        beforeRange.setStart(topChild, 0);
        beforeRange.setEnd(range.startContainer, range.startOffset);
        const beforeText = beforeRange.toString();

        const afterRange = document.createRange();
        afterRange.setStart(range.startContainer, range.startOffset);
        afterRange.setEnd(topChild, topChild.childNodes.length);
        const afterText = afterRange.toString();

        if (beforeText.trim() && afterText.trim()) {
          const secondP = topChild.cloneNode(false);
          secondP.textContent = afterText.trim();
          topChild.textContent = beforeText.trim();
          topChild.after(secondP);
        }
      }
    }

    // Check if caret is at offset 0 of topChild (and topChild isn't already the first block)
    let splitBeforeTop = false;
    if (sel && sel.rangeCount > 0 && topChild.previousElementSibling) {
      const preRange = document.createRange();
      preRange.setStart(topChild, 0);
      if (topChild.contains(sel.anchorNode)) {
        preRange.setEnd(sel.anchorNode, sel.anchorOffset);
        if (preRange.toString().replace(/\u200B/g, '') === '') {
          splitBeforeTop = true;
        }
      }
    }

    const virtualNextSheet = document.createElement('div');
    virtualNextSheet.setAttribute('data-explicit-break', 'true');

    const children = Array.from(sheetEl.children);
    const startMoveIdx = splitBeforeTop
      ? children.indexOf(topChild)
      : children.indexOf(topChild) + 1;

    if (startMoveIdx === 0) {
      // Cursor at very start of sheet's first block: leave a spacer and move blocks to next sheet
      const spacer = document.createElement('p');
      spacer.innerHTML = '<br />';
      spacer.style.fontSize = '12pt';
      spacer.style.lineHeight = '1.5';
      spacer.style.margin = '0 0 8pt 0';
      children.forEach((child) => virtualNextSheet.appendChild(child));
      sheetEl.appendChild(spacer);
    } else if (startMoveIdx >= children.length) {
      // Cursor at end of last block on sheet: create a fresh paragraph on the next A4 sheet
      const freshP = document.createElement('p');
      freshP.innerHTML = '<br />';
      freshP.style.fontSize = '12pt';
      freshP.style.lineHeight = '1.5';
      freshP.style.textAlign = 'justify';
      freshP.style.margin = '0 0 8pt 0';
      virtualNextSheet.appendChild(freshP);
    } else {
      for (let i = startMoveIdx; i < children.length; i++) {
        virtualNextSheet.appendChild(children[i]);
      }
    }

    pendingFocusRef.current = { sheetIdx: sheetIdx + 1, childIdx: 0, atEnd: false };

    const nextList = [
      ...orderedEls.slice(0, sheetIdx + 1),
      virtualNextSheet,
      ...orderedEls.slice(sheetIdx + 1),
    ];
    const synced = buildSyncedReportFromDomList(nextList);
    commitChaptersAndMaybeReflow(synced, true);
  };

  const isPlainParagraph = (node) =>
    Boolean(
      node &&
        node.nodeType === 1 &&
        (node.tagName === 'P' || node.tagName === 'DIV') &&
        !node.getAttribute('data-role') &&
        !node.querySelector?.('img, svg, table, pre') &&
        !node.classList?.contains('a4-caption') &&
        !node.hasAttribute?.('data-table-caption') &&
        !node.hasAttribute?.('data-code-title')
    );

  const isHeadingBlock = (node) =>
    Boolean(node && node.nodeType === 1 && ['H2', 'H3', 'H4'].includes(node.tagName));

  const isBlankPlainParagraph = (node) =>
    isPlainParagraph(node) &&
    !node.querySelector?.('a') &&
    !(node.textContent || '').replace(/[\u200B\u00A0\s]+/g, '');

  const isSplittablePlainParagraph = (node) =>
    isPlainParagraph(node) &&
    !isBlankPlainParagraph(node) &&
    !node.querySelector?.('a, b, strong, i, em, u, s, sub, sup, span, code, img, svg');

  const isHardSheetStart = (sheetEl) => {
    if (!sheetEl) return false;
    if (sheetEl.getAttribute('data-explicit-break') === 'true') return true;
    const first = sheetEl.firstElementChild;
    if (first?.getAttribute?.('data-role') === 'chapter' && first.getAttribute('data-pull') !== 'true') {
      return true;
    }
    return false;
  };

  const getCharOffsetInElement = (rootEl, container, offset) => {
    try {
      const r = document.createRange();
      r.setStart(rootEl, 0);
      r.setEnd(container, offset);
      return r.toString().replace(/\u200B/g, '').length;
    } catch {
      return 0;
    }
  };

  const setCaretAtCharOffset = (rootEl, charOffset = 0) => {
    const sel = window.getSelection();
    if (!sel || !rootEl) return;
    const range = document.createRange();
    try {
      const safeTarget = Math.max(0, charOffset);
      if (safeTarget === 0 && (isBlankPlainParagraph(rootEl) || !(rootEl.textContent || '').length)) {
        range.setStart(rootEl, 0);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        return;
      }
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
      let remaining = safeTarget;
      let node = walker.nextNode();
      let lastTextNode = null;
      while (node) {
        lastTextNode = node;
        const len = (node.nodeValue || '').length;
        if (remaining <= len) {
          range.setStart(node, remaining);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
          return;
        }
        remaining -= len;
        node = walker.nextNode();
      }
      if (lastTextNode) {
        range.setStart(lastTextNode, (lastTextNode.nodeValue || '').length);
        range.collapse(true);
      } else {
        range.selectNodeContents(rootEl);
        range.collapse(false);
      }
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {
      // ignore non-selectable node
    }
  };

  const getLiveCursorInfo = (sheetEl) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sheetEl || !sheetEl.contains(sel.anchorNode)) {
      return null;
    }
    const topChild = getTopLevelChildInSheet(sheetEl, sel.anchorNode, sel.anchorOffset);
    if (!topChild) return null;
    const childIdx = Array.from(sheetEl.children).indexOf(topChild);
    if (childIdx === -1) return null;
    const charOffset =
      sel.anchorNode === sheetEl ? 0 : getCharOffsetInElement(topChild, sel.anchorNode, sel.anchorOffset);
    return {
      childIdx,
      charOffset,
    };
  };

  /**
   * Real DOM-height MS Word reflow across all chapter sheets:
   * - Pass 1 (forward overflow): moves trailing blocks (and splits long paragraphs
   *   at word boundaries so nothing is ever cut off) onto the next sheet, creating
   *   continuation sheets when needed and clearing sticky data-pull flags.
   * - Pass 2 (backward underflow): pulls blocks and continuation words back up
   *   whenever space opens up across non-manual, non-chapter boundaries, dropping
   *   empty continuation sheets automatically.
   */
  const reflowLiveDom = (startSheetIdx, initialCursor = null) => {
    const orderedEls = getOrderedSheetBodyEls();
    if (!orderedEls.length) return false;

    const liveList = [...orderedEls];
    const refSheet = liveList[Math.min(Math.max(0, startSheetIdx), liveList.length - 1)] || liveList[0];
    const refHeight = refSheet.clientHeight;
    const refWidth = refSheet.clientWidth;
    if (!refHeight || !refWidth) return false;

    const cursor = initialCursor ? { ...initialCursor } : null;
    const createdNodes = new Set();
    let structureChanged = false;
    let contentMoved = false;
    let offscreenHost = null;

    const getHost = () => {
      if (!offscreenHost) {
        offscreenHost = document.createElement('div');
        offscreenHost.style.cssText = `position:fixed;left:-12000px;top:0;width:${refWidth}px;font-family:'Times New Roman',Georgia,serif;font-size:12pt;line-height:1.5;visibility:hidden;pointer-events:none;z-index:-1;`;
        document.body.appendChild(offscreenHost);
      }
      return offscreenHost;
    };

    const createAutoSheetAfter = (idx) => {
      const virtual = document.createElement('div');
      virtual.className = 'a4-sheet-body';
      virtual.setAttribute('data-explicit-break', 'false');
      virtual.setAttribute('data-auto-break', 'true');
      virtual.style.cssText = `width:${refWidth}px;height:${refHeight}px;overflow:hidden;box-sizing:border-box;`;
      getHost().appendChild(virtual);
      liveList.splice(idx + 1, 0, virtual);
      createdNodes.add(virtual);
      structureChanged = true;
      return virtual;
    };

    const ensureDestinationSheet = (idx) => {
      const existingNext = liveList[idx + 1];
      if (existingNext && !isHardSheetStart(existingNext)) {
        return existingNext;
      }
      return createAutoSheetAfter(idx);
    };

    const moveBlockToNextStart = (sheet, idx, blockEl, blockIdx) => {
      blockEl.removeAttribute('data-pull');
      const dest = ensureDestinationSheet(idx);
      const destIdx = idx + 1;
      const wasDestCursor = cursor && cursor.sheetIdx === destIdx;
      const wasBlockCursor = cursor && cursor.sheetIdx === idx && cursor.childIdx === blockIdx;

      dest.insertBefore(blockEl, dest.firstChild);
      contentMoved = true;

      if (wasBlockCursor) {
        cursor.sheetIdx = destIdx;
        cursor.childIdx = 0;
      } else if (wasDestCursor) {
        cursor.childIdx += 1;
      }
      return dest;
    };

    const splitOverflowingTail = (sheet, idx, tail, tailIdx) => {
      // Plain text paragraph word-boundary binary search (zero clipping!)
      if (!isSplittablePlainParagraph(tail)) {
        // Fallback if a paragraph with inline tags is the SOLE block on a sheet
        if (sheet.children.length === 1 && isPlainParagraph(tail) && !isBlankPlainParagraph(tail)) {
          const fullText = (tail.textContent || '').replace(/\u00A0/g, ' ').trim();
          if (fullText.split(/\s+/).length >= 2) {
            tail.textContent = fullText;
          } else {
            return false;
          }
        } else {
          return false;
        }
      }

      const fullText = (tail.textContent || '').replace(/\u200B/g, '');
      const words = fullText.split(/\s+/).filter(Boolean);
      if (words.length < 2) return false;

      let lo = 1;
      let hi = words.length - 1;
      let best = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        tail.textContent = words.slice(0, mid).join(' ');
        if (sheet.scrollHeight <= sheet.clientHeight + 1) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      if (best === 0) {
        tail.textContent = fullText;
        return false;
      }

      const prefix = words.slice(0, best).join(' ');
      const suffix = words.slice(best).join(' ');
      tail.textContent = prefix;
      tail.removeAttribute('data-pull');

      const dest = ensureDestinationSheet(idx);
      const destIdx = idx + 1;
      const existingFirst = dest.firstElementChild;
      const canMergeIntoCont =
        existingFirst &&
        isSplittablePlainParagraph(existingFirst) &&
        existingFirst.getAttribute('data-continuation') === 'true';

      const splitChar = prefix.length + 1;
      const wasTailCursor = cursor && cursor.sheetIdx === idx && cursor.childIdx === tailIdx;

      if (canMergeIntoCont) {
        const existingText = (existingFirst.textContent || '').trimStart();
        existingFirst.textContent = existingText ? `${suffix} ${existingText}` : suffix;
        existingFirst.removeAttribute('data-pull');
        if (cursor && cursor.sheetIdx === destIdx && cursor.childIdx === 0) {
          cursor.charOffset += suffix.length + (existingText ? 1 : 0);
        }
      } else {
        const contP = tail.cloneNode(false);
        contP.removeAttribute('data-pull');
        contP.removeAttribute('data-auto-break');
        contP.setAttribute('data-continuation', 'true');
        contP.textContent = suffix;
        const wasDestCursor = cursor && cursor.sheetIdx === destIdx;
        dest.insertBefore(contP, dest.firstChild);
        if (wasDestCursor) cursor.childIdx += 1;
      }

      if (wasTailCursor && cursor.charOffset >= prefix.length) {
        cursor.sheetIdx = destIdx;
        cursor.childIdx = 0;
        cursor.charOffset = Math.max(0, cursor.charOffset - splitChar);
      }

      contentMoved = true;
      return true;
    };

    const tryPullContinuationWords = (sheet, idx, prevLast, nextFirst, nextIdx) => {
      if (!isSplittablePlainParagraph(prevLast) || !isSplittablePlainParagraph(nextFirst)) {
        return false;
      }
      if (nextFirst.getAttribute('data-continuation') !== 'true') return false;

      const prevText = (prevLast.textContent || '').replace(/\u200B/g, '').trimEnd();
      const nextText = (nextFirst.textContent || '').replace(/\u200B/g, '').trimStart();
      const nextWords = nextText.split(/\s+/).filter(Boolean);
      if (!nextWords.length) {
        nextFirst.remove();
        contentMoved = true;
        return true;
      }

      const sep = prevText ? ' ' : '';
      const baseCursorShift = prevText.length + sep.length;

      // Fast path: try pulling all remaining words back
      prevLast.textContent = prevText + sep + nextWords.join(' ');
      if (sheet.scrollHeight <= sheet.clientHeight + 1) {
        const wasNextCursor = cursor && cursor.sheetIdx === nextIdx;
        if (wasNextCursor && cursor.childIdx === 0) {
          cursor.sheetIdx = idx;
          cursor.childIdx = sheet.children.length - 1;
          cursor.charOffset += baseCursorShift;
        } else if (wasNextCursor && cursor.childIdx > 0) {
          cursor.childIdx -= 1;
        }
        nextFirst.remove();
        contentMoved = true;
        return true;
      }

      // Partial pull: binary search maximum words that fit
      let lo = 1;
      let hi = nextWords.length - 1;
      let best = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        prevLast.textContent = prevText + sep + nextWords.slice(0, mid).join(' ');
        if (sheet.scrollHeight <= sheet.clientHeight + 1) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      if (best === 0) {
        prevLast.textContent = prevText;
        return false;
      }

      const pulled = nextWords.slice(0, best).join(' ');
      const remaining = nextWords.slice(best).join(' ');
      prevLast.textContent = prevText + sep + pulled;
      nextFirst.textContent = remaining;
      contentMoved = true;

      if (cursor && cursor.sheetIdx === nextIdx && cursor.childIdx === 0) {
        if (cursor.charOffset <= pulled.length) {
          cursor.sheetIdx = idx;
          cursor.childIdx = sheet.children.length - 1;
          cursor.charOffset += baseCursorShift;
        } else {
          cursor.charOffset = Math.max(0, cursor.charOffset - (pulled.length + 1));
        }
      }
      return true;
    };

    const tryPullParagraphPrefix = (sheet, idx, nextFirst, nextIdx) => {
      if (!isSplittablePlainParagraph(nextFirst)) return false;
      const fullText = (nextFirst.textContent || '').replace(/\u200B/g, '').trim();
      const words = fullText.split(/\s+/).filter(Boolean);
      if (words.length < 4) return false;

      const probe = nextFirst.cloneNode(false);
      probe.removeAttribute('data-pull');
      probe.removeAttribute('data-auto-break');
      probe.removeAttribute('data-continuation');
      sheet.appendChild(probe);

      let lo = 1;
      let hi = words.length - 1;
      let best = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        probe.textContent = words.slice(0, mid).join(' ');
        if (sheet.scrollHeight <= sheet.clientHeight + 1) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      if (best < 2) {
        probe.remove();
        return false;
      }

      const prefix = words.slice(0, best).join(' ');
      const suffix = words.slice(best).join(' ');
      probe.textContent = prefix;
      nextFirst.textContent = suffix;
      nextFirst.setAttribute('data-continuation', 'true');
      nextFirst.removeAttribute('data-pull');
      contentMoved = true;

      if (cursor && cursor.sheetIdx === nextIdx && cursor.childIdx === 0) {
        if (cursor.charOffset < prefix.length) {
          cursor.sheetIdx = idx;
          cursor.childIdx = sheet.children.length - 1;
        } else {
          cursor.charOffset = Math.max(0, cursor.charOffset - (prefix.length + 1));
        }
      }
      return true;
    };

    const FIT_TOLERANCE_PX = 2;

    try {
      // Pass 1: Forward overflow cascade
      for (let i = Math.max(0, startSheetIdx); i < liveList.length; i++) {
        const sheet = liveList[i];
        let guard = 0;
        while (sheet.scrollHeight > sheet.clientHeight + FIT_TOLERANCE_PX && guard < 120) {
          guard += 1;
          const tail = sheet.lastElementChild;
          if (!tail) break;
          const tailIdx = sheet.children.length - 1;

          // Split long paragraphs when sole child OR when splitting avoids a huge hole at page bottom
          if (tail && (sheet.children.length === 1 || isSplittablePlainParagraph(tail))) {
            if (isPlainParagraph(tail) && !isBlankPlainParagraph(tail)) {
              const didSplit = splitOverflowingTail(sheet, i, tail, tailIdx);
              if (didSplit) {
                if (sheet.scrollHeight <= sheet.clientHeight + FIT_TOLERANCE_PX) break;
                continue;
              }
            }
          }

          if (sheet.children.length <= 1) break;
          moveBlockToNextStart(sheet, i, tail, tailIdx);
        }
      }

      // Pass 2: Backward underflow pull-up cascade
      for (let i = Math.max(0, startSheetIdx - 1); i < liveList.length - 1; i++) {
        const sheet = liveList[i];
        let guard = 0;
        while (i + 1 < liveList.length && guard < 120) {
          guard += 1;
          const dest = liveList[i + 1];
          if (isHardSheetStart(dest)) break;
          const nextFirst = dest.firstElementChild;
          if (!nextFirst) {
            liveList.splice(i + 1, 1);
            if (cursor && cursor.sheetIdx > i + 1) cursor.sheetIdx -= 1;
            structureChanged = true;
            contentMoved = true;
            continue;
          }

          // Case A: Merge continuation paragraph back up
          if (nextFirst.getAttribute('data-continuation') === 'true' && sheet.lastElementChild) {
            const pulled = tryPullContinuationWords(
              sheet,
              i,
              sheet.lastElementChild,
              nextFirst,
              i + 1
            );
            if (dest.children.length === 0) {
              liveList.splice(i + 1, 1);
              if (cursor && cursor.sheetIdx > i + 1) cursor.sheetIdx -= 1;
              structureChanged = true;
            }
            if (!pulled || nextFirst.isConnected) break;
            continue;
          }

          // Case B: Pull entire block up if it fits
          const wasDestCursor = cursor && cursor.sheetIdx === i + 1;
          const wasFirstCursor = wasDestCursor && cursor.childIdx === 0;
          sheet.appendChild(nextFirst);
          if (sheet.scrollHeight <= sheet.clientHeight + FIT_TOLERANCE_PX) {
            nextFirst.removeAttribute('data-pull');
            nextFirst.removeAttribute('data-auto-break');
            contentMoved = true;
            if (wasFirstCursor) {
              cursor.sheetIdx = i;
              cursor.childIdx = sheet.children.length - 1;
            } else if (wasDestCursor) {
              cursor.childIdx -= 1;
            }
            if (dest.children.length === 0) {
              liveList.splice(i + 1, 1);
              if (cursor && cursor.sheetIdx > i + 1) cursor.sheetIdx -= 1;
              structureChanged = true;
            }
            continue;
          }

          // Put block back and see if leading words of a long paragraph fit cleanly
          dest.insertBefore(nextFirst, dest.firstChild);
          if (isSplittablePlainParagraph(nextFirst)) {
            tryPullParagraphPrefix(sheet, i, nextFirst, i + 1);
          }
          break;
        }
      }

      // Normalize auto-break flags on non-hard continuation sheets
      for (let i = 0; i < liveList.length; i++) {
        const s = liveList[i];
        const isHard = isHardSheetStart(s);
        if (i === 0 || isHard) {
          s.setAttribute('data-auto-break', 'false');
        } else {
          s.setAttribute('data-auto-break', 'true');
        }
      }
    } finally {
      if (offscreenHost) offscreenHost.remove();
    }

    const synced = buildSyncedReportFromDomList(liveList);

    if (structureChanged) {
      if (cursor) {
        pendingFocusRef.current = {
          sheetIdx: Math.min(Math.max(0, cursor.sheetIdx), liveList.length - 1),
          childIdx: Math.max(0, cursor.childIdx),
          charOffset: Math.max(0, cursor.charOffset || 0),
        };
      }
      commitChaptersAndMaybeReflow(synced, true);
      return true;
    }

    // Keep live DOM intact with zero flicker; sync React state & hydrated signature so estimates never pull content back
    const nextSheets = paginateReportIntoA4Sheets(synced);
    const nextChapterSig = nextSheets
      .filter((s) => s.kind === 'chapter-body')
      .map((s) => `${s.id}:${(s.blocks || []).length}`)
      .join('|');
    hydratedSigRef.current = `${synced.title}__${synced.generatedAt || 'init'}__${hydrateNonce}__${nextChapterSig}`;
    scheduleStateSync(synced);

    if (cursor && contentMoved) {
      const targetSheetEl = liveList[Math.min(Math.max(0, cursor.sheetIdx), liveList.length - 1)];
      const targetChild =
        targetSheetEl?.children?.[Math.min(Math.max(0, cursor.childIdx), Math.max(0, (targetSheetEl?.children?.length || 1) - 1))];
      if (targetSheetEl && targetChild) {
        const targetSheetObj = chapterSheets[cursor.sheetIdx];
        if (targetSheetObj) activeSheetIdRef.current = targetSheetObj.id;
        targetSheetEl.focus?.({ preventScroll: true });
        setCaretAtCharOffset(targetChild, cursor.charOffset || 0);
        targetChild.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
      }
    }

    return contentMoved;
  };

  const overflowTailToNextSheet = (sheetEl, sheetIdx, orderedEls, cursorChildIdx = -1) => {
    void orderedEls;
    if (sheetEl.scrollHeight <= sheetEl.clientHeight + 2) {
      return false;
    }
    const cursor = cursorChildIdx >= 0 ? { sheetIdx, childIdx: cursorChildIdx, charOffset: 0 } : null;
    return reflowLiveDom(sheetIdx, cursor);
  };

  const handleSheetInput = (sheetId) => {
    if (inputRafRef.current) cancelAnimationFrame(inputRafRef.current);
    inputRafRef.current = requestAnimationFrame(() => {
      const sheetEl = sheetBodyRefs.current[sheetId];
      if (!sheetEl) return;
      const orderedEls = getOrderedSheetBodyEls();
      const sheetIdx = orderedEls.indexOf(sheetEl);
      if (sheetIdx === -1) return;

      const cur = getLiveCursorInfo(sheetEl);
      const cursorState = cur ? { sheetIdx, ...cur } : null;
      reflowLiveDom(sheetIdx, cursorState);
    });
  };

  const handleSheetKeyDown = (e, sheetId) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      insertPageBreakAtCursor();
      return;
    }

    // Native Enter inside plain paragraphs / headings: split cleanly, strip data-pull, reflow immediately
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const sel = window.getSelection();
      const sheetEl = sheetBodyRefs.current[sheetId];
      if (!sel || sel.rangeCount === 0 || !sheetEl) return;

      const anchorEl = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement;
      if (anchorEl?.closest?.('pre, code, td, th, li, ul, ol, [data-role="diagram"], [data-role="screenshot"], [data-role="table"], [data-role="code"]')) {
        return; // Let browser handle Enter inside code/table/list, then handleSheetInput reflows
      }

      const topChild = getTopLevelChildInSheet(sheetEl, sel.anchorNode, sel.anchorOffset);
      if (!topChild) return;
      const isHeading = isHeadingBlock(topChild);
      if (!isPlainParagraph(topChild) && !isHeading) return;

      const orderedEls = getOrderedSheetBodyEls();
      const sheetIdx = orderedEls.indexOf(sheetEl);
      if (sheetIdx === -1) return;

      e.preventDefault();

      const range = sel.getRangeAt(0);
      if (!range.collapsed) {
        range.deleteContents();
      }

      const children = Array.from(sheetEl.children);
      const topIdx = children.indexOf(topChild);

      // Compute caret position before modifying DOM
      const beforeRange = document.createRange();
      beforeRange.setStart(topChild, 0);
      try {
        beforeRange.setEnd(range.startContainer, range.startOffset);
      } catch {
        beforeRange.setEnd(topChild, 0);
      }
      const afterRange = document.createRange();
      try {
        afterRange.setStart(range.startContainer, range.startOffset);
      } catch {
        afterRange.setStart(topChild, topChild.childNodes.length);
      }
      afterRange.setEnd(topChild, topChild.childNodes.length);

      const newP = document.createElement('p');
      const inheritedFont = topChild.style?.fontFamily || "'Times New Roman',Times,serif";
      newP.style.cssText = isHeading
        ? `font-family:${inheritedFont};font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 8pt 0;`
        : topChild.style?.cssText ||
          `font-family:${inheritedFont};font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 8pt 0;`;
      newP.removeAttribute('data-pull');
      newP.removeAttribute('data-continuation');

      const isAtVeryStart =
        beforeRange.toString().replace(/[\u200B\u00A0]/g, '').length === 0 &&
        !isBlankPlainParagraph(topChild);

      if (isHeading && afterRange.toString().replace(/[\u200B\u00A0]/g, '').length > 0) {
        const frag = afterRange.extractContents();
        newP.appendChild(frag);
        if (!(topChild.textContent || '').replace(/\u200B/g, '').trim()) {
          topChild.innerHTML = '<br />';
        }
      } else if (isHeading) {
        newP.innerHTML = '<br />';
      } else if (isAtVeryStart) {
        // Insert a blank line above the paragraph and keep cursor on the original paragraph (MS Word style)
        const blankAbove = document.createElement('p');
        blankAbove.style.cssText = newP.style.cssText;
        blankAbove.innerHTML = '<br />';
        topChild.removeAttribute('data-pull');
        topChild.before(blankAbove);
        setCaretAtCharOffset(topChild, 0);
        reflowLiveDom(sheetIdx, { sheetIdx, childIdx: topIdx + 1, charOffset: 0 });
        return;
      } else {
        topChild.removeAttribute('data-pull');
        const frag = afterRange.extractContents();
        newP.appendChild(frag);
        if (!(newP.textContent || '').replace(/\u200B/g, '').trim() && !newP.querySelector('br, a, b, i, u')) {
          newP.innerHTML = '<br />';
        }
        if (!(topChild.textContent || '').replace(/\u200B/g, '').trim() && !topChild.querySelector('br, a, b, i, u')) {
          topChild.innerHTML = '<br />';
        }
      }

      topChild.after(newP);
      setCaretAtCharOffset(newP, 0);
      reflowLiveDom(sheetIdx, { sheetIdx, childIdx: topIdx + 1, charOffset: 0 });
      return;
    }

    if (e.key === 'Backspace') {
      const sel = window.getSelection();
      const sheetEl = sheetBodyRefs.current[sheetId];
      if (!sel || !sel.isCollapsed || sel.rangeCount === 0 || !sheetEl) return;

      const topChild = getTopLevelChildInSheet(sheetEl, sel.anchorNode, sel.anchorOffset);
      if (!topChild) return;

      const isTopPlain = isPlainParagraph(topChild);
      const isTopHeading = isHeadingBlock(topChild);
      if (!isTopPlain && !isTopHeading) return;

      const offsetInTop =
        sel.anchorNode === sheetEl ? 0 : getCharOffsetInElement(topChild, sel.anchorNode, sel.anchorOffset);
      if (offsetInTop !== 0) return;

      const orderedEls = getOrderedSheetBodyEls();
      const sheetIdx = orderedEls.indexOf(sheetEl);
      if (sheetIdx === -1) return;

      const prevBlock = topChild.previousElementSibling;

      // Case 1: Previous block exists on the SAME sheet
      if (prevBlock) {
        if (isTopPlain && isPlainParagraph(prevBlock)) {
          e.preventDefault();
          const prevIdx = Array.from(sheetEl.children).indexOf(prevBlock);
          let cursorState;

          if (isBlankPlainParagraph(prevBlock)) {
            prevBlock.remove();
            cursorState = { sheetIdx, childIdx: prevIdx, charOffset: 0 };
          } else if (isBlankPlainParagraph(topChild)) {
            const endOff = (prevBlock.textContent || '').replace(/\u200B/g, '').length;
            topChild.remove();
            cursorState = { sheetIdx, childIdx: prevIdx, charOffset: endOff };
          } else {
            const joinOff = (prevBlock.textContent || '').replace(/\u200B/g, '').length;
            while (topChild.firstChild) {
              prevBlock.appendChild(topChild.firstChild);
            }
            topChild.remove();
            cursorState = { sheetIdx, childIdx: prevIdx, charOffset: joinOff };
          }

          setCaretAtCharOffset(sheetEl.children[cursorState.childIdx] || sheetEl, cursorState.charOffset);
          reflowLiveDom(sheetIdx, cursorState);
          return;
        }

        // Blank paragraph right after a heading, figure, table, or code block on the same page
        if (isTopPlain && isBlankPlainParagraph(topChild)) {
          e.preventDefault();
          const prevIdx = Array.from(sheetEl.children).indexOf(prevBlock);
          topChild.remove();
          const cursorState = isHeadingBlock(prevBlock)
            ? {
                sheetIdx,
                childIdx: prevIdx,
                charOffset: (prevBlock.textContent || '').replace(/\u200B/g, '').length,
              }
            : { sheetIdx, childIdx: Math.min(prevIdx, sheetEl.children.length - 1), charOffset: 0 };
          const target = sheetEl.children[cursorState.childIdx] || sheetEl;
          setCaretAtCharOffset(target, cursorState.charOffset);
          reflowLiveDom(sheetIdx, cursorState);
          return;
        }

        // Heading right after a blank paragraph on the same page: delete the blank paragraph to pull heading up
        if (isTopHeading && isBlankPlainParagraph(prevBlock)) {
          e.preventDefault();
          const prevIdx = Array.from(sheetEl.children).indexOf(prevBlock);
          prevBlock.remove();
          const cursorState = { sheetIdx, childIdx: prevIdx, charOffset: 0 };
          setCaretAtCharOffset(topChild, 0);
          reflowLiveDom(sheetIdx, cursorState);
          return;
        }
        return;
      }

      // Case 2: At start of FIRST block on a sheet (sheetIdx > 0) — pull back to previous sheet cleanly
      if (!prevBlock && sheetIdx > 0) {
        e.preventDefault();
        const prevSheet = orderedEls[sheetIdx - 1];
        const prevLast = prevSheet?.lastElementChild;
        if (!prevSheet || !prevLast) return;

        // Dissolve manual break on Backspace, and never stamp sticky data-pull
        sheetEl.setAttribute('data-explicit-break', 'false');
        topChild.removeAttribute('data-pull');

        const prevLastIdx = prevSheet.children.length - 1;
        let cursorState;

        if (isTopPlain && isBlankPlainParagraph(topChild)) {
          const endOff = isBlankPlainParagraph(prevLast)
            ? 0
            : (prevLast.textContent || '').replace(/\u200B/g, '').length;
          topChild.remove();
          cursorState = { sheetIdx: sheetIdx - 1, childIdx: prevLastIdx, charOffset: endOff };
        } else if (isBlankPlainParagraph(prevLast)) {
          prevLast.remove();
          prevSheet.appendChild(topChild);
          cursorState = { sheetIdx: sheetIdx - 1, childIdx: Math.max(0, prevLastIdx), charOffset: 0 };
        } else if (isTopPlain && isPlainParagraph(prevLast)) {
          const joinOff = (prevLast.textContent || '').replace(/\u200B/g, '').length;
          const prevText = (prevLast.textContent || '').replace(/\u200B/g, '');
          const curText = (topChild.textContent || '').replace(/\u200B/g, '');
          if (isSplittablePlainParagraph(prevLast) && isSplittablePlainParagraph(topChild)) {
            const needsSpace =
              prevText.length > 0 &&
              curText.length > 0 &&
              !/\s$/.test(prevText) &&
              !/^\s/.test(curText) &&
              topChild.getAttribute('data-continuation') === 'true';
            prevLast.textContent = prevText + (needsSpace ? ' ' : '') + curText;
            cursorState = {
              sheetIdx: sheetIdx - 1,
              childIdx: prevLastIdx,
              charOffset: joinOff + (needsSpace ? 1 : 0),
            };
          } else {
            while (topChild.firstChild) {
              prevLast.appendChild(topChild.firstChild);
            }
            cursorState = { sheetIdx: sheetIdx - 1, childIdx: prevLastIdx, charOffset: joinOff };
          }
          topChild.remove();
        } else {
          // Heading / block after heading, figure, table, or code: dissolve break & reflow back up
          cursorState = { sheetIdx, childIdx: 0, charOffset: 0 };
        }

        const didReflow = reflowLiveDom(sheetIdx - 1, cursorState);
        if (!didReflow) {
          const targetEl = prevSheet.children[cursorState.childIdx] || prevSheet.lastElementChild || prevSheet;
          prevSheet.focus?.({ preventScroll: true });
          setCaretAtCharOffset(targetEl, cursorState.charOffset);
        }
      }
      return;
    }

    // Forward Delete at end of a plain paragraph: pull/merge next block or next sheet smoothly
    if (e.key === 'Delete') {
      const sel = window.getSelection();
      const sheetEl = sheetBodyRefs.current[sheetId];
      if (!sel || !sel.isCollapsed || sel.rangeCount === 0 || !sheetEl) return;

      const topChild = getTopLevelChildInSheet(sheetEl, sel.anchorNode, sel.anchorOffset);
      if (!topChild || !isPlainParagraph(topChild)) return;

      const totalLen = (topChild.textContent || '').replace(/\u200B/g, '').length;
      const offsetInTop =
        sel.anchorNode === sheetEl ? 0 : getCharOffsetInElement(topChild, sel.anchorNode, sel.anchorOffset);
      if (offsetInTop < totalLen && !isBlankPlainParagraph(topChild)) return;

      const orderedEls = getOrderedSheetBodyEls();
      const sheetIdx = orderedEls.indexOf(sheetEl);
      if (sheetIdx === -1) return;

      const nextBlock = topChild.nextElementSibling;
      if (nextBlock && isPlainParagraph(nextBlock)) {
        e.preventDefault();
        const curIdx = Array.from(sheetEl.children).indexOf(topChild);
        if (isBlankPlainParagraph(topChild)) {
          topChild.remove();
          setCaretAtCharOffset(nextBlock, 0);
          reflowLiveDom(sheetIdx, { sheetIdx, childIdx: curIdx, charOffset: 0 });
        } else if (isBlankPlainParagraph(nextBlock)) {
          nextBlock.remove();
          reflowLiveDom(sheetIdx, { sheetIdx, childIdx: curIdx, charOffset: totalLen });
        } else {
          while (nextBlock.firstChild) {
            topChild.appendChild(nextBlock.firstChild);
          }
          nextBlock.remove();
          setCaretAtCharOffset(topChild, totalLen);
          reflowLiveDom(sheetIdx, { sheetIdx, childIdx: curIdx, charOffset: totalLen });
        }
        return;
      }

      if (!nextBlock && sheetIdx < orderedEls.length - 1) {
        const nextSheet = orderedEls[sheetIdx + 1];
        const nextFirst = nextSheet?.firstElementChild;
        if (!nextSheet || !nextFirst) return;
        e.preventDefault();
        nextSheet.setAttribute('data-explicit-break', 'false');
        nextFirst.removeAttribute('data-pull');
        const curIdx = Array.from(sheetEl.children).indexOf(topChild);
        if (isBlankPlainParagraph(topChild)) {
          topChild.remove();
          reflowLiveDom(sheetIdx, { sheetIdx: sheetIdx + 1, childIdx: 0, charOffset: 0 });
        } else if (isPlainParagraph(nextFirst)) {
          const prevText = (topChild.textContent || '').replace(/\u200B/g, '');
          const nextText = (nextFirst.textContent || '').replace(/\u200B/g, '');
          const needsSpace =
            prevText.length > 0 &&
            nextText.length > 0 &&
            !/\s$/.test(prevText) &&
            !/^\s/.test(nextText) &&
            nextFirst.getAttribute('data-continuation') === 'true';
          if (isSplittablePlainParagraph(topChild) && isSplittablePlainParagraph(nextFirst)) {
            topChild.textContent = prevText + (needsSpace ? ' ' : '') + nextText;
          } else {
            while (nextFirst.firstChild) topChild.appendChild(nextFirst.firstChild);
          }
          nextFirst.remove();
          reflowLiveDom(sheetIdx, {
            sheetIdx,
            childIdx: curIdx,
            charOffset: totalLen,
          });
        }
      }
    }
  };

  const handleSheetBlur = (sheetId) => {
    if (!isEditMode) return;
    const sheetEl = sheetBodyRefs.current[sheetId];
    if (!sheetEl) return;

    const orderedEls = getOrderedSheetBodyEls();
    const sheetIdx = orderedEls.indexOf(sheetEl);
    if (sheetIdx === -1) return;

    reflowLiveDom(sheetIdx, null);
    cancelPendingSync();
    onUpdateReport(buildSyncedReport());
  };

  const handleSheetClick = (e, sheetId) => {
    activeSheetIdRef.current = sheetId;
    if (!isEditMode) return;
    if (formatPainterActive && formatPainterStyleRef.current) {
      const fp = formatPainterStyleRef.current;
      const sel = window.getSelection();
      const targetPara = (e.target.nodeType === 1 ? e.target : e.target.parentElement)?.closest?.(
        'p, h2, h3, h4, li'
      );
      if (sel && !sel.isCollapsed && sel.toString().trim()) {
        try {
          const span = document.createElement('span');
          if (fp.fontFamily) span.style.fontFamily = fp.fontFamily;
          if (fp.fontSize) span.style.fontSize = fp.fontSize;
          if (fp.fontWeight) span.style.fontWeight = fp.fontWeight;
          if (fp.fontStyle) span.style.fontStyle = fp.fontStyle;
          if (fp.color) span.style.color = fp.color;
          if (fp.backgroundColor && fp.backgroundColor !== 'rgba(0, 0, 0, 0)') {
            span.style.backgroundColor = fp.backgroundColor;
          }
          const range = sel.getRangeAt(0);
          const frag = range.extractContents();
          span.appendChild(frag);
          range.insertNode(span);
        } catch {
          // ignore invalid range
        }
      } else if (targetPara) {
        if (fp.fontFamily) targetPara.style.fontFamily = fp.fontFamily;
        if (fp.fontSize) targetPara.style.fontSize = fp.fontSize;
        if (fp.fontWeight) targetPara.style.fontWeight = fp.fontWeight;
        if (fp.fontStyle) targetPara.style.fontStyle = fp.fontStyle;
        if (fp.color) targetPara.style.color = fp.color;
      }
      setFormatPainterActive(false);
      formatPainterStyleRef.current = null;
      scheduleStateSync(buildSyncedReport());
      showTransientNotice('Formatting applied.', 1800);
    }
    const sheetEl = sheetBodyRefs.current[sheetId];
    const figBox = e.target.closest?.(
      '[data-role="diagram"], [data-role="screenshot"], [data-role="table"], [data-role="code"]'
    );
    const tblBox = e.target.closest?.('table');
    const cellBox = e.target.closest?.('td, th');
    setInsideTableEl(tblBox && sheetEl?.contains(tblBox) ? tblBox : null);
    setActiveCellEl(cellBox && sheetEl?.contains(cellBox) ? cellBox : null);

    const clickedCaption = Boolean(e.target.closest?.('.a4-caption'));
    if (figBox && sheetEl?.contains(figBox) && !clickedCaption) {
      if (selectedFigureEl && selectedFigureEl !== figBox) {
        const prevRing = selectedFigureEl.querySelector('.word-media-frame') || selectedFigureEl;
        prevRing.classList.remove('ring-2', 'ring-[#F97316]', 'ring-[#2B579A]');
      }
      const nextRing = figBox.querySelector('.word-media-frame') || figBox;
      nextRing.classList.add('ring-2', 'ring-[#2B579A]');
      setSelectedFigureEl(figBox);
      const role = figBox.getAttribute('data-role') || 'diagram';
      setSelectedBlockKind(role);
      selectedDiagramKeyRef.current =
        role === 'diagram'
          ? figBox.getAttribute('data-diagram-key') || ''
          : role === 'screenshot'
          ? figBox.getAttribute('data-screenshot-key') || ''
          : '';
      setSelectedFigureScale(parseFloat(figBox.getAttribute('data-scale') || '1') || 1);
      setSelectedFigureWrap(figBox.getAttribute('data-wrap') || 'inline');
      setSelectedFigureCrop(figBox.getAttribute('data-crop') || 'auto');
    } else {
      if (selectedFigureEl) {
        const prevRing = selectedFigureEl.querySelector('.word-media-frame') || selectedFigureEl;
        prevRing.classList.remove('ring-2', 'ring-[#F97316]', 'ring-[#2B579A]');
        setSelectedFigureEl(null);
        setSelectedBlockKind('');
        selectedDiagramKeyRef.current = '';
        setResizeOverlayRect(null);
      }
      const pEl = getCursorParagraphEl();
      if (pEl) {
        setFontSize(parseFloat(pEl.style.fontSize || '12') || 12);
        setLineSpacing(parseFloat(pEl.style.lineHeight || '1.5') || 1.5);
        if (pEl.style.fontFamily) setFontFamily(pEl.style.fontFamily);
        const role = pEl.getAttribute?.('data-role') || '';
        setBlockStyle(role || 'normal');
      }
    }
  };

  const handleBlockDragStart = (e, sheetId) => {
    if (!isEditMode || resizeDragRef.current) {
      e.preventDefault();
      return;
    }
    const sheetEl = sheetBodyRefs.current[sheetId];
    if (!sheetEl) return;
    const topChild = getTopLevelChildInSheet(sheetEl, e.target);
    if (!topChild) return;
    const role = topChild.getAttribute?.('data-role') || '';
    const isMedia = ['diagram', 'screenshot', 'table', 'code'].includes(role);
    if (!isMedia && !dragMode) return;
    draggedBlockRef.current = { el: topChild, sourceSheetId: sheetId };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', topChild.textContent?.slice(0, 24) || 'block');
    topChild.style.opacity = '0.45';
  };

  const handleBlockDragOver = (e) => {
    if (!draggedBlockRef.current) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleBlockDrop = (e, targetSheetId) => {
    const dragInfo = draggedBlockRef.current;
    if (!dragInfo?.el) return;
    e.preventDefault();
    const targetSheetEl = sheetBodyRefs.current[targetSheetId];
    if (!targetSheetEl) return;

    const draggedEl = dragInfo.el;
    draggedEl.style.opacity = '';
    draggedBlockRef.current = null;

    const dropChild = getTopLevelChildInSheet(targetSheetEl, e.target);
    if (dropChild === draggedEl) return;

    draggedEl.removeAttribute('data-pull');
    if (dropChild) {
      const rect = dropChild.getBoundingClientRect();
      const insertAfter = e.clientY > rect.top + rect.height / 2;
      if (insertAfter) dropChild.after(draggedEl);
      else targetSheetEl.insertBefore(draggedEl, dropChild);
    } else {
      targetSheetEl.appendChild(draggedEl);
    }

    const orderedEls = getOrderedSheetBodyEls();
    const synced = buildSyncedReportFromDomList(orderedEls);
    commitChaptersAndMaybeReflow(synced, true);
  };

  const handleBlockDragEnd = () => {
    if (draggedBlockRef.current?.el) {
      draggedBlockRef.current.el.style.opacity = '';
    }
    draggedBlockRef.current = null;
  };

  const handleSheetCardKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setRibbonTab('review');
      setFindOpen(true);
      return;
    }
    if (selectedFigureEl && !e.target.isContentEditable) {
      if (e.key === 'Backspace' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveSelectedBlock(-1);
      } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveSelectedBlock(1);
      }
    }
  };

  const setFigureWrap = (wrap) => {
    if (!selectedFigureEl) return;
    setSelectedFigureWrap(wrap);
    const scale = clampDiagramScale(parseFloat(selectedFigureEl.getAttribute('data-scale') || '1') || 1);
    const crop = selectedFigureEl.getAttribute('data-crop') || 'auto';
    if (isResizableFigureRole(selectedFigureEl.getAttribute('data-role'))) {
      applyDiagramDomLayout(selectedFigureEl, scale, wrap, crop);
    }
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
  };

  const setFigureCrop = (crop) => {
    if (!selectedFigureEl) return;
    setSelectedFigureCrop(crop);
    const scale = clampDiagramScale(parseFloat(selectedFigureEl.getAttribute('data-scale') || '1') || 1);
    const wrap = selectedFigureEl.getAttribute('data-wrap') || 'inline';
    if (isResizableFigureRole(selectedFigureEl.getAttribute('data-role'))) {
      applyDiagramDomLayout(selectedFigureEl, scale, wrap, crop);
    }
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
  };

  const insertSectionBreakAtCursor = () => {
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const sel = window.getSelection();
    const anchorChild =
      sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
        ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
        : sheetEl.lastElementChild;
    const secCount = (report.chapters || []).reduce((n, c) => n + (c.sections?.length || 0), 0) + 1;
    const newSec = document.createElement('h3');
    newSec.setAttribute('data-role', 'section');
    newSec.setAttribute('data-sec-id', `S.${secCount}`);
    newSec.style.cssText =
      "font-family:'Times New Roman',Times,serif;font-size:14pt;font-weight:700;text-align:left;margin:10pt 0 6pt 0;";
    newSec.textContent = `New Section ${secCount}`;
    const newPara = document.createElement('p');
    newPara.style.cssText =
      "font-family:'Times New Roman',Times,serif;font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 8pt 0;";
    newPara.textContent = 'Enter section content here.';
    if (anchorChild) {
      anchorChild.after(newSec);
      newSec.after(newPara);
    } else {
      sheetEl.appendChild(newSec);
      sheetEl.appendChild(newPara);
    }
    const orderedEls = getOrderedSheetBodyEls();
    const sIdx = orderedEls.indexOf(sheetEl);
    if (sIdx !== -1 && overflowTailToNextSheet(sheetEl, sIdx, orderedEls, -1)) return;
    const synced = buildSyncedReportFromDomList(orderedEls);
    commitChaptersAndMaybeReflow(synced, true);
  };

  const openHyperlinkPopover = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      setLinkLabel(sel.toString() || 'Reference Link');
    } else {
      savedRangeRef.current = null;
      setLinkLabel('Reference Link');
    }
    setLinkUrl('https://');
    setLinkModalOpen(true);
  };

  const applyHyperlink = () => {
    const url = (linkUrl || '').trim();
    if (!url) {
      setLinkModalOpen(false);
      return;
    }
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
    const label = (linkLabel || url).trim();
    const html = `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;text-decoration:underline;">${escapeHtml(
      label
    )}</a>`;
    document.execCommand('insertHTML', false, html);
    setLinkModalOpen(false);
  };

  const deleteTableRow = () => {
    if (!insideTableEl) return;
    const tr = activeCellEl?.closest('tr');
    const tbody = insideTableEl.querySelector('tbody');
    if (tr && tbody?.contains(tr) && tbody.rows.length > 1) {
      tr.remove();
    } else if (tbody && tbody.rows.length > 1) {
      tbody.deleteRow(-1);
    }
  };

  const deleteTableColumn = () => {
    if (!insideTableEl) return;
    const headTr = insideTableEl.querySelector('thead tr');
    if (!headTr || headTr.children.length <= 1) return;
    const cellIdx = activeCellEl ? Array.from(activeCellEl.parentNode.children).indexOf(activeCellEl) : headTr.children.length - 1;
    const targetIdx = Math.max(0, Math.min(cellIdx, headTr.children.length - 1));
    headTr.children[targetIdx]?.remove();
    insideTableEl.querySelectorAll('tbody tr').forEach((tr) => tr.children[targetIdx]?.remove());
  };

  const mergeTableCellRight = () => {
    if (!activeCellEl || !activeCellEl.nextElementSibling) return;
    const nextCell = activeCellEl.nextElementSibling;
    const curSpan = parseInt(activeCellEl.getAttribute('colspan') || '1', 10);
    const nextSpan = parseInt(nextCell.getAttribute('colspan') || '1', 10);
    activeCellEl.textContent = `${activeCellEl.textContent?.trim() || ''} ${
      nextCell.textContent?.trim() || ''
    }`.trim();
    activeCellEl.setAttribute('colspan', String(curSpan + nextSpan));
    nextCell.remove();
  };

  const splitTableCell = () => {
    if (!activeCellEl) return;
    const span = parseInt(activeCellEl.getAttribute('colspan') || '1', 10);
    if (span > 1) {
      activeCellEl.setAttribute('colspan', '1');
      for (let i = 1; i < span; i++) {
        const clone = document.createElement(activeCellEl.tagName);
        clone.style.cssText = activeCellEl.style.cssText;
        clone.textContent = '';
        activeCellEl.after(clone);
      }
      return;
    }
    const newCell = document.createElement(activeCellEl.tagName);
    newCell.style.cssText = activeCellEl.style.cssText;
    newCell.textContent = '';
    activeCellEl.after(newCell);
  };

  const applyParagraphStyleExt = (patch) => {
    const el = getCursorParagraphEl();
    if (!el) return;
    if (patch.fontFamily) {
      el.style.fontFamily = patch.fontFamily;
      setFontFamily(patch.fontFamily);
    }
    if (patch.align) el.style.textAlign = patch.align;
    if (patch.fontSize) {
      el.style.fontSize = `${patch.fontSize}pt`;
      setFontSize(patch.fontSize);
    }
    if (patch.lineSpacing) {
      el.style.lineHeight = String(patch.lineSpacing);
      setLineSpacing(patch.lineSpacing);
    }
  };

  const applyBlockStylePreset = (preset) => {
    const el = getCursorParagraphEl();
    if (!el) return;
    setBlockStyle(preset);
    const newTag =
      preset === 'chapter'
        ? 'H2'
        : preset === 'section'
        ? 'H3'
        : preset === 'subsection'
        ? 'H4'
        : 'P';
    const nextEl = document.createElement(newTag);
    nextEl.innerHTML = el.innerHTML;
    if (preset === 'chapter') {
      nextEl.setAttribute('data-role', 'chapter');
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:16pt;font-weight:700;text-transform:uppercase;text-align:center;margin:0 0 14pt 0;";
    } else if (preset === 'section') {
      nextEl.setAttribute('data-role', 'section');
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:14pt;font-weight:700;text-align:left;margin:10pt 0 6pt 0;";
    } else if (preset === 'subsection') {
      nextEl.setAttribute('data-role', 'subsection');
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:12pt;font-weight:700;text-align:left;margin:8pt 0 5pt 0;";
    } else if (preset === 'nospacing') {
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:11pt;line-height:1.0;text-align:left;margin:0;";
    } else if (preset === 'quote') {
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:11.5pt;font-style:italic;line-height:1.45;text-align:justify;border-left:3px solid #2B579A;padding-left:10pt;color:#475569;margin:6pt 12pt;";
    } else {
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 8pt 0;";
    }
    el.replaceWith(nextEl);
    const sheetEl = nextEl.closest?.('.a4-sheet-body');
    if (sheetEl) {
      const sIdx = getOrderedSheetBodyEls().indexOf(sheetEl);
      if (sIdx !== -1) {
        reflowLiveDom(sIdx, { sheetIdx: sIdx, childIdx: Array.from(sheetEl.children).indexOf(nextEl), charOffset: 0 });
        return;
      }
    }
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
  };

  const handleSetHighlight = (color) => {
    setHighlightColor(color);
    restoreSavedSelection();
    try {
      document.execCommand('styleWithCSS', false, true);
      document.execCommand('hiliteColor', false, color === 'transparent' ? 'inherit' : color);
    } catch {
      document.execCommand('backColor', false, color);
    }
    scheduleStateSync(buildSyncedReport());
  };

  const handleSetTextColor = (color) => {
    setTextColor(color);
    restoreSavedSelection();
    try {
      document.execCommand('styleWithCSS', false, true);
      document.execCommand('foreColor', false, color);
    } catch {
      // ignore
    }
    scheduleStateSync(buildSyncedReport());
  };

  const handleToggleFormatPainter = () => {
    if (formatPainterActive) {
      setFormatPainterActive(false);
      formatPainterStyleRef.current = null;
      return;
    }
    restoreSavedSelection();
    const sel = window.getSelection();
    const el =
      (sel?.anchorNode?.nodeType === 1 ? sel.anchorNode : sel?.anchorNode?.parentElement) ||
      lastActiveParagraphRef.current;
    if (!el) return;
    const cs = window.getComputedStyle(el);
    formatPainterStyleRef.current = {
      fontFamily: cs.fontFamily,
      fontSize: el.style?.fontSize || cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      color: cs.color,
      backgroundColor: cs.backgroundColor,
    };
    setFormatPainterActive(true);
    showTransientNotice('Format Painter active — select or click text to apply style.', 3500);
  };

  const handlePaste = async (e) => {
    e.preventDefault();
    restoreSavedSelection();
    let text = '';
    try {
      if (navigator.clipboard?.readText) {
        text = await navigator.clipboard.readText();
      }
    } catch {
      // permission denied in browser — fall back to execCommand / hint
    }
    if (text) {
      document.execCommand('insertText', false, text);
      const sheetEl = findActiveSheetEl();
      if (sheetEl) {
        const sIdx = getOrderedSheetBodyEls().indexOf(sheetEl);
        if (sIdx !== -1) reflowLiveDom(sIdx, getLiveCursorInfo(sheetEl) ? { sheetIdx: sIdx, ...getLiveCursorInfo(sheetEl) } : null);
      }
      return;
    }
    try {
      const ok = document.execCommand('paste');
      if (!ok) showTransientNotice('Press Ctrl+V to paste (clipboard access blocked by browser).', 3200);
    } catch {
      showTransientNotice('Press Ctrl+V to paste (clipboard access blocked by browser).', 3200);
    }
  };

  const handleSetShading = (color) => {
    const el = getCursorParagraphEl();
    if (!el) return;
    el.style.backgroundColor = color === 'transparent' ? '' : color;
    el.style.padding = color === 'transparent' ? '' : '3pt 5pt';
    scheduleStateSync(buildSyncedReport());
  };

  const handleSetParaBorder = (mode) => {
    const el = getCursorParagraphEl();
    if (!el) return;
    if (mode === 'bottom') {
      el.style.border = '';
      el.style.borderBottom = '1px solid #334155';
      el.style.padding = '0 0 3pt 0';
    } else if (mode === 'box') {
      el.style.border = '1px solid #475569';
      el.style.padding = '6pt 8pt';
    } else {
      el.style.border = '';
      el.style.borderBottom = '';
      el.style.padding = '';
    }
    scheduleStateSync(buildSyncedReport());
  };

  const handleSortSelection = () => {
    restoreSavedSelection();
    const sel = window.getSelection();
    const listEl = (sel?.anchorNode?.nodeType === 1 ? sel.anchorNode : sel?.anchorNode?.parentElement)?.closest?.('ul, ol');
    if (listEl) {
      const items = Array.from(listEl.querySelectorAll('li'));
      items.sort((a, b) => (a.textContent || '').localeCompare(b.textContent || ''));
      items.forEach((li) => listEl.appendChild(li));
      scheduleStateSync(buildSyncedReport());
      showTransientNotice('Sorted list items A → Z.', 2000);
      return;
    }
    if (sel && !sel.isCollapsed && sel.toString().includes('\n')) {
      const sorted = sel
        .toString()
        .split('\n')
        .sort((a, b) => a.localeCompare(b))
        .join('\n');
      document.execCommand('insertText', false, sorted);
      scheduleStateSync(buildSyncedReport());
      showTransientNotice('Sorted selected lines A → Z.', 2000);
      return;
    }
    showTransientNotice('Select a list or multiple lines to sort A → Z.', 2500);
  };

  const handleSelectAll = () => {
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const range = document.createRange();
    range.selectNodeContents(sheetEl);
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(range);
      savedSelRangeRef.current = range.cloneRange();
    }
  };

  const handleInsertBlankPage = () => {
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const orderedEls = getOrderedSheetBodyEls();
    const sheetIdx = orderedEls.indexOf(sheetEl);
    if (sheetIdx === -1) return;
    const blankSheet = document.createElement('div');
    blankSheet.setAttribute('data-explicit-break', 'true');
    const freshP = document.createElement('p');
    freshP.innerHTML = '<br />';
    freshP.style.cssText =
      "font-family:'Times New Roman',Times,serif;font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 8pt 0;";
    blankSheet.appendChild(freshP);
    pendingFocusRef.current = { sheetIdx: sheetIdx + 1, childIdx: 0, atEnd: false };
    const nextList = [
      ...orderedEls.slice(0, sheetIdx + 1),
      blankSheet,
      ...orderedEls.slice(sheetIdx + 1),
    ];
    commitChaptersAndMaybeReflow(buildSyncedReportFromDomList(nextList), true);
  };

  const handleInsertTableSize = (rows, cols) => {
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const sel = window.getSelection();
    const anchorChild =
      sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
        ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
        : null;
    const tblBox = document.createElement('div');
    tblBox.setAttribute('data-role', 'table');
    tblBox.setAttribute('data-table-key', `tbl-${Date.now()}`);
    tblBox.style.cssText = 'margin:8pt 0;';
    const ths = Array.from({ length: cols })
      .map(
        (_, i) =>
          `<th style="border:1px solid #475569;padding:4pt 6pt;background:#f1f5f9;text-align:left;font-weight:700;">Column ${
            i + 1
          }</th>`
      )
      .join('');
    const bodyRows = Array.from({ length: Math.max(1, rows - 1) })
      .map(
        (_, r) =>
          `<tr>${Array.from({ length: cols })
            .map(
              () =>
                `<td style="border:1px solid #475569;padding:4pt 6pt;">Item ${r + 1}</td>`
            )
            .join('')}</tr>`
      )
      .join('');
    tblBox.innerHTML = `<p data-table-caption="true" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;font-weight:700;text-align:center;margin:2pt 0 5pt 0;">Table: Project Summary</p><table style="width:100%;border-collapse:collapse;font-family:'Times New Roman',Times,serif;font-size:9.5pt;line-height:1.15;"><thead><tr>${ths}</tr></thead><tbody>${bodyRows}</tbody></table>`;
    if (anchorChild) anchorChild.after(tblBox);
    else sheetEl.appendChild(tblBox);
    const orderedEls = getOrderedSheetBodyEls();
    const sIdx = orderedEls.indexOf(sheetEl);
    if (sIdx !== -1 && overflowTailToNextSheet(sheetEl, sIdx, orderedEls, -1)) return;
    commitChaptersAndMaybeReflow(buildSyncedReportFromDomList(orderedEls), true);
  };

  const handleInsertTextBox = () => {
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const anchor = getCursorParagraphEl() || sheetEl.lastElementChild;
    const box = document.createElement('p');
    box.style.cssText =
      "font-family:'Times New Roman',Times,serif;font-size:11.5pt;line-height:1.45;text-align:left;border:1.5px solid #2B579A;background-color:#f8fafc;padding:8pt 10pt;margin:8pt 0;";
    box.textContent = 'Key Note / Callout: Type your highlighted summary here.';
    if (anchor && sheetEl.contains(anchor)) anchor.after(box);
    else sheetEl.appendChild(box);
    const orderedEls = getOrderedSheetBodyEls();
    const sIdx = orderedEls.indexOf(sheetEl);
    if (sIdx !== -1) reflowLiveDom(sIdx, { sheetIdx: sIdx, childIdx: Array.from(sheetEl.children).indexOf(box), charOffset: 0 });
  };

  const handleInsertDateTime = () => {
    restoreSavedSelection();
    const formatted = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    document.execCommand('insertText', false, formatted);
    scheduleStateSync(buildSyncedReport());
  };

  const handleInsertSymbol = (sym) => {
    restoreSavedSelection();
    document.execCommand('insertText', false, sym);
    scheduleStateSync(buildSyncedReport());
  };

  const handleSetDocTheme = (id, accent) => {
    setDocThemeId(id);
    getOrderedSheetBodyEls().forEach((el) => {
      el.querySelectorAll('h2[data-role="chapter"], h3[data-role="section"], h4[data-role="subsection"]').forEach((h) => {
        h.style.color = accent;
      });
    });
    scheduleStateSync(buildSyncedReport());
    showTransientNotice(`Applied ${id} heading theme.`, 2000);
  };

  const handleUpdateToc = () => {
    cancelPendingSync();
    tocDirtyRef.current = false;
    const synced = buildSyncedReport();
    delete synced.customTocRows;
    delete synced.tocTitle;
    setTocRevision((n) => n + 1);
    commitChaptersAndMaybeReflow(synced, true);
    showTransientNotice('Table of Contents auto-updated from chapters.', 2400);
  };

  const handleUpdateLof = () => {
    cancelPendingSync();
    lofDirtyRef.current = false;
    const synced = buildSyncedReport();
    delete synced.customLofRows;
    delete synced.lofTitle;
    setLofRevision((n) => n + 1);
    commitChaptersAndMaybeReflow(synced, true);
    showTransientNotice('List of Figures auto-updated from report.', 2400);
  };

  const handleAddTocRow = (level = 1) => {
    tocDirtyRef.current = true;
    const synced = buildSyncedReport();
    const curRows = Array.isArray(synced.customTocRows)
      ? [...synced.customTocRows]
      : sheets
          .filter((s) => s.kind === 'toc' || s.kind === 'toc-cont')
          .flatMap((s) => s.tocRows || [])
          .map((r) => ({ ...r }));
    curRows.push({ text: level === 0 ? 'NEW CHAPTER' : 'New Section', page: 1, level });
    setTocRevision((n) => n + 1);
    commitChaptersAndMaybeReflow({ ...synced, customTocRows: curRows }, false);
  };

  const handleDeleteTocRow = (globalIdx) => {
    tocDirtyRef.current = true;
    const synced = buildSyncedReport();
    const curRows = Array.isArray(synced.customTocRows)
      ? [...synced.customTocRows]
      : sheets
          .filter((s) => s.kind === 'toc' || s.kind === 'toc-cont')
          .flatMap((s) => s.tocRows || [])
          .map((r) => ({ ...r }));
    if (curRows.length <= 1) return;
    curRows.splice(globalIdx, 1);
    setTocRevision((n) => n + 1);
    commitChaptersAndMaybeReflow({ ...synced, customTocRows: curRows }, false);
  };

  const handleAddLofRow = () => {
    lofDirtyRef.current = true;
    const synced = buildSyncedReport();
    const curRows = Array.isArray(synced.customLofRows)
      ? synced.customLofRows.map((r) => [...r])
      : (sheets.find((s) => s.kind === 'lof')?.lofRows || []).map((r) => [...r]);
    curRows.push([String(curRows.length + 1), 'New Figure / Table Title', '1']);
    setLofRevision((n) => n + 1);
    commitChaptersAndMaybeReflow({ ...synced, customLofRows: curRows }, false);
  };

  const handleDeleteLofRow = (rowIdx) => {
    lofDirtyRef.current = true;
    const synced = buildSyncedReport();
    const curRows = Array.isArray(synced.customLofRows)
      ? synced.customLofRows.map((r) => [...r])
      : (sheets.find((s) => s.kind === 'lof')?.lofRows || []).map((r) => [...r]);
    if (curRows.length <= 1) return;
    curRows.splice(rowIdx, 1);
    setLofRevision((n) => n + 1);
    commitChaptersAndMaybeReflow({ ...synced, customLofRows: curRows }, false);
  };

  const handleInsertCitation = () => {
    restoreSavedSelection();
    let maxRef = 0;
    getOrderedSheetBodyEls().forEach((el) => {
      const matches = (el.textContent || '').match(/\[(\d+)\]/g) || [];
      matches.forEach((m) => {
        const n = parseInt(m.replace(/\D/g, ''), 10);
        if (n > maxRef) maxRef = n;
      });
    });
    document.execCommand('insertText', false, ` [${maxRef + 1}]`);
    scheduleStateSync(buildSyncedReport());
  };

  const handleInsertCaption = () => {
    if (selectedFigureEl) {
      let cap = selectedFigureEl.querySelector('.a4-caption, [data-table-caption="true"]');
      if (!cap) {
        cap = document.createElement('p');
        cap.className = 'a4-caption';
        cap.setAttribute('contenteditable', 'true');
        cap.textContent = 'Fig: Caption text';
        selectedFigureEl.appendChild(cap);
      }
      cap.focus?.();
      return;
    }
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const anchor = getCursorParagraphEl() || sheetEl.lastElementChild;
    const cap = document.createElement('p');
    cap.className = 'a4-caption';
    cap.textContent = 'Fig: Enter figure caption here';
    if (anchor && sheetEl.contains(anchor)) anchor.after(cap);
    else sheetEl.appendChild(cap);
    scheduleStateSync(buildSyncedReport());
  };

  const handleFindNext = () => {
    if (!findQuery) return;
    const found = window.find(findQuery, false, false, true);
    if (!found) {
      showTransientNotice(`No occurrences of "${findQuery}" found.`, 2500);
    }
  };

  const handleInsertComment = () => {
    const note = window.prompt('Enter reviewer note / comment:');
    if (!note || !note.trim()) return;
    restoreSavedSelection();
    const html = ` <span style="background-color:#fef08a;padding:0 3px;border-radius:2px;font-size:9.5pt;">[Note: ${escapeHtml(
      note.trim()
    )}]</span>`;
    document.execCommand('insertHTML', false, html);
    scheduleStateSync(buildSyncedReport());
  };

  const cycleTextCase = () => {
    const sel = window.getSelection();
    const pEl = getCursorParagraphEl();
    if (!pEl) return;
    const raw =
      sel && !sel.isCollapsed && pEl.contains(sel.anchorNode)
        ? sel.toString()
        : pEl.textContent || '';
    if (!raw.trim()) return;
    const isUpper = raw === raw.toUpperCase();
    const isLower = raw === raw.toLowerCase();
    const converted = isUpper
      ? raw.toLowerCase()
      : isLower
      ? raw.replace(/\b\w/g, (c) => c.toUpperCase())
      : raw.toUpperCase();
    if (sel && !sel.isCollapsed && pEl.contains(sel.anchorNode)) {
      document.execCommand('insertText', false, converted);
    } else {
      pEl.textContent = converted;
    }
  };

  const resizeSelectedFigure = (delta) => {
    if (!selectedFigureEl) return;
    const next = Math.min(
      MAX_DIAGRAM_SCALE,
      Math.max(MIN_DIAGRAM_SCALE, Number((selectedFigureScale + delta).toFixed(2)))
    );
    const wrap = selectedFigureEl.getAttribute('data-wrap') || 'inline';
    const crop = selectedFigureEl.getAttribute('data-crop') || 'auto';
    if (isResizableFigureRole(selectedFigureEl.getAttribute('data-role'))) {
      applyDiagramDomLayout(selectedFigureEl, next, wrap, crop);
    }
    setSelectedFigureScale(next);

    // Trigger live overflow check if enlarged past sheet margin, otherwise commit immediately
    const parentSheet = selectedFigureEl.closest?.('.a4-sheet-body');
    if (parentSheet) {
      const orderedEls = getOrderedSheetBodyEls();
      const sIdx = orderedEls.indexOf(parentSheet);
      if (sIdx !== -1 && parentSheet.scrollHeight > parentSheet.clientHeight + 4) {
        overflowTailToNextSheet(parentSheet, sIdx, orderedEls, -1);
        return;
      }
    }
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
  };

  const fitSelectedDiagramToPage = () => {
    if (!selectedFigureEl || selectedBlockKind !== 'diagram') return;
    const sheetEl = selectedFigureEl.closest?.('.a4-sheet-body');
    if (!sheetEl) return;

    const orderedEls = getOrderedSheetBodyEls();
    const sheetIdx = orderedEls.indexOf(sheetEl);
    if (sheetIdx === -1) return;

    const z = zoom || 1;
    const natW = parseFloat(selectedFigureEl.getAttribute('data-nat-w') || '') || 560;
    const natH = parseFloat(selectedFigureEl.getAttribute('data-nat-h') || '') || 300;
    const wrap = selectedFigureEl.getAttribute('data-wrap') || 'inline';
    const crop = selectedFigureEl.getAttribute('data-crop') || 'auto';
    const capEl = selectedFigureEl.querySelector('.a4-caption');
    const capHPt = (capEl ? capEl.getBoundingClientRect().height / z : 28) / PT_TO_PX;
    const MIN_READABLE_HEIGHT_PT = 82.5; // ~110 px @ 96 DPI

    const sheetRect = sheetEl.getBoundingClientRect();
    const figRect = selectedFigureEl.getBoundingClientRect();

    let targetPrevSheet = false;
    let availableHeightPt = (sheetRect.bottom - figRect.top) / z / PT_TO_PX;

    // If this diagram starts at the top of its page, check whether there is a gap at the bottom of the previous page
    if (!selectedFigureEl.previousElementSibling && sheetIdx > 0) {
      const prevSheetEl = orderedEls[sheetIdx - 1];
      const prevLast = prevSheetEl?.lastElementChild;
      if (prevSheetEl && prevLast) {
        const prevSheetRect = prevSheetEl.getBoundingClientRect();
        const prevLastRect = prevLast.getBoundingClientRect();
        const prevGapPx = (prevSheetRect.bottom - prevLastRect.bottom) / z - 12;
        if (prevGapPx > 90) {
          targetPrevSheet = true;
          availableHeightPt = prevGapPx / PT_TO_PX;
        }
      }
    }

    const fit = computeScaleForRemainingHeight(
      { width: natW, height: natH, wrap, crop },
      availableHeightPt,
      capHPt + 12
    );

    if (!fit.fits || fit.scale < MIN_DIAGRAM_SCALE || fit.heightPt < MIN_READABLE_HEIGHT_PT) {
      setFitNotice({
        tone: 'warn',
        text: targetPrevSheet
          ? 'Diagram would be too small to read in the remaining space on the previous page — left unchanged.'
          : 'Diagram would be too small to read in the remaining space on this page — left unchanged. Try moving it to the next page.',
      });
      setTimeout(() => setFitNotice(null), 5000);
      return;
    }

    applyDiagramDomLayout(selectedFigureEl, fit.scale, wrap, crop);
    setSelectedFigureScale(fit.scale);

    if (targetPrevSheet) {
      sheetEl.setAttribute('data-explicit-break', 'false');
      selectedFigureEl.setAttribute('data-pull', 'true');
      const synced = buildSyncedReportFromDomList(orderedEls);
      setFitNotice({
        tone: 'ok',
        text: `Fitted diagram to previous page's remaining space (${Math.round(fit.scale * 100)}%).`,
      });
      setTimeout(() => setFitNotice(null), 4000);
      commitChaptersAndMaybeReflow(synced, true);
      return;
    }

    const synced = buildSyncedReport();
    setFitNotice({
      tone: 'ok',
      text: `Fitted diagram to remaining space (${Math.round(fit.scale * 100)}%).`,
    });
    setTimeout(() => setFitNotice(null), 4000);
    commitChaptersAndMaybeReflow(synced, false);
  };

  const startCornerResize = (e, corner) => {
    if (!selectedFigureEl || !isResizableFigureRole(selectedBlockKind)) return;
    e.preventDefault();
    e.stopPropagation();

    const figEl = selectedFigureEl;
    const measureEl = figEl.querySelector('.word-media-frame') || figEl;
    const deskEl = deskRef.current;
    const figRect = measureEl.getBoundingClientRect();
    const startScale = clampDiagramScale(parseFloat(figEl.getAttribute('data-scale') || '1') || 1);
    const wrap = figEl.getAttribute('data-wrap') || 'inline';
    const crop = figEl.getAttribute('data-crop') || 'auto';
    const wasDraggable = figEl.getAttribute('draggable');
    figEl.setAttribute('draggable', 'false');

    resizeDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startScale,
      startWidthUnscaled: Math.max(40, figRect.width / (zoom || 1)),
      startHeightUnscaled: Math.max(40, figRect.height / (zoom || 1)),
      corner,
      wrap,
      crop,
    };

    const onPointerMove = (moveEvent) => {
      const drag = resizeDragRef.current;
      if (!drag || !figEl.isConnected) return;
      const dx = (moveEvent.clientX - drag.startX) / (zoom || 1);
      const dy = (moveEvent.clientY - drag.startY) / (zoom || 1);
      const signedDx = corner.includes('w') ? -dx : dx;
      const signedDy = corner.includes('n') ? -dy : dy;
      const ratioX = (drag.startWidthUnscaled + signedDx) / drag.startWidthUnscaled;
      const ratioY = (drag.startHeightUnscaled + signedDy) / drag.startHeightUnscaled;
      const dominantRatio = Math.abs(ratioX - 1) >= Math.abs(ratioY - 1) ? ratioX : ratioY;
      const nextScale = clampDiagramScale(drag.startScale * dominantRatio);

      applyDiagramDomLayout(figEl, nextScale, drag.wrap, drag.crop);
      setSelectedFigureScale(nextScale);

      if (deskEl) {
        const dRect = deskEl.getBoundingClientRect();
        const mRect = (figEl.querySelector('.word-media-frame') || figEl).getBoundingClientRect();
        setResizeOverlayRect({
          left: mRect.left - dRect.left + deskEl.scrollLeft,
          top: mRect.top - dRect.top + deskEl.scrollTop,
          width: mRect.width,
          height: mRect.height,
        });
      }
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      if (wasDraggable !== null) figEl.setAttribute('draggable', wasDraggable);
      else figEl.removeAttribute('draggable');
      resizeDragRef.current = null;

      if (!figEl.isConnected) return;
      const parentSheet = figEl.closest?.('.a4-sheet-body');
      if (parentSheet) {
        const orderedEls = getOrderedSheetBodyEls();
        const sIdx = orderedEls.indexOf(parentSheet);
        if (sIdx !== -1 && parentSheet.scrollHeight > parentSheet.clientHeight + 4) {
          overflowTailToNextSheet(parentSheet, sIdx, orderedEls, -1);
          return;
        }
      }
      const synced = buildSyncedReport();
      commitChaptersAndMaybeReflow(synced, false);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const moveSelectedBlock = (dir) => {
    if (!selectedFigureEl) return;
    const sheetEl = selectedFigureEl.closest?.('.a4-sheet-body');
    if (!sheetEl) return;
    const orderedEls = getOrderedSheetBodyEls();
    const sheetIdx = orderedEls.indexOf(sheetEl);
    if (sheetIdx === -1) return;

    const matchKey =
      selectedFigureEl.getAttribute('data-diagram-key') ||
      selectedFigureEl.getAttribute('data-screenshot-key') ||
      selectedFigureEl.getAttribute('data-table-key') ||
      selectedFigureEl.getAttribute('data-code-key') ||
      '';
    const matchText = selectedFigureEl.querySelector('.a4-caption, [data-table-caption="true"], [data-code-title="true"]')?.textContent?.trim().slice(0, 32) || '';

    const children = Array.from(sheetEl.children);
    const idx = children.indexOf(selectedFigureEl);
    if (idx === -1) return;

    if (dir < 0) {
      // Move Up / Prev A4 Sheet
      if (idx > 0) {
        const prevSib = children[idx - 1];
        sheetEl.insertBefore(selectedFigureEl, prevSib);
        const synced = buildSyncedReportFromDomList(orderedEls);
        commitChaptersAndMaybeReflow(synced, true);
        return;
      }
      if (sheetIdx === 0) return;
      const prevEl = orderedEls[sheetIdx - 1];
      if (prevEl && prevEl.children.length > 1) {
        const prevLast = prevEl.lastElementChild;
        if (
          prevLast &&
          !prevLast.getAttribute('data-role') &&
          (prevLast.tagName === 'P' || prevLast.tagName === 'DIV') &&
          !prevLast.textContent?.trim()
        ) {
          prevLast.remove();
        }
      }
      sheetEl.setAttribute('data-explicit-break', 'false');
      selectedFigureEl.setAttribute('data-pull', 'true');
      if (matchText) {
        pendingFocusRef.current = { matchText, sheetIdx: sheetIdx - 1, childIdx: 0 };
      }
      const synced = buildSyncedReportFromDomList(orderedEls);
      setSelectedFigureEl(null);
      setSelectedBlockKind('');
      commitChaptersAndMaybeReflow(synced, true);
      return;
    }

    // Move Down / Next A4 Sheet
    if (idx > 0) {
      const virtualNextSheet = document.createElement('div');
      virtualNextSheet.setAttribute('data-explicit-break', 'true');
      for (let i = idx; i < children.length; i++) {
        virtualNextSheet.appendChild(children[i]);
      }
      pendingFocusRef.current = {
        matchText,
        sheetIdx: sheetIdx + 1,
        childIdx: 0,
      };
      const nextList = [
        ...orderedEls.slice(0, sheetIdx + 1),
        virtualNextSheet,
        ...orderedEls.slice(sheetIdx + 1),
      ];
      const synced = buildSyncedReportFromDomList(nextList);
      setSelectedFigureEl(null);
      setSelectedBlockKind('');
      commitChaptersAndMaybeReflow(synced, true);
    } else if (children.length > 1) {
      // Swap after next block or push onto next page
      const nextSib = children[1];
      nextSib.after(selectedFigureEl);
      const synced = buildSyncedReportFromDomList(orderedEls);
      commitChaptersAndMaybeReflow(synced, true);
    } else if (sheetIdx < orderedEls.length - 1) {
      const nextEl = orderedEls[sheetIdx + 1];
      nextEl.insertBefore(selectedFigureEl, nextEl.firstChild);
      nextEl.setAttribute('data-explicit-break', 'true');
      const synced = buildSyncedReportFromDomList(orderedEls);
      setSelectedFigureEl(null);
      setSelectedBlockKind('');
      commitChaptersAndMaybeReflow(synced, true);
    }
    void matchKey;
  };

  const deleteSelectedBlock = () => {
    if (!selectedFigureEl) return;
    selectedFigureEl.remove();
    setSelectedFigureEl(null);
    setSelectedBlockKind('');
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, true);
  };

  const handleInsertImageFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const insertWithSize = (natW, natH) => {
        const sheetEl = findActiveSheetEl();
        if (!sheetEl) return;
        const sel = window.getSelection();
        const anchorChild =
          sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
            ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
            : null;
        const box = computeDiagramBox({ scale: 0.9, width: natW, height: natH, wrap: 'inline', crop: 'auto' });
        const fig = document.createElement('div');
        fig.setAttribute('data-role', 'screenshot');
        fig.setAttribute('data-screenshot-key', `inserted-${Date.now()}`);
        fig.setAttribute('data-nat-w', String(natW));
        fig.setAttribute('data-nat-h', String(natH));
        fig.setAttribute('data-scale', String(box.scale));
        fig.setAttribute('data-wrap', 'inline');
        fig.setAttribute('data-crop', 'auto');
        fig.setAttribute('draggable', 'true');
        fig.setAttribute('contenteditable', 'false');
        fig.className = 'word-figure-box';
        fig.style.cssText = `margin:8pt auto;text-align:center;width:100%;max-width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid;cursor:grab;`;
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        fig.innerHTML = `<div class="word-media-frame" style="width:${box.widthPx}px;height:${box.heightPx}px;max-width:100%;flex-shrink:0;overflow:hidden;margin:0 auto;line-height:0;"><img src="${dataUrl}" alt="${escapeHtml(
          cleanName
        )}" style="width:100%;height:100%;max-width:100%;object-fit:contain;display:block;border:1px solid #cbd5e1;border-radius:4px;box-sizing:border-box;" /></div><p class="a4-caption" contenteditable="${
          isEditMode ? 'true' : 'false'
        }" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;line-height:1.3;text-align:center;margin:6pt auto 0 auto;max-width:100%;flex-shrink:0;">Fig: ${escapeHtml(
          cleanName
        )}</p>`;
        if (anchorChild) anchorChild.after(fig);
        else sheetEl.appendChild(fig);

        const orderedEls = getOrderedSheetBodyEls();
        const sIdx = orderedEls.indexOf(sheetEl);
        if (sIdx !== -1 && overflowTailToNextSheet(sheetEl, sIdx, orderedEls, -1)) return;
        const synced = buildSyncedReportFromDomList(orderedEls);
        commitChaptersAndMaybeReflow(synced, true);
      };
      const probe = new Image();
      probe.onload = () => insertWithSize(probe.naturalWidth || 640, probe.naturalHeight || 360);
      probe.onerror = () => insertWithSize(640, 360);
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleInsertTableAtCursor = () => {
    const sheetEl = findActiveSheetEl();
    if (!sheetEl) return;
    const sel = window.getSelection();
    const anchorChild =
      sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
        ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
        : null;
    const tblBox = document.createElement('div');
    tblBox.setAttribute('data-role', 'table');
    tblBox.setAttribute('data-table-key', `tbl-${Date.now()}`);
    tblBox.style.cssText = 'margin:8pt 0;';
    tblBox.innerHTML = `<p data-table-caption="true" style="font-family:'Times New Roman',Times,serif;font-size:10.5pt;font-weight:700;text-align:center;margin:2pt 0 5pt 0;">Table: Project Summary</p><table style="width:100%;border-collapse:collapse;font-family:'Times New Roman',Times,serif;font-size:9.5pt;line-height:1.15;"><thead><tr><th style="border:1px solid #475569;padding:4pt 6pt;background:#f1f5f9;text-align:left;font-weight:700;">Column 1</th><th style="border:1px solid #475569;padding:4pt 6pt;background:#f1f5f9;text-align:left;font-weight:700;">Column 2</th><th style="border:1px solid #475569;padding:4pt 6pt;background:#f1f5f9;text-align:left;font-weight:700;">Column 3</th></tr></thead><tbody><tr><td style="border:1px solid #475569;padding:4pt 6pt;">Item 1</td><td style="border:1px solid #475569;padding:4pt 6pt;">Detail</td><td style="border:1px solid #475569;padding:4pt 6pt;">Value</td></tr><tr><td style="border:1px solid #475569;padding:4pt 6pt;">Item 2</td><td style="border:1px solid #475569;padding:4pt 6pt;">Detail</td><td style="border:1px solid #475569;padding:4pt 6pt;">Value</td></tr></tbody></table>`;
    if (anchorChild) anchorChild.after(tblBox);
    else sheetEl.appendChild(tblBox);

    const orderedEls = getOrderedSheetBodyEls();
    const sIdx = orderedEls.indexOf(sheetEl);
    if (sIdx !== -1 && overflowTailToNextSheet(sheetEl, sIdx, orderedEls, -1)) return;
    const synced = buildSyncedReportFromDomList(orderedEls);
    commitChaptersAndMaybeReflow(synced, true);
  };

  const addTableRow = () => {
    if (!insideTableEl) return;
    const tbody = insideTableEl.querySelector('tbody');
    const colCount = insideTableEl.querySelectorAll('thead th').length || 3;
    if (!tbody) return;
    const tr = document.createElement('tr');
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement('td');
      td.style.cssText = 'border:1px solid #475569;padding:4pt 6pt;vertical-align:top;';
      td.textContent = 'New';
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  };

  const addTableColumn = () => {
    if (!insideTableEl) return;
    const headTr = insideTableEl.querySelector('thead tr');
    if (headTr) {
      const th = document.createElement('th');
      th.style.cssText =
        'border:1px solid #475569;padding:4pt 6pt;background:#f1f5f9;text-align:left;font-weight:700;';
      th.textContent = 'Column';
      headTr.appendChild(th);
    }
    insideTableEl.querySelectorAll('tbody tr').forEach((tr) => {
      const td = document.createElement('td');
      td.style.cssText = 'border:1px solid #475569;padding:4pt 6pt;vertical-align:top;';
      td.textContent = 'Value';
      tr.appendChild(td);
    });
  };

  const handleRemoveExtraSpaces = () => {
    const orderedEls = getOrderedSheetBodyEls();
    if (!orderedEls.length) return;

    // Capture exact pre-cleanup state (including any unsaved inline typing) for one-click Undo
    const snapshot = JSON.parse(JSON.stringify(buildSyncedReport()));

    let removedBlankLines = 0;
    let collapsedSpaces = 0;

    const isNormalParagraph = (node) => {
      if (!node || node.nodeType !== 1 || node.tagName !== 'P') return false;
      if (node.getAttribute('data-role')) return false;
      if (node.hasAttribute('data-table-caption') || node.hasAttribute('data-code-title')) return false;
      if (node.classList?.contains('a4-caption')) return false;
      if (node.closest?.('[data-role="code"], [data-role="table"], [data-role="diagram"], [data-role="screenshot"]')) {
        return false;
      }
      return true;
    };

    const isBlankParagraph = (pEl) => {
      if (pEl.querySelector?.('img, svg, table, pre, a')) return false;
      const cleaned = (pEl.textContent || '').replace(/[\u200B\u00A0\s]+/g, '');
      return cleaned === '';
    };

    for (const sheetEl of orderedEls) {
      const isExplicitBreakSheet = sheetEl.getAttribute('data-explicit-break') === 'true';
      const children = Array.from(sheetEl.children);
      let prevWasBlank = false;

      for (let i = 0; i < children.length; i++) {
        const node = children[i];
        if (!isNormalParagraph(node)) {
          prevWasBlank = false;
          continue;
        }

        if (isBlankParagraph(node)) {
          const isSoleChild = sheetEl.children.length <= 1;
          const isIntentionalBreakTop = isExplicitBreakSheet && i === 0;
          const hasNextPagePullFlag = node.getAttribute('data-pull') === 'true';
          if (prevWasBlank && !isSoleChild && !isIntentionalBreakTop && !hasNextPagePullFlag) {
            node.remove();
            removedBlankLines += 1;
          } else {
            prevWasBlank = true;
          }
          continue;
        }

        prevWasBlank = false;

        // Collapse repeated <br> tags inside a normal paragraph (2+ consecutive <br> -> 1)
        const brs = Array.from(node.querySelectorAll('br'));
        let runBr = 0;
        for (const br of brs) {
          const prev = br.previousSibling;
          const isAdjacentBr =
            prev &&
            (prev.tagName === 'BR' ||
              (prev.nodeType === 3 &&
                !(prev.textContent || '').replace(/[\u200B\u00A0\s]+/g, '') &&
                prev.previousSibling?.tagName === 'BR'));
          if (isAdjacentBr) {
            runBr += 1;
            if (runBr >= 1) {
              br.remove();
              removedBlankLines += 1;
            }
          } else {
            runBr = 0;
          }
        }

        // Collapse repeated spaces/tabs/nbsp inside text nodes of this normal paragraph
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
        const textNodes = [];
        let tNode = walker.nextNode();
        while (tNode) {
          if (!tNode.parentElement?.closest?.('code, pre, table, svg')) {
            textNodes.push(tNode);
          }
          tNode = walker.nextNode();
        }
        textNodes.forEach((tn, idx) => {
          const orig = tn.nodeValue || '';
          let next = orig.replace(/[ \t\u00A0]{2,}/g, (match) => {
            collapsedSpaces += match.length - 1;
            return ' ';
          });
          if (idx === 0) {
            const trimmedStart = next.replace(/^[ \t\u00A0]+/, '');
            if (trimmedStart.length < next.length) {
              collapsedSpaces += next.length - trimmedStart.length;
              next = trimmedStart;
            }
          }
          if (idx === textNodes.length - 1) {
            const trimmedEnd = next.replace(/[ \t\u00A0]+$/, '');
            if (trimmedEnd.length < next.length) {
              collapsedSpaces += next.length - trimmedEnd.length;
              next = trimmedEnd;
            }
          }
          if (next !== orig) tn.nodeValue = next;
        });
      }
    }

    if (removedBlankLines === 0 && collapsedSpaces === 0) {
      setCleanupNotice('No extra spaces or repeated blank lines found.');
      setTimeout(() => setCleanupNotice(''), 3000);
      return;
    }

    cleanupSnapshotRef.current = snapshot;
    setCanUndoCleanup(true);
    setCleanupNotice(
      `Cleaned ${removedBlankLines} blank line(s), ${collapsedSpaces} extra space(s).`
    );

    const synced = buildSyncedReportFromDomList(orderedEls);
    commitChaptersAndMaybeReflow(synced, true);
  };

  const handleUndoRemoveSpaces = () => {
    if (!cleanupSnapshotRef.current) return;
    const prev = cleanupSnapshotRef.current;
    cleanupSnapshotRef.current = null;
    setCanUndoCleanup(false);
    setCleanupNotice('Restored previous spacing.');
    setTimeout(() => setCleanupNotice(''), 2500);
    commitChaptersAndMaybeReflow(prev, true);
  };

  const handleReplaceAll = () => {
    const q = findQuery;
    if (!q) return;
    let count = 0;
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    getOrderedSheetBodyEls().forEach((el) => {
      el.querySelectorAll('p, h2, h3, h4, td, th').forEach((node) => {
        if (node.closest?.('[data-role="diagram"], [data-role="screenshot"]') && !node.classList.contains('a4-caption')) {
          return;
        }
        const orig = node.textContent || '';
        const matches = orig.match(regex);
        if (matches?.length) {
          count += matches.length;
          node.textContent = orig.replace(regex, replaceQuery);
        }
      });
    });
    if (count > 0) {
      const synced = buildSyncedReport();
      commitChaptersAndMaybeReflow(synced, true);
    }
    setReplaceNotice(count > 0 ? `Replaced ${count} match(es)` : 'No matches found');
    setTimeout(() => setReplaceNotice(''), 2500);
  };

  const scrollToSheetPage = (pageNum) => {
    const card = document.getElementById(`a4-page-${pageNum}`);
    card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToChapter = (chNum) => {
    for (const s of chapterSheets) {
      const el = sheetBodyRefs.current[s.id];
      const h2 = el?.querySelector('h2[data-role="chapter"]');
      if (h2 && h2.textContent?.trim().startsWith(`${chNum}.`)) {
        sheetCardRefs.current[s.id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
  };

  const renderSideHeader = (d) => (
    <div className="flex items-center gap-4 mb-4">
      <CjitsCrestSvg className="w-16 h-16 shrink-0" />
      <div className="flex-1 text-center">
        <p
          data-fp-field="collegeName"
          contentEditable={isEditMode}
          suppressContentEditableWarning
          className="font-bold text-[11pt] leading-snug"
        >
          {d.collegeName}
        </p>
        <p
          data-fp-field="collegeAddress"
          contentEditable={isEditMode}
          suppressContentEditableWarning
          className="text-[10pt]"
        >
          {d.collegeAddress}
        </p>
        <p
          data-fp-field="department"
          contentEditable={isEditMode}
          suppressContentEditableWarning
          className="text-[10pt]"
        >
          {d.department}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-3 animate-view-in">
      {/* Hidden picture file picker for Insert -> Picture */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInsertImageFile}
      />

      {/* Classic Microsoft Word Blue Title Bar + Full Grouped White Ribbon */}
      <WordRibbon
        title={report.title}
        pageCount={sheets.length}
        wordCount={wordCount}
        isEditMode={isEditMode}
        ribbonTab={ribbonTab}
        setRibbonTab={setRibbonTab}
        savedNotice={savedNotice}
        exportingKind={exportingKind}
        fontFamily={fontFamily}
        fontSize={fontSize}
        lineSpacing={lineSpacing}
        blockStyle={blockStyle}
        textColor={textColor}
        highlightColor={highlightColor}
        activeFormats={activeFormats}
        formatPainterActive={formatPainterActive}
        dragMode={dragMode}
        orientation={orientation}
        marginsPreset={marginsPreset}
        columnsCount={columnsCount}
        pageBorderStyle={pageBorderStyle}
        pageBorderColor={pageBorderColor}
        pageColor={pageColor}
        watermarkText={watermarkText}
        runningHeader={runningHeader}
        runningFooter={runningFooter}
        pageNumPosition={pageNumPosition}
        showFormattingMarks={showFormattingMarks}
        showRuler={showRuler}
        showNavPane={showNavPane}
        spellCheckOn={spellCheckOn}
        docThemeId={docThemeId}
        zoom={zoom}
        canUndoCleanup={canUndoCleanup}
        findQuery={findQuery}
        replaceQuery={replaceQuery}
        replaceNotice={replaceNotice}
        insideTableEl={insideTableEl}
        selectedFigureEl={selectedFigureEl}
        selectedBlockKind={selectedBlockKind}
        selectedFigureScale={selectedFigureScale}
        selectedFigureWrap={selectedFigureWrap}
        selectedFigureCrop={selectedFigureCrop}
        onToggleEditMode={handleToggleEditMode}
        onSave={handleSave}
        onPrint={handlePrint}
        onOpenPdfModal={handleOpenPdfModal}
        onExportDocx={handleDocx}
        onExportPdf={handlePdf}
        onExecFormat={execFormat}
        onPaste={handlePaste}
        onStylePatch={applyParagraphStyleAtCursor}
        onBlockStyle={applyBlockStylePreset}
        onCycleCase={cycleTextCase}
        onToggleFormatPainter={handleToggleFormatPainter}
        onSetHighlight={handleSetHighlight}
        onSetTextColor={handleSetTextColor}
        onSetShading={handleSetShading}
        onSetParaBorder={handleSetParaBorder}
        onSortSelection={handleSortSelection}
        onToggleFormattingMarks={() => setShowFormattingMarks((v) => !v)}
        onToggleDragMode={() => setDragMode((v) => !v)}
        onRemoveExtraSpaces={handleRemoveExtraSpaces}
        onUndoRemoveSpaces={handleUndoRemoveSpaces}
        onSelectAll={handleSelectAll}
        onInsertPageBreak={insertPageBreakAtCursor}
        onInsertBlankPage={handleInsertBlankPage}
        onInsertSectionBreak={insertSectionBreakAtCursor}
        onInsertImage={() => imageInputRef.current?.click()}
        onInsertTableSize={handleInsertTableSize}
        onInsertTextBox={handleInsertTextBox}
        onInsertDateTime={handleInsertDateTime}
        onInsertSymbol={handleInsertSymbol}
        onOpenHyperlink={openHyperlinkPopover}
        onSetOrientation={setOrientation}
        onSetMarginsPreset={setMarginsPreset}
        onSetColumnsCount={setColumnsCount}
        onSetPageBorderStyle={setPageBorderStyle}
        onSetPageBorderColor={setPageBorderColor}
        onSetPageColor={setPageColor}
        onSetWatermarkText={setWatermarkText}
        onSetRunningHeader={setRunningHeader}
        onSetRunningFooter={setRunningFooter}
        onSetPageNumPosition={setPageNumPosition}
        onSetDocTheme={handleSetDocTheme}
        onUpdateToc={handleUpdateToc}
        onUpdateLof={handleUpdateLof}
        onInsertCitation={handleInsertCitation}
        onInsertCaption={handleInsertCaption}
        onToggleSpellCheck={() => setSpellCheckOn((v) => !v)}
        onOpenStats={() => setStatsOpen(true)}
        onSetFindQuery={setFindQuery}
        onSetReplaceQuery={setReplaceQuery}
        onFindNext={handleFindNext}
        onReplaceAll={handleReplaceAll}
        onInsertComment={handleInsertComment}
        onToggleNavPane={() => setShowNavPane((v) => !v)}
        onToggleRuler={() => setShowRuler((v) => !v)}
        onSetZoom={setZoom}
        onAddTableRow={addTableRow}
        onDeleteTableRow={deleteTableRow}
        onAddTableColumn={addTableColumn}
        onDeleteTableColumn={deleteTableColumn}
        onMergeTableCellRight={mergeTableCellRight}
        onSplitTableCell={splitTableCell}
        onDeleteSelectedBlock={deleteSelectedBlock}
        onMoveSelectedBlock={moveSelectedBlock}
        onSetFigureWrap={setFigureWrap}
        onSetFigureCrop={setFigureCrop}
        onResizeSelectedFigure={resizeSelectedFigure}
        onFitDiagramToPage={fitSelectedDiagramToPage}
        onRestoreSelection={restoreSavedSelection}
      />

      {/* Compact contextual bar — only shown when a notice or link dialog is active */}
      {(cleanupNotice || fitNotice || linkModalOpen) && (
        <div className="bg-white border border-[#C6CFD9] rounded-[3px] px-3 py-1.5 text-xs space-y-1.5 shadow-xs">
          {cleanupNotice && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-emerald-700">{cleanupNotice}</span>
              <div className="flex items-center gap-2">
                {canUndoCleanup && (
                  <button
                    type="button"
                    onClick={handleUndoRemoveSpaces}
                    className="px-2 py-0.5 rounded-[2px] border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 cursor-pointer"
                  >
                    Undo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCleanupNotice('')}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Dismiss message"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {fitNotice && (
            <div
              className={`flex items-center justify-between gap-2 ${
                fitNotice.tone === 'warn' ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              <span className="font-medium">{fitNotice.text}</span>
              <button
                type="button"
                onClick={() => setFitNotice(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {linkModalOpen && (
            <div className="flex flex-wrap items-center gap-2">
              <Link2 className="w-3.5 h-3.5 text-[#2B579A]" />
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Link text"
                className="px-2 py-1 rounded-[2px] border border-[#C6CFD9] w-36"
              />
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="px-2 py-1 rounded-[2px] border border-[#C6CFD9] w-56"
              />
              <button
                type="button"
                onClick={applyHyperlink}
                className="px-2.5 py-1 rounded-[2px] bg-[#2B579A] text-white font-semibold cursor-pointer hover:bg-[#1E4278]"
              >
                Insert Link
              </button>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="px-2 py-1 rounded-[2px] border border-[#C6CFD9] text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

            {/* Document Outline Sidebar + Discrete MS Word A4 Desk */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {showNavPane && (
          <aside className="xl:col-span-3 bg-white border border-[#C6CFD9] rounded-[3px] p-2.5 shadow-xs xl:sticky xl:top-32 max-h-[75vh] overflow-y-auto">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2B579A] px-2 pb-1.5 mb-1 border-b border-[#E5E9F0]">
              Navigation
            </p>
            <div className="space-y-0.5">
              {sheets
                .filter((s) => s.kind !== 'chapter-body')
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => scrollToSheetPage(s.pageNumber)}
                    className="w-full text-left px-2 py-1 rounded-[2px] text-[11.5px] hover:bg-[#EAF1FA] hover:text-[#2B579A] text-slate-700 flex items-center justify-between gap-2 transition cursor-pointer"
                  >
                    <span className="truncate">{s.title}</span>
                    <span className="text-[10px] font-semibold text-slate-400">P{s.pageNumber}</span>
                  </button>
                ))}
              <div className="border-t border-[#E5E9F0] my-1.5" />
              {(report.chapters || []).map((ch) => (
                <button
                  key={ch.number}
                  type="button"
                  onClick={() => scrollToChapter(ch.number)}
                  className="w-full text-left px-2 py-1 rounded-[2px] text-[11.5px] font-semibold hover:bg-[#EAF1FA] hover:text-[#2B579A] text-slate-800 truncate transition cursor-pointer"
                >
                  {ch.heading}
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Genuine Discrete 21 cm x 29.7 cm A4 Print Layout Sheets */}
        <div
          ref={deskRef}
          className={`${
            showNavPane ? 'xl:col-span-9' : 'xl:col-span-12'
          } relative rounded-[3px] bg-[#E6EAF0] border border-[#C6CFD9] p-4 sm:p-6 overflow-x-auto${
            isEditMode ? ' is-edit-mode' : ''
          }${showFormattingMarks ? ' show-marks' : ''}`}
        >
          {/* Classic MS Word Horizontal Ruler (cm) */}
          {showRuler && (
            <div className="flex justify-center mb-2 select-none pointer-events-none">
              <div
                className="relative h-[22px] bg-white border border-[#C6CFD9] overflow-hidden shrink-0"
                style={{
                  width: orientation === 'landscape' ? '29.7cm' : '21cm',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top center',
                }}
              >
                <div
                  className="absolute top-0 bottom-0 left-0 bg-[#E2E8F0]"
                  style={{
                    width:
                      marginsPreset === 'narrow'
                        ? '0.5in'
                        : marginsPreset === 'normal'
                        ? '1in'
                        : '1.5in',
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 right-0 bg-[#E2E8F0]"
                  style={{
                    width:
                      marginsPreset === 'narrow'
                        ? '0.5in'
                        : marginsPreset === 'wide'
                        ? '1.5in'
                        : '1in',
                  }}
                />
                <div className="relative h-full flex items-end">
                  {Array.from({ length: orientation === 'landscape' ? 30 : 21 }).map((_, cm) => (
                    <div
                      key={cm}
                      style={{ width: '1cm' }}
                      className="h-full border-r border-slate-300/80 flex items-center justify-end pr-0.5 text-[8.5px] text-slate-600 shrink-0"
                    >
                      {cm + 1}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Corner drag-resize handles overlay (rendered outside contentEditable so never saved/exported) */}
          {isEditMode && isResizableFigureRole(selectedBlockKind) && resizeOverlayRect && (
            <div
              className="pointer-events-none absolute z-30 border border-dashed border-[#2B579A]"
              style={{
                left: `${resizeOverlayRect.left}px`,
                top: `${resizeOverlayRect.top}px`,
                width: `${resizeOverlayRect.width}px`,
                height: `${resizeOverlayRect.height}px`,
              }}
              aria-hidden="true"
            >
              {[
                { key: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                { key: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                { key: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                { key: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
              ].map((h) => (
                <button
                  key={h.key}
                  type="button"
                  tabIndex={-1}
                  data-resize-handle="true"
                  onPointerDown={(e) => startCornerResize(e, h.key)}
                  title="Drag to resize"
                  className={`pointer-events-auto absolute w-3 h-3 rounded-[2px] bg-white border-2 border-[#2B579A] shadow-sm hover:bg-[#2B579A] transition-colors ${h.cls}`}
                />
              ))}
            </div>
          )}

          <div
            className="flex flex-col items-center gap-6 origin-top"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
          >
            {sheets.map((sheet) => {
              const fp = sheet.frontPage;

              if (sheet.kind === 'front' && fp) {
                return (
                  <div
                    key={sheet.id}
                    id={`a4-page-${sheet.pageNumber}`}
                    ref={(el) => {
                      if (el) {
                        sheetCardRefs.current[sheet.id] = el;
                        frontPageRefs.current[fp.id] = el;
                      } else {
                        delete sheetCardRefs.current[sheet.id];
                        delete frontPageRefs.current[fp.id];
                      }
                    }}
                    className="a4-page rounded-sm"
                  >
                    <div>
                      {fp.kind === 'cjits-cover' && (
                        <div className="text-center space-y-2">
                          <p
                            data-fp-field="reportKind"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="text-[14pt] font-bold"
                          >
                            {fp.data.reportKind}
                          </p>
                          <p className="text-[13pt] font-bold">On</p>
                          <p
                            data-fp-field="projectTitle"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="text-[14pt] font-bold px-3 leading-snug"
                          >
                            {fp.data.projectTitle}
                          </p>
                          <p className="text-[12pt] italic pt-1">
                            Submitted in partial fulfilment of the Requirements for the award of Degree of
                          </p>
                          <p
                            data-fp-field="degree"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="text-[13pt] font-bold"
                          >
                            {fp.data.degree}
                          </p>
                          <p className="text-[12pt] italic font-bold">In</p>
                          <p
                            data-fp-field="department"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="text-[13pt] font-bold"
                          >
                            {fp.data.department}
                          </p>
                          <p className="text-[12pt] font-bold">By</p>
                          <div className="max-w-[400px] mx-auto pt-1 space-y-1 text-[11pt] font-bold">
                            {fp.data.members.map((m, mi) => (
                              <div key={mi} className="flex justify-between gap-4">
                                <span
                                  data-fp-member-name={mi}
                                  contentEditable={isEditMode}
                                  suppressContentEditableWarning
                                  className="text-left"
                                >
                                  {m.name}
                                </span>
                                <span
                                  data-fp-member-roll={mi}
                                  contentEditable={isEditMode}
                                  suppressContentEditableWarning
                                >
                                  {m.roll}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="pt-3 space-y-0.5">
                            <p className="text-[12pt] font-bold">Under the esteemed guidance</p>
                            <p className="text-[12pt] italic font-bold">Of</p>
                            <p
                              data-fp-field="guideName"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[12pt] font-bold"
                            >
                              {fp.data.guideName}
                            </p>
                            <p
                              data-fp-field="guideDesignation"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[12pt] font-bold"
                            >
                              {fp.data.guideDesignation}
                            </p>
                          </div>
                          <div className="flex justify-center py-2">
                            <CjitsCrestSvg className="w-20 h-20" />
                          </div>
                          <div className="space-y-0.5 text-[10.5pt] font-bold">
                            <p
                              data-fp-field="collegeName"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                            >
                              {fp.data.collegeName}
                            </p>
                            <p
                              data-fp-field="collegeAddress"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[10pt]"
                            >
                              {fp.data.collegeAddress}
                            </p>
                            <p>Department of {fp.data.department}</p>
                            <p
                              data-fp-field="academicYear"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                            >
                              {fp.data.academicYear}
                            </p>
                          </div>
                        </div>
                      )}

                      {fp.kind === 'cjits-certificate' && (
                        <div className="space-y-3">
                          <div className="text-center space-y-0.5">
                            <p
                              data-fp-field="collegeName"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[11.5pt] font-bold"
                            >
                              {fp.data.collegeName}
                            </p>
                            <p
                              data-fp-field="collegeAddress"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[10.5pt]"
                            >
                              {fp.data.collegeAddress}
                            </p>
                            <p
                              data-fp-field="department"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[10.5pt]"
                            >
                              {fp.data.department}
                            </p>
                            <p
                              data-fp-field="academicYear"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[10.5pt]"
                            >
                              {fp.data.academicYear}
                            </p>
                            <div className="flex justify-center py-2">
                              <CjitsCrestSvg className="w-20 h-20" />
                            </div>
                          </div>
                          <h2 className="text-center text-[13pt] font-bold underline">CERTIFICATE</h2>
                          <p
                            data-fp-field="body"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="a4-body"
                          >
                            {fp.data.body}
                          </p>
                          <div className="pt-14 grid grid-cols-3 gap-2 text-[10pt]">
                            <div>
                              <p className="font-bold">Project Co-Guide</p>
                              <p
                                data-fp-field="coGuideName"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                                className="font-bold mt-1"
                              >
                                {fp.data.coGuideName}
                              </p>
                              <p
                                data-fp-field="coGuideDesignation"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                              >
                                {fp.data.coGuideDesignation}
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="font-bold">Project Guide</p>
                              <p
                                data-fp-field="guideName"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                                className="font-bold mt-1"
                              >
                                {fp.data.guideName}
                              </p>
                              <p
                                data-fp-field="guideDesignation"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                              >
                                {fp.data.guideDesignation}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold">HOD-CSE</p>
                              <p
                                data-fp-field="hodName"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                                className="font-bold mt-1"
                              >
                                {fp.data.hodName}
                              </p>
                              <p
                                data-fp-field="hodDesignation"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                              >
                                {fp.data.hodDesignation}
                              </p>
                            </div>
                          </div>
                          <p className="text-center font-bold text-[11pt] pt-10">External Examiner</p>
                        </div>
                      )}

                      {fp.kind === 'cjits-declaration' && (
                        <div className="space-y-3">
                          <div className="text-center space-y-0.5">
                            <p
                              data-fp-field="collegeName"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[11.5pt] font-bold"
                            >
                              {fp.data.collegeName}
                            </p>
                            <p
                              data-fp-field="collegeAddress"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[10.5pt]"
                            >
                              {fp.data.collegeAddress}
                            </p>
                            <p
                              data-fp-field="department"
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="text-[10.5pt]"
                            >
                              {fp.data.department}
                            </p>
                            <div className="flex justify-center py-2">
                              <CjitsCrestSvg className="w-20 h-20" />
                            </div>
                          </div>
                          <h2 className="text-center text-[13pt] font-bold underline">DECLARATION</h2>
                          <p
                            data-fp-field="body"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="a4-body"
                          >
                            {fp.data.body}
                          </p>
                          <div className="pt-12 ml-auto max-w-[360px] space-y-1.5 text-[11pt] font-bold">
                            {fp.data.members.map((m, mi) => (
                              <div key={mi} className="flex justify-between gap-4">
                                <span
                                  data-fp-member-name={mi}
                                  contentEditable={isEditMode}
                                  suppressContentEditableWarning
                                >
                                  {m.name}
                                </span>
                                <span
                                  data-fp-member-roll={mi}
                                  contentEditable={isEditMode}
                                  suppressContentEditableWarning
                                >
                                  {m.roll}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(fp.kind === 'cjits-acknowledgement' || fp.kind === 'abstract') && (
                        <div>
                          <h2
                            data-fp-title="true"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="a4-chapter-heading"
                          >
                            {fp.title}
                          </h2>
                          <div className="outline-none">
                            {(fp.paragraphs || []).map((p, idx) => (
                              <p
                                key={idx}
                                data-fp-para={idx}
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                                className="a4-body"
                              >
                                {p}
                              </p>
                            ))}
                          </div>
                          {fp.members && (
                            <div className="pt-6 ml-auto max-w-[360px] space-y-1.5 text-[11pt] font-bold">
                              {fp.members.map((m, mi) => (
                                <div key={mi} className="flex justify-between gap-4">
                                  <span
                                    data-fp-member-name={mi}
                                    contentEditable={isEditMode}
                                    suppressContentEditableWarning
                                  >
                                    {m.name}
                                  </span>
                                  <span
                                    data-fp-member-roll={mi}
                                    contentEditable={isEditMode}
                                    suppressContentEditableWarning
                                  >
                                    {m.roll}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {fp.kind === 'cjits-institute-vm' && (
                        <div>
                          {renderSideHeader(fp.data)}
                          <h2 className="text-center font-bold text-[13pt] mb-3">
                            Vision and Mission of the Institute
                          </h2>
                          <p className="text-center font-bold text-[12pt] mb-1.5">Vision</p>
                          <p
                            data-fp-field="vision"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="a4-body"
                          >
                            {fp.data.vision}
                          </p>
                          <p className="text-center font-bold text-[12pt] mt-3 mb-1.5">Mission</p>
                          <p
                            data-fp-field="missionIntro"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="a4-body"
                          >
                            {fp.data.missionIntro}
                          </p>
                          {fp.data.missions.map((m, i) => (
                            <p
                              key={i}
                              data-fp-mission={i}
                              contentEditable={isEditMode}
                              suppressContentEditableWarning
                              className="a4-body pl-3"
                            >
                              {m}
                            </p>
                          ))}
                        </div>
                      )}

                      {fp.kind === 'cjits-dept-vm' && (
                        <div>
                          {renderSideHeader(fp.data)}
                          <h2 className="text-center font-bold text-[13pt] mb-3">
                            Department Vision &amp; Mission
                          </h2>
                          <p className="text-center font-bold text-[12pt] mb-1.5">Vision</p>
                          <ul className="list-disc pl-8 space-y-2 text-[12pt] leading-[1.5]">
                            {fp.data.visionBullets.map((b, i) => (
                              <li
                                key={i}
                                data-fp-vision-bullet={i}
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                              >
                                {b}
                              </li>
                            ))}
                          </ul>
                          <p className="text-center font-bold text-[12pt] mt-4 mb-1.5">Mission</p>
                          <ul className="list-disc pl-8 space-y-2 text-[12pt] leading-[1.5]">
                            {fp.data.missionBullets.map((b, i) => (
                              <li
                                key={i}
                                data-fp-mission-bullet={i}
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                              >
                                {b}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(fp.kind === 'cjits-peo' || fp.kind === 'cjits-pso') && (
                        <div>
                          {renderSideHeader(fp.data)}
                          <h2
                            data-fp-title="true"
                            contentEditable={isEditMode}
                            suppressContentEditableWarning
                            className="text-center font-bold text-[13pt] underline mb-6"
                          >
                            {fp.title}
                          </h2>
                          <div className="space-y-5">
                            {(fp.kind === 'cjits-peo' ? fp.data.peos : fp.data.psos).map(
                              (item, i) => (
                                <div key={item.code} className="flex gap-5 text-[12pt] leading-[1.5]">
                                  <span
                                    data-fp-peo-code={fp.kind === 'cjits-peo' ? i : undefined}
                                    data-fp-pso-code={fp.kind === 'cjits-pso' ? i : undefined}
                                    contentEditable={isEditMode}
                                    suppressContentEditableWarning
                                    className="font-bold shrink-0"
                                  >
                                    {item.code}
                                  </span>
                                  <p
                                    data-fp-peo-text={fp.kind === 'cjits-peo' ? i : undefined}
                                    data-fp-pso-text={fp.kind === 'cjits-pso' ? i : undefined}
                                    contentEditable={isEditMode}
                                    suppressContentEditableWarning
                                    className="text-justify"
                                  >
                                    {item.text}
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {fp.kind === 'cjits-po' && (
                        <div>
                          {renderSideHeader(fp.data)}
                          <table className="w-full border-collapse border border-slate-700 text-[8pt] leading-[1.15]">
                            <thead>
                              <tr>
                                <th className="border border-slate-700 w-14" />
                                <th className="border border-slate-700 py-1 text-center font-bold">
                                  Program Outcomes
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {fp.data.pos.map((po, i) => (
                                <tr key={po.code}>
                                  <td
                                    data-fp-po-code={i}
                                    contentEditable={isEditMode}
                                    suppressContentEditableWarning
                                    className="border border-slate-700 text-center py-0.5 px-1.5"
                                  >
                                    {po.code}
                                  </td>
                                  <td
                                    data-fp-po-text={i}
                                    contentEditable={isEditMode}
                                    suppressContentEditableWarning
                                    className="border border-slate-700 py-0.5 px-1.5 text-justify"
                                  >
                                    {po.text}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 text-center text-[10.5pt] text-slate-800">
                      {sheet.pageNumber}
                    </div>
                  </div>
                );
              }

              if (sheet.kind === 'toc' || sheet.kind === 'toc-cont') {
                const isFirstToc = sheet.kind === 'toc';
                const prevTocRowsCount = isFirstToc
                  ? 0
                  : sheets.find((s) => s.kind === 'toc')?.tocRows?.length || 0;
                const lastTocSheet = [...sheets].reverse().find((s) => s.kind === 'toc' || s.kind === 'toc-cont');
                const isLastToc = lastTocSheet?.id === sheet.id;
                return (
                  <div
                    key={sheet.id}
                    id={`a4-page-${sheet.pageNumber}`}
                    ref={(el) => {
                      if (el) {
                        sheetCardRefs.current[sheet.id] = el;
                        tocCardRefs.current[sheet.id] = el;
                      } else {
                        delete sheetCardRefs.current[sheet.id];
                        delete tocCardRefs.current[sheet.id];
                      }
                    }}
                    className="a4-page rounded-sm"
                  >
                    <div>
                      {isFirstToc && (
                        <h2
                          key={`toc-title-${tocRevision}`}
                          data-toc-title="true"
                          contentEditable={isEditMode}
                          suppressContentEditableWarning
                          onInput={() => {
                            tocDirtyRef.current = true;
                          }}
                          onBlur={() => {
                            if (tocDirtyRef.current) onUpdateReport(buildSyncedReport());
                          }}
                          className="a4-chapter-heading"
                        >
                          {report.tocTitle || 'TABLE OF CONTENTS'}
                        </h2>
                      )}
                      <div key={`toc-body-${tocRevision}`} className="space-y-1.5 text-[11pt] leading-[1.4]">
                        {(sheet.tocRows || []).map((row, rIdx) => {
                          const globalIdx = prevTocRowsCount + rIdx;
                          const rowCls = `w-full flex items-baseline gap-2 text-left group ${
                            row.level === 0
                              ? 'font-bold pt-1'
                              : row.level === 1
                              ? 'pl-5 font-normal'
                              : 'pl-10 font-normal text-[10.5pt]'
                          }`;
                          if (isEditMode) {
                            return (
                              <div
                                key={`${tocRevision}-${globalIdx}`}
                                data-toc-row="true"
                                data-toc-level={row.level || 0}
                                className={rowCls}
                              >
                                <span
                                  data-toc-text="true"
                                  contentEditable
                                  suppressContentEditableWarning
                                  onInput={() => {
                                    tocDirtyRef.current = true;
                                  }}
                                  onBlur={() => {
                                    if (tocDirtyRef.current) onUpdateReport(buildSyncedReport());
                                  }}
                                  className="shrink-0 outline-none cursor-text min-w-[24px]"
                                >
                                  {row.text}
                                </span>
                                <span className="flex-1 border-b border-dotted border-slate-400 mx-1" />
                                <span
                                  data-toc-page="true"
                                  contentEditable
                                  suppressContentEditableWarning
                                  onInput={() => {
                                    tocDirtyRef.current = true;
                                  }}
                                  onBlur={() => {
                                    if (tocDirtyRef.current) onUpdateReport(buildSyncedReport());
                                  }}
                                  className="shrink-0 font-semibold outline-none cursor-text min-w-[16px] text-right"
                                >
                                  {row.page}
                                </span>
                                <button
                                  type="button"
                                  data-ui-control="true"
                                  title="Delete row"
                                  onClick={() => handleDeleteTocRow(globalIdx)}
                                  className="opacity-0 group-hover:opacity-100 ml-1 px-1 text-[11px] leading-none text-red-500 hover:bg-red-50 rounded cursor-pointer transition"
                                >
                                  ×
                                </button>
                              </div>
                            );
                          }
                          return (
                            <button
                              key={rIdx}
                              type="button"
                              data-toc-row="true"
                              data-toc-level={row.level || 0}
                              onClick={() => scrollToSheetPage(row.page)}
                              className={`${rowCls} hover:text-[#EA580C] transition cursor-pointer`}
                            >
                              <span data-toc-text="true" className="shrink-0">{row.text}</span>
                              <span className="flex-1 border-b border-dotted border-slate-400 mx-1" />
                              <span data-toc-page="true" className="shrink-0 font-semibold">{row.page}</span>
                            </button>
                          );
                        })}
                      </div>
                      {isEditMode && isLastToc && (
                        <div data-ui-control="true" className="mt-3 flex items-center gap-2 text-[10.5px]" style={{ fontFamily: "'Segoe UI', sans-serif" }}>
                          <button
                            type="button"
                            onClick={() => handleAddTocRow(0)}
                            className="px-2 py-0.5 rounded-[2px] border border-[#2B579A]/40 bg-[#EAF1FA] text-[#2B579A] font-semibold hover:bg-[#D5E1F2] cursor-pointer"
                          >
                            + Add Chapter Row
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddTocRow(1)}
                            className="px-2 py-0.5 rounded-[2px] border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                          >
                            + Add Section Row
                          </button>
                          <button
                            type="button"
                            onClick={handleUpdateToc}
                            className="ml-auto px-2 py-0.5 rounded-[2px] border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                            title="Reset to auto-calculated chapter page numbers"
                          >
                            Reset Auto TOC
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 text-center text-[10.5pt] text-slate-800">
                      {sheet.pageNumber}
                    </div>
                  </div>
                );
              }

              if (sheet.kind === 'lof') {
                return (
                  <div
                    key={sheet.id}
                    id={`a4-page-${sheet.pageNumber}`}
                    ref={(el) => {
                      if (el) {
                        sheetCardRefs.current[sheet.id] = el;
                        lofCardRef.current = el;
                      } else {
                        delete sheetCardRefs.current[sheet.id];
                        lofCardRef.current = null;
                      }
                    }}
                    className="a4-page rounded-sm"
                  >
                    <div>
                      <h2
                        key={`lof-title-${lofRevision}`}
                        data-lof-title="true"
                        contentEditable={isEditMode}
                        suppressContentEditableWarning
                        onInput={() => {
                          lofDirtyRef.current = true;
                        }}
                        onBlur={() => {
                          if (lofDirtyRef.current) onUpdateReport(buildSyncedReport());
                        }}
                        className="a4-chapter-heading"
                      >
                        {report.lofTitle || 'LIST OF FIGURES'}
                      </h2>
                      <table key={`lof-tbl-${lofRevision}`} className="w-full border-collapse border border-slate-700 text-[11pt] leading-[1.35]">
                        <thead>
                          <tr>
                            <th className="border border-slate-700 py-1.5 px-2.5 text-center w-24 font-bold">
                              Sl. No.
                            </th>
                            <th className="border border-slate-700 py-1.5 px-2.5 text-left font-bold">
                              Content / Figure Name
                            </th>
                            <th className="border border-slate-700 py-1.5 px-2.5 text-center w-24 font-bold">
                              Page No.
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {(sheet.lofRows || []).map((row, idx) => (
                            <tr
                              key={`${lofRevision}-${idx}`}
                              data-lof-row="true"
                              onClick={isEditMode ? undefined : () => scrollToSheetPage(Number(row[2]))}
                              className={`group relative ${
                                isEditMode ? '' : 'hover:bg-orange-50/60 cursor-pointer transition'
                              }`}
                            >
                              <td
                                data-lof-sl="true"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                                onInput={() => {
                                  lofDirtyRef.current = true;
                                }}
                                onBlur={() => {
                                  if (lofDirtyRef.current) onUpdateReport(buildSyncedReport());
                                }}
                                className="border border-slate-700 py-1.5 px-2.5 text-center outline-none"
                              >
                                {row[0]}
                              </td>
                              <td
                                data-lof-content="true"
                                contentEditable={isEditMode}
                                suppressContentEditableWarning
                                onInput={() => {
                                  lofDirtyRef.current = true;
                                }}
                                onBlur={() => {
                                  if (lofDirtyRef.current) onUpdateReport(buildSyncedReport());
                                }}
                                className="border border-slate-700 py-1.5 px-2.5 text-left outline-none"
                              >
                                {row[1]}
                              </td>
                              <td className="border border-slate-700 py-1.5 px-2.5 text-center relative">
                                <span
                                  data-lof-page="true"
                                  contentEditable={isEditMode}
                                  suppressContentEditableWarning
                                  onInput={() => {
                                    lofDirtyRef.current = true;
                                  }}
                                  onBlur={() => {
                                    if (lofDirtyRef.current) onUpdateReport(buildSyncedReport());
                                  }}
                                  className="inline-block min-w-[16px] outline-none"
                                >
                                  {row[2]}
                                </span>
                                {isEditMode && (
                                  <button
                                    type="button"
                                    data-ui-control="true"
                                    title="Delete row"
                                    onClick={() => handleDeleteLofRow(idx)}
                                    className="opacity-0 group-hover:opacity-100 absolute right-0.5 top-1/2 -translate-y-1/2 px-1 text-[11px] leading-none text-red-500 hover:bg-red-50 rounded cursor-pointer transition"
                                  >
                                    ×
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {isEditMode && (
                        <div data-ui-control="true" className="mt-3 flex items-center gap-2 text-[10.5px]" style={{ fontFamily: "'Segoe UI', sans-serif" }}>
                          <button
                            type="button"
                            onClick={handleAddLofRow}
                            className="px-2 py-0.5 rounded-[2px] border border-[#2B579A]/40 bg-[#EAF1FA] text-[#2B579A] font-semibold hover:bg-[#D5E1F2] cursor-pointer"
                          >
                            + Add Row
                          </button>
                          <button
                            type="button"
                            onClick={handleUpdateLof}
                            className="ml-auto px-2 py-0.5 rounded-[2px] border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                            title="Reset to auto-calculated list of figures"
                          >
                            Reset Auto Figures
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 text-center text-[10.5pt] text-slate-800">
                      {sheet.pageNumber}
                    </div>
                  </div>
                );
              }

              // Chapter body A4 sheet (Pages 14..N): Discrete 21 cm x 29.7 cm cursor-editable sheet
              const marginStyle =
                marginsPreset === 'normal'
                  ? { paddingTop: '1in', paddingRight: '1in', paddingBottom: '0.65in', paddingLeft: '1in' }
                  : marginsPreset === 'narrow'
                  ? { paddingTop: '0.5in', paddingRight: '0.5in', paddingBottom: '0.5in', paddingLeft: '0.5in' }
                  : marginsPreset === 'wide'
                  ? { paddingTop: '1in', paddingRight: '1.5in', paddingBottom: '0.65in', paddingLeft: '1.5in' }
                  : {};
              const orientStyle =
                orientation === 'landscape'
                  ? { width: '29.7cm', height: '21cm' }
                  : { width: '21cm', height: '29.7cm' };

              return (
                <div
                  key={sheet.id}
                  id={`a4-page-${sheet.pageNumber}`}
                  ref={(el) => {
                    if (el) sheetCardRefs.current[sheet.id] = el;
                    else delete sheetCardRefs.current[sheet.id];
                  }}
                  tabIndex={-1}
                  onKeyDown={handleSheetCardKeyDown}
                  style={{ ...orientStyle, ...marginStyle, backgroundColor: pageColor || '#ffffff', position: 'relative' }}
                  className="a4-page rounded-sm outline-none"
                >
                  {/* Page Border Overlay */}
                  {pageBorderStyle !== 'none' && (
                    <div
                      className="pointer-events-none absolute inset-[0.45in]"
                      style={{
                        border: `${pageBorderStyle === 'thick' ? '3px' : pageBorderStyle === 'double' ? '4px' : '1.5px'} ${
                          pageBorderStyle === 'double' ? 'double' : 'solid'
                        } ${pageBorderColor}`,
                      }}
                    />
                  )}

                  {/* Watermark Overlay */}
                  {watermarkText && (
                    <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden">
                      <span
                        className="font-bold uppercase tracking-[0.25em] text-slate-500/15 -rotate-35 whitespace-nowrap"
                        style={{ fontSize: '46pt' }}
                      >
                        {watermarkText}
                      </span>
                    </div>
                  )}

                  {/* Running Header */}
                  {runningHeader && (
                    <div className="text-[9.5pt] text-slate-500 text-right pb-1.5 border-b border-slate-200/70 mb-2 shrink-0">
                      {runningHeader}
                    </div>
                  )}

                  <div
                    ref={(el) => {
                      if (el) sheetBodyRefs.current[sheet.id] = el;
                      else delete sheetBodyRefs.current[sheet.id];
                    }}
                    contentEditable={isEditMode}
                    spellCheck={isEditMode && spellCheckOn}
                    suppressContentEditableWarning
                    onFocus={() => {
                      activeSheetIdRef.current = sheet.id;
                    }}
                    onClick={(e) => handleSheetClick(e, sheet.id)}
                    onInput={() => handleSheetInput(sheet.id)}
                    onKeyDown={(e) => handleSheetKeyDown(e, sheet.id)}
                    onBlur={() => handleSheetBlur(sheet.id)}
                    onDragStart={(e) => handleBlockDragStart(e, sheet.id)}
                    onDragOver={handleBlockDragOver}
                    onDrop={(e) => handleBlockDrop(e, sheet.id)}
                    onDragEnd={handleBlockDragEnd}
                    style={
                      columnsCount > 1
                        ? { columnCount: columnsCount, columnGap: '20pt' }
                        : undefined
                    }
                    className={`a4-sheet-body overflow-hidden focus:outline-none relative z-10${
                      isEditMode ? '' : ' cursor-default'
                    }`}
                  />

                  {/* Running Footer & Page Number */}
                  <div className="pt-3 flex items-center justify-between text-[10.5pt] text-slate-800 shrink-0 relative z-10">
                    <span className="text-[9.5pt] text-slate-500 truncate max-w-[45%]">
                      {runningFooter}
                    </span>
                    {pageNumPosition !== 'none' && (
                      <span
                        className={
                          pageNumPosition === 'center'
                            ? 'flex-1 text-center'
                            : 'ml-auto text-right'
                        }
                      >
                        {sheet.pageNumber}
                      </span>
                    )}
                    {pageNumPosition === 'center' && <span className="max-w-[45%] w-0" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Exact Microsoft Word 2-row white Mini Toolbar popup (portaled to body so it follows viewport on every page) */}
      {isEditMode &&
        floatBarPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <WordMiniToolbar
            pos={floatBarPos}
            fontFamily={fontFamily}
            fontSize={fontSize}
            textColor={textColor}
            highlightColor={highlightColor}
            activeFormats={activeFormats}
            formatPainterActive={formatPainterActive}
            onFormat={execFormat}
            onStylePatch={applyParagraphStyleAtCursor}
            onBlockStyle={applyBlockStylePreset}
            onChangeTextColor={handleSetTextColor}
            onChangeHighlight={handleSetHighlight}
            onToggleFormatPainter={handleToggleFormatPainter}
            onRestoreSelection={restoreSavedSelection}
          />,
          document.body
        )}

      {/* Word Count & Document Statistics Modal (portaled to body) */}
      {statsOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9998] bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white border border-[#C6CFD9] rounded-[3px] shadow-2xl w-full max-w-sm overflow-hidden">
              <div className="bg-[#2B579A] text-white px-4 py-2.5 flex items-center justify-between">
                <span className="text-sm font-semibold">Word Count</span>
                <button
                  type="button"
                  onClick={() => setStatsOpen(false)}
                  className="p-0.5 rounded hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 text-[12.5px] text-slate-700 space-y-2">
                {(() => {
                  const liveText = getOrderedSheetBodyEls()
                    .map((el) => el.textContent || '')
                    .join(' ');
                  const charsWith = liveText.length;
                  const charsNo = liveText.replace(/\s+/g, '').length;
                  const paras = getOrderedSheetBodyEls().reduce(
                    (n, el) => n + el.querySelectorAll('p').length,
                    0
                  );
                  const tables = getOrderedSheetBodyEls().reduce(
                    (n, el) => n + el.querySelectorAll('table').length,
                    0
                  );
                  const figs = getOrderedSheetBodyEls().reduce(
                    (n, el) => n + el.querySelectorAll('[data-role="diagram"], [data-role="screenshot"]').length,
                    0
                  );
                  return [
                    ['Pages', sheets.length],
                    ['Words', wordCount.toLocaleString()],
                    ['Characters (no spaces)', charsNo.toLocaleString()],
                    ['Characters (with spaces)', charsWith.toLocaleString()],
                    ['Paragraphs', paras],
                    ['Tables', tables],
                    ['Figures & Diagrams', figs],
                  ].map(([label, val]) => (
                    <div key={label} className="flex justify-between border-b border-slate-100 pb-1 last:border-b-0">
                      <span className="text-slate-600">{label}</span>
                      <span className="font-semibold text-slate-900">{val}</span>
                    </div>
                  ));
                })()}
              </div>
              <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E5E9F0] flex justify-end">
                <button
                  type="button"
                  onClick={() => setStatsOpen(false)}
                  className="px-4 py-1 rounded-[2px] bg-[#2B579A] text-white text-xs font-semibold cursor-pointer hover:bg-[#1E4278]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Live Final A4 PDF Check Modal (portaled to body) */}
      {pdfModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9998] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
                <div>
                  <h4 className="font-display font-bold text-slate-900 text-sm sm:text-base">
                    Final A4 PDF Preview (21 cm × 29.7 cm)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Generated directly from your live A4 Sheet View edits
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 bg-slate-100 p-3">
                {pdfPreviewLoading || !pdfPreviewUrl ? (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
                    <Loader2 className="w-7 h-7 text-[#F97316] animate-spin" />
                    <span>Rendering exact A4 PDF...</span>
                  </div>
                ) : (
                  <iframe
                    title="Final A4 PDF Preview"
                    src={`${pdfPreviewUrl}#view=FitH`}
                    className="w-full h-full rounded-xl border border-slate-200 bg-white"
                  />
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
