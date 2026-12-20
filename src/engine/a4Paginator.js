// Exact A4 dimensions: 21 cm x 29.7 cm (8.27 in x 11.69 in | 595.28 x 841.89 pt)
// Margins: Left 1.5 in (108 pt), Top/Right/Bottom 1.0 in (72 pt)
// Usable content area: 415.28 pt wide x 697.89 pt tall
const CONTENT_W_PT = 415.28;
const MAX_BODY_H_PT = 650;
const PULL_BACK_MAX_H_PT = 695; // allows pulling marginal blocks up onto previous A4 sheet without overflowing 700pt body

function estimateLines(text, fontSize = 12, maxW = CONTENT_W_PT) {
  const avgCharW = fontSize * 0.48;
  const charsPerLine = Math.max(24, Math.floor(maxW / avgCharW));
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let lines = 1;
  let curLen = 0;
  for (const w of words) {
    if (curLen === 0) {
      curLen = w.length;
    } else if (curLen + 1 + w.length <= charsPerLine) {
      curLen += 1 + w.length;
    } else {
      lines++;
      curLen = w.length;
    }
  }
  return Math.max(1, lines);
}

function estimateParaH(text, style = {}) {
  const fontSize = style.fontSize || 12;
  const lineSpacing = style.lineSpacing || 1.5;
  const lines = estimateLines(text, fontSize);
  return lines * (fontSize * lineSpacing) + 10;
}

function estimateHeadingH(text, size) {
  const lines = estimateLines(text, size);
  return 16 + lines * (size * 1.35) + 8;
}

function estimateTableH(table) {
  if (!table) return 0;
  const captionH = table.caption ? 24 : 0;
  const rowsCount = 1 + (table.rows?.length || 0);
  const avgRowH = 22;
  return captionH + rowsCount * avgRowH + 14;
}

function estimateDiagramH(diagram) {
  if (!diagram) return 0;
  const scale = diagram.scale || 1;
  const naturalW = diagram.width || 560;
  const naturalH = diagram.height || 300;
  const fitRatio = Math.min((CONTENT_W_PT - 10) / naturalW, (240 * scale) / naturalH, 1);
  const renderedH = Math.min(250 * scale, naturalH * fitRatio);
  return renderedH + 38;
}

function estimateCodeH(codeBlock) {
  const lines = Math.min(26, String(codeBlock?.code || '').split(/\r?\n/).length);
  return 26 + lines * 11 + 14;
}

/**
 * Splits the full report into discrete 21 cm x 29.7 cm A4 sheets for the Mini MS Word Editor.
 * Supports directional page flow overrides: 'next' (push forward) and 'pull' (pull back onto previous sheet).
 */
