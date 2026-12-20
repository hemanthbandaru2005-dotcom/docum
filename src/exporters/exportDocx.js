import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  NumberFormat,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import { getCjitsLogoPngDataUrl } from '../assets/cjitsCrest.js';

const A4_WIDTH = 11906;
const A4_HEIGHT = 16838;
const MARGIN_1_IN = 1440;
const MARGIN_1_5_IN = 2160;

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
};

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function makeLogoRun(logoBytes, size = 76) {
  if (!logoBytes) return null;
  return new ImageRun({
    data: logoBytes,
    type: 'jpg',
    transformation: { width: size, height: size },
  });
}

function makeCenteredCollegeBanner(data, logoBytes, pageBreakBefore = true) {
  const rows = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      pageBreakBefore,
      spacing: { after: 60 },
      children: [new TextRun({ text: data.collegeName, bold: true, font: 'Times New Roman', size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: data.collegeAddress, font: 'Times New Roman', size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [new TextRun({ text: data.department, font: 'Times New Roman', size: 22 })],
    }),
  ];

  if (data.academicYear) {
    rows.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [new TextRun({ text: data.academicYear, font: 'Times New Roman', size: 22 })],
      })
    );
  }

  const logoRun = makeLogoRun(logoBytes, 78);
  if (logoRun) {
    rows.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 180 },
        children: [logoRun],
      })
    );
  }
  return rows;
}

function makeSideLogoHeader(data, logoBytes, pageBreakBefore = true) {
  const logoRun = makeLogoRun(logoBytes, 68);
  return [
    new Paragraph({ pageBreakBefore, spacing: { after: 0 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 1800, type: WidthType.DXA },
              children: logoRun
                ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [logoRun] })]
                : [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: 7000, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [new TextRun({ text: data.collegeName, bold: true, font: 'Times New Roman', size: 23 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [new TextRun({ text: data.collegeAddress, font: 'Times New Roman', size: 21 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [new TextRun({ text: data.department, font: 'Times New Roman', size: 21 })],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];
}

function makeMembersTable(members, alignRight = false) {
  const table = new Table({
    width: { size: alignRight ? 65 : 82, type: WidthType.PERCENTAGE },
    alignment: alignRight ? AlignmentType.RIGHT : AlignmentType.CENTER,
    borders: NO_BORDERS,
    rows: members.map(
      (m) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              children: [
                new Paragraph({
                  spacing: { after: 70 },
                  children: [new TextRun({ text: m.name, bold: true, font: 'Times New Roman', size: 22 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2200, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  spacing: { after: 70 },
                  children: [new TextRun({ text: m.roll, bold: true, font: 'Times New Roman', size: 22 })],
                }),
              ],
            }),
          ],
        })
    ),
  });
  return table;
}

function makeFooter() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: 'Times New Roman',
            size: 21,
          }),
        ],
      }),
    ],
  });
}

function makeChapterHeading(text, withBreak = true) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    pageBreakBefore: withBreak,
    spacing: { before: 0, after: 260 },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        bold: true,
        font: 'Times New Roman',
        size: 32,
      }),
    ],
  });
}

function makeSectionHeading(text, pageFlow = 'auto') {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    pageBreakBefore: pageFlow === 'next',
    keepNext: pageFlow !== 'pull',
    spacing: { before: pageFlow === 'pull' ? 140 : 220, after: pageFlow === 'pull' ? 70 : 110 },
    children: [new TextRun({ text, bold: true, font: 'Times New Roman', size: 28 })],
  });
}

function makeSubSectionHeading(text, pageFlow = 'auto') {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    pageBreakBefore: pageFlow === 'next',
    keepNext: pageFlow !== 'pull',
    spacing: { before: pageFlow === 'pull' ? 100 : 160, after: pageFlow === 'pull' ? 60 : 90 },
    children: [new TextRun({ text, bold: true, font: 'Times New Roman', size: 24 })],
  });
}

