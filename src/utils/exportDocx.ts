import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { ILLUSTRATION_ASSETS } from '../data/illustrations';
import {
  getDifficultyConfig,
  getLanguageOption,
  type PaperSize,
  type PrintFontSize,
  type Worksheet,
} from '../types/worksheet';
import primaryWritingLineUrl from '../assets/images/primary-writing-line.png';
import standardWritingLineUrl from '../assets/images/standard-writing-line.png';

export interface ExportDocxOptions {
  worksheet: Worksheet;
  paperSize: PaperSize;
  fontSize: PrintFontSize;
  primaryLines: boolean;
  showIllustration: boolean;
  includeAnswerKey: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const FONT_BODY = 'Calibri';
const FONT_DISPLAY = 'Georgia';

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
} as const;

const NO_CELL_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
} as const;

interface LoadedImage {
  data: Uint8Array;
  type: 'png' | 'jpg';
  width: number;
  height: number;
}

const assetBytesCache = new Map<string, Uint8Array>();

async function fetchAssetBytes(url: string): Promise<Uint8Array> {
  const cached = assetBytesCache.get(url);
  if (cached) return cached;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load image asset: ${url}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  assetBytesCache.set(url, bytes);
  return bytes;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not decode image: ${src}`));
    img.src = src;
  });
}

async function loadImageForDocx(src: string): Promise<LoadedImage | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    const mime = (blob.type || '').toLowerCase();

    const objectUrl = URL.createObjectURL(blob);
    let naturalWidth = 400;
    let naturalHeight = 300;
    try {
      const img = await loadHtmlImage(objectUrl);
      naturalWidth = img.naturalWidth || 400;
      naturalHeight = img.naturalHeight || 300;

      // Convert non-PNG/JPEG formats (e.g. WebP) to PNG via canvas for Word compatibility
      if (mime !== 'image/png' && mime !== 'image/jpeg' && mime !== 'image/jpg') {
        const canvas = document.createElement('canvas');
        canvas.width = naturalWidth;
        canvas.height = naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const pngBlob = await new Promise<Blob | null>((res) =>
          canvas.toBlob((b) => res(b), 'image/png')
        );
        if (!pngBlob) return null;
        return {
          data: new Uint8Array(await pngBlob.arrayBuffer()),
          type: 'png',
          width: naturalWidth,
          height: naturalHeight,
        };
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());
    return {
      data: bytes,
      type: mime === 'image/png' ? 'png' : 'jpg',
      width: naturalWidth,
      height: naturalHeight,
    };
  } catch {
    return null;
  }
}

function sanitizeFilename(input: string): string {
  return input
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function exportWorksheetToDocx({
  worksheet,
  paperSize,
  fontSize,
  primaryLines,
  showIllustration,
  includeAnswerKey,
}: ExportDocxOptions): Promise<void> {
  const lang = getLanguageOption(worksheet.language);
  const diff = getDifficultyConfig(worksheet.difficulty);

  // Page dimensions in twips (1 inch = 1440 twips)
  const pageWidthTwips = paperSize === 'a4' ? 11906 : 12240; // 210mm or 8.5in
  const pageHeightTwips = paperSize === 'a4' ? 16838 : 15840; // 297mm or 11in
  const marginTwips = 648; // 0.45in
  const contentWidthTwips = pageWidthTwips - marginTwips * 2;
  // Convert twips to 96-DPI pixels for ImageRun sizing (1in = 1440 twips = 96px -> 15 twips/px)
  const contentWidthPx = Math.round(contentWidthTwips / 15);
  const writingLineWidthPx = contentWidthPx - 26;
  const writingLineHeightPx = primaryLines ? 27 : 21;

  // Typography sizes in half-points
  const titleHalfPt = fontSize === 'large' ? 38 : 36;
  const bodyHalfPt =
    fontSize === 'large' ? 24 : worksheet.difficulty <= 2 ? 22 : 21;
  const questionHalfPt = fontSize === 'large' ? 22 : 20;
  const optionHalfPt = fontSize === 'large' ? 21 : 19;

  // Load pregenerated handwriting-line PNG and optional story illustration in parallel
  const lineAssetUrl = primaryLines ? primaryWritingLineUrl : standardWritingLineUrl;
  const illustrationAsset =
    ILLUSTRATION_ASSETS[worksheet.illustrationTheme] ?? ILLUSTRATION_ASSETS.woodland;
  const hasCustomIllustration = Boolean(worksheet.illustrationUrl);
  const isUsingCustomIllustration =
    hasCustomIllustration && worksheet.useCustomIllustration !== false;
  const activeIllustrationSrc = isUsingCustomIllustration
    ? worksheet.illustrationUrl!
    : illustrationAsset.src;

  const [lineImageBytes, loadedIllustration] = await Promise.all([
    fetchAssetBytes(lineAssetUrl),
    showIllustration ? loadImageForDocx(activeIllustrationSrc) : Promise.resolve(null),
  ]);

  const children: Array<Paragraph | Table> = [];

  // 1. Top Student Header Line (Name / Date on left, Language & Level on right)
  const headerTable = new Table({
    width: { size: contentWidthTwips, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: Math.round(contentWidthTwips * 0.74), type: WidthType.DXA },
            borders: {
              ...NO_CELL_BORDERS,
              bottom: { style: BorderStyle.SINGLE, size: 12, color: '0F172A' },
            },
            margins: { top: 0, bottom: 100, left: 0, right: 80 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `${worksheet.labels.name}: `,
                    font: FONT_BODY,
                    size: 20,
                    bold: true,
                    color: '1E293B',
                  }),
                  new TextRun({
                    text: '_________________________     ',
                    font: FONT_BODY,
                    size: 20,
                    color: '64748B',
                  }),
                  new TextRun({
                    text: `${worksheet.labels.date}: `,
                    font: FONT_BODY,
                    size: 20,
                    bold: true,
                    color: '1E293B',
                  }),
                  new TextRun({
                    text: '_______________',
                    font: FONT_BODY,
                    size: 20,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: {
              size: contentWidthTwips - Math.round(contentWidthTwips * 0.74),
              type: WidthType.DXA,
            },
            borders: {
              ...NO_CELL_BORDERS,
              bottom: { style: BorderStyle.SINGLE, size: 12, color: '0F172A' },
            },
            verticalAlign: VerticalAlign.BOTTOM,
            margins: { top: 0, bottom: 100, left: 80, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `${lang.nativeName} · Level ${worksheet.difficulty}`,
                    font: FONT_BODY,
                    size: 18,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
  children.push(headerTable);

  // 2. Title + Story Passage (+ optional Coloring Illustration on the right)
  const storyParagraphs: Paragraph[] = [
    new Paragraph({
      spacing: { before: 140, after: worksheet.englishTitle && worksheet.language !== 'en' ? 40 : 120 },
      children: [
        new TextRun({
          text: worksheet.title,
          font: FONT_DISPLAY,
          size: titleHalfPt,
          bold: true,
          color: '020617',
        }),
      ],
    }),
  ];

  if (worksheet.englishTitle && worksheet.language !== 'en') {
    storyParagraphs.push(
      new Paragraph({
        spacing: { before: 0, after: 110 },
        children: [
          new TextRun({
            text: worksheet.englishTitle,
            font: FONT_BODY,
            size: 18,
            italics: true,
            color: '64748B',
          }),
        ],
      })
    );
  }

  worksheet.paragraphs.forEach((paragraph, idx) => {
    storyParagraphs.push(
      new Paragraph({
        spacing: {
          before: 0,
          after: idx === worksheet.paragraphs.length - 1 ? 60 : 110,
          line: fontSize === 'large' ? 320 : 290,
        },
        children: [
          new TextRun({
            text: paragraph,
            font: FONT_BODY,
            size: bodyHalfPt,
            color: '0F172A',
          }),
        ],
      })
    );
  });

  if (loadedIllustration) {
    const illoColWidthTwips = 2850; // ~1.98in
    const textColWidthTwips = contentWidthTwips - illoColWidthTwips;
    const maxIlloPxW = 172;
    const maxIlloPxH = 132;
    const scale = Math.min(
      maxIlloPxW / loadedIllustration.width,
      maxIlloPxH / loadedIllustration.height
    );
    const illoW = Math.max(40, Math.round(loadedIllustration.width * scale));
    const illoH = Math.max(30, Math.round(loadedIllustration.height * scale));

    const storyHeroTable = new Table({
      width: { size: contentWidthTwips, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: textColWidthTwips, type: WidthType.DXA },
              borders: NO_CELL_BORDERS,
              margins: { top: 0, bottom: 0, left: 0, right: 200 },
              children: storyParagraphs,
            }),
            new TableCell({
              width: { size: illoColWidthTwips, type: WidthType.DXA },
              borders: NO_CELL_BORDERS,
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 140, bottom: 0, left: 0, right: 0 },
              children: [
                new Table({
                  width: { size: illoColWidthTwips - 40, type: WidthType.DXA },
                  layout: TableLayoutType.FIXED,
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  },
                  rows: [
                    new TableRow({
                      children: [
                        new TableCell({
                          width: { size: illoColWidthTwips - 40, type: WidthType.DXA },
                          margins: { top: 80, bottom: 80, left: 80, right: 80 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              spacing: { before: 0, after: 0 },
                              children: [
                                new ImageRun({
                                  data: loadedIllustration.data,
                                  type: loadedIllustration.type,
                                  transformation: { width: illoW, height: illoH },
                                }),
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    children.push(storyHeroTable);
  } else {
    children.push(...storyParagraphs);
  }

  // 3. Vocabulary Helper Box
  if (worksheet.vocabulary.length > 0) {
    const halfWidth = Math.floor(contentWidthTwips / 2);
    const vocabRows: TableRow[] = [
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            width: { size: contentWidthTwips, type: WidthType.DXA },
            borders: NO_CELL_BORDERS,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
            margins: { top: 80, bottom: 40, left: 140, right: 140 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: worksheet.labels.vocabulary,
                    font: FONT_BODY,
                    size: 17,
                    bold: true,
                    color: '334155',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    for (let i = 0; i < worksheet.vocabulary.length; i += 2) {
      const leftItem = worksheet.vocabulary[i];
      const rightItem = worksheet.vocabulary[i + 1];
      const isLastRow = i + 2 >= worksheet.vocabulary.length;

      const buildVocabCell = (item: typeof leftItem | undefined, cellWidth: number) =>
        new TableCell({
          width: { size: cellWidth, type: WidthType.DXA },
          borders: NO_CELL_BORDERS,
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
          margins: { top: 25, bottom: isLastRow ? 80 : 25, left: 140, right: 120 },
          children: [
            new Paragraph({
              spacing: { before: 0, after: 0 },
              children: item
                ? [
                    new TextRun({
                      text: `${item.word}${item.pronunciation ? ` (${item.pronunciation})` : ''}`,
                      font: FONT_BODY,
                      size: 18,
                      bold: true,
                      color: '020617',
                    }),
                    new TextRun({
                      text: ' — ',
                      font: FONT_BODY,
                      size: 18,
                      color: '94A3B8',
                    }),
                    new TextRun({
                      text: item.meaning,
                      font: FONT_BODY,
                      size: 18,
                      color: '334155',
                    }),
                  ]
                : [],
            }),
          ],
        });

      vocabRows.push(
        new TableRow({
          children: [
            buildVocabCell(leftItem, halfWidth),
            buildVocabCell(rightItem, contentWidthTwips - halfWidth),
          ],
        })
      );
    }

    children.push(
      new Paragraph({
        spacing: { before: 80, after: 0 },
        children: [],
      }),
      new Table({
        width: { size: contentWidthTwips, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        borders: {
          top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          left: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          right: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        },
        rows: vocabRows,
      })
    );
  }

  // 4. Comprehension Questions
  children.push(
    new Paragraph({
      spacing: { before: 180, after: 100 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 4 },
      },
      children: [
        new TextRun({
          text: worksheet.labels.questions,
          font: FONT_BODY,
          size: 21,
          bold: true,
          color: '020617',
        }),
      ],
    })
  );

  worksheet.questions.forEach((question, qIndex) => {
    children.push(
      new Paragraph({
        spacing: { before: qIndex === 0 ? 40 : 130, after: 50 },
        keepNext: true,
        children: [
          new TextRun({
            text: `${qIndex + 1}. `,
            font: FONT_BODY,
            size: questionHalfPt,
            bold: true,
            color: '020617',
          }),
          new TextRun({
            text: question.prompt,
            font: FONT_BODY,
            size: questionHalfPt,
            bold: true,
            color: '0F172A',
          }),
        ],
      })
    );

    if (question.type === 'multiple_choice' && question.options && question.options.length > 0) {
      const optCount = question.options.length;
      const indentTwips = 260;
      const optTableWidth = contentWidthTwips - indentTwips;
      const colWidth = Math.floor(optTableWidth / optCount);

      children.push(
        new Table({
          width: { size: optTableWidth, type: WidthType.DXA },
          indent: { size: indentTwips, type: WidthType.DXA },
          layout: TableLayoutType.FIXED,
          borders: NO_BORDERS,
          rows: [
            new TableRow({
              children: question.options.map((option, optIdx) => {
                const width =
                  optIdx === optCount - 1 ? optTableWidth - colWidth * (optCount - 1) : colWidth;
                return new TableCell({
                  width: { size: width, type: WidthType.DXA },
                  borders: NO_CELL_BORDERS,
                  margins: { top: 20, bottom: 20, left: 0, right: 100 },
                  children: [
                    new Paragraph({
                      spacing: { before: 0, after: 0 },
                      children: [
                        new TextRun({
                          text: `(${OPTION_LETTERS[optIdx] ?? String(optIdx + 1)}) `,
                          font: FONT_BODY,
                          size: optionHalfPt,
                          bold: true,
                          color: '334155',
                        }),
                        new TextRun({
                          text: option,
                          font: FONT_BODY,
                          size: optionHalfPt,
                          color: '1E293B',
                        }),
                      ],
                    }),
                  ],
                });
              }),
            }),
          ],
        })
      );
    } else {
      const lineCount = question.writingLines ?? 2;
      for (let lineIdx = 0; lineIdx < lineCount; lineIdx++) {
        children.push(
          new Paragraph({
            indent: { left: 260 },
            spacing: {
              before: lineIdx === 0 ? 40 : 70,
              after: lineIdx === lineCount - 1 ? 30 : 0,
            },
            children: [
              new ImageRun({
                data: lineImageBytes,
                type: 'png',
                transformation: {
                  width: writingLineWidthPx,
                  height: writingLineHeightPx,
                },
              }),
            ],
          })
        );
      }
    }
  });

  // 5. Quiet Completion Footer
  const footerLeftWidth = Math.round(contentWidthTwips * 0.72);
  children.push(
    new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
    new Table({
      width: { size: contentWidthTwips, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: footerLeftWidth, type: WidthType.DXA },
              borders: {
                ...NO_CELL_BORDERS,
                top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
              },
              margins: { top: 80, bottom: 0, left: 0, right: 80 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0 },
                  children: [
                    new TextRun({
                      text: `☐  ${worksheet.labels.checkRead}      ☐  ${worksheet.labels.checkAnswers}`,
                      font: FONT_BODY,
                      size: 17,
                      color: '64748B',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: contentWidthTwips - footerLeftWidth, type: WidthType.DXA },
              borders: {
                ...NO_CELL_BORDERS,
                top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
              },
              margins: { top: 80, bottom: 0, left: 80, right: 0 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  spacing: { before: 0, after: 0 },
                  children: [
                    new TextRun({
                      text: `StorySheet · ${diff.label}`,
                      font: FONT_BODY,
                      size: 17,
                      color: '64748B',
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // 7. Optional Page 2: Parent Answer Key & Reading Tip
  if (includeAnswerKey) {
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: 'Parent Answer Key & Reading Tip',
            font: FONT_DISPLAY,
            size: 32,
            bold: true,
            color: '0F172A',
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 180 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 6 },
        },
        children: [
          new TextRun({
            text: `${worksheet.title}${worksheet.englishTitle ? ` (${worksheet.englishTitle})` : ''}`,
            font: FONT_BODY,
            size: 19,
            color: '64748B',
          }),
        ],
      })
    );

    worksheet.questions.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 80 },
          children: [
            new TextRun({
              text: `${idx + 1}. `,
              font: FONT_BODY,
              size: 21,
              bold: true,
              color: '0F172A',
            }),
            new TextRun({
              text: `${q.prompt} — `,
              font: FONT_BODY,
              size: 21,
              color: '64748B',
            }),
            new TextRun({
              text: q.answer,
              font: FONT_BODY,
              size: 21,
              bold: true,
              color: '020617',
            }),
          ],
        })
      );
    });

    if (worksheet.parentNote) {
      children.push(
        new Paragraph({
          spacing: { before: 200, after: 0 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 8 },
          },
          children: [
            new TextRun({
              text: 'Reading together tip: ',
              font: FONT_BODY,
              size: 19,
              bold: true,
              color: '1E293B',
            }),
            new TextRun({
              text: worksheet.parentNote,
              font: FONT_BODY,
              size: 19,
              color: '475569',
            }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidthTwips,
              height: pageHeightTwips,
            },
            margin: {
              top: marginTwips,
              right: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `${sanitizeFilename(
    `StorySheet - ${lang.name} - Level ${worksheet.difficulty} - ${worksheet.title}`
  )}.docx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
