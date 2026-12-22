// Shared A4 diagram sizing, cropping, and wrapping helpers
// Used by ReportPreview, a4Paginator, exportDocx, and exportPdf so sizes match 1:1.

export const A4_W_PT = 595.28; // 210 mm
export const A4_H_PT = 841.89; // 297 mm
export const MARGIN_LEFT_PT = 108; // 1.5 in binding margin
export const MARGIN_RIGHT_PT = 72; // 1.0 in
export const MARGIN_TOP_PT = 72; // 1.0 in
export const MARGIN_BOTTOM_PT = 72; // 1.0 in

export const CONTENT_W_PT = A4_W_PT - MARGIN_LEFT_PT - MARGIN_RIGHT_PT; // 415.28 pt
export const CONTENT_H_PT = A4_H_PT - MARGIN_TOP_PT - MARGIN_BOTTOM_PT; // 697.89 pt

export const PT_TO_PX = 96 / 72; // 1.3333 px per pt (CSS / DOCX ImageRun 96 DPI)

export const BASE_DIAGRAM_W_PT = 365; // ~88% of content width at scale 1.0
export const BASE_DIAGRAM_H_PT = 240; // ~34% of content height at scale 1.0
export const MAX_DIAGRAM_H_PT = 440; // safe cap leaving room for caption & text
export const WRAP_MAX_W_RATIO = 0.54; // max fraction of content width when wrapped left/right
export const WRAP_GAP_PT = 12; // horizontal gap between floated diagram and wrapped text

export const MIN_DIAGRAM_SCALE = 0.45;
export const MAX_DIAGRAM_SCALE = 1.5;

export function clampDiagramScale(scale) {
  const num = Number(scale);
  if (!Number.isFinite(num) || num <= 0) return 1;
  return Math.min(MAX_DIAGRAM_SCALE, Math.max(MIN_DIAGRAM_SCALE, Number(num.toFixed(2))));
}

export function parseCropRatio(crop) {
  if (crop === '16/9') return 16 / 9;
  if (crop === '4/3') return 4 / 3;
  if (crop === '1/1') return 1;
  return null;
}

/**
 * Computes the exact rendered box for a diagram (in both pt and 96-DPI px),
 * honoring scale, wrap, and crop while ALWAYS preserving aspect ratio and
 * never exceeding A4 page margins. Small diagrams scale up freely with scale.
 */
export function computeDiagramBox(diagram, options = {}) {
  const scale = clampDiagramScale(diagram?.scale ?? 1);
  const wrap = options.wrap || diagram?.wrap || 'inline';
  const crop = options.crop || diagram?.crop || 'auto';
  const isWrapped = wrap === 'left' || wrap === 'right';

  const naturalW = Number(options.naturalWidth ?? diagram?.width) || 560;
  const naturalH = Number(options.naturalHeight ?? diagram?.height) || 300;
  const cropRatio = parseCropRatio(crop);
  const aspect = cropRatio || (naturalW > 0 && naturalH > 0 ? naturalW / naturalH : 16 / 9);

  const maxAllowedW = isWrapped
    ? CONTENT_W_PT * WRAP_MAX_W_RATIO
    : CONTENT_W_PT;
  const maxAllowedH = options.maxHeightPt
    ? Math.min(MAX_DIAGRAM_H_PT, options.maxHeightPt)
    : MAX_DIAGRAM_H_PT;

  // Target bounding box scales directly with user scale (no cap at natural size).
  const targetW = Math.min(maxAllowedW, BASE_DIAGRAM_W_PT * scale);
  const targetH = Math.min(maxAllowedH, BASE_DIAGRAM_H_PT * scale);

  // Fit aspect ratio cleanly inside (targetW x targetH)
  let widthPt = targetW;
  let heightPt = widthPt / aspect;

  if (heightPt > targetH) {
    heightPt = targetH;
    widthPt = heightPt * aspect;
  }

  // Final safety clamp to margins
  if (widthPt > maxAllowedW) {
    widthPt = maxAllowedW;
    heightPt = widthPt / aspect;
  }
  if (heightPt > maxAllowedH) {
    heightPt = maxAllowedH;
    widthPt = heightPt * aspect;
  }

  const widthPx = Math.round(widthPt * PT_TO_PX);
  const heightPx = Math.round(heightPt * PT_TO_PX);

  return {
    scale,
    wrap,
    crop,
    isWrapped,
    aspect,
    widthPt: Number(widthPt.toFixed(2)),
    heightPt: Number(heightPt.toFixed(2)),
    widthPx,
    heightPx,
  };
}

