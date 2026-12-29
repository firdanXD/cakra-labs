import { readFile } from "node:fs/promises";
import path from "node:path";
import { rgb } from "pdf-lib";

export const PAGE_WIDTH = 595.28; // A4 width in pt
export const PAGE_HEIGHT = 841.89; // A4 height in pt
export const MARGIN_X = 44;
export const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
export const BOTTOM_LIMIT = 44;

// Bright modern Cakra Labs Admin palette
export const COLORS = {
  primary: rgb(26 / 255, 115 / 255, 232 / 255), // #1a73e8
  primarySoft: rgb(237 / 255, 245 / 255, 255 / 255), // #edf5ff
  primaryBorder: rgb(197 / 255, 222 / 255, 253 / 255), // #c5defd
  ink: rgb(16 / 255, 37 / 255, 51 / 255), // #102533
  text: rgb(17 / 255, 24 / 255, 39 / 255), // #111827
  text2: rgb(75 / 255, 92 / 255, 107 / 255), // #4b5c6b
  muted: rgb(113 / 255, 131 / 255, 148 / 255), // #718394
  surfaceSubtle: rgb(248 / 255, 250 / 255, 252 / 255), // #f8fafc
  tableHead: rgb(241 / 255, 245 / 255, 249 / 255), // #f1f5f9
  rowAlt: rgb(250 / 255, 252 / 255, 255 / 255), // #fafcff
  border: rgb(226 / 255, 232 / 255, 240 / 255), // #e2e8f0
  borderStrong: rgb(203 / 255, 213 / 255, 225 / 255), // #cbd5e1
  white: rgb(1, 1, 1),
};

const STATUS_TONES = {
  success: {
    bg: rgb(232 / 255, 248 / 255, 238 / 255), // #e8f8ee
    fg: rgb(20 / 255, 108 / 255, 53 / 255), // #146c35
    bd: rgb(188 / 255, 232 / 255, 203 / 255), // #bce8cb
  },
  info: {
    bg: COLORS.primarySoft,
    fg: rgb(11 / 255, 96 / 255, 176 / 255), // #0b60b0
    bd: COLORS.primaryBorder,
  },
  warning: {
    bg: rgb(255 / 255, 246 / 255, 224 / 255), // #fff6e0
    fg: rgb(146 / 255, 84 / 255, 2 / 255), // #925402
    bd: rgb(245 / 255, 219 / 255, 155 / 255), // #f5db9b
  },
  danger: {
    bg: rgb(254 / 255, 236 / 255, 236 / 255), // #feecec
    fg: rgb(180 / 255, 35 / 255, 35 / 255), // #b42323
    bd: rgb(247 / 255, 199 / 255, 199 / 255), // #f7c7c7
  },
  neutral: {
    bg: rgb(241 / 255, 245 / 255, 249 / 255), // #f1f5f9
    fg: rgb(71 / 255, 85 / 255, 105 / 255), // #475569
    bd: COLORS.border,
  },
};

export function getStatusColors(tone) {
  return STATUS_TONES[tone] || STATUS_TONES.neutral;
}

/**
 * Standard PDF fonts (Helvetica) use WinAnsi encoding.
 * Normalize common Unicode punctuation and strip unsupported glyphs so
 * pdf-lib never throws on Indonesian user input.
 */
export function safeText(input) {
  if (input === null || input === undefined) return "";
  return String(input)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2192/g, "->")
    .replace(/\u00A0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[^\x0A\x20-\x7E\xA1-\xFF]/g, "");
}

export function wrapText(text, font, fontSize, maxWidth) {
  const cleaned = safeText(text);
  if (!cleaned) return [];
  const paragraphs = cleaned.split("\n");
  const lines = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }

    const words = trimmed.split(/\s+/);
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
          current = word;
        } else {
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }

    if (current) lines.push(current);
  }

  return lines;
}

export async function tryLoadLogo(pdfDoc) {
  try {
    const logoPath = path.join(process.cwd(), "public", "mark.png");
    const pngBytes = await readFile(logoPath);
    return await pdfDoc.embedPng(pngBytes);
  } catch {
    return null;
  }
}

