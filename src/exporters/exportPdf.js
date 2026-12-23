import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getCjitsLogoAsset } from '../assets/cjitsCrest.js';
import {
  computeDiagramBox,
  prepareExportDiagramImage,
  WRAP_GAP_PT,
} from '../engine/diagramLayout.js';

// Strict A4 dimensions in PDF points (210mm x 297mm)
const A4_W = 595.28;
const A4_H = 841.89;
const M_TOP = 72;    // 1.0 inch
const M_BOTTOM = 72; // 1.0 inch
const M_RIGHT = 72;  // 1.0 inch
const M_LEFT = 108;  // 1.5 inch binding margin
const CONTENT_W = A4_W - M_LEFT - M_RIGHT; // 415.28 pt
const PAGE_BODY_TOP = A4_H - M_TOP;
const PAGE_BODY_BOTTOM = M_BOTTOM;
const MAX_BODY_H = PAGE_BODY_TOP - PAGE_BODY_BOTTOM; // 697.89 pt

function toWinAnsi(text) {
  return String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\t/g, '  ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function wrapText(text, font, size, maxWidth) {
  const words = toWinAnsi(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function exportReportToPdf(report) {
  const pdfDoc = await PDFDocument.create();
  const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const courier = await pdfDoc.embedFont(StandardFonts.Courier);

  let logoImage = null;
  const logoAsset = await getCjitsLogoAsset();
  if (logoAsset?.bytes) {
    try {
      logoImage = await pdfDoc.embedJpg(logoAsset.bytes);
    } catch {
      try {
        logoImage = await pdfDoc.embedPng(logoAsset.bytes);
      } catch {
        logoImage = null;
      }
    }
  }

  const ink = rgb(0.06, 0.08, 0.12);
  const muted = rgb(0.32, 0.36, 0.44);
  const borderCol = rgb(0.3, 0.34, 0.4);
  const headerFill = rgb(0.95, 0.96, 0.98);
  const navy = rgb(0.11, 0.1, 0.56);

  const pages = [];
  let page = null;
  let y = PAGE_BODY_TOP;
  let wrapRect = null; // { x, yTop, yBottom, side, textX, textW }

  function clearWrapIfPassed() {
    if (wrapRect && y <= wrapRect.yBottom) {
      wrapRect = null;
    }
  }

  function flushWrap() {
    if (wrapRect) {
      y = Math.min(y, wrapRect.yBottom - 8);
      wrapRect = null;
    }
  }

  function newPage() {
    page = pdfDoc.addPage([A4_W, A4_H]);
    y = PAGE_BODY_TOP;
    wrapRect = null;
    pages.push(page);
    return page;
  }

  function remainingSpace() {
    return y - PAGE_BODY_BOTTOM;
  }

  function ensureSpace(neededHeight) {
    if (!page || remainingSpace() < neededHeight) {
      newPage();
    }
  }

  function drawLogo(x, topY, size = 62) {
    if (logoImage) {
      page.drawImage(logoImage, { x, y: topY - size, width: size, height: size });
    } else {
      const cx = x + size / 2;
      const cy = topY - size / 2;
      page.drawCircle({ x: cx, y: cy, size: size / 2, borderColor: navy, borderWidth: 4 });
      page.drawCircle({ x: cx, y: cy, size: size / 2 - 7, borderColor: rgb(0.7, 0.1, 0.1), borderWidth: 1.5 });
      const label = 'CJITS';
      const w = timesBold.widthOfTextAtSize(label, 9);
      page.drawText(label, { x: cx - w / 2, y: cy - 3, size: 9, font: timesBold, color: navy });
    }
  }

  function drawCenteredText(text, font, size, color = ink, extraGap = 5, underline = false, allowAutoBreak = true) {
    const lines = wrapText(text, font, size, CONTENT_W);
    const leading = size * 1.35;
    if (allowAutoBreak) {
      ensureSpace(lines.length * leading);
    }
    lines.forEach((line) => {
      if (allowAutoBreak) ensureSpace(leading);
      const w = font.widthOfTextAtSize(line, size);
      const tx = M_LEFT + Math.max(0, (CONTENT_W - w) / 2);
      page.drawText(line, { x: tx, y, size, font, color });
      if (underline) {
        page.drawLine({
          start: { x: tx, y: y - 2 },
          end: { x: tx + w, y: y - 2 },
          thickness: 0.8,
          color,
        });
      }
      y -= leading;
    });
    y -= extraGap;
  }

  function measureParagraphHeight(text, size = 12) {
    const lines = wrapText(text, times, size, CONTENT_W);
    return lines.length * (size * 1.5) + 8;
  }

  function drawJustifiedParagraph(text, size = 12, allowSplit = true, style = {}) {
    const fSize = style.fontSize || size;
    const lSpacing = style.lineSpacing || 1.5;
    const align = style.align || 'justify';
    const pFlow = style.pageFlow || 'auto';
    const leading = fSize * lSpacing;

    if (!String(text || '').trim()) {
      if (allowSplit && pFlow === 'next' && y < PAGE_BODY_TOP - 20) {
        newPage();
      } else if (remainingSpace() >= leading) {
        y -= leading;
      }
      clearWrapIfPassed();
      return;
    }

    clearWrapIfPassed();
    const firstPassW = wrapRect ? wrapRect.textW : CONTENT_W;
    const estLines = wrapText(text, times, fSize, firstPassW);
    if (estLines.length === 0) return;
    const totalH = estLines.length * leading;

    if (allowSplit && pFlow === 'next' && y < PAGE_BODY_TOP - 20) {
      newPage();
    } else if (!allowSplit || pFlow === 'pull') {
      if (allowSplit && y - Math.min(totalH, 2 * leading) < 44) {
        newPage();
      }
    } else if (estLines.length <= 3) {
      if (remainingSpace() < totalH) {
        newPage();
      }
    } else {
      if (remainingSpace() < 2 * leading) {
        newPage();
      }
    }

    // Wrap words dynamically so lines widen cleanly once y flows below wrapRect.yBottom
    let remainingWords = toWinAnsi(text).split(/\s+/).filter(Boolean);
    const wordChunks = [];
    while (remainingWords.length > 0) {
      clearWrapIfPassed();
      const activeX = wrapRect ? wrapRect.textX : M_LEFT;
      const activeW = wrapRect ? wrapRect.textW : CONTENT_W;

      let line = '';
      let consumed = 0;
      for (let wi = 0; wi < remainingWords.length; wi++) {
        const w = remainingWords[wi];
        const candidate = line ? `${line} ${w}` : w;
        if (times.widthOfTextAtSize(candidate, fSize) <= activeW) {
          line = candidate;
          consumed = wi + 1;
        } else {
          if (!line) {
            // Single long token exceeds active width: split character by character
            let chunk = '';
            for (const ch of w) {
              if (times.widthOfTextAtSize(chunk + ch, fSize) <= activeW) chunk += ch;
              else break;
            }
            line = chunk || w;
            if (chunk && chunk.length < w.length) {
              remainingWords[wi] = w.slice(chunk.length);
              consumed = wi;
            } else {
              consumed = wi + 1;
            }
          }
          break;
        }
      }
      remainingWords = remainingWords.slice(consumed);
      wordChunks.push({ line, activeX, activeW, isLast: remainingWords.length === 0 });

      if (allowSplit) {
        const floorY = pFlow === 'pull' ? 44 : PAGE_BODY_BOTTOM;
        if (y - leading < floorY) {
          newPage();
        }
      }

      const lineW = times.widthOfTextAtSize(line, fSize);
      const words = line.split(' ');
      if (align === 'center') {
        page.drawText(line, { x: activeX + Math.max(0, (activeW - lineW) / 2), y, size: fSize, font: times, color: ink });
      } else if (align === 'right') {
        page.drawText(line, { x: activeX + Math.max(0, activeW - lineW), y, size: fSize, font: times, color: ink });
      } else if (align === 'justify' && !wordChunks[wordChunks.length - 1].isLast && words.length > 1) {
        const wordsWidth = words.reduce((acc, w) => acc + times.widthOfTextAtSize(w, fSize), 0);
        const spaceWidth = (activeW - wordsWidth) / (words.length - 1);
        if (spaceWidth < fSize * 1.45) {
          let xCursor = activeX;
          words.forEach((w) => {
            page.drawText(w, { x: xCursor, y, size: fSize, font: times, color: ink });
            xCursor += times.widthOfTextAtSize(w, fSize) + spaceWidth;
          });
        } else {
          page.drawText(line, { x: activeX, y, size: fSize, font: times, color: ink });
        }
      } else {
        page.drawText(line, { x: activeX, y, size: fSize, font: times, color: ink });
      }
      y -= leading;
    }
    clearWrapIfPassed();
    y -= 8; // Consistent paragraph spacing
  }

  function measureHeadingHeight(text, size, extraTop = 10, extraBottom = 6) {
    const lines = wrapText(text, timesBold, size, CONTENT_W);
    return extraTop + lines.length * (size * 1.35) + extraBottom;
  }

  function drawLeftHeading(text, size, extraTop = 10, extraBottom = 6, minFollowSpace = 72) {
    flushWrap();
    const lines = wrapText(text, timesBold, size, CONTENT_W);
    const leading = size * 1.35;
    const headingH = extraTop + lines.length * leading + extraBottom;

    // Never leave an orphaned subheading at the bottom of a page
    if (remainingSpace() < headingH + minFollowSpace) {
      newPage();
    } else {
      y -= extraTop;
    }

    lines.forEach((line) => {
      page.drawText(line, { x: M_LEFT, y, size, font: timesBold, color: ink });
      y -= leading;
    });
    y -= extraBottom;
  }

  function drawSideLogoHeader(d) {
    drawLogo(M_LEFT, y + 4, 56);
    const rx = M_LEFT + 68;
    const rw = CONTENT_W - 68;
    const drawRight = (txt, fnt, sz, gap) => {
      const clean = toWinAnsi(txt);
      const lines = wrapText(clean, fnt, sz, rw);
      lines.forEach((ln) => {
        const w = fnt.widthOfTextAtSize(ln, sz);
        page.drawText(ln, { x: rx + Math.max(0, (rw - w) / 2), y, size: sz, font: fnt, color: ink });
        y -= sz * 1.3 + gap;
      });
    };
    drawRight(d.collegeName, timesBold, 10.5, 1.5);
    drawRight(d.collegeAddress, times, 10, 1.5);
    drawRight(d.department, times, 10, 4);
    y -= 10;
  }

  function drawMembersBlock(members, alignRight = false) {
    const startX = alignRight ? M_LEFT + 95 : M_LEFT + 28;
    const rollX = M_LEFT + CONTENT_W - 82;
    members.forEach((m) => {
      page.drawText(toWinAnsi(m.name), { x: startX, y, size: 11, font: timesBold, color: ink });
      page.drawText(toWinAnsi(m.roll), { x: rollX, y, size: 11, font: timesBold, color: ink });
      y -= 16;
    });
  }

  function computeRowHeight(cells, isHeader, fontSize, colWidths) {
    const lineH = fontSize * 1.25;
    const wrappedCols = cells.map((c, ci) =>
      wrapText(String(c ?? ''), isHeader ? timesBold : times, fontSize, colWidths[ci] - 10)
    );
    const maxLines = Math.max(1, ...wrappedCols.map((l) => l.length));
    return { rowH: maxLines * lineH + 7, wrappedCols, lineH };
  }

  function drawTable(tableSpec, fontSize = 9.5, colRatios = null, allowMultiPage = true) {
    flushWrap();
    if (!tableSpec || !tableSpec.headers?.length) return;
    const { headers, rows, caption, hideHeader } = tableSpec;
    const cols = headers.length;
    const colWidths = colRatios
      ? colRatios.map((r) => CONTENT_W * r)
      : Array.from({ length: cols }, () => CONTENT_W / cols);

    const headerMeta = computeRowHeight(headers, true, fontSize, colWidths);
    const rowsMeta = rows.map((r) => computeRowHeight(r, false, fontSize, colWidths));
    const captionH = caption ? 22 : 0;
    const totalTableH =
      captionH +
      (hideHeader ? 0 : headerMeta.rowH) +
      rowsMeta.reduce((acc, m) => acc + m.rowH, 0) +
      14;

    // Keep whole table + its above caption together when it fits within one page
    if (allowMultiPage && totalTableH <= MAX_BODY_H - 10 && remainingSpace() < totalTableH) {
      newPage();
    } else if (allowMultiPage && remainingSpace() < captionH + headerMeta.rowH + 54) {
      newPage();
    }

    const renderRow = (rowMeta, isHeader) => {
      const { rowH, wrappedCols, lineH } = rowMeta;
      if (allowMultiPage && remainingSpace() < rowH + 4) {
        newPage();
        if (!hideHeader && !isHeader) {
          // Repeat table header cleanly on continuation page
          renderRow(headerMeta, true);
        }
      }

      page.drawRectangle({
        x: M_LEFT,
        y: y - rowH + lineH,
        width: CONTENT_W,
        height: rowH,
        color: isHeader ? headerFill : undefined,
        borderColor: borderCol,
        borderWidth: 0.6,
      });

      let curX = M_LEFT;
      for (let c = 0; c < cols; c++) {
        if (c > 0) {
          page.drawLine({
            start: { x: curX, y: y + lineH },
            end: { x: curX, y: y - rowH + lineH },
            thickness: 0.5,
            color: borderCol,
          });
        }
        wrappedCols[c].forEach((ln, li) => {
          page.drawText(ln, {
            x: curX + 5,
            y: y - li * lineH - 2,
            size: fontSize,
            font: isHeader ? timesBold : times,
            color: ink,
          });
        });
        curX += colWidths[c];
      }
      y -= rowH;
    };

    y -= 6;
    // Table caption strictly ABOVE table
    if (caption) {
      drawCenteredText(caption, timesBold, 10.5, ink, 6, false, allowMultiPage);
    }
    if (!hideHeader) renderRow(headerMeta, true);
    rowsMeta.forEach((rm) => renderRow(rm, false));
    y -= 10;
  }

  async function drawEmbeddedImage(dataUrl, caption = '', maxH = 230) {
    if (!dataUrl) return;
    try {
      const bytes = dataUrlToBytes(dataUrl);
      const img = dataUrl.includes('image/jpeg') || dataUrl.includes('image/jpg')
        ? await pdfDoc.embedJpg(bytes)
        : await pdfDoc.embedPng(bytes);
      const maxW = CONTENT_W - 10;

      const captionLines = caption ? wrapText(caption, timesItalic, 10.5, CONTENT_W) : [];
      const captionH = captionLines.length * (10.5 * 1.35) + 12;

      let targetMaxH = maxH;
      const avail = remainingSpace() - 20 - captionH;
      if (avail >= 145 && avail < maxH) {
        // Fit snugly onto current page instead of leaving large empty bottom whitespace
        targetMaxH = avail;
      }

      const scale = Math.min(maxW / img.width, targetMaxH / img.height, 1);
      const w = img.width * scale;
      const h = img.height * scale;

      ensureSpace(h + 16 + captionH);
      page.drawImage(img, { x: M_LEFT + (CONTENT_W - w) / 2, y: y - h, width: w, height: h });
      y -= h + 14;
      if (caption) drawCenteredText(caption, timesItalic, 10.5, muted, 10, false, false);
    } catch {
      // ignore image embed failure
    }
  }

  async function drawFigureBlock(dataUrl, figureMeta, caption = '') {
    if (!dataUrl) return;
    flushWrap();
    try {
      const wrap = figureMeta?.wrap || 'inline';
      const crop = figureMeta?.crop || 'auto';
      const isWrapped = wrap === 'left' || wrap === 'right';
      const box = computeDiagramBox(figureMeta, { wrap, crop });

      const prepared = await prepareExportDiagramImage(dataUrl, {
        crop,
        targetWidthPx: box.widthPx,
      });
      const imgDataUrl = prepared.dataUrl || dataUrl;
      const bytes = dataUrlToBytes(imgDataUrl);
      const img =
        imgDataUrl.includes('image/jpeg') || imgDataUrl.includes('image/jpg')
          ? await pdfDoc.embedJpg(bytes)
          : await pdfDoc.embedPng(bytes);

      // Recompute with actual cropped image dimensions so aspect ratio is exact
      const finalBox = computeDiagramBox(figureMeta, {
        wrap,
        crop: prepared.cropped ? 'auto' : crop,
        naturalWidth: img.width,
        naturalHeight: img.height,
      });
      const w = finalBox.widthPt;
      const h = finalBox.heightPt;

      const captionMaxW = isWrapped ? Math.max(w, 120) : CONTENT_W;
      const captionLines = caption ? wrapText(caption, timesItalic, 10.5, captionMaxW) : [];
      const captionLeading = 10.5 * 1.3;
      const captionGapPt = 16; // fixed clear gap between image bottom and caption baseline
      const captionH = captionLines.length * captionLeading + (caption ? captionGapPt + 6 : 0);

      // Keep image AND caption together on the same page
      ensureSpace(h + 8 + captionH);

      if (isWrapped) {
        const figTopY = y;
        const figX = wrap === 'left' ? M_LEFT : M_LEFT + CONTENT_W - w;
        page.drawImage(img, { x: figX, y: figTopY - h, width: w, height: h });

        let capY = figTopY - h - captionGapPt;
        captionLines.forEach((ln) => {
          const lw = timesItalic.widthOfTextAtSize(ln, 10.5);
          const capCenterX = figX + w / 2 - lw / 2;
          const clampedX = Math.max(M_LEFT, Math.min(capCenterX, M_LEFT + CONTENT_W - lw));
          page.drawText(ln, {
            x: clampedX,
            y: capY,
            size: 10.5,
            font: timesItalic,
            color: muted,
          });
          capY -= captionLeading;
        });

        wrapRect = {
          x: figX,
          yTop: figTopY,
          yBottom: capY - 2,
          side: wrap,
          textX: wrap === 'left' ? M_LEFT + w + WRAP_GAP_PT : M_LEFT,
          textW: CONTENT_W - w - WRAP_GAP_PT,
        };
        // Keep y at figTopY so following paragraph text wraps cleanly beside the figure
        y = figTopY;
      } else {
        page.drawImage(img, {
          x: M_LEFT + (CONTENT_W - w) / 2,
          y: y - h,
          width: w,
          height: h,
        });
        y -= h + captionGapPt;
        if (caption) drawCenteredText(caption, timesItalic, 10.5, muted, 10, false, false);
      }
    } catch {
      // ignore image embed failure
    }
  }

  function drawCodeBlock(title, code) {
    flushWrap();
    const rawLines = toWinAnsi(code).split(/\r?\n/).slice(0, 26);
    const fontSize = 9;
    const leading = 11;
    const wrappedAll = [];
    rawLines.forEach((raw) => {
      const wrapped = wrapText(raw || ' ', courier, fontSize, CONTENT_W - 14);
      wrappedAll.push(...(wrapped.length ? wrapped : [' ']));
    });
    const totalH = 24 + wrappedAll.length * leading + 12;

    if (totalH <= MAX_BODY_H - 10 && remainingSpace() < totalH) {
      newPage();
    } else if (remainingSpace() < 80) {
      newPage();
    }

    drawLeftHeading(title, 10.5, 6, 4, 44);
    wrappedAll.forEach((ln) => {
      if (remainingSpace() < leading + 4) {
        newPage();
      }
      page.drawText(ln, { x: M_LEFT + 6, y, size: fontSize, font: courier, color: ink });
      y -= leading;
    });
    y -= 10;
  }

  // --- Pages 1 to 10 (CJITS Exact 1-Page-Each Structure) ---
  for (const fp of report.frontPages) {
    newPage();

    if (fp.kind === 'cjits-cover') {
      const d = fp.data;
      drawCenteredText(d.reportKind, timesBold, 14, ink, 3, false, false);
      drawCenteredText('On', timesBold, 13, ink, 6, false, false);
      drawCenteredText(d.projectTitle, timesBold, 14, ink, 12, false, false);
      drawCenteredText(
        'Submitted in partial fulfilment of the Requirements for the award of Degree of',
        timesItalic,
        12,
        ink,
        8,
        false,
        false
      );
      drawCenteredText(d.degree, timesBold, 13, ink, 6, false, false);
      drawCenteredText('In', timesItalic, 12, ink, 6, false, false);
      drawCenteredText(d.department, timesBold, 13, ink, 8, false, false);
      drawCenteredText('By', timesBold, 12, ink, 10, false, false);
      drawMembersBlock(d.members, false);
      y -= 10;
      drawCenteredText('Under the esteemed guidance', timesBold, 12, ink, 4, false, false);
      drawCenteredText('Of', timesItalic, 12, ink, 6, false, false);
      drawCenteredText(d.guideName, timesBold, 12, ink, 2, false, false);
      drawCenteredText(d.guideDesignation, timesBold, 12, ink, 10, false, false);
      drawLogo(M_LEFT + (CONTENT_W - 64) / 2, y, 64);
      y -= 74;
      drawCenteredText(d.collegeName, timesBold, 11, ink, 2, false, false);
      drawCenteredText(d.collegeAddress, timesBold, 10, ink, 2, false, false);
      drawCenteredText(`Department of ${d.department}`, timesBold, 10.5, ink, 3, false, false);
      drawCenteredText(d.academicYear, timesBold, 11, ink, 2, false, false);
    } else if (fp.kind === 'cjits-certificate') {
      const d = fp.data;
      drawCenteredText(d.collegeName, timesBold, 11.5, ink, 2, false, false);
      drawCenteredText(d.collegeAddress, times, 10.5, ink, 2, false, false);
      drawCenteredText(d.department, times, 10.5, ink, 2, false, false);
      drawCenteredText(d.academicYear, times, 10.5, ink, 6, false, false);
      drawLogo(M_LEFT + (CONTENT_W - 62) / 2, y, 62);
      y -= 76;
      drawCenteredText('CERTIFICATE', timesBold, 13, ink, 10, true, false);
      drawJustifiedParagraph(d.body, 12, false);
      y -= 48;
      const col1X = M_LEFT;
      const col2X = M_LEFT + CONTENT_W * 0.38;
      const col3X = M_LEFT + CONTENT_W * 0.72;
      page.drawText('Project Co-Guide', { x: col1X, y, size: 10.5, font: timesBold, color: ink });
      page.drawText('Project Guide', { x: col2X, y, size: 10.5, font: timesBold, color: ink });
      page.drawText('HOD-CSE', { x: col3X, y, size: 10.5, font: timesBold, color: ink });
      y -= 15;
      page.drawText(toWinAnsi(d.coGuideName), { x: col1X, y, size: 10, font: timesBold, color: ink });
      page.drawText(toWinAnsi(d.guideName), { x: col2X, y, size: 10, font: timesBold, color: ink });
      page.drawText(toWinAnsi(d.hodName), { x: col3X, y, size: 10, font: timesBold, color: ink });
      y -= 13;
      page.drawText(toWinAnsi(d.coGuideDesignation), { x: col1X, y, size: 9.5, font: times, color: ink });
      page.drawText(toWinAnsi(d.guideDesignation), { x: col2X, y, size: 9.5, font: times, color: ink });
      page.drawText(toWinAnsi(d.hodDesignation), { x: col3X, y, size: 9.5, font: times, color: ink });
      y -= 44;
      drawCenteredText('External Examiner', timesBold, 11, ink, 2, false, false);
    } else if (fp.kind === 'cjits-declaration') {
      const d = fp.data;
      drawCenteredText(d.collegeName, timesBold, 11.5, ink, 2, false, false);
      drawCenteredText(d.collegeAddress, times, 10.5, ink, 2, false, false);
      drawCenteredText(d.department, times, 10.5, ink, 6, false, false);
      drawLogo(M_LEFT + (CONTENT_W - 62) / 2, y, 62);
      y -= 76;
      drawCenteredText('DECLARATION', timesBold, 13, ink, 14, true, false);
      drawJustifiedParagraph(d.body, 12, false);
      y -= 42;
      drawMembersBlock(d.members, true);
    } else if (fp.kind === 'cjits-acknowledgement') {
      drawCenteredText('ACKNOWLEDGEMENT', timesBold, 16, ink, 12, false, false);
      fp.paragraphs.forEach((p) => drawJustifiedParagraph(p, 12, false));
      y -= 16;
      drawMembersBlock(fp.members, true);
    } else if (fp.kind === 'cjits-institute-vm') {
      const d = fp.data;
      drawSideLogoHeader(d);
      drawCenteredText('Vision and Mission of the Institute', timesBold, 14, ink, 10, false, false);
      drawCenteredText('Vision', timesBold, 12, ink, 6, false, false);
      drawJustifiedParagraph(d.vision, 12, false);
      drawCenteredText('Mission', timesBold, 12, ink, 6, false, false);
      drawJustifiedParagraph(d.missionIntro, 12, false);
      d.missions.forEach((m) => drawJustifiedParagraph(m, 12, false));
    } else if (fp.kind === 'cjits-dept-vm') {
      const d = fp.data;
      drawSideLogoHeader(d);
      drawCenteredText('Department Vision & Mission', timesBold, 14, ink, 10, false, false);
      drawCenteredText('Vision', timesBold, 12, ink, 6, false, false);
      d.visionBullets.forEach((b) => drawJustifiedParagraph(`*  ${b}`, 12, false));
      drawCenteredText('Mission', timesBold, 12, ink, 6, false, false);
      d.missionBullets.forEach((b) => drawJustifiedParagraph(`*  ${b}`, 12, false));
    } else if (fp.kind === 'cjits-peo') {
      const d = fp.data;
      drawSideLogoHeader(d);
      drawCenteredText('Program Educational Objectives', timesBold, 14, ink, 18, true, false);
      d.peos.forEach((p) => {
        drawJustifiedParagraph(`${p.code}   ${p.text}`, 12, false);
        y -= 6;
      });
    } else if (fp.kind === 'cjits-po') {
      const d = fp.data;
      drawSideLogoHeader(d);
      drawTable(
        {
          headers: ['', 'Program Outcomes'],
          rows: d.pos.map((po) => [po.code, po.text]),
        },
        7.4,
        [0.14, 0.86],
        false
      );
    } else if (fp.kind === 'cjits-pso') {
      const d = fp.data;
      drawSideLogoHeader(d);
      drawCenteredText('Program Specific Outcomes', timesBold, 14, ink, 18, true, false);
      d.psos.forEach((p) => {
        drawJustifiedParagraph(`${p.code}   ${p.text}`, 12, false);
        y -= 6;
      });
    } else {
      drawCenteredText(fp.title, timesBold, 16, ink, 12);
      (fp.paragraphs || []).forEach((p) => drawJustifiedParagraph(p, 12));
    }
  }

  // Reserve TOC pages (Pages 11–12) so we can stamp actual or user-edited TOC rows!
  const tocStartIdx = pages.length;
  newPage();
  const tocItemCount = Array.isArray(report.customTocRows)
    ? report.customTocRows.length
    : report.chapters.reduce((n, c) => n + 1 + (c.sections?.length || 0), 0);
  const tocPage2Needed = tocItemCount > 26;
  if (tocPage2Needed) newPage();

  // Reserve Page 13: List of Figures (populated with real rendered page numbers below)
  const lofPageIdx = pages.length;
  newPage();

  // Track real rendered start pages for Chapters, Sections, and Figures!
  const realTocRows = [];
  const realFigureRows = [];

  for (let chIdx = 0; chIdx < report.chapters.length; chIdx++) {
    const ch = report.chapters[chIdx];
    const chFlow = ch.pageFlow || 'next';
    if (chIdx === 0 || chFlow !== 'pull' || remainingSpace() < 110) {
      newPage();
    } else {
      flushWrap();
      y -= 10;
    }
    const chPageNum = pages.length;
    realTocRows.push({ text: ch.heading, page: chPageNum, level: 0 });
    drawCenteredText(ch.heading, timesBold, 16, ink, 14);

    for (const sec of ch.sections || []) {
      const secFlow = sec.pageFlow || (sec.pageBreakBefore ? 'next' : 'auto');
      const firstPara = sec.paragraphs?.[0];
      const minFollow =
        secFlow === 'pull'
          ? 24
          : firstPara
          ? Math.min(84, measureParagraphHeight(firstPara, 12))
          : 76;

      const headingH = measureHeadingHeight(sec.heading, 14, 10, 6);
      if (secFlow === 'next' || (secFlow !== 'pull' && remainingSpace() < headingH + minFollow)) {
        if (y < PAGE_BODY_TOP - 42) newPage();
      }
      const secPageNum = pages.length;
      realTocRows.push({ text: sec.heading, page: secPageNum, level: 1 });
      drawLeftHeading(sec.heading, 14, 10, 6, minFollow);

      (sec.paragraphs || []).forEach((p, pIdx) => drawJustifiedParagraph(p, 12, true, sec.paraStyles?.[pIdx]));
      if (sec.diagram?.pngDataUrl) {
        flushWrap();
        const dFlow = sec.diagram.pageFlow || (sec.diagram.pageBreakBefore ? 'next' : 'auto');
        if (dFlow === 'next' && y < PAGE_BODY_TOP - 42) newPage();
        await drawFigureBlock(
          sec.diagram.pngDataUrl,
          sec.diagram,
          `${sec.diagram.figureNumber}: ${sec.diagram.title}`
        );
        realFigureRows.push([
          sec.diagram.figureNumber.replace(/^Fig\s*/i, ''),
          sec.diagram.title,
          String(pages.length),
        ]);
      } else if (sec.diagram) {
        realFigureRows.push([
          sec.diagram.figureNumber.replace(/^Fig\s*/i, ''),
          sec.diagram.title,
          String(pages.length),
        ]);
      }
      if (sec.table) {
        if (sec.table.pageFlow === 'next' && y < PAGE_BODY_TOP - 42) newPage();
        drawTable(sec.table, 9.5);
        if (ch.number === 4 || ch.number === 7) {
          realFigureRows.push([
            `${ch.number}.${sec.id.split('.')[1] || '1'}`,
            sec.table.caption || sec.heading,
            String(pages.length),
          ]);
        }
      }
      if (sec.codeBlocks) {
        sec.codeBlocks.forEach((cb) => {
          if (cb.pageFlow === 'next' && y < PAGE_BODY_TOP - 42) newPage();
          drawCodeBlock(cb.title, cb.code);
        });
      }
      if (sec.screenshots?.length) {
        for (let i = 0; i < sec.screenshots.length; i++) {
          const sc = sec.screenshots[i];
          flushWrap();
          if (sc.pageFlow === 'next' && y < PAGE_BODY_TOP - 42) newPage();
          await drawFigureBlock(
            sc.dataUrl,
            {
              scale: sc.scale || 1,
              width: sc.width || 640,
              height: sc.height || 360,
              wrap: sc.wrap || 'inline',
              crop: sc.crop || 'auto',
            },
            `Fig 8.1.${i + 1}: ${sc.caption || sc.name || 'Output Screen'}`
          );
          realFigureRows.push([`8.1.${i + 1}`, sc.caption || sc.name || `Output Screen ${i + 1}`, String(pages.length)]);
        }
      }
      for (const sub of sec.subsections || []) {
        const subFlow = sub.pageFlow || (sub.pageBreakBefore ? 'next' : 'auto');
        const subFirstPara = sub.paragraphs?.[0];
        const subMinFollow =
          subFlow === 'pull'
            ? 24
            : subFirstPara
            ? Math.min(84, measureParagraphHeight(subFirstPara, 12))
            : 76;
        const subHeadingH = measureHeadingHeight(sub.heading, 12, 8, 5);
        if (subFlow === 'next' || (subFlow !== 'pull' && remainingSpace() < subHeadingH + subMinFollow)) {
          if (y < PAGE_BODY_TOP - 42) newPage();
        }
        const subPageNum = pages.length;
        realTocRows.push({ text: sub.heading, page: subPageNum, level: 2 });
        drawLeftHeading(sub.heading, 12, 8, 5, subMinFollow);

        (sub.paragraphs || []).forEach((p, pIdx) => drawJustifiedParagraph(p, 12, true, sub.paraStyles?.[pIdx]));
        if (sub.diagram?.pngDataUrl) {
          flushWrap();
          const sdFlow = sub.diagram.pageFlow || (sub.diagram.pageBreakBefore ? 'next' : 'auto');
          if (sdFlow === 'next' && y < PAGE_BODY_TOP - 42) newPage();
          await drawFigureBlock(
            sub.diagram.pngDataUrl,
            sub.diagram,
            `${sub.diagram.figureNumber}: ${sub.diagram.title}`
          );
          realFigureRows.push([
            sub.diagram.figureNumber.replace(/^Fig\s*/i, ''),
            sub.diagram.title,
            String(pages.length),
          ]);
        } else if (sub.diagram) {
          realFigureRows.push([
            sub.diagram.figureNumber.replace(/^Fig\s*/i, ''),
            sub.diagram.title,
            String(pages.length),
          ]);
        }
      }
    }
  }

  // Stamp List of Figures onto Page 13 (uses user edits when present)
  page = pages[lofPageIdx];
  y = PAGE_BODY_TOP;
  drawCenteredText(report.lofTitle || 'LIST OF FIGURES', timesBold, 16, ink, 14, false, false);
  const lofPdfRows = Array.isArray(report.customLofRows)
    ? report.customLofRows.map((r) => [String(r[0] ?? ''), String(r[1] ?? ''), String(r[2] ?? '')])
    : realFigureRows.length
    ? realFigureRows
    : (report.listOfFigures || []).map((f) => [f.slNo, f.content, String(f.pageNo)]);
  drawTable(
    {
      headers: ['Sl.No', 'Content', 'Page No'],
      rows: lofPdfRows,
    },
    10,
    [0.18, 0.64, 0.18],
    false
  );

  // Set strict A4 document metadata
  pdfDoc.setTitle(`${report.title || 'Project Report'} - Academic Report (A4)`);
  pdfDoc.setSubject('A4 Sheet Size: 21 cm x 29.7 cm (8.27 x 11.69 in) | 2480 x 3508 px @ 300 DPI');

  // Fill reserved TOC pages with user-edited rows or REAL computed page numbers!
  let curTocPage = pages[tocStartIdx];
  let tocY = PAGE_BODY_TOP;
  const drawTocHeading = (pg) => {
    const title = toWinAnsi(report.tocTitle || 'TABLE OF CONTENTS');
    const w = timesBold.widthOfTextAtSize(title, 16);
    pg.drawText(title, { x: M_LEFT + (CONTENT_W - w) / 2, y: tocY, size: 16, font: timesBold, color: ink });
    tocY -= 28;
  };
  drawTocHeading(curTocPage);

  const tocPdfRows = Array.isArray(report.customTocRows) ? report.customTocRows : realTocRows;
  tocPdfRows.forEach((entry) => {
    if (tocY < PAGE_BODY_BOTTOM + 14) {
      if (tocPage2Needed && pages[tocStartIdx + 1] && curTocPage === pages[tocStartIdx]) {
        curTocPage = pages[tocStartIdx + 1];
        tocY = PAGE_BODY_TOP;
      } else {
        return;
      }
    }
    const indent = entry.level === 0 ? 0 : entry.level === 1 ? 16 : 32;
    const fnt = entry.level === 0 ? timesBold : times;
    const sz = entry.level === 0 ? 11.5 : entry.level === 1 ? 10.5 : 10;
    const label = toWinAnsi(entry.text);
    const pgStr = String(entry.page);
    const pgW = fnt.widthOfTextAtSize(pgStr, sz);

    curTocPage.drawText(label, { x: M_LEFT + indent, y: tocY, size: sz, font: fnt, color: ink });
    curTocPage.drawText(pgStr, { x: M_LEFT + CONTENT_W - pgW, y: tocY, size: sz, font: fnt, color: ink });
    tocY -= entry.level === 0 ? 17 : 14;
  });

  // Bottom-center Arabic page numbers (1, 2, 3...)
  pages.forEach((p, idx) => {
    const label = String(idx + 1);
    const w = times.widthOfTextAtSize(label, 10.5);
    p.drawText(label, { x: (A4_W - w) / 2, y: 28, size: 10.5, font: times, color: ink });
  });

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}
