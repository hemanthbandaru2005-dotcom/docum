import { clampDiagramScale } from './diagramLayout.js';

/**
 * Converts live MS-Word-style discrete A4 sheet bodies back into
 * structured chapter/block entries for 1:1 PDF and DOCX export.
 */
export function extractChaptersFromSheetBodies(sheetBodyEls, baseReport) {
  if (!sheetBodyEls?.length || !baseReport) return baseReport?.chapters || [];

  const diagramMap = new Map();
  const tableMap = new Map();
  const codeMap = new Map();
  const screenshotMap = new Map();

  (baseReport.diagrams || []).forEach((d) => diagramMap.set(d.id, d));
  (baseReport.screenshots || []).forEach((sc, idx) => screenshotMap.set(String(idx), sc));

  (baseReport.chapters || []).forEach((ch) => {
    (ch.sections || []).forEach((sec) => {
      if (sec.diagram) diagramMap.set(`${ch.number}:${sec.id}`, sec.diagram);
      if (sec.table) tableMap.set(`${ch.number}:${sec.id}`, sec.table);
      (sec.codeBlocks || []).forEach((cb, ci) => codeMap.set(`${ch.number}:${sec.id}:${ci}`, cb));
      (sec.screenshots || []).forEach((sc, si) => screenshotMap.set(`${ch.number}:${sec.id}:${si}`, sc));
      (sec.subsections || []).forEach((sub) => {
        if (sub.diagram) diagramMap.set(`${ch.number}:${sec.id}:${sub.id}`, sub.diagram);
      });
    });
  });

  const chapters = [];
  let curChapter = null;
  let curSection = null;
  let curSub = null;
  let pendingBreak = false;
  let pendingAutoBreak = false;

  const ensureChapter = (title = '1. PROJECT CONTENT') => {
    if (!curChapter) {
      curChapter = { number: chapters.length + 1, heading: title, sections: [] };
      chapters.push(curChapter);
    }
    return curChapter;
  };

  const ensureSection = (title = 'Section') => {
    const ch = ensureChapter();
    if (!curSection) {
      curSection = {
        id: `${ch.number}.${ch.sections.length + 1}`,
        heading: title,
        paragraphs: [],
        paraStyles: {},
        subsections: [],
      };
      ch.sections.push(curSection);
    }
    return curSection;
  };

  const pushBreakFlag = (targetObj, node = null) => {
    const wantsPull = node?.getAttribute?.('data-pull') === 'true';
    const nodeAutoBreak = node?.getAttribute?.('data-auto-break') === 'true';
    if (pendingBreak && targetObj) {
      targetObj.pageBreakBefore = true;
      targetObj.pageFlow = 'next';
      targetObj.autoBreak = false;
      pendingBreak = false;
      pendingAutoBreak = false;
    } else if ((pendingAutoBreak || nodeAutoBreak) && targetObj) {
      targetObj.pageBreakBefore = false;
      targetObj.pageFlow = 'auto';
      targetObj.autoBreak = true;
      pendingAutoBreak = false;
    } else if (wantsPull && targetObj) {
      targetObj.pageBreakBefore = false;
      targetObj.pageFlow = 'pull';
    }
  };

  for (const sheetBodyEl of sheetBodyEls) {
    if (!sheetBodyEl) continue;
    const isExplicit = sheetBodyEl.getAttribute?.('data-explicit-break') === 'true';
    const isAuto = !isExplicit && sheetBodyEl.getAttribute?.('data-auto-break') === 'true';
    if (isExplicit) {
      pendingBreak = true;
      pendingAutoBreak = false;
    } else if (isAuto) {
      pendingAutoBreak = true;
    }

    const children = Array.from(sheetBodyEl.children || []);
    for (const node of children) {
      const role = node.getAttribute?.('data-role') || '';

      if (role === 'chapter' || node.tagName === 'H2') {
        const text = node.textContent?.trim();
        if (!text) continue;
        const numMatch = text.match(/^(\d+)\./);
        const wantsPull = node.getAttribute?.('data-pull') === 'true';
        curChapter = {
          number: numMatch ? Number(numMatch[1]) : chapters.length + 1,
          heading: text,
          pageFlow: wantsPull ? 'pull' : 'next',
          hasDomLayout: true,
          sections: [],
        };
        chapters.push(curChapter);
        curSection = null;
        curSub = null;
        pendingBreak = false;
        pendingAutoBreak = false;
        continue;
      }

      if (role === 'section' || node.tagName === 'H3') {
        const text = node.textContent?.trim();
        if (!text) continue;
        const ch = ensureChapter();
        curSection = {
          id: node.getAttribute('data-sec-id') || `${ch.number}.${ch.sections.length + 1}`,
          heading: text,
          paragraphs: [],
          paraStyles: {},
          subsections: [],
        };
        pushBreakFlag(curSection, node);
        ch.sections.push(curSection);
        curSub = null;
        continue;
      }

      if (role === 'subsection' || node.tagName === 'H4') {
        const text = node.textContent?.trim();
        if (!text) continue;
        const sec = ensureSection();
        curSub = {
          id: node.getAttribute('data-sub-id') || `${sec.id}.${(sec.subsections || []).length + 1}`,
          heading: text,
          paragraphs: [],
          paraStyles: {},
        };
        pushBreakFlag(curSub, node);
        sec.subsections.push(curSub);
        continue;
      }

      if (role === 'diagram') {
        const key = node.getAttribute('data-diagram-key');
        const baseDiag = diagramMap.get(key) || diagramMap.get(node.getAttribute('data-diagram-id'));
        if (baseDiag) {
          const scale = clampDiagramScale(parseFloat(node.getAttribute('data-scale') || '1') || 1);
          const wantsPull = node.getAttribute?.('data-pull') === 'true';
          const wrap = node.getAttribute('data-wrap') || baseDiag.wrap || 'inline';
          const crop = node.getAttribute('data-crop') || baseDiag.crop || 'auto';
          const natW = parseFloat(node.getAttribute('data-nat-w') || '') || baseDiag.width;
          const natH = parseFloat(node.getAttribute('data-nat-h') || '') || baseDiag.height;
          const capEl = node.querySelector('.a4-caption');
          const rawTitle = capEl?.textContent?.replace(/^Fig\s+[\d.]+:\s*/i, '').trim() || '';
          const diagObj = {
            ...baseDiag,
            title: rawTitle || baseDiag.title,
            width: natW,
            height: natH,
            scale,
            wrap,
            crop,
            pageBreakBefore: pendingBreak,
            autoBreak: !pendingBreak && (pendingAutoBreak || node.getAttribute?.('data-auto-break') === 'true'),
            pageFlow: pendingBreak ? 'next' : pendingAutoBreak ? 'auto' : wantsPull ? 'pull' : 'auto',
          };
          pendingBreak = false;
          pendingAutoBreak = false;
          if (curSub) {
            curSub.diagram = diagObj;
          } else {
            ensureSection().diagram = diagObj;
          }
        }
        continue;
      }

      if (role === 'table') {
        const key = node.getAttribute('data-table-key');
        const baseTbl = tableMap.get(key);
        const tableEl = node.querySelector('table');
        const wantsPull = node.getAttribute?.('data-pull') === 'true';
        if (baseTbl || tableEl) {
          const headers = tableEl
            ? Array.from(tableEl.querySelectorAll('thead th')).map((th) => th.textContent?.trim() || '')
            : baseTbl.headers;
          const rows = tableEl
            ? Array.from(tableEl.querySelectorAll('tbody tr')).map((tr) =>
                Array.from(tr.querySelectorAll('td')).map((td) => td.textContent?.trim() || '')
              )
            : baseTbl.rows;
          const capEl = node.querySelector('[data-table-caption="true"]');
          ensureSection().table = {
            caption: capEl?.textContent?.trim() || baseTbl?.caption || '',
            headers,
            rows,
            autoBreak: !pendingBreak && (pendingAutoBreak || node.getAttribute?.('data-auto-break') === 'true'),
            pageFlow: pendingBreak ? 'next' : pendingAutoBreak ? 'auto' : wantsPull ? 'pull' : 'auto',
          };
          pendingBreak = false;
          pendingAutoBreak = false;
        }
        continue;
      }

      if (role === 'code') {
        const key = node.getAttribute('data-code-key');
        const baseCode = codeMap.get(key);
        const preEl = node.querySelector('pre');
        const titleEl = node.querySelector('[data-code-title="true"]');
        const wantsPull = node.getAttribute?.('data-pull') === 'true';
        const sec = ensureSection();
        sec.codeBlocks = sec.codeBlocks || [];
        sec.codeBlocks.push({
          title: titleEl?.textContent?.trim() || baseCode?.title || 'Code Listing',
          code: preEl?.textContent || baseCode?.code || '',
          autoBreak: !pendingBreak && (pendingAutoBreak || node.getAttribute?.('data-auto-break') === 'true'),
          pageFlow: pendingBreak ? 'next' : pendingAutoBreak ? 'auto' : wantsPull ? 'pull' : 'auto',
        });
        pendingBreak = false;
        pendingAutoBreak = false;
        continue;
      }

      if (role === 'screenshot') {
        const key = node.getAttribute('data-screenshot-key');
        const baseSc = screenshotMap.get(key);
        const imgEl = node.querySelector('img');
        const capEl = node.querySelector('.a4-caption');
        const wantsPull = node.getAttribute?.('data-pull') === 'true';
        const rawCap = capEl?.textContent?.replace(/^Fig\s+[\d.]+:\s*/i, '').trim() || '';
        const scPayload = baseSc
          ? { ...baseSc, caption: rawCap || baseSc.caption }
          : imgEl?.getAttribute('src')
          ? {
              dataUrl: imgEl.getAttribute('src'),
              caption: rawCap || imgEl.getAttribute('alt') || 'Inserted Figure',
              name: imgEl.getAttribute('alt') || 'Inserted Figure',
            }
          : null;
        if (scPayload) {
          const scale = clampDiagramScale(parseFloat(node.getAttribute('data-scale') || '1') || 1);
          const wrap = node.getAttribute('data-wrap') || scPayload.wrap || 'inline';
          const crop = node.getAttribute('data-crop') || scPayload.crop || 'auto';
          const natW =
            parseFloat(node.getAttribute('data-nat-w') || '') ||
            imgEl?.naturalWidth ||
            scPayload.width ||
            640;
          const natH =
            parseFloat(node.getAttribute('data-nat-h') || '') ||
            imgEl?.naturalHeight ||
            scPayload.height ||
            360;
          const sec = ensureSection();
          sec.screenshots = sec.screenshots || [];
          sec.screenshots.push({
            ...scPayload,
            width: natW,
            height: natH,
            scale,
            wrap,
            crop,
            autoBreak: !pendingBreak && (pendingAutoBreak || node.getAttribute?.('data-auto-break') === 'true'),
            pageFlow: pendingBreak ? 'next' : pendingAutoBreak ? 'auto' : wantsPull ? 'pull' : 'auto',
          });
          pendingBreak = false;
          pendingAutoBreak = false;
        }
        continue;
      }

      if (node.tagName === 'UL' || node.tagName === 'OL') {
        const items = Array.from(node.querySelectorAll('li'));
        const isOrdered = node.tagName === 'OL';
        const target = curSub || ensureSection();
        target.paraStyles = target.paraStyles || {};
        items.forEach((li, liIdx) => {
          const liText = li.textContent?.replace(/\u00A0/g, ' ').trim();
          if (!liText) return;
          const idx = target.paragraphs.length;
          const prefix = isOrdered ? `${liIdx + 1}. ` : '• ';
          target.paragraphs.push(
            liText.startsWith('•') || /^\d+\.\s/.test(liText) ? liText : `${prefix}${liText}`
          );
          target.paraStyles[idx] = {
            fontSize: parseFloat(li.style?.fontSize || node.style?.fontSize || '12') || 12,
            lineSpacing: parseFloat(li.style?.lineHeight || node.style?.lineHeight || '1.5') || 1.5,
            align: 'left',
            listType: isOrdered ? 'ol' : 'ul',
            ...(pendingBreak ? { pageFlow: 'next' } : {}),
          };
          pendingBreak = false;
        });
        continue;
      }

      const rawText = node.textContent || '';
      const trimmed = rawText.replace(/\u200B/g, '').replace(/\u00A0/g, ' ').trim();
      const hasBr = Boolean(node.querySelector?.('br'));
      if (!trimmed && node.tagName !== 'P' && !hasBr) continue;
      const target = curSub || ensureSection();
      const idx = target.paragraphs.length;

      const inlineFontSize = parseFloat(node.style?.fontSize || '12') || 12;
      const inlineLineHeight = parseFloat(node.style?.lineHeight || '1.5') || 1.5;
      const inlineAlign = node.style?.textAlign || 'justify';
      const inlineFontFamily = node.style?.fontFamily || '';
      const inlineFontWeight = node.style?.fontWeight || '';
      const inlineFontStyle = node.style?.fontStyle || '';
      const inlineColor = node.style?.color || '';
      const inlineBg = node.style?.backgroundColor || '';
      const inlineBorder = node.style?.border || '';
      const inlineBorderBottom = node.style?.borderBottom || '';
      const inlineBorderLeft = node.style?.borderLeft || '';
      const inlinePadding = node.style?.padding || '';
      const inlinePaddingLeft = node.style?.paddingLeft || '';
      const hasInlineFormatting = Boolean(
        trimmed &&
          node.querySelector?.('b, strong, i, em, u, s, strike, sub, sup, font, span, a, mark, br')
      );
      const safeHtml = hasInlineFormatting ? node.innerHTML : '';
      const wantsPull = node.getAttribute?.('data-pull') === 'true';
      const nodeAutoBreak = pendingAutoBreak || node.getAttribute?.('data-auto-break') === 'true';
      const isContinuation = node.getAttribute?.('data-continuation') === 'true';

      target.paragraphs.push(trimmed || ' ');
      target.paraStyles = target.paraStyles || {};
      target.paraStyles[idx] = {
        fontSize: inlineFontSize,
        lineSpacing: inlineLineHeight,
        align: inlineAlign,
        ...(inlineFontFamily ? { fontFamily: inlineFontFamily } : {}),
        ...(inlineFontWeight ? { fontWeight: inlineFontWeight } : {}),
        ...(inlineFontStyle ? { fontStyle: inlineFontStyle } : {}),
        ...(inlineColor ? { color: inlineColor } : {}),
        ...(inlineBg ? { backgroundColor: inlineBg } : {}),
        ...(inlineBorder ? { border: inlineBorder } : {}),
        ...(inlineBorderBottom ? { borderBottom: inlineBorderBottom } : {}),
        ...(inlineBorderLeft ? { borderLeft: inlineBorderLeft } : {}),
        ...(inlinePadding ? { padding: inlinePadding } : {}),
        ...(inlinePaddingLeft ? { paddingLeft: inlinePaddingLeft } : {}),
        ...(safeHtml ? { html: safeHtml } : {}),
        ...(isContinuation ? { isContinuation: true } : {}),
        ...(pendingBreak
          ? { pageFlow: 'next' }
          : nodeAutoBreak
          ? { autoBreak: true, pageFlow: 'auto' }
          : wantsPull
          ? { pageFlow: 'pull' }
          : {}),
      };
      pendingBreak = false;
      pendingAutoBreak = false;
    }
  }

  return chapters.length > 0 ? chapters : baseReport.chapters;
}

export function extractChaptersFromWordDom(editorEl, baseReport) {
  return extractChaptersFromSheetBodies(editorEl ? [editorEl] : [], baseReport);
}