export function drawRightText(page, text, xRight, yPos, font, size, color) {
  const value = safeText(text);
  const width = font.widthOfTextAtSize(value, size);
  page.drawText(value, { x: xRight - width, y: yPos, size, font, color });
}

export function drawTopAccentBar(page) {
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 5,
    width: PAGE_WIDTH,
    height: 5,
    color: COLORS.primary,
  });
}

export function drawDocumentHeader({
  page,
  logoImage,
  fontRegular,
  fontBold,
  companyName,
  companyTagline,
  docEyebrow,
  docNumber,
  statusLabel,
  statusTone,
}) {
  drawTopAccentBar(page);

  let brandX = MARGIN_X;
  const headerTop = PAGE_HEIGHT - 20;
  if (logoImage) {
    page.drawRectangle({
      x: MARGIN_X,
      y: headerTop - 34,
      width: 34,
      height: 34,
      color: COLORS.primarySoft,
      borderColor: COLORS.primaryBorder,
      borderWidth: 0.75,
    });
    page.drawImage(logoImage, {
      x: MARGIN_X + 6,
      y: headerTop - 28,
      width: 22,
      height: 22,
    });
    brandX = MARGIN_X + 44;
  }

  page.drawText(safeText(companyName), {
    x: brandX,
    y: headerTop - 15,
    size: 15.5,
    font: fontBold,
    color: COLORS.ink,
  });
  const tagLines = wrapText(companyTagline, fontRegular, 8.4, 230);
  if (tagLines.length > 0) {
    page.drawText(tagLines[0], {
      x: brandX,
      y: headerTop - 28,
      size: 8.4,
      font: fontRegular,
      color: COLORS.muted,
    });
  }

  // Right side: eyebrow, document number, status pill
  drawRightText(
    page,
    docEyebrow,
    PAGE_WIDTH - MARGIN_X,
    headerTop - 7,
    fontBold,
    7.8,
    COLORS.primary,
  );
  drawRightText(
    page,
    docNumber,
    PAGE_WIDTH - MARGIN_X,
    headerTop - 23,
    fontBold,
    14.5,
    COLORS.ink,
  );

  const toneColors = getStatusColors(statusTone);
  const badgeText = safeText(statusLabel).toUpperCase();
  const badgeW = Math.max(64, fontBold.widthOfTextAtSize(badgeText, 7.2) + 16);
  const badgeH = 15;
  const badgeX = PAGE_WIDTH - MARGIN_X - badgeW;
  const badgeY = headerTop - 42;

  page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: toneColors.bg,
    borderColor: toneColors.bd,
    borderWidth: 0.75,
  });
  drawRightText(
    page,
    badgeText,
    PAGE_WIDTH - MARGIN_X - 8,
    badgeY + 4.8,
    fontBold,
    7.2,
    toneColors.fg,
  );

  const dividerY = headerTop - 50;
  page.drawLine({
    start: { x: MARGIN_X, y: dividerY },
    end: { x: PAGE_WIDTH - MARGIN_X, y: dividerY },
    thickness: 0.75,
    color: COLORS.border,
  });

  return dividerY - 12;
}

export function drawPartyCards({
  page,
  y,
  fontRegular,
  fontBold,
  leftTitle,
  leftLines,
  rightTitle,
  rightLines,
}) {
  const gap = 12;
  const cardW = (CONTENT_WIDTH - gap) / 2;
  const padX = 10;
  const innerW = cardW - padX * 2;

  function expand(lines) {
    const out = [];
    for (const item of lines) {
      const size = item.bold ? 9.4 : 8.2;
      const font = item.bold ? fontBold : fontRegular;
      const wrapped = wrapText(item.text, font, size, innerW);
      for (const ln of wrapped) {
        out.push({
          text: ln,
          bold: Boolean(item.bold),
          size,
          step: item.bold ? 11.8 : 10.6,
        });
      }
    }
    return out;
  }

  const lExpanded = expand(leftLines);
  const rExpanded = expand(rightLines);
  const lHeight = 24 + lExpanded.reduce((s, l) => s + l.step, 0) + 4;
  const rHeight = 24 + rExpanded.reduce((s, l) => s + l.step, 0) + 4;
  const boxH = Math.max(lHeight, rHeight, 54);

  const cards = [
    { x: MARGIN_X, title: leftTitle, lines: lExpanded },
    { x: MARGIN_X + cardW + gap, title: rightTitle, lines: rExpanded },
  ];

  for (const card of cards) {
    page.drawRectangle({
      x: card.x,
      y: y - boxH,
      width: cardW,
      height: boxH,
      color: COLORS.surfaceSubtle,
      borderColor: COLORS.border,
      borderWidth: 0.75,
    });
    page.drawText(safeText(card.title), {
      x: card.x + padX,
      y: y - 13,
      size: 7,
      font: fontBold,
      color: COLORS.primary,
    });
    let ly = y - 25;
    for (const line of card.lines) {
      page.drawText(line.text, {
        x: card.x + padX,
        y: ly,
        size: line.size,
        font: line.bold ? fontBold : fontRegular,
        color: line.bold ? COLORS.ink : COLORS.text2,
      });
      ly -= line.step;
    }
  }

  return y - boxH - 9;
}