function makeBodyParagraph(text, style = {}) {
  const alignMap = {
    left: AlignmentType.LEFT,
    center: AlignmentType.CENTER,
    right: AlignmentType.RIGHT,
    justify: AlignmentType.JUSTIFIED,
  };
  const isPull = style.pageFlow === 'pull';
  return new Paragraph({
    alignment: alignMap[style.align] || AlignmentType.JUSTIFIED,
    pageBreakBefore: style.pageFlow === 'next',
    keepLines: !isPull,
    spacing: { line: Math.round((style.lineSpacing || 1.5) * 240), after: isPull ? 90 : 160 },
    children: [new TextRun({ text, font: 'Times New Roman', size: Math.round((style.fontSize || 12) * 2) })],
  });
}

function makeCaptionParagraph(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 180 },
    children: [new TextRun({ text, italics: true, font: 'Times New Roman', size: 21 })],
  });
}

function makeCodeBlock(title, code) {
  const paragraphs = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      keepNext: true,
      spacing: { before: 140, after: 80 },
      children: [new TextRun({ text: title, bold: true, font: 'Times New Roman', size: 22 })],
    }),
  ];
  String(code || '')
    .split(/\r?\n/)
    .slice(0, 30)
    .forEach((line) => {
      paragraphs.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { line: 240, after: 20 },
          children: [new TextRun({ text: line || ' ', font: 'Courier New', size: 20 })],
        })
      );
    });
  return paragraphs;
}

function makeTable(tableSpec) {
  const { headers = [], rows = [] } = tableSpec;
  const colWidth = Math.floor(8400 / Math.max(headers.length, 1));

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          width: { size: colWidth, type: WidthType.DXA },
          shading: { fill: 'F1F5F9' },
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: { line: 240, before: 60, after: 60 },
              children: [new TextRun({ text: String(h), bold: true, font: 'Times New Roman', size: 21 })],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: r.map(
          (cell) =>
            new TableCell({
              width: { size: colWidth, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { line: 240, before: 50, after: 50 },
                  children: [new TextRun({ text: String(cell ?? ''), font: 'Times New Roman', size: 20 })],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: THIN_BORDERS,
    rows: [headerRow, ...dataRows],
  });
}

function makeImageBlock(dataUrl, width = 450, height = 270, caption = '', pageBreakBefore = false) {
  if (!dataUrl) return [];
  try {
    const bytes = dataUrlToUint8Array(dataUrl);
    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        pageBreakBefore,
        keepNext: Boolean(caption),
        spacing: { before: 140, after: 60 },
        children: [new ImageRun({ data: bytes, transformation: { width, height } })],
      }),
      ...(caption ? [makeCaptionParagraph(caption)] : []),
    ];
  } catch {
    return [];
  }
}

function makeDiagramBlock(diagram) {
  if (!diagram || !diagram.pngDataUrl) return [];
  const maxW = 460 * (diagram.scale || 1);
  const ratio = diagram.width > 0 ? Math.min(1, maxW / diagram.width) : 0.75 * (diagram.scale || 1);
  const w = Math.round((diagram.width || 560) * ratio);
  const h = Math.round((diagram.height || 300) * ratio);
  return makeImageBlock(
    diagram.pngDataUrl,
    w,
    h,
    `${diagram.figureNumber}: ${diagram.title}`,
    Boolean(diagram.pageFlow === 'next' || diagram.pageBreakBefore)
  );
}

