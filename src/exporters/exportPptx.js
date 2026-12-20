import PptxGenJS from 'pptxgenjs';
import { getCjitsLogoAsset } from '../assets/cjitsCrest.js';
import { getPptTheme } from '../engine/pptThemes.js';

const CLASSIC_COLOR_MAP = {
  red: 'C00000',
  navy: '002060',
  orange: 'C55A11',
  green: '548235',
};

export async function exportDeckToPptx(deck, themeId) {
  const theme = getPptTheme(themeId || deck?.themeId || 'classic');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = deck.title;
  pptx.subject = 'Academic Project Presentation';

  const logoAsset = await getCjitsLogoAsset();
  const logoDataUrl = logoAsset?.dataUrl || null;
  const FONT = theme.fontFace || 'Georgia';
  const INK = theme.ink;
  const isClassic = theme.id === 'classic';

  deck.slides.forEach((slideData, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: theme.bg };

    const titleColor = isClassic
      ? CLASSIC_COLOR_MAP[slideData.headingColor] || 'C00000'
      : theme.accent;

    // Non-classic PowerPoint design chrome (subtle accent bar / top band)
    if (!isClassic) {
      if (theme.id === 'crimson' || theme.id === 'midnight') {
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 0.22,
          h: 5.625,
          fill: { color: theme.bandColor },
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: 0.22,
          y: 0,
          w: 0.06,
          h: 5.625,
          fill: { color: theme.secondary },
        });
      } else {
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 10,
          h: 0.16,
          fill: { color: theme.bandColor },
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 5.48,
          w: 10,
          h: 0.145,
          fill: { color: theme.secondary },
        });
      }
    }

    if (slideData.type === 'cjits-title') {
      if (logoDataUrl) {
        slide.addImage({ data: logoDataUrl, x: 0.35, y: 0.3, w: 0.95, h: 0.95 });
      }
      slide.addText(slideData.collegeName, {
        x: 1.4,
        y: 0.38,
        w: 8.2,
        h: 0.45,
        fontSize: 18,
        bold: true,
        color: isClassic ? 'FF0000' : theme.accent,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(slideData.affiliation, {
        x: 1.4,
        y: 0.82,
        w: 8.2,
        h: 0.35,
        fontSize: 13,
        bold: true,
        color: isClassic ? '2F5597' : theme.secondary,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(slideData.department, {
        x: 0.6,
        y: 1.42,
        w: 8.8,
        h: 0.38,
        fontSize: 15,
        bold: true,
        color: INK,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(`${slideData.presentationKind}\nON`, {
        x: 0.6,
        y: 1.84,
        w: 8.8,
        h: 0.55,
        fontSize: 13.5,
        color: theme.muted,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(slideData.title, {
        x: 0.55,
        y: 2.44,
        w: 8.9,
        h: 0.7,
        fontSize: 17,
        bold: true,
        color: isClassic ? '002060' : theme.accent,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText('Presented by:', {
        x: 0.75,
        y: 3.3,
        w: 4.2,
        h: 0.35,
        fontSize: 14,
        bold: true,
        color: isClassic ? 'C00000' : theme.secondary,
        fontFace: FONT,
      });
      slide.addText((slideData.members || []).join('\n'), {
        x: 0.75,
        y: 3.7,
        w: 4.5,
        h: 1.5,
        fontSize: 12.5,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
      slide.addText('Under the esteemed guidance of:', {
        x: 5.3,
        y: 3.85,
        w: 4.1,
        h: 0.35,
        fontSize: 13.5,
        bold: true,
        color: isClassic ? 'C00000' : theme.secondary,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(slideData.guideLine || '', {
        x: 5.3,
        y: 4.22,
        w: 4.1,
        h: 0.35,
        fontSize: 13,
        color: INK,
        fontFace: FONT,
        align: 'center',
      });
    } else if (slideData.type === 'two-col-list') {
      slide.addText(slideData.title, {
        x: 0.8,
        y: 0.55,
        w: 8.4,
        h: 0.5,
        fontSize: 22,
        bold: true,
        color: titleColor,
        fontFace: FONT,
      });
      slide.addText((slideData.leftBullets || []).map((b) => `•  ${b}`).join('\n'), {
        x: 0.8,
        y: 1.25,
        w: 4.1,
        h: 3.9,
        fontSize: 14,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
      slide.addText((slideData.rightBullets || []).map((b) => `•  ${b}`).join('\n'), {
        x: 5.1,
        y: 1.25,
        w: 4.1,
        h: 3.9,
        fontSize: 14,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
    } else if (slideData.type === 'prose') {
      slide.addText(slideData.title, {
        x: 0.9,
        y: 0.7,
        w: 8.2,
        h: 0.5,
        fontSize: 22,
        bold: true,
        color: titleColor,
        fontFace: FONT,
      });
      slide.addText((slideData.paragraphs || []).join('\n\n'), {
        x: 0.9,
        y: 1.4,
        w: 8.2,
        h: 3.6,
        fontSize: 15,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
    } else if (slideData.type === 'literature') {
      slide.addText(slideData.title, {
        x: 0.8,
        y: 0.55,
        w: 8.4,
        h: 0.5,
        fontSize: 22,
        bold: true,
        color: titleColor,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(slideData.intro || '', {
        x: 0.8,
        y: 1.2,
        w: 8.4,
        h: 1.6,
        fontSize: 14,
        color: INK,
        fontFace: FONT,
      });
      slide.addText(slideData.subHeading || 'Key Points', {
        x: 0.8,
        y: 2.9,
        w: 8.4,
        h: 0.35,
        fontSize: 15,
        bold: true,
        color: titleColor,
        fontFace: FONT,
      });
      slide.addText((slideData.bullets || []).map((b) => `•  ${b}`).join('\n'), {
        x: 0.8,
        y: 3.35,
        w: 8.4,
        h: 1.9,
        fontSize: 14,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
    } else if (slideData.type === 'reqs') {
      slide.addText(slideData.title, {
        x: 0.7,
        y: 0.45,
        w: 8.6,
        h: 0.5,
        fontSize: 21,
        bold: true,
        color: titleColor,
        fontFace: FONT,
      });
      slide.addText('Functional Requirements:', {
        x: 0.7,
        y: 1.05,
        w: 8.6,
        h: 0.35,
        fontSize: 15,
        bold: true,
        color: isClassic ? 'C00000' : theme.secondary,
        fontFace: FONT,
      });
      slide.addText((slideData.funcBullets || []).map((b) => `➢  ${b}`).join('\n'), {
        x: 0.7,
        y: 1.45,
        w: 8.6,
        h: 1.5,
        fontSize: 13.5,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
      slide.addText('Non-Functional Requirements:', {
        x: 0.7,
        y: 3.05,
        w: 8.6,
        h: 0.35,
        fontSize: 15,
        bold: true,
        color: isClassic ? 'C00000' : theme.secondary,
        fontFace: FONT,
      });
      slide.addText((slideData.nonFuncBullets || []).map((b) => `➢  ${b}`).join('\n'), {
        x: 0.7,
        y: 3.45,
        w: 8.6,
        h: 1.6,
        fontSize: 13.5,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
    } else if (slideData.type === 'diagram-bottom') {
      slide.addText(slideData.title, {
        x: 0.8,
        y: 0.4,
        w: 8.4,
        h: 0.45,
        fontSize: 21,
        bold: true,
        color: titleColor,
        fontFace: FONT,
      });
      slide.addText((slideData.bullets || []).map((b) => `•  ${b}`).join('\n'), {
        x: 0.8,
        y: 0.95,
        w: 8.4,
        h: 1.4,
        fontSize: 13,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
      if (slideData.diagram?.pngDataUrl) {
        slide.addImage({
          data: slideData.diagram.pngDataUrl,
          x: 1.2,
          y: 2.4,
          w: 7.6,
          h: 2.8,
          sizing: { type: 'contain', w: 7.6, h: 2.8 },
        });
      }
    } else if (slideData.type === 'diagram-right') {
      slide.addText(slideData.title, {
        x: 0.65,
        y: 0.55,
        w: 4.3,
        h: 0.45,
        fontSize: 21,
        bold: true,
        color: titleColor,
        fontFace: FONT,
      });
      slide.addText((slideData.bullets || []).map((b) => `•  ${b}`).join('\n\n'), {
        x: 0.65,
        y: 1.15,
        w: 4.3,
        h: 3.9,
        fontSize: 13,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
      if (slideData.diagram?.pngDataUrl) {
        slide.addImage({
          data: slideData.diagram.pngDataUrl,
          x: 5.1,
          y: 0.75,
          w: 4.5,
          h: 4.3,
          sizing: { type: 'contain', w: 4.5, h: 4.3 },
        });
      }
    } else if (slideData.type === 'diagram-center') {
      slide.addText(slideData.title, {
        x: 0.8,
        y: 0.45,
        w: 8.4,
        h: 0.5,
        fontSize: 22,
        bold: true,
        color: titleColor,
        fontFace: FONT,
        align: 'center',
      });
      if (slideData.diagram?.pngDataUrl) {
        slide.addImage({
          data: slideData.diagram.pngDataUrl,
          x: 1.0,
          y: 1.1,
          w: 8.0,
          h: 4.1,
          sizing: { type: 'contain', w: 8.0, h: 4.1 },
        });
      }
    } else if (slideData.type === 'screens') {
      slide.addText(slideData.title, {
        x: 0.8,
        y: 0.4,
        w: 8.4,
        h: 0.5,
        fontSize: 22,
        bold: true,
        color: titleColor,
        fontFace: FONT,
        align: 'center',
      });
      if (slideData.screenshots?.length) {
        slideData.screenshots.slice(0, 2).forEach((sc, si) => {
          slide.addImage({
            data: sc.dataUrl,
            x: si === 0 ? 0.5 : 5.15,
            y: 1.2,
            w: 4.35,
            h: 3.5,
            sizing: { type: 'contain', w: 4.35, h: 3.5 },
          });
        });
      } else {
        slide.addText((slideData.fallbackSummary || []).map((b) => `•  ${b}`).join('\n\n'), {
          x: 0.9,
          y: 1.5,
          w: 8.2,
          h: 3.2,
          fontSize: 14,
          color: INK,
          fontFace: FONT,
        });
      }
    } else if (slideData.type === 'thankyou') {
      slide.addText('Thank You', {
        x: 1.0,
        y: 1.9,
        w: 8.0,
        h: 1.0,
        fontSize: 42,
        bold: true,
        color: titleColor,
        fontFace: FONT,
        align: 'center',
      });
      slide.addText(slideData.subtitle || 'Questions & Discussion', {
        x: 1.0,
        y: 3.0,
        w: 8.0,
        h: 0.5,
        fontSize: 16,
        color: isClassic ? '2F5597' : theme.secondary,
        fontFace: FONT,
        align: 'center',
      });
    } else {
      slide.addText(slideData.title, {
        x: 0.8,
        y: 0.6,
        w: 8.4,
        h: 0.5,
        fontSize: 22,
        bold: true,
        color: titleColor,
        fontFace: FONT,
        align: slideData.alignTitle === 'right' ? 'right' : slideData.headingColor === 'green' ? 'center' : 'left',
      });
      slide.addText((slideData.bullets || []).map((b) => `•  ${b}`).join('\n\n'), {
        x: 0.8,
        y: 1.3,
        w: 8.4,
        h: 3.9,
        fontSize: 15,
        color: INK,
        fontFace: FONT,
        valign: 'top',
      });
    }

    if (!isClassic && slideData.type !== 'cjits-title') {
      slide.addText(`${deck.projectName}  |  ${idx + 1}`, {
        x: 0.7,
        y: 5.18,
        w: 8.6,
        h: 0.25,
        fontSize: 9,
        color: theme.muted,
        align: 'right',
      });
    }

    if (slideData.notes) {
      slide.addNotes(slideData.notes);
    }
  });

  return await pptx.write({ outputType: 'blob' });
}