export function drawMetaStrip({ page, y, fontBold, items }) {
  const colW = CONTENT_WIDTH / items.length;
  const padX = 10;
  const maxTextW = colW - padX * 2;

  const wrappedCols = items.map((item) => ({
    label: safeText(item.label),
    lines: wrapText(item.value || "-", fontBold, 8.4, maxTextW).slice(0, 2),
  }));
  const maxLines = Math.max(1, ...wrappedCols.map((c) => c.lines.length));
  const boxH = 20 + maxLines * 10.5;

  page.drawRectangle({
    x: MARGIN_X,
    y: y - boxH,
    width: CONTENT_WIDTH,
    height: boxH,
    color: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
    borderWidth: 0.75,
  });

  wrappedCols.forEach((col, idx) => {
    const cx = MARGIN_X + idx * colW;
    if (idx > 0) {
      page.drawLine({
        start: { x: cx, y: y - 6 },
        end: { x: cx, y: y - boxH + 6 },
        thickness: 0.5,
        color: COLORS.primaryBorder,
      });
    }
    page.drawText(col.label, {
      x: cx + padX,
      y: y - 11.5,
      size: 6.6,
      font: fontBold,
      color: COLORS.text2,
    });
    let vy = y - 22.5;
    for (const ln of col.lines) {
      page.drawText(ln, {
        x: cx + padX,
        y: vy,
        size: 8.4,
        font: fontBold,
        color: COLORS.ink,
      });
      vy -= 10.5;
    }
  });

  return y - boxH - 12;
}

export function drawTableHeaderBar({ page, y, fontBold, itemLabel }) {
  const barH = 22;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - barH,
    width: CONTENT_WIDTH,
    height: barH,
    color: COLORS.tableHead,
    borderColor: COLORS.border,
    borderWidth: 0.75,
  });
  const textY = y - 14;
  page.drawText("NO", {
    x: MARGIN_X + 10,
    y: textY,
    size: 7.4,
    font: fontBold,
    color: COLORS.text2,
  });
  page.drawText(safeText(itemLabel), {
    x: MARGIN_X + 34,
    y: textY,
    size: 7.4,
    font: fontBold,
    color: COLORS.text2,
  });
  drawRightText(page, "QTY", MARGIN_X + 332, textY, fontBold, 7.4, COLORS.text2);
  drawRightText(page, "HARGA SATUAN", MARGIN_X + 418, textY, fontBold, 7.4, COLORS.text2);
  drawRightText(page, "SUBTOTAL", PAGE_WIDTH - MARGIN_X - 10, textY, fontBold, 7.4, COLORS.text2);
  return y - barH;
}

export function drawFooters({ pdfDoc, fontRegular, companyName, docNumber }) {
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: MARGIN_X, y: 30 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: 30 },
      thickness: 0.6,
      color: COLORS.border,
    });
    p.drawText(safeText(`${companyName} - ${docNumber}`), {
      x: MARGIN_X,
      y: 18,
      size: 7.6,
      font: fontRegular,
      color: COLORS.muted,
    });
    const pageText = `Halaman ${idx + 1} dari ${pages.length}`;
    drawRightText(p, pageText, PAGE_WIDTH - MARGIN_X, 18, fontRegular, 7.6, COLORS.muted);
  });
}
