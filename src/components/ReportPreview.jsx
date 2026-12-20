import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  CaseSensitive,
  Check,
  Columns2,
  Download,
  Eraser,
  Eye,
  FileDown,
  FileText,
  GripVertical,
  Highlighter,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Palette,
  Redo2,
  Save,
  ScissorsLineDashed,
  Search,
  Stamp,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  Trash2,
  Underline,
  Undo2,
  WrapText,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CjitsCrestSvg } from './CjitsCrestSvg';
import { extractChaptersFromSheetBodies } from '../engine/wordDocSerializer';
import { paginateReportIntoA4Sheets } from '../engine/a4Paginator';
import { exportReportToPdf } from '../exporters/exportPdf';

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
      const bodyHtml = !blk.text || !blk.text.trim() ? '<br />' : escapeHtml(blk.text);
      const fontFam = st.fontFamily || "'Times New Roman',Times,serif";
      parts.push(
        `<p${
          st.pageFlow === 'pull' || blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } style="font-family:${fontFam};font-size:${
          st.fontSize || 12
        }pt;line-height:${st.lineSpacing || 1.5};text-align:${
          st.align || 'justify'
        };margin:0 0 8pt 0;">${bodyHtml}</p>`
      );
      continue;
    }

    if (blk.type === 'diagram' && blk.diagram?.svg) {
      const diag = blk.diagram;
      const scale = diag.scale || 1;
      const wrap = diag.wrap || 'inline';
      const crop = diag.crop || 'auto';
      const key = blk.subId
        ? `${blk.chapterNum}:${blk.secId}:${blk.subId}`
        : `${blk.chapterNum}:${blk.secId}`;
      const wrapStyle =
        wrap === 'left'
          ? `float:left;margin:4pt 14pt 8pt 0;width:${Math.min(54, Math.round(scale * 48))}%;text-align:center;`
          : wrap === 'right'
          ? `float:right;margin:4pt 0 8pt 14pt;width:${Math.min(54, Math.round(scale * 48))}%;text-align:center;`
          : `margin:8pt auto;text-align:center;width:${Math.round(scale * 92)}%;`;
      const cropStyle =
        crop === '16/9'
          ? 'aspect-ratio:16/9;overflow:hidden;'
          : crop === '4/3'
          ? 'aspect-ratio:4/3;overflow:hidden;'
          : crop === '1/1'
          ? 'aspect-ratio:1/1;overflow:hidden;'
          : '';
      parts.push(
        `<div data-role="diagram" data-diagram-id="${escapeHtml(
          diag.id
        )}" data-diagram-key="${escapeHtml(key)}" data-scale="${scale}" data-wrap="${wrap}" data-crop="${crop}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } draggable="true" contenteditable="false" class="word-figure-box" style="${wrapStyle}cursor:grab;"><div class="word-svg-wrap" style="${cropStyle}">${
          diag.svg
        }</div><p class="a4-caption" style="font-family:'Times New Roman',Times,serif;margin-top:4pt;">${escapeHtml(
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
      const scale = sc.scale || 1;
      const wrap = sc.wrap || 'inline';
      const crop = sc.crop || 'auto';
      const key = `${blk.chapterNum}:${blk.secId}:${scIdx}`;
      const wrapStyle =
        wrap === 'left'
          ? `float:left;margin:4pt 14pt 8pt 0;width:${Math.min(52, Math.round(scale * 46))}%;text-align:center;`
          : wrap === 'right'
          ? `float:right;margin:4pt 0 8pt 14pt;width:${Math.min(52, Math.round(scale * 46))}%;text-align:center;`
          : 'margin:8pt auto;text-align:center;';
      const aspectCss =
        crop === '16/9'
          ? 'aspect-ratio:16/9;object-fit:cover;'
          : crop === '4/3'
          ? 'aspect-ratio:4/3;object-fit:cover;'
          : crop === '1/1'
          ? 'aspect-ratio:1/1;object-fit:cover;'
          : '';
      parts.push(
        `<div data-role="screenshot" data-screenshot-key="${escapeHtml(
          key
        )}" data-scale="${scale}" data-wrap="${wrap}" data-crop="${crop}"${
          blk.pageFlow === 'pull' ? ' data-pull="true"' : ''
        } draggable="true" contenteditable="false" class="word-figure-box" style="${wrapStyle}cursor:grab;"><img src="${
          sc.dataUrl
        }" alt="${escapeHtml(sc.caption || sc.name)}" style="max-height:${Math.round(
          210 * scale
        )}px;max-width:100%;${aspectCss}margin:0 auto;border:1px solid #cbd5e1;border-radius:4px;" /><p class="a4-caption" style="font-family:'Times New Roman',Times,serif;margin-top:4pt;">Fig 8.1.${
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
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [pdfPreviewLoading, setPdfPreviewLoading] = useState(false);
  const [hydrateNonce, setHydrateNonce] = useState(0);

  const sheetCardRefs = useRef({});
  const sheetBodyRefs = useRef({});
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
      el.setAttribute('data-explicit-break', explicit ? 'true' : 'false');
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
          targetNode.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }
  }, [report, chapterSheets, hydrateNonce, sheetSignature]);

  // Update draggable state across paragraphs when Drag Mode toggles
  useEffect(() => {
    chapterSheets.forEach((s) => {
      const sheetEl = sheetBodyRefs.current[s.id];
      if (!sheetEl) return;
      Array.from(sheetEl.children).forEach((child) => {
        const role = child.getAttribute?.('data-role') || '';
        const isMedia = ['diagram', 'screenshot', 'table', 'code'].includes(role);
        if (isMedia) {
          child.setAttribute('draggable', 'true');
        } else if (dragMode) {
          child.setAttribute('draggable', 'true');
          child.style.cursor = 'grab';
        } else {
          child.removeAttribute('draggable');
          child.style.cursor = '';
        }
      });
    });
  }, [dragMode, chapterSheets, hydrateNonce]);

  if (!report) return null;

  const getOrderedSheetBodyEls = () =>
    chapterSheets.map((s) => sheetBodyRefs.current[s.id]).filter(Boolean);

  const buildSyncedReportFromDomList = (domList) => {
    if (!domList?.length) return report;
    const updatedChapters = extractChaptersFromSheetBodies(domList, report);
    return { ...report, chapters: updatedChapters };
  };

  const buildSyncedReport = () => buildSyncedReportFromDomList(getOrderedSheetBodyEls());

  const commitChaptersAndMaybeReflow = (synced, forceRehydrate = false) => {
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
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onSaveToActivity();
  };

  const handleDocx = () => {
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onExportDocx(synced);
  };

  const handlePdf = () => {
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
    onExportPdf(synced);
  };

  const handleOpenPdfModal = async () => {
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
    document.execCommand(cmd, false, value);
    findActiveSheetEl()?.focus();
  };

  const getCursorParagraphEl = () => {
    const sel = window.getSelection();
    const sheetEl = findActiveSheetEl();
    if (!sel || sel.rangeCount === 0 || !sheetEl) return null;
    let node = sel.anchorNode;
    while (node && node !== sheetEl) {
      if (node.nodeType === 1 && ['P', 'H2', 'H3', 'H4'].includes(node.tagName)) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
  };

  const applyParagraphStyleAtCursor = (patch) => {
    const el = getCursorParagraphEl();
    if (!el) return;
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

  const getTopLevelChildInSheet = (sheetEl, node) => {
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

  const overflowTailToNextSheet = (sheetEl, sheetIdx, orderedEls, cursorChildIdx = -1) => {
    if (sheetEl.scrollHeight <= sheetEl.clientHeight + 4 || sheetEl.children.length <= 1) {
      return false;
    }
    const totalBefore = sheetEl.children.length;
    const virtualOverflow = document.createElement('div');
    virtualOverflow.setAttribute('data-explicit-break', 'true');

    while (sheetEl.scrollHeight > sheetEl.clientHeight + 4 && sheetEl.children.length > 1) {
      const tail = sheetEl.lastElementChild;
      virtualOverflow.insertBefore(tail, virtualOverflow.firstChild);
    }

    const stayCount = sheetEl.children.length;
    if (virtualOverflow.children.length === 0) return false;

    if (cursorChildIdx >= 0) {
      if (cursorChildIdx >= stayCount) {
        pendingFocusRef.current = {
          sheetIdx: sheetIdx + 1,
          childIdx: cursorChildIdx - stayCount,
          atEnd: true,
        };
      } else if (cursorChildIdx < totalBefore) {
        pendingFocusRef.current = {
          sheetIdx,
          childIdx: cursorChildIdx,
          atEnd: true,
        };
      }
    }

    const nextList = [
      ...orderedEls.slice(0, sheetIdx + 1),
      virtualOverflow,
      ...orderedEls.slice(sheetIdx + 1),
    ];
    const synced = buildSyncedReportFromDomList(nextList);
    commitChaptersAndMaybeReflow(synced, true);
    return true;
  };

  const handleSheetInput = (sheetId) => {
    if (inputRafRef.current) cancelAnimationFrame(inputRafRef.current);
    inputRafRef.current = requestAnimationFrame(() => {
      const sheetEl = sheetBodyRefs.current[sheetId];
      if (!sheetEl) return;
      const orderedEls = getOrderedSheetBodyEls();
      const sheetIdx = orderedEls.indexOf(sheetEl);
      if (sheetIdx === -1) return;

      if (sheetEl.scrollHeight > sheetEl.clientHeight + 4 && sheetEl.children.length > 1) {
        const sel = window.getSelection();
        const topChild =
          sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
            ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
            : null;
        const cursorChildIdx = topChild ? Array.from(sheetEl.children).indexOf(topChild) : -1;
        overflowTailToNextSheet(sheetEl, sheetIdx, orderedEls, cursorChildIdx);
      }
    });
  };

  const handleSheetKeyDown = (e, sheetId) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      insertPageBreakAtCursor();
      return;
    }

    if (e.key === 'Backspace') {
      const sel = window.getSelection();
      const sheetEl = sheetBodyRefs.current[sheetId];
      if (!sel || !sel.isCollapsed || sel.rangeCount === 0 || !sheetEl) return;

      const orderedEls = getOrderedSheetBodyEls();
      const sheetIdx = orderedEls.indexOf(sheetEl);
      if (sheetIdx <= 0) return;

      const startCheck = document.createRange();
      startCheck.setStart(sheetEl, 0);
      startCheck.setEnd(sel.anchorNode, sel.anchorOffset);
      if (startCheck.toString().replace(/\u200B|\s/g, '') !== '') return;

      e.preventDefault();
      const prevEl = orderedEls[sheetIdx - 1];
      const curFirst = sheetEl.firstElementChild;

      // Remove trailing blank spacer paragraph on previous sheet first (e.g., from prior Enter presses)
      let removedPrevSpacer = false;
      if (prevEl && prevEl.children.length > 1) {
        const prevLast = prevEl.lastElementChild;
        if (
          prevLast &&
          !prevLast.getAttribute('data-role') &&
          (prevLast.tagName === 'P' || prevLast.tagName === 'DIV') &&
          !prevLast.textContent?.trim()
        ) {
          prevLast.remove();
          removedPrevSpacer = true;
        }
      }

      sheetEl.setAttribute('data-explicit-break', 'false');

      const curTextPreview = curFirst?.textContent?.trim().slice(0, 32) || '';
      const isEmptyTopLine =
        curFirst &&
        !curFirst.getAttribute('data-role') &&
        (curFirst.tagName === 'P' || curFirst.tagName === 'DIV') &&
        !curFirst.textContent?.trim();

      if (isEmptyTopLine && sheetEl.children.length > 1) {
        curFirst.remove();
        pendingFocusRef.current = { sheetIdx, childIdx: 0, atStart: true };
      } else if (curFirst) {
        const prevLast = prevEl?.lastElementChild;
        const alreadyPulled = curFirst.getAttribute('data-pull') === 'true';

        if (!alreadyPulled) {
          curFirst.setAttribute('data-pull', 'true');
          pendingFocusRef.current = curTextPreview
            ? { matchText: curTextPreview, sheetIdx: sheetIdx - 1, childIdx: 0 }
            : { sheetIdx: sheetIdx - 1, childIdx: 0 };
        } else if (
          prevLast &&
          prevLast.tagName === 'P' &&
          curFirst.tagName === 'P' &&
          !curFirst.getAttribute('data-role')
        ) {
          const joined = `${prevLast.textContent?.trimEnd() || ''} ${
            curFirst.textContent?.trimStart() || ''
          }`.trim();
          prevLast.textContent = joined;
          curFirst.remove();
          pendingFocusRef.current = {
            sheetIdx: sheetIdx - 1,
            childIdx: Math.max(0, prevEl.children.length - 1),
            atEnd: true,
          };
        } else if (!removedPrevSpacer) {
          // Force pull flag again if previous page now has space after edits
          curFirst.setAttribute('data-pull', 'true');
          pendingFocusRef.current = curTextPreview
            ? { matchText: curTextPreview, sheetIdx: sheetIdx - 1, childIdx: 0 }
            : { sheetIdx: sheetIdx - 1, childIdx: 0 };
        }
      }

      const synced = buildSyncedReportFromDomList(orderedEls);
      commitChaptersAndMaybeReflow(synced, true);
    }
  };

  const handleSheetBlur = (sheetId) => {
    const sheetEl = sheetBodyRefs.current[sheetId];
    if (!sheetEl) return;

    const orderedEls = getOrderedSheetBodyEls();
    const sheetIdx = orderedEls.indexOf(sheetEl);
    if (sheetIdx === -1) return;

    if (overflowTailToNextSheet(sheetEl, sheetIdx, orderedEls, -1)) {
      return;
    }

    const synced = buildSyncedReportFromDomList(orderedEls);
    commitChaptersAndMaybeReflow(synced, false);
  };

  const handleSheetClick = (e, sheetId) => {
    activeSheetIdRef.current = sheetId;
    const sheetEl = sheetBodyRefs.current[sheetId];
    const figBox = e.target.closest?.(
      '[data-role="diagram"], [data-role="screenshot"], [data-role="table"], [data-role="code"]'
    );
    const tblBox = e.target.closest?.('table');
    const cellBox = e.target.closest?.('td, th');
    setInsideTableEl(tblBox && sheetEl?.contains(tblBox) ? tblBox : null);
    setActiveCellEl(cellBox && sheetEl?.contains(cellBox) ? cellBox : null);

    if (figBox && sheetEl?.contains(figBox)) {
      if (selectedFigureEl && selectedFigureEl !== figBox) {
        selectedFigureEl.classList.remove('ring-2', 'ring-[#F97316]');
      }
      figBox.classList.add('ring-2', 'ring-[#F97316]');
      setSelectedFigureEl(figBox);
      setSelectedBlockKind(figBox.getAttribute('data-role') || 'diagram');
      setSelectedFigureScale(parseFloat(figBox.getAttribute('data-scale') || '1') || 1);
      setSelectedFigureWrap(figBox.getAttribute('data-wrap') || 'inline');
      setSelectedFigureCrop(figBox.getAttribute('data-crop') || 'auto');
    } else {
      if (selectedFigureEl) {
        selectedFigureEl.classList.remove('ring-2', 'ring-[#F97316]');
        setSelectedFigureEl(null);
        setSelectedBlockKind('');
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
    selectedFigureEl.setAttribute('data-wrap', wrap);
    setSelectedFigureWrap(wrap);
    const scale = parseFloat(selectedFigureEl.getAttribute('data-scale') || '1') || 1;
    const isDiag = selectedFigureEl.getAttribute('data-role') === 'diagram';
    if (wrap === 'left') {
      selectedFigureEl.style.float = 'left';
      selectedFigureEl.style.margin = '4pt 14pt 8pt 0';
      selectedFigureEl.style.width = `${Math.min(54, Math.round(scale * 48))}%`;
    } else if (wrap === 'right') {
      selectedFigureEl.style.float = 'right';
      selectedFigureEl.style.margin = '4pt 0 8pt 14pt';
      selectedFigureEl.style.width = `${Math.min(54, Math.round(scale * 48))}%`;
    } else {
      selectedFigureEl.style.float = 'none';
      selectedFigureEl.style.margin = '8pt auto';
      selectedFigureEl.style.width = isDiag ? `${Math.round(scale * 92)}%` : '';
    }
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
  };

  const setFigureCrop = (crop) => {
    if (!selectedFigureEl) return;
    selectedFigureEl.setAttribute('data-crop', crop);
    setSelectedFigureCrop(crop);
    const targetEl =
      selectedFigureEl.querySelector('img') || selectedFigureEl.querySelector('.word-svg-wrap');
    if (targetEl) {
      if (crop === 'auto') {
        targetEl.style.aspectRatio = '';
        targetEl.style.objectFit = '';
        targetEl.style.overflow = '';
      } else {
        targetEl.style.aspectRatio = crop;
        targetEl.style.objectFit = 'cover';
        targetEl.style.overflow = 'hidden';
      }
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
    } else {
      nextEl.style.cssText =
        "font-family:'Times New Roman',Times,serif;font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 8pt 0;";
    }
    el.replaceWith(nextEl);
    const synced = buildSyncedReport();
    commitChaptersAndMaybeReflow(synced, false);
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
    const next = Math.min(1.15, Math.max(0.45, Number((selectedFigureScale + delta).toFixed(2))));
    selectedFigureEl.setAttribute('data-scale', String(next));
    if (selectedFigureEl.getAttribute('data-role') === 'diagram') {
      selectedFigureEl.style.width = `${Math.round(next * 92)}%`;
    } else {
      const img = selectedFigureEl.querySelector('img');
      if (img) img.style.maxHeight = `${Math.round(210 * next)}px`;
    }
    setSelectedFigureScale(next);

    // Trigger live overflow check if enlarged past sheet margin
    const parentSheet = selectedFigureEl.closest?.('.a4-sheet-body');
    if (parentSheet) {
      const orderedEls = getOrderedSheetBodyEls();
      const sIdx = orderedEls.indexOf(parentSheet);
      if (sIdx !== -1 && parentSheet.scrollHeight > parentSheet.clientHeight + 4) {
        overflowTailToNextSheet(parentSheet, sIdx, orderedEls, -1);
      }
    }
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
      const sheetEl = findActiveSheetEl();
      if (!sheetEl) return;
      const sel = window.getSelection();
      const anchorChild =
        sel && sel.rangeCount > 0 && sheetEl.contains(sel.anchorNode)
          ? getTopLevelChildInSheet(sheetEl, sel.anchorNode)
          : null;
      const fig = document.createElement('div');
      fig.setAttribute('data-role', 'screenshot');
      fig.setAttribute('data-screenshot-key', `inserted-${Date.now()}`);
      fig.setAttribute('data-scale', '0.9');
      fig.setAttribute('contenteditable', 'false');
      fig.className = 'word-figure-box';
      fig.style.cssText = 'margin:8pt auto;text-align:center;cursor:pointer;';
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      fig.innerHTML = `<img src="${dataUrl}" alt="${escapeHtml(
        cleanName
      )}" style="max-height:190px;max-width:100%;margin:0 auto;border:1px solid #cbd5e1;border-radius:4px;" /><p class="a4-caption" style="font-family:'Times New Roman',Times,serif;margin-top:4pt;">Fig: ${escapeHtml(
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
        <p className="font-bold text-[11pt] leading-snug">{d.collegeName}</p>
        <p className="text-[10pt]">{d.collegeAddress}</p>
        <p className="text-[10pt]">{d.department}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-3 animate-view-in">
      {/* Sticky MS Word Ribbon */}
      <div className="sticky top-2 z-30 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl px-4 py-3 shadow-md space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
                {report.title} — A4 Sheet View ({sheets.length} Pages)
              </h3>
              <p className="text-[11.5px] text-slate-500">
                A4 Sheet: 21 cm × 29.7 cm (8.27 × 11.69 in • 2480 × 3508 px @ 300 DPI) • {wordCount.toLocaleString()} words • Click text, diagrams, or images to edit &amp; move across pages
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenPdfModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-[#EA580C] transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#F97316]" />
              <span>Preview PDF</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-[#EA580C] transition cursor-pointer"
            >
              {savedNotice ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{savedNotice ? 'Saved!' : 'Save'}</span>
            </button>
            <button
              type="button"
              disabled={exportingKind === 'docx'}
              onClick={handleDocx}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-orange-400" />
              <span>{exportingKind === 'docx' ? 'Exporting...' : 'Export .DOCX'}</span>
            </button>
            <button
              type="button"
              disabled={exportingKind === 'pdf'}
              onClick={handlePdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#FB923C] to-[#EA580C] text-white shadow-[0_6px_16px_-4px_rgba(249,115,22,0.55)] hover:brightness-105 disabled:opacity-60 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingKind === 'pdf' ? 'Exporting PDF...' : 'Export .PDF'}</span>
            </button>
          </div>
        </div>

        {/* MS Word Ribbon Tab Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
          <div className="flex items-center gap-1 text-xs">
            {[
              { id: 'home', label: 'Home' },
              { id: 'insert', label: 'Insert' },
              { id: 'layout', label: 'Page Layout' },
              { id: 'review', label: 'Find & Review' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setRibbonTab(t.id);
                  if (t.id === 'review') setFindOpen(true);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                  ribbonTab === t.id
                    ? 'bg-orange-50 text-[#EA580C] border border-orange-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setDragMode((d) => !d)}
              className={`ml-2 px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                dragMode
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
              }`}
              title="Enable dragging any paragraph or heading up/down across A4 pages"
            >
              <GripVertical className="w-3.5 h-3.5" />
              <span>{dragMode ? 'Drag Paragraphs: ON' : 'Drag Paragraphs'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-semibold text-slate-600 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Hidden Image File Picker */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleInsertImageFile}
        />

        {/* MS Word Active Tab Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            {ribbonTab === 'home' && (
              <>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('undo');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                  title="Undo (Ctrl+Z)"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('redo');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                  title="Redo (Ctrl+Y)"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>

                <span className="h-4 w-px bg-slate-200 mx-1" />

                <select
                  value={blockStyle}
                  onChange={(e) => applyBlockStylePreset(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium"
                  title="Heading / Paragraph Style"
                >
                  <option value="normal">Normal (12pt)</option>
                  <option value="chapter">Chapter (16pt)</option>
                  <option value="section">Section (14pt)</option>
                  <option value="subsection">Sub-section (12pt Bold)</option>
                </select>

                <select
                  value={fontFamily}
                  onChange={(e) => applyParagraphStyleExt({ fontFamily: e.target.value })}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 max-w-[132px]"
                  title="Font Family"
                >
                  <option value="'Times New Roman',Times,serif">Times New Roman</option>
                  <option value="Arial,Helvetica,sans-serif">Arial</option>
                  <option value="Calibri,sans-serif">Calibri</option>
                  <option value="Georgia,serif">Georgia</option>
                  <option value="'Courier New',monospace">Courier New</option>
                </select>

                <select
                  value={fontSize}
                  onChange={(e) => applyParagraphStyleAtCursor({ fontSize: Number(e.target.value) })}
                  className="px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  title="Font Size at Cursor"
                >
                  {[10, 11, 12, 13, 14, 16].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>

                <select
                  value={lineSpacing}
                  onChange={(e) => applyParagraphStyleAtCursor({ lineSpacing: Number(e.target.value) })}
                  className="px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  title="Line Spacing at Cursor"
                >
                  {[1.0, 1.15, 1.5, 2.0].map((ls) => (
                    <option key={ls} value={ls}>
                      {ls}x
                    </option>
                  ))}
                </select>

                <span className="h-4 w-px bg-slate-200 mx-1" />

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('bold');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Bold (Ctrl+B)"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('italic');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Italic (Ctrl+I)"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('underline');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Underline (Ctrl+U)"
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('strikeThrough');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Strikethrough"
                >
                  <Strikethrough className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('superscript');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Superscript"
                >
                  <Superscript className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('subscript');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Subscript"
                >
                  <Subscript className="w-3.5 h-3.5" />
                </button>

                <label
                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border border-slate-200 bg-white cursor-pointer"
                  title="Text Color"
                >
                  <Palette className="w-3.5 h-3.5 text-slate-600" />
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => {
                      setTextColor(e.target.value);
                      execFormat('foreColor', e.target.value);
                    }}
                    className="w-4 h-4 p-0 border-0 cursor-pointer"
                  />
                </label>

                <select
                  value={highlightColor}
                  onChange={(e) => {
                    setHighlightColor(e.target.value);
                    execFormat('hiliteColor', e.target.value);
                  }}
                  className="px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  title="Text Highlight"
                >
                  <option value="transparent">No Highlight</option>
                  <option value="#fef08a">Yellow</option>
                  <option value="#fed7aa">Orange</option>
                  <option value="#bbf7d0">Green</option>
                  <option value="#bfdbfe">Blue</option>
                </select>

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    cycleTextCase();
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Change Case (UPPER / lower / Title)"
                >
                  <CaseSensitive className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('removeFormat');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 cursor-pointer"
                  title="Clear Formatting"
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>

                <span className="h-4 w-px bg-slate-200 mx-1" />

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
                        e.preventDefault();
                        applyParagraphStyleAtCursor({ align: al.id });
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-orange-50 hover:text-[#EA580C] cursor-pointer"
                      title={al.title}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('insertUnorderedList');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-orange-50 hover:text-[#EA580C] cursor-pointer"
                  title="Bullet List"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('insertOrderedList');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-orange-50 hover:text-[#EA580C] cursor-pointer"
                  title="Numbered List"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('outdent');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-orange-50 hover:text-[#EA580C] cursor-pointer"
                  title="Decrease Indent"
                >
                  <IndentDecrease className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    execFormat('indent');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-orange-50 hover:text-[#EA580C] cursor-pointer"
                  title="Increase Indent"
                >
                  <IndentIncrease className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {ribbonTab === 'insert' && (
              <>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    imageInputRef.current?.click();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Insert Picture</span>
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleInsertTableAtCursor();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Table2 className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Insert 3×3 Table</span>
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    openHyperlinkPopover();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Hyperlink</span>
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertPageBreakAtCursor();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-orange-50 hover:border-[#F97316] hover:text-[#EA580C] text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ScissorsLineDashed className="w-3.5 h-3.5" />
                  <span>Page Break</span>
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertSectionBreakAtCursor();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-orange-50 hover:text-[#EA580C] text-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>+ Section Break</span>
                </button>

                <span className="h-4 w-px bg-slate-200 mx-1" />

                <input
                  type="text"
                  value={runningHeader}
                  onChange={(e) => setRunningHeader(e.target.value)}
                  placeholder="Running Header text..."
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs w-36"
                />
                <input
                  type="text"
                  value={runningFooter}
                  onChange={(e) => setRunningFooter(e.target.value)}
                  placeholder="Running Footer text..."
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs w-36"
                />
                <select
                  value={pageNumPosition}
                  onChange={(e) => setPageNumPosition(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                  title="Page Number Alignment"
                >
                  <option value="center">Page # Bottom Center</option>
                  <option value="right">Page # Bottom Right</option>
                  <option value="none">Hide Page #</option>
                </select>
              </>
            )}

            {ribbonTab === 'layout' && (
              <>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium"
                  title="Page Orientation"
                >
                  <option value="portrait">Portrait (21 × 29.7 cm)</option>
                  <option value="landscape">Landscape (29.7 × 21 cm)</option>
                </select>

                <select
                  value={marginsPreset}
                  onChange={(e) => setMarginsPreset(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium"
                  title="Page Margins"
                >
                  <option value="academic">Margins: Academic (1.5&quot; Left, 1&quot; Others)</option>
                  <option value="normal">Margins: Normal (1&quot; All)</option>
                  <option value="narrow">Margins: Narrow (0.5&quot; All)</option>
                  <option value="wide">Margins: Wide (1.5&quot; L/R)</option>
                </select>

                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-200 bg-white">
                  <Columns2 className="w-3.5 h-3.5 text-slate-600" />
                  <select
                    value={columnsCount}
                    onChange={(e) => setColumnsCount(Number(e.target.value))}
                    className="bg-transparent text-xs font-medium outline-none"
                    title="Columns"
                  >
                    <option value={1}>1 Column</option>
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                  </select>
                </div>

                <select
                  value={pageBorderStyle}
                  onChange={(e) => setPageBorderStyle(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium"
                  title="Page Border"
                >
                  <option value="none">Border: None</option>
                  <option value="solid">Border: Thin Solid</option>
                  <option value="double">Border: Double Classic</option>
                  <option value="thick">Border: Thick Box</option>
                </select>
                {pageBorderStyle !== 'none' && (
                  <input
                    type="color"
                    value={pageBorderColor}
                    onChange={(e) => setPageBorderColor(e.target.value)}
                    className="w-6 h-6 rounded border border-slate-200 cursor-pointer"
                    title="Border Color"
                  />
                )}

                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-200 bg-white">
                  <Stamp className="w-3.5 h-3.5 text-slate-600" />
                  <select
                    value={
                      ['', 'DRAFT', 'CONFIDENTIAL', 'SAMPLE', 'APPROVED'].includes(watermarkText)
                        ? watermarkText
                        : 'CUSTOM'
                    }
                    onChange={(e) =>
                      setWatermarkText(e.target.value === 'CUSTOM' ? 'PROJECT REPORT' : e.target.value)
                    }
                    className="bg-transparent text-xs font-medium outline-none"
                    title="Page Watermark"
                  >
                    <option value="">Watermark: None</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                    <option value="SAMPLE">SAMPLE</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="CUSTOM">Custom...</option>
                  </select>
                  {watermarkText && (
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      className="w-24 px-1.5 py-0.5 border-l border-slate-200 text-xs outline-none"
                      placeholder="Watermark"
                    />
                  )}
                </div>
              </>
            )}

            {ribbonTab === 'review' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#F97316]" />
                <input
                  type="text"
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  placeholder="Find word..."
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs w-36"
                />
                <input
                  type="text"
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder="Replace with..."
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs w-36"
                />
                <button
                  type="button"
                  onClick={handleReplaceAll}
                  className="px-2.5 py-1 rounded-lg bg-[#EA580C] text-white font-semibold hover:brightness-105 cursor-pointer"
                >
                  Replace All
                </button>
                {replaceNotice && (
                  <span className="text-[11px] font-semibold text-emerald-700">{replaceNotice}</span>
                )}
              </div>
            )}

            {/* Contextual Table Tools */}
            {insideTableEl && (
              <div className="inline-flex flex-wrap items-center gap-1 ml-1 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-300">
                <span className="text-[10.5px] font-bold text-slate-600">Table:</span>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addTableRow();
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer px-1"
                >
                  +Row
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    deleteTableRow();
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer px-1"
                >
                  -Row
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addTableColumn();
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer px-1"
                >
                  +Col
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    deleteTableColumn();
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer px-1"
                >
                  -Col
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    mergeTableCellRight();
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer px-1"
                  title="Merge active cell with cell on the right"
                >
                  Merge Right
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    splitTableCell();
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer px-1"
                  title="Split merged cell"
                >
                  Split Cell
                </button>
              </div>
            )}

            {/* Contextual Picture / Diagram / Block Relocation & Wrapping Tools */}
            {selectedFigureEl && (
              <div className="inline-flex flex-wrap items-center gap-1 ml-1 px-2 py-0.5 rounded-lg bg-orange-50 border border-[#F97316]/50">
                <span className="text-[10.5px] font-bold text-[#EA580C] capitalize">
                  {selectedBlockKind || 'Block'}:
                </span>
                <button
                  type="button"
                  onClick={() => moveSelectedBlock(-1)}
                  className="px-1 py-0.5 text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] inline-flex items-center gap-0.5 cursor-pointer"
                  title="Move Up / to Previous A4 Page"
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>Prev Page</span>
                </button>
                <button
                  type="button"
                  onClick={() => moveSelectedBlock(1)}
                  className="px-1 py-0.5 text-[11px] font-semibold text-slate-700 hover:text-[#EA580C] inline-flex items-center gap-0.5 cursor-pointer"
                  title="Move Down / to Next A4 Page"
                >
                  <ArrowDown className="w-3 h-3" />
                  <span>Next Page</span>
                </button>
                {(selectedBlockKind === 'diagram' || selectedBlockKind === 'screenshot') && (
                  <>
                    <span className="h-3 w-px bg-orange-200 mx-0.5" />
                    <WrapText className="w-3 h-3 text-[#EA580C]" />
                    <select
                      value={selectedFigureWrap}
                      onChange={(e) => setFigureWrap(e.target.value)}
                      className="text-[11px] bg-white border border-orange-200 rounded px-1 py-0.5 text-slate-700"
                      title="Text Wrapping around Image"
                    >
                      <option value="inline">Inline Center</option>
                      <option value="left">Wrap Left</option>
                      <option value="right">Wrap Right</option>
                    </select>
                    <select
                      value={selectedFigureCrop}
                      onChange={(e) => setFigureCrop(e.target.value)}
                      className="text-[11px] bg-white border border-orange-200 rounded px-1 py-0.5 text-slate-700"
                      title="Image Crop Aspect"
                    >
                      <option value="auto">Crop: Auto</option>
                      <option value="16/9">Crop: 16:9</option>
                      <option value="4/3">Crop: 4:3</option>
                      <option value="1/1">Crop: 1:1</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => resizeSelectedFigure(-0.1)}
                      className="p-0.5 text-slate-700 hover:text-[#EA580C] cursor-pointer"
                      title="Shrink image"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-bold text-slate-700">
                      {Math.round(selectedFigureScale * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => resizeSelectedFigure(0.1)}
                      className="p-0.5 text-slate-700 hover:text-[#EA580C] cursor-pointer"
                      title="Enlarge image"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {(selectedBlockKind === 'screenshot' || selectedBlockKind === 'table') && (
                  <button
                    type="button"
                    onClick={deleteSelectedBlock}
                    className="p-0.5 text-rose-600 hover:text-rose-700 cursor-pointer ml-0.5"
                    title="Delete selected item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Inline Hyperlink Quick Popover */}
        {linkModalOpen && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <Link2 className="w-3.5 h-3.5 text-[#F97316]" />
            <input
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="Link text"
              className="px-2 py-1 rounded-lg border border-slate-200 w-36"
            />
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com"
              className="px-2 py-1 rounded-lg border border-slate-200 w-56"
            />
            <button
              type="button"
              onClick={applyHyperlink}
              className="px-2.5 py-1 rounded-lg bg-[#EA580C] text-white font-semibold cursor-pointer"
            >
              Insert Link
            </button>
            <button
              type="button"
              onClick={() => setLinkModalOpen(false)}
              className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Document Outline Sidebar + Discrete MS Word A4 Desk */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <aside className="xl:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-3 shadow-xs xl:sticky xl:top-36 max-h-[72vh] overflow-y-auto">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
            Document Navigation
          </p>
          <div className="space-y-1">
            {sheets
              .filter((s) => s.kind !== 'chapter-body')
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSheetPage(s.pageNumber)}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs hover:bg-orange-50/70 hover:text-[#EA580C] text-slate-700 flex items-center justify-between gap-2 transition cursor-pointer"
                >
                  <span className="truncate font-medium">{s.title}</span>
                  <span className="text-[10.5px] font-bold text-slate-400">P{s.pageNumber}</span>
                </button>
              ))}
            <div className="border-t border-slate-100 my-1.5" />
            {(report.chapters || []).map((ch) => (
              <button
                key={ch.number}
                type="button"
                onClick={() => scrollToChapter(ch.number)}
                className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-orange-50/70 hover:text-[#EA580C] text-slate-800 truncate transition cursor-pointer"
              >
                {ch.heading}
              </button>
            ))}
          </div>
        </aside>

        {/* Genuine Discrete 21 cm x 29.7 cm A4 Print Layout Sheets */}
        <div className="xl:col-span-9 rounded-2xl bg-slate-300/70 border border-slate-300/80 p-5 sm:p-8 overflow-x-auto">
          <div
            className="flex flex-col items-center gap-7 origin-top"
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
                      if (el) sheetCardRefs.current[sheet.id] = el;
                      else delete sheetCardRefs.current[sheet.id];
                    }}
                    className="a4-page rounded-sm"
                  >
                    <div>
                      {fp.kind === 'cjits-cover' && (
                        <div className="text-center space-y-2">
                          <p className="text-[14pt] font-bold">{fp.data.reportKind}</p>
                          <p className="text-[13pt] font-bold">On</p>
                          <p className="text-[14pt] font-bold px-3 leading-snug">
                            {fp.data.projectTitle}
                          </p>
                          <p className="text-[12pt] italic pt-1">
                            Submitted in partial fulfilment of the Requirements for the award of Degree of
                          </p>
                          <p className="text-[13pt] font-bold">{fp.data.degree}</p>
                          <p className="text-[12pt] italic font-bold">In</p>
                          <p className="text-[13pt] font-bold">{fp.data.department}</p>
                          <p className="text-[12pt] font-bold">By</p>
                          <div className="max-w-[400px] mx-auto pt-1 space-y-1 text-[11pt] font-bold">
                            {fp.data.members.map((m, mi) => (
                              <div key={mi} className="flex justify-between gap-4">
                                <span className="text-left">{m.name}</span>
                                <span>{m.roll}</span>
                              </div>
                            ))}
                          </div>
                          <div className="pt-3 space-y-0.5">
                            <p className="text-[12pt] font-bold">Under the esteemed guidance</p>
                            <p className="text-[12pt] italic font-bold">Of</p>
                            <p className="text-[12pt] font-bold">{fp.data.guideName}</p>
                            <p className="text-[12pt] font-bold">{fp.data.guideDesignation}</p>
                          </div>
                          <div className="flex justify-center py-2">
                            <CjitsCrestSvg className="w-20 h-20" />
                          </div>
                          <div className="space-y-0.5 text-[10.5pt] font-bold">
                            <p>{fp.data.collegeName}</p>
                            <p className="text-[10pt]">{fp.data.collegeAddress}</p>
                            <p>Department of {fp.data.department}</p>
                            <p>{fp.data.academicYear}</p>
                          </div>
                        </div>
                      )}

                      {fp.kind === 'cjits-certificate' && (
                        <div className="space-y-3">
                          <div className="text-center space-y-0.5">
                            <p className="text-[11.5pt] font-bold">{fp.data.collegeName}</p>
                            <p className="text-[10.5pt]">{fp.data.collegeAddress}</p>
                            <p className="text-[10.5pt]">{fp.data.department}</p>
                            <p className="text-[10.5pt]">{fp.data.academicYear}</p>
                            <div className="flex justify-center py-2">
                              <CjitsCrestSvg className="w-20 h-20" />
                            </div>
                          </div>
                          <h2 className="text-center text-[13pt] font-bold underline">CERTIFICATE</h2>
                          <p className="a4-body">{fp.data.body}</p>
                          <div className="pt-14 grid grid-cols-3 gap-2 text-[10pt]">
                            <div>
                              <p className="font-bold">Project Co-Guide</p>
                              <p className="font-bold mt-1">{fp.data.coGuideName}</p>
                              <p>{fp.data.coGuideDesignation}</p>
                            </div>
                            <div className="text-center">
                              <p className="font-bold">Project Guide</p>
                              <p className="font-bold mt-1">{fp.data.guideName}</p>
                              <p>{fp.data.guideDesignation}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold">HOD-CSE</p>
                              <p className="font-bold mt-1">{fp.data.hodName}</p>
                              <p>{fp.data.hodDesignation}</p>
                            </div>
                          </div>
                          <p className="text-center font-bold text-[11pt] pt-10">External Examiner</p>
                        </div>
                      )}

                      {fp.kind === 'cjits-declaration' && (
                        <div className="space-y-3">
                          <div className="text-center space-y-0.5">
                            <p className="text-[11.5pt] font-bold">{fp.data.collegeName}</p>
                            <p className="text-[10.5pt]">{fp.data.collegeAddress}</p>
                            <p className="text-[10.5pt]">{fp.data.department}</p>
                            <div className="flex justify-center py-2">
                              <CjitsCrestSvg className="w-20 h-20" />
                            </div>
                          </div>
                          <h2 className="text-center text-[13pt] font-bold underline">DECLARATION</h2>
                          <p className="a4-body">{fp.data.body}</p>
                          <div className="pt-12 ml-auto max-w-[360px] space-y-1.5 text-[11pt] font-bold">
                            {fp.data.members.map((m, mi) => (
                              <div key={mi} className="flex justify-between gap-4">
                                <span>{m.name}</span>
                                <span>{m.roll}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(fp.kind === 'cjits-acknowledgement' || fp.kind === 'abstract') && (
                        <div>
                          <h2 className="a4-chapter-heading">{fp.title}</h2>
                          <div
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) => {
                              const paras = Array.from(e.currentTarget.querySelectorAll('p'))
                                .map((el) => el.textContent?.trim() || '')
                                .filter(Boolean);
                              if (paras.length) {
                                onUpdateReport({
                                  ...report,
                                  frontPages: report.frontPages.map((item) =>
                                    item.id === fp.id ? { ...item, paragraphs: paras } : item
                                  ),
                                });
                              }
                            }}
                            className="outline-none"
                          >
                            {(fp.paragraphs || []).map((p, idx) => (
                              <p key={idx} className="a4-body">
                                {p}
                              </p>
                            ))}
                          </div>
                          {fp.members && (
                            <div className="pt-6 ml-auto max-w-[360px] space-y-1.5 text-[11pt] font-bold">
                              {fp.members.map((m, mi) => (
                                <div key={mi} className="flex justify-between gap-4">
                                  <span>{m.name}</span>
                                  <span>{m.roll}</span>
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
                          <p className="a4-body">{fp.data.vision}</p>
                          <p className="text-center font-bold text-[12pt] mt-3 mb-1.5">Mission</p>
                          <p className="a4-body">{fp.data.missionIntro}</p>
                          {fp.data.missions.map((m, i) => (
                            <p key={i} className="a4-body pl-3">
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
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                          <p className="text-center font-bold text-[12pt] mt-4 mb-1.5">Mission</p>
                          <ul className="list-disc pl-8 space-y-2 text-[12pt] leading-[1.5]">
                            {fp.data.missionBullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(fp.kind === 'cjits-peo' || fp.kind === 'cjits-pso') && (
                        <div>
                          {renderSideHeader(fp.data)}
                          <h2 className="text-center font-bold text-[13pt] underline mb-6">
                            {fp.title}
                          </h2>
                          <div className="space-y-5">
                            {(fp.kind === 'cjits-peo' ? fp.data.peos : fp.data.psos).map(
                              (item) => (
                                <div key={item.code} className="flex gap-5 text-[12pt] leading-[1.5]">
                                  <span className="font-bold shrink-0">{item.code}</span>
                                  <p className="text-justify">{item.text}</p>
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
                              {fp.data.pos.map((po) => (
                                <tr key={po.code}>
                                  <td className="border border-slate-700 text-center py-0.5 px-1.5">
                                    {po.code}
                                  </td>
                                  <td className="border border-slate-700 py-0.5 px-1.5 text-justify">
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
                return (
                  <div
                    key={sheet.id}
                    id={`a4-page-${sheet.pageNumber}`}
                    ref={(el) => {
                      if (el) sheetCardRefs.current[sheet.id] = el;
                      else delete sheetCardRefs.current[sheet.id];
                    }}
                    className="a4-page rounded-sm"
                  >
                    <div>
                      {sheet.kind === 'toc' && (
                        <h2 className="a4-chapter-heading">TABLE OF CONTENTS</h2>
                      )}
                      <div className="space-y-1.5 text-[11pt] leading-[1.4]">
                        {(sheet.tocRows || []).map((row, rIdx) => (
                          <button
                            key={rIdx}
                            type="button"
                            onClick={() => scrollToSheetPage(row.page)}
                            className={`w-full flex items-baseline gap-2 text-left hover:text-[#EA580C] transition cursor-pointer ${
                              row.level === 0
                                ? 'font-bold pt-1'
                                : row.level === 1
                                ? 'pl-5 font-normal'
                                : 'pl-10 font-normal text-[10.5pt]'
                            }`}
                          >
                            <span className="shrink-0">{row.text}</span>
                            <span className="flex-1 border-b border-dotted border-slate-400 mx-1" />
                            <span className="shrink-0 font-semibold">{row.page}</span>
                          </button>
                        ))}
                      </div>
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
                      if (el) sheetCardRefs.current[sheet.id] = el;
                      else delete sheetCardRefs.current[sheet.id];
                    }}
                    className="a4-page rounded-sm"
                  >
                    <div>
                      <h2 className="a4-chapter-heading">LIST OF FIGURES</h2>
                      <table className="w-full border-collapse border border-slate-700 text-[11pt] leading-[1.35]">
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
                              key={idx}
                              onClick={() => scrollToSheetPage(Number(row[2]))}
                              className="hover:bg-orange-50/60 cursor-pointer transition"
                            >
                              <td className="border border-slate-700 py-1.5 px-2.5 text-center">
                                {row[0]}
                              </td>
                              <td className="border border-slate-700 py-1.5 px-2.5 text-left">
                                {row[1]}
                              </td>
                              <td className="border border-slate-700 py-1.5 px-2.5 text-center">
                                {row[2]}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
                  style={{ ...orientStyle, ...marginStyle, position: 'relative' }}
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
                    contentEditable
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
                    className="a4-sheet-body overflow-hidden focus:outline-none relative z-10"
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

      {/* Live Final A4 PDF Check Modal */}
      {pdfModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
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
        </div>
      )}
    </div>
  );
}