export async function exportReportToDocx(report) {
  const logoDataUrl = await getCjitsLogoPngDataUrl();
  const logoBytes = logoDataUrl ? dataUrlToUint8Array(logoDataUrl) : null;

  const children = [];

  // Render exact Pages 1–10
  for (const fp of report.frontPages) {
    if (fp.kind === 'cjits-cover') {
      const d = fp.data;
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 80 },
          children: [new TextRun({ text: d.reportKind, bold: true, font: 'Times New Roman', size: 28 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [new TextRun({ text: 'On', bold: true, font: 'Times New Roman', size: 26 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 220 },
          children: [new TextRun({ text: d.projectTitle, bold: true, font: 'Times New Roman', size: 28 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [
            new TextRun({
              text: 'Submitted in partial fulfilment of the Requirements for the award of Degree of',
              italics: true,
              font: 'Times New Roman',
              size: 24,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: d.degree, bold: true, font: 'Times New Roman', size: 26 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: 'In', bold: true, italics: true, font: 'Times New Roman', size: 24 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [new TextRun({ text: d.department, bold: true, font: 'Times New Roman', size: 26 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 180 },
          children: [new TextRun({ text: 'By', bold: true, font: 'Times New Roman', size: 24 })],
        }),
        makeMembersTable(d.members, false),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 240, after: 100 },
          children: [new TextRun({ text: 'Under the esteemed guidance', bold: true, font: 'Times New Roman', size: 24 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [new TextRun({ text: 'Of', bold: true, italics: true, font: 'Times New Roman', size: 24 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 40 },
          children: [new TextRun({ text: d.guideName, bold: true, font: 'Times New Roman', size: 24 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: d.guideDesignation, bold: true, font: 'Times New Roman', size: 24 })],
        }),
        ...(makeLogoRun(logoBytes, 88)
          ? [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 60, after: 160 },
                children: [makeLogoRun(logoBytes, 88)],
              }),
            ]
          : []),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
          children: [new TextRun({ text: d.collegeName, bold: true, font: 'Times New Roman', size: 24 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
          children: [new TextRun({ text: d.collegeAddress, bold: true, font: 'Times New Roman', size: 22 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [new TextRun({ text: `Department of ${titleCase(d.department)}`, bold: true, font: 'Times New Roman', size: 22 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: d.academicYear, bold: true, font: 'Times New Roman', size: 24 })],
        })
      );
    } else if (fp.kind === 'cjits-certificate') {
      const d = fp.data;
      children.push(
        ...makeCenteredCollegeBanner(d, logoBytes, true),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 200 },
          children: [
            new TextRun({
              text: 'CERTIFICATE',
              bold: true,
              underline: { type: UnderlineType.SINGLE },
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        }),
        makeBodyParagraph(d.body),
        new Paragraph({ spacing: { before: 1200 }, children: [] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: NO_BORDERS,
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 3000, type: WidthType.DXA },
                  children: [
                    new Paragraph({ children: [new TextRun({ text: 'Project Co-Guide', bold: true, font: 'Times New Roman', size: 22 })] }),
                    new Paragraph({ children: [new TextRun({ text: d.coGuideName, bold: true, font: 'Times New Roman', size: 22 })] }),
                    new Paragraph({ children: [new TextRun({ text: d.coGuideDesignation, font: 'Times New Roman', size: 21 })] }),
                  ],
                }),
                new TableCell({
                  width: { size: 3000, type: WidthType.DXA },
                  children: [
                    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Project Guide', bold: true, font: 'Times New Roman', size: 22 })] }),
                    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: d.guideName, bold: true, font: 'Times New Roman', size: 22 })] }),
                    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: d.guideDesignation, font: 'Times New Roman', size: 21 })] }),
                  ],
                }),
                new TableCell({
                  width: { size: 3000, type: WidthType.DXA },
                  children: [
                    new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'HOD-CSE', bold: true, font: 'Times New Roman', size: 22 })] }),
                    new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: d.hodName, bold: true, font: 'Times New Roman', size: 22 })] }),
                    new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: d.hodDesignation, font: 'Times New Roman', size: 21 })] }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 900 },
          children: [new TextRun({ text: 'External Examiner', bold: true, font: 'Times New Roman', size: 22 })],
        })
      );
    } else if (fp.kind === 'cjits-declaration') {
      const d = fp.data;
      children.push(
        ...makeCenteredCollegeBanner(d, logoBytes, true),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 240 },
          children: [
            new TextRun({
              text: 'DECLARATION',
              bold: true,
              underline: { type: UnderlineType.SINGLE },
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        }),
        makeBodyParagraph(d.body),
        new Paragraph({ spacing: { before: 900 }, children: [] }),
        makeMembersTable(d.members, true)
      );
    } else if (fp.kind === 'cjits-acknowledgement') {
      children.push(
        makeChapterHeading('ACKNOWLEDGEMENT', true),
        ...fp.paragraphs.map((p) => makeBodyParagraph(p)),
        new Paragraph({ spacing: { before: 500 }, children: [] }),
        makeMembersTable(fp.members, true)
      );
    } else if (fp.kind === 'cjits-institute-vm') {
      const d = fp.data;
      children.push(
        ...makeSideLogoHeader(d, logoBytes, true),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 220, after: 200 },
          children: [new TextRun({ text: 'Vision and Mission of the Institute', bold: true, font: 'Times New Roman', size: 26 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: 'Vision', bold: true, font: 'Times New Roman', size: 24 })],
        }),
        makeBodyParagraph(d.vision),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 120 },
          children: [new TextRun({ text: 'Mission', bold: true, font: 'Times New Roman', size: 24 })],
        }),
        makeBodyParagraph(d.missionIntro),
        ...d.missions.map((m) => makeBodyParagraph(m))
      );
    } else if (fp.kind === 'cjits-dept-vm') {
      const d = fp.data;
      children.push(
        ...makeSideLogoHeader(d, logoBytes, true),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 220, after: 200 },
          children: [new TextRun({ text: 'Department Vision & Mission', bold: true, font: 'Times New Roman', size: 26 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [new TextRun({ text: 'Vision', bold: true, font: 'Times New Roman', size: 24 })],
        }),
        ...d.visionBullets.map((b) => makeBodyParagraph(`•  ${b}`)),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 140, after: 120 },
          children: [new TextRun({ text: 'Mission', bold: true, font: 'Times New Roman', size: 24 })],
        }),
        ...d.missionBullets.map((b) => makeBodyParagraph(`•  ${b}`))
      );
    } else if (fp.kind === 'cjits-peo') {
      const d = fp.data;
      children.push(
        ...makeSideLogoHeader(d, logoBytes, true),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 260, after: 260 },
          children: [
            new TextRun({
              text: 'Program Educational Objectives',
              underline: { type: UnderlineType.SINGLE },
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        }),
        ...d.peos.map((p) => makeBodyParagraph(`${p.code}    ${p.text}`))
      );
    } else if (fp.kind === 'cjits-po') {
      const d = fp.data;
      children.push(
        ...makeSideLogoHeader(d, logoBytes, true),
        new Paragraph({ spacing: { after: 120 }, children: [] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: THIN_BORDERS,
          rows: [
            new TableRow({
              children: [
                new TableCell({ width: { size: 1300, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }),
                new TableCell({
                  width: { size: 7300, type: WidthType.DXA },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 60, after: 60 },
                      children: [new TextRun({ text: 'Program Outcomes', font: 'Times New Roman', size: 21 })],
                    }),
                  ],
                }),
              ],
            }),
            ...d.pos.map(
              (po) =>
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 1300, type: WidthType.DXA },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          spacing: { before: 40, after: 40 },
                          children: [new TextRun({ text: po.code, font: 'Times New Roman', size: 19 })],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 7300, type: WidthType.DXA },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.LEFT,
                          spacing: { line: 220, before: 40, after: 40 },
                          children: [new TextRun({ text: po.text, font: 'Times New Roman', size: 18 })],
                        }),
                      ],
                    }),
                  ],
                })
            ),
          ],
        })
      );
    } else if (fp.kind === 'cjits-pso') {
      const d = fp.data;
      children.push(
        ...makeSideLogoHeader(d, logoBytes, true),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 260, after: 260 },
          children: [
            new TextRun({
              text: 'Program Specific Outcomes',
              underline: { type: UnderlineType.SINGLE },
              font: 'Times New Roman',
              size: 26,
            }),
          ],
        }),
        ...d.psos.map((p) => makeBodyParagraph(`${p.code}    ${p.text}`))
      );
    } else {
      children.push(
        makeChapterHeading(fp.title, true),
        ...(fp.paragraphs || []).map((p) => makeBodyParagraph(p))
      );
    }
  }

  // Page 11–12: Table of Contents
  children.push(makeChapterHeading('TABLE OF CONTENTS', true));
  report.chapters.forEach((ch) => {
    children.push(
      new Paragraph({
        spacing: { before: 80, after: 40 },
        children: [
          new TextRun({
            text: `${ch.heading} .................................................... ${ch.tocPage || ''}`,
            bold: true,
            font: 'Times New Roman',
            size: 23,
          }),
        ],
      })
    );
    (ch.sections || []).forEach((sec) => {
      children.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: `${sec.heading} ........................................ ${sec.tocPage || ''}`,
              font: 'Times New Roman',
              size: 21,
            }),
          ],
        })
      );
      (sec.subsections || []).forEach((sub) => {
        children.push(
          new Paragraph({
            indent: { left: 720 },
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: `${sub.heading} ............................ ${sub.tocPage || ''}`,
                font: 'Times New Roman',
                size: 20,
              }),
            ],
          })
        );
      });
    });
  });

  // Page 13: List of Figures
  children.push(
    makeChapterHeading('LIST OF FIGURES', true),
    makeTable({
      headers: ['Sl.No', 'Content', 'Page No'],
      rows: (report.listOfFigures || []).map((f) => [f.slNo, f.content, String(f.pageNo)]),
    })
  );

  // Chapters 1–10 + References
  report.chapters.forEach((ch, chIdx) => {
    const startNewPage = chIdx === 0 || ch.pageFlow !== 'pull';
    children.push(makeChapterHeading(ch.heading, startNewPage));
    (ch.sections || []).forEach((sec) => {
      const secFlow = sec.pageFlow || (sec.pageBreakBefore ? 'next' : 'auto');
      children.push(makeSectionHeading(sec.heading, secFlow));
      (sec.paragraphs || []).forEach((para, pIdx) =>
        children.push(makeBodyParagraph(para, sec.paraStyles?.[pIdx]))
      );

      if (sec.diagram) children.push(...makeDiagramBlock(sec.diagram));
      if (sec.table) {
        if (sec.table.caption) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              pageBreakBefore: sec.table.pageFlow === 'next',
              keepNext: true,
              spacing: { before: 140, after: 80 },
              children: [new TextRun({ text: sec.table.caption, bold: true, font: 'Times New Roman', size: 21 })],
            })
          );
        }
        children.push(makeTable(sec.table));
      }
      if (sec.codeBlocks) {
        sec.codeBlocks.forEach((cb) => children.push(...makeCodeBlock(cb.title, cb.code)));
      }
      if (sec.screenshots && sec.screenshots.length > 0) {
        sec.screenshots.forEach((sc, sci) => {
          const scScale = sc.scale || 1;
          children.push(
            ...makeImageBlock(
              sc.dataUrl,
              Math.round(440 * scScale),
              Math.round(250 * scScale),
              `Fig 8.1.${sci + 1}: ${sc.caption || sc.name || 'Output Screen'}`,
              sc.pageFlow === 'next'
            )
          );
        });
      }
      if (sec.subsections) {
        sec.subsections.forEach((sub) => {
          const subFlow = sub.pageFlow || (sub.pageBreakBefore ? 'next' : 'auto');
          children.push(makeSubSectionHeading(sub.heading, subFlow));
          (sub.paragraphs || []).forEach((para, pIdx) =>
            children.push(makeBodyParagraph(para, sub.paraStyles?.[pIdx]))
          );
          if (sub.diagram) children.push(...makeDiagramBlock(sub.diagram));
        });
      }
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: A4_WIDTH, height: A4_HEIGHT },
            margin: {
              top: MARGIN_1_IN,
              bottom: MARGIN_1_IN,
              right: MARGIN_1_IN,
              left: MARGIN_1_5_IN,
            },
            pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
          },
        },
        footers: { default: makeFooter() },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

function titleCase(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
