export interface PdfJpegPageInput {
  dataBase64: string;
  pixelWidth: number;
  pixelHeight: number;
}

/**
 * Pure TypeScript PDF 1.4 generator (zero external dependencies, exclusive to VS Code extension).
 * Encodes multi-page 2x-DPI JPEG rasterized A4 document canvases directly as `/DCTDecode` XObjects
 * inside an A4 (`595.28 x 841.89 pt`) PDF with exact cross-reference byte offsets.
 */
export function buildPdfFromJpegPages(pages: PdfJpegPageInput[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Cannot build PDF from zero pages.');
  }

  const pageWidthPt = 595.28;
  const pageHeightPt = 841.89;
  const chunks: Buffer[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = Buffer.from(s, 'latin1');
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Buffer) => {
    chunks.push(b);
    cursor += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Object 1: Catalog, Object 2: Pages
  // Each page uses 3 objects: Page, Content stream, Image XObject -> start at obj 3
  const pageObjIds: number[] = [];
  const startObjId = 3;

  // Reserve space cleanly by assigning deterministic object numbers:
  // 1: Catalog, 2: Pages
  // For page i (0-based):
  //   pageObjId    = 3 + i * 3
  //   contentObjId = 4 + i * 3
  //   imageObjId   = 5 + i * 3
  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(startObjId + i * 3);
  }

  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = cursor;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const pageId = startObjId + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const jpegBytes = Buffer.from(page.dataBase64, 'base64');

    const drawContent = `q\n${pageWidthPt.toFixed(2)} 0 0 ${pageHeightPt.toFixed(2)} 0 0 cm\n/Im${i} Do\nQ\n`;

    offsets[pageId] = cursor;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt.toFixed(2)} ${pageHeightPt.toFixed(2)}] /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    offsets[contentId] = cursor;
    pushStr(
      `${contentId} 0 obj\n<< /Length ${drawContent.length} >>\nstream\n${drawContent}endstream\nendobj\n`
    );

    offsets[imageId] = cursor;
    pushStr(
      `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.max(1, Math.round(page.pixelWidth))} /Height ${Math.max(1, Math.round(page.pixelHeight))} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjs = startObjId + pages.length * 3;
  const xrefPos = cursor;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < totalObjs; id++) {
    const off = String(offsets[id] ?? 0).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );

  return Buffer.concat(chunks);
}