/**
 * Computes the largest diagram scale that fits in `availableHeightPt`
 * (subtracting caption and safety gap), preserving aspect ratio and bounds.
 * Returns { fits, scale, widthPt, heightPt }.
 */
export function computeScaleForRemainingHeight(diagram, availableHeightPt, captionHeightPt = 28) {
  const usableH = availableHeightPt - captionHeightPt;
  const boxAt1 = computeDiagramBox({ ...diagram, scale: 1 });
  const boxAtMin = computeDiagramBox({ ...diagram, scale: MIN_DIAGRAM_SCALE });

  if (usableH < boxAtMin.heightPt || usableH <= 0) {
    return {
      fits: false,
      scale: boxAtMin.scale,
      widthPt: boxAtMin.widthPt,
      heightPt: boxAtMin.heightPt,
    };
  }

  // Binary search within [MIN_DIAGRAM_SCALE, MAX_DIAGRAM_SCALE] for exact largest fitting scale
  let lo = MIN_DIAGRAM_SCALE;
  let hi = MAX_DIAGRAM_SCALE;
  let best = lo;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const b = computeDiagramBox({ ...diagram, scale: mid });
    if (b.heightPt <= usableH) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const rounded = Math.max(MIN_DIAGRAM_SCALE, Math.floor(best * 100) / 100);
  const finalBox = computeDiagramBox({ ...diagram, scale: rounded });
  if (finalBox.heightPt > usableH + 1) {
    return {
      fits: false,
      scale: boxAt1.scale,
      widthPt: finalBox.widthPt,
      heightPt: finalBox.heightPt,
    };
  }

  return {
    fits: true,
    scale: rounded,
    widthPt: finalBox.widthPt,
    heightPt: finalBox.heightPt,
  };
}

/**
 * Loads an image dataUrl into an HTMLImageElement in browser contexts.
 */
function loadImageElement(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}

/**
 * Center-crops an image dataUrl to match CSS `object-fit: cover` for the chosen crop aspect.
 * Optionally appends a clean caption footer strip underneath (used for floated DOCX diagrams
 * so the caption always stays directly underneath the diagram rather than wrapping sideways).
 */
export async function prepareExportDiagramImage(dataUrl, options = {}) {
  const { crop = 'auto', captionText = '', targetWidthPx = 0 } = options;
  const cropRatio = parseCropRatio(crop);

  if (!dataUrl || (typeof document === 'undefined') || (!cropRatio && !captionText)) {
    return { dataUrl, extraHeightRatio: 0, cropped: false };
  }

  try {
    const img = await loadImageElement(dataUrl);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) {
      return { dataUrl, extraHeightRatio: 0, cropped: false };
    }

    let sx = 0;
    let sy = 0;
    let sw = natW;
    let sh = natH;

    if (cropRatio) {
      const natRatio = natW / natH;
      if (natRatio > cropRatio) {
        sw = Math.round(natH * cropRatio);
        sx = Math.round((natW - sw) / 2);
      } else if (natRatio < cropRatio) {
        sh = Math.round(natW / cropRatio);
        sy = Math.round((natH - sh) / 2);
      }
    }

    // Output raster dimensions (2x target width for crisp exports, capped safely)
    const outW = targetWidthPx > 0
      ? Math.max(sw, Math.min(1800, Math.round(targetWidthPx * 2)))
      : sw;
    const outH = Math.round((sh / sw) * outW);

    let captionPadH = 0;
    let captionLines = [];
    const fontSize = Math.max(18, Math.round(outW * 0.042));
    const lineH = Math.round(fontSize * 1.32);

    if (captionText) {
      const measureCanvas = document.createElement('canvas');
      const mCtx = measureCanvas.getContext('2d');
      mCtx.font = `italic ${fontSize}px "Times New Roman", Georgia, serif`;
      const words = String(captionText).split(/\s+/).filter(Boolean);
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (mCtx.measureText(test).width <= outW - 24) {
          line = test;
        } else {
          if (line) captionLines.push(line);
          line = word;
        }
      }
      if (line) captionLines.push(line);
      captionPadH = captionLines.length * lineH + 18;
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH + captionPadH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

    if (captionText && captionLines.length > 0) {
      ctx.font = `italic ${fontSize}px "Times New Roman", Georgia, serif`;
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      captionLines.forEach((ln, idx) => {
        ctx.fillText(ln, outW / 2, outH + 8 + idx * lineH);
      });
    }

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
      extraHeightRatio: outH > 0 ? captionPadH / outH : 0,
      cropped: Boolean(cropRatio),
    };
  } catch {
    return { dataUrl, extraHeightRatio: 0, cropped: false };
  }
}