export function paginateReportIntoA4Sheets(report) {
  if (!report) return [];

  const sheets = [];

  (report.frontPages || []).forEach((fp) => {
    sheets.push({
      id: `sheet-fp-${fp.id}`,
      kind: 'front',
      frontPage: fp,
      pageNumber: sheets.length + 1,
      title: fp.title || `Page ${sheets.length + 1}`,
    });
  });

  const tocStartIdx = sheets.length;
  sheets.push({
    id: 'sheet-toc-1',
    kind: 'toc',
    tocRows: [],
    pageNumber: sheets.length + 1,
    title: 'TABLE OF CONTENTS',
  });
  const totalTocItems = (report.chapters || []).reduce((n, c) => n + 1 + (c.sections?.length || 0), 0);
  const hasToc2 = totalTocItems > 24;
  if (hasToc2) {
    sheets.push({
      id: 'sheet-toc-2',
      kind: 'toc-cont',
      tocRows: [],
      pageNumber: sheets.length + 1,
      title: 'TABLE OF CONTENTS (CONT.)',
    });
  }

  const lofIdx = sheets.length;
  sheets.push({
    id: 'sheet-lof',
    kind: 'lof',
    lofRows: [],
    pageNumber: sheets.length + 1,
    title: 'LIST OF FIGURES',
  });

  const realTocRows = [];
  const realLofRows = [];

  let currentSheet = null;
  let usedH = 0;

  const pushNewChapterSheet = (title) => {
    currentSheet = {
      id: `sheet-ch-${sheets.length + 1}`,
      kind: 'chapter-body',
      blocks: [],
      pageNumber: sheets.length + 1,
      title,
    };
    sheets.push(currentSheet);
    usedH = 0;
  };

  const limitForFlow = (flow) => (flow === 'pull' ? PULL_BACK_MAX_H_PT : MAX_BODY_H_PT);

  const shouldBreak = (neededH, flow) => {
    if (flow === 'next') return usedH > 20;
    if (flow === 'pull') return usedH + neededH > PULL_BACK_MAX_H_PT;
    return usedH + neededH > MAX_BODY_H_PT;
  };

  for (const ch of report.chapters || []) {
    const chFlow = ch.pageFlow || 'next';
    const firstSec = ch.sections?.[0];
    const minNeededForPull = firstSec ? 44 + 24 + 22 : 50;
    if (!currentSheet || chFlow !== 'pull' || usedH + minNeededForPull > PULL_BACK_MAX_H_PT) {
      pushNewChapterSheet(ch.heading);
    }
    const chPageNum = currentSheet.pageNumber;
    realTocRows.push({ text: ch.heading, page: chPageNum, level: 0 });

    currentSheet.blocks.push({
      id: `ch-${ch.number}`,
      type: 'chapter-heading',
      chapterNum: ch.number,
      text: ch.heading,
      pageFlow: chFlow,
    });
    usedH += 44;

    for (let secIdx = 0; secIdx < (ch.sections || []).length; secIdx++) {
      const sec = ch.sections[secIdx];
      const rawSecFlow = sec.pageFlow || (sec.pageBreakBefore ? 'next' : 'auto');
      const secFlow = secIdx === 0 && chFlow === 'pull' && rawSecFlow === 'auto' ? 'pull' : rawSecFlow;
      const firstPara = sec.paragraphs?.[0];
      const firstParaH = firstPara ? Math.min(82, estimateParaH(firstPara, sec.paraStyles?.[0])) : 72;
      const headingH = estimateHeadingH(sec.heading, 14);

      if (secFlow === 'next') {
        if (usedH > 44) pushNewChapterSheet(ch.heading);
      } else if (secFlow === 'pull') {
        if (usedH + headingH + 24 > PULL_BACK_MAX_H_PT) pushNewChapterSheet(ch.heading);
      } else if (usedH + headingH + firstParaH > MAX_BODY_H_PT) {
        if (usedH > 46) pushNewChapterSheet(ch.heading);
      }

      realTocRows.push({ text: sec.heading, page: currentSheet.pageNumber, level: 1 });
      currentSheet.blocks.push({
        id: `sec-h-${ch.number}-${sec.id}`,
        type: 'section-heading',
        chapterNum: ch.number,
        secId: sec.id,
        text: sec.heading,
        pageFlow: secFlow,
      });
      usedH += headingH;

      (sec.paragraphs || []).forEach((p, pIdx) => {
        const style = sec.paraStyles?.[pIdx] || {};
        const rawPFlow = style.pageFlow || 'auto';
        const pFlow =
          secIdx === 0 && pIdx === 0 && chFlow === 'pull' && rawPFlow === 'auto' ? 'pull' : rawPFlow;
        const pH = estimateParaH(p, style);

        if (pFlow === 'next') {
          if (usedH > 20) pushNewChapterSheet(ch.heading);
        } else if (pFlow === 'pull') {
          if (usedH + Math.min(pH, 42) > PULL_BACK_MAX_H_PT) pushNewChapterSheet(ch.heading);
        } else {
          if (usedH + Math.min(pH, 92) > MAX_BODY_H_PT || (pH <= 140 && usedH + pH > MAX_BODY_H_PT)) {
            pushNewChapterSheet(ch.heading);
          }
        }

        currentSheet.blocks.push({
          id: `para-${ch.number}-${sec.id}-${pIdx}`,
          type: 'paragraph',
          chapterNum: ch.number,
          secId: sec.id,
          paraIdx: pIdx,
          text: p,
          style,
          pageFlow: pFlow,
        });
        usedH += pH;
      });

      if (sec.diagram) {
        const dFlow = sec.diagram.pageFlow || (sec.diagram.pageBreakBefore ? 'next' : 'auto');
        let dH = estimateDiagramH(sec.diagram);
        if (dFlow === 'pull') {
          const avail = PULL_BACK_MAX_H_PT - usedH;
          if (avail < 120) pushNewChapterSheet(ch.heading);
          else dH = Math.min(dH, avail);
        } else if (shouldBreak(dH, dFlow) && usedH > 46) {
          pushNewChapterSheet(ch.heading);
        }
        currentSheet.blocks.push({
          id: `diag-${ch.number}-${sec.id}`,
          type: 'diagram',
          chapterNum: ch.number,
          secId: sec.id,
          diagram: sec.diagram,
          pageFlow: dFlow,
        });
        usedH += dH;
        realLofRows.push([
          sec.diagram.figureNumber.replace(/^Fig\s*/i, ''),
          sec.diagram.title,
          String(currentSheet.pageNumber),
        ]);
      }

      if (sec.table) {
        const tFlow = sec.table.pageFlow || 'auto';
        const tH = estimateTableH(sec.table);
        if (tFlow === 'next' && usedH > 20) {
          pushNewChapterSheet(ch.heading);
        } else if (tFlow !== 'pull' && tH <= MAX_BODY_H_PT - 20 && usedH + tH > limitForFlow(tFlow)) {
          if (usedH > 46) pushNewChapterSheet(ch.heading);
        }
        currentSheet.blocks.push({
          id: `tbl-${ch.number}-${sec.id}`,
          type: 'table',
          chapterNum: ch.number,
          secId: sec.id,
          table: sec.table,
          pageFlow: tFlow,
        });
        usedH += Math.min(tH, MAX_BODY_H_PT - 40);
        if (ch.number === 4 || ch.number === 7) {
          realLofRows.push([
            `${ch.number}.${sec.id.split('.')[1] || '1'}`,
            sec.table.caption || sec.heading,
            String(currentSheet.pageNumber),
          ]);
        }
      }

      if (sec.codeBlocks) {
        sec.codeBlocks.forEach((cb, cbIdx) => {
          const cFlow = cb.pageFlow || 'auto';
          const cH = estimateCodeH(cb);
          if (cFlow === 'next' && usedH > 20) {
            pushNewChapterSheet(ch.heading);
          } else if (cFlow !== 'pull' && cH <= MAX_BODY_H_PT - 30 && usedH + cH > MAX_BODY_H_PT) {
            if (usedH > 46) pushNewChapterSheet(ch.heading);
          }
          currentSheet.blocks.push({
            id: `code-${ch.number}-${sec.id}-${cbIdx}`,
            type: 'code',
            chapterNum: ch.number,
            secId: sec.id,
            codeIdx: cbIdx,
            codeBlock: cb,
            pageFlow: cFlow,
          });
          usedH += cH;
        });
      }

      if (sec.screenshots?.length) {
        sec.screenshots.forEach((sc, scIdx) => {
          const scFlow = sc.pageFlow || 'auto';
          let scH = 220 * (sc.scale || 1) + 34;
          if (scFlow === 'pull') {
            const avail = PULL_BACK_MAX_H_PT - usedH;
            if (avail < 120) pushNewChapterSheet(ch.heading);
            else scH = Math.min(scH, avail);
          } else if (shouldBreak(scH, scFlow) && usedH > 46) {
            pushNewChapterSheet(ch.heading);
          }
          currentSheet.blocks.push({
            id: `sc-${ch.number}-${sec.id}-${scIdx}`,
            type: 'screenshot',
            chapterNum: ch.number,
            secId: sec.id,
            scIdx,
            screenshot: sc,
            pageFlow: scFlow,
          });
          usedH += scH;
          realLofRows.push([
            `8.1.${scIdx + 1}`,
            sc.caption || sc.name || `Output Screen ${scIdx + 1}`,
            String(currentSheet.pageNumber),
          ]);
        });
      }

      for (const sub of sec.subsections || []) {
        const subFlow = sub.pageFlow || (sub.pageBreakBefore ? 'next' : 'auto');
        const subPara = sub.paragraphs?.[0];
        const subFirstH = subPara ? Math.min(82, estimateParaH(subPara, sub.paraStyles?.[0])) : 72;
        const subH = estimateHeadingH(sub.heading, 12);

        if (subFlow === 'next') {
          if (usedH > 44) pushNewChapterSheet(ch.heading);
        } else if (subFlow === 'pull') {
          if (usedH + subH + 24 > PULL_BACK_MAX_H_PT) pushNewChapterSheet(ch.heading);
        } else if (usedH + subH + subFirstH > MAX_BODY_H_PT) {
          if (usedH > 46) pushNewChapterSheet(ch.heading);
        }

        realTocRows.push({ text: sub.heading, page: currentSheet.pageNumber, level: 2 });
        currentSheet.blocks.push({
          id: `sub-h-${ch.number}-${sec.id}-${sub.id}`,
          type: 'subsection-heading',
          chapterNum: ch.number,
          secId: sec.id,
          subId: sub.id,
          text: sub.heading,
          pageFlow: subFlow,
        });
        usedH += subH;

        (sub.paragraphs || []).forEach((p, pIdx) => {
          const style = sub.paraStyles?.[pIdx] || {};
          const pFlow = style.pageFlow || 'auto';
          const pH = estimateParaH(p, style);

          if (pFlow === 'next') {
            if (usedH > 20) pushNewChapterSheet(ch.heading);
          } else if (pFlow === 'pull') {
            if (usedH + Math.min(pH, 54) > PULL_BACK_MAX_H_PT) pushNewChapterSheet(ch.heading);
          } else if (pH <= 140 && usedH + pH > MAX_BODY_H_PT) {
            pushNewChapterSheet(ch.heading);
          }

          currentSheet.blocks.push({
            id: `sub-para-${ch.number}-${sec.id}-${sub.id}-${pIdx}`,
            type: 'paragraph',
            chapterNum: ch.number,
            secId: sec.id,
            subId: sub.id,
            paraIdx: pIdx,
            text: p,
            style,
            pageFlow: pFlow,
          });
          usedH += pH;
        });

        if (sub.diagram) {
          const sdFlow = sub.diagram.pageFlow || (sub.diagram.pageBreakBefore ? 'next' : 'auto');
          let dH = estimateDiagramH(sub.diagram);
          if (sdFlow === 'pull') {
            const avail = PULL_BACK_MAX_H_PT - usedH;
            if (avail < 120) pushNewChapterSheet(ch.heading);
            else dH = Math.min(dH, avail);
          } else if (shouldBreak(dH, sdFlow) && usedH > 46) {
            pushNewChapterSheet(ch.heading);
          }
          currentSheet.blocks.push({
            id: `sub-diag-${ch.number}-${sec.id}-${sub.id}`,
            type: 'diagram',
            chapterNum: ch.number,
            secId: sec.id,
            subId: sub.id,
            diagram: sub.diagram,
            pageFlow: sdFlow,
          });
          usedH += dH;
          realLofRows.push([
            sub.diagram.figureNumber.replace(/^Fig\s*/i, ''),
            sub.diagram.title,
            String(currentSheet.pageNumber),
          ]);
        }
      }
    }
  }

  if (hasToc2) {
    sheets[tocStartIdx].tocRows = realTocRows.slice(0, 26);
    sheets[tocStartIdx + 1].tocRows = realTocRows.slice(26);
  } else {
    sheets[tocStartIdx].tocRows = realTocRows;
  }

  sheets[lofIdx].lofRows = realLofRows.length
    ? realLofRows
    : (report.listOfFigures || []).map((f) => [f.slNo, f.content, String(f.pageNo)]);

  return sheets;
}
