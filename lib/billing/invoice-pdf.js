import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  INVOICE_STATUS_META,
  INVOICE_TYPE_LABEL,
  PAYMENT_STATUS_META,
  formatDateId,
  formatDateTimeId,
  formatIdr,
  formatPaymentType,
} from "./format.js";
import {
  BOTTOM_LIMIT,
  COLORS,
  CONTENT_WIDTH,
  MARGIN_X,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  drawDocumentHeader,
  drawFooters,
  drawMetaStrip,
  drawPartyCards,
  drawRightText,
  drawTableHeaderBar,
  drawTopAccentBar,
  getStatusColors,
  safeText,
  tryLoadLogo,
  wrapText,
} from "./pdf-theme.js";

export async function generateInvoicePdf({
  invoice,
  items = [],
  client = {},
  quotationNumber = null,
  payments = [],
  businessSettings = null,
}) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = await tryLoadLogo(pdfDoc);

  const companyName = safeText(businessSettings?.company_name || "Cakra Labs");
  const companyTagline = safeText(
    businessSettings?.company_tagline ||
      "Jasa pembuatan website dan aplikasi untuk bisnis",
  );
  const statusMeta = INVOICE_STATUS_META[invoice?.status] || {
    label: invoice?.status || "Draft",
    tone: "neutral",
  };
  const typeLabel = safeText(
    INVOICE_TYPE_LABEL[invoice?.invoice_type] || invoice?.invoice_type || "Tagihan",
  );
  const docNumber = safeText(invoice?.invoice_number || "INV-DRAFT");
  const remainingIdr =
    invoice?.remaining_idr !== undefined
      ? Number(invoice.remaining_idr)
      : Math.max(0, Number(invoice?.total_idr || 0) - Number(invoice?.paid_idr || 0));

  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = drawDocumentHeader({
    page,
    logoImage,
    fontRegular,
    fontBold,
    companyName,
    companyTagline,
    docEyebrow: "INVOICE TAGIHAN",
    docNumber,
    statusLabel: statusMeta.label,
    statusTone: statusMeta.tone,
  });

  function addPage() {
    page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    drawTopAccentBar(page);
    y = PAGE_HEIGHT - 44;
  }

  function ensureSpace(h) {
    if (y - h < BOTTOM_LIMIT) addPage();
  }

  // --- Party Info Cards ---
  const fromLines = [
    { text: companyName, bold: true },
    ...(businessSettings?.company_address ? [{ text: safeText(businessSettings.company_address) }] : []),
    ...(businessSettings?.company_email ? [{ text: `Email: ${safeText(businessSettings.company_email)}` }] : []),
    ...(businessSettings?.company_whatsapp ? [{ text: `WhatsApp: ${safeText(businessSettings.company_whatsapp)}` }] : []),
    ...(businessSettings?.tax_id ? [{ text: `NPWP: ${safeText(businessSettings.tax_id)}` }] : []),
  ];

  const clientLines = [
    { text: safeText(client?.name || "-"), bold: true },
    ...(client?.company_name ? [{ text: safeText(client.company_name) }] : []),
    ...(client?.address ? [{ text: safeText(client.address) }] : []),
    ...(client?.email ? [{ text: `Email: ${safeText(client.email)}` }] : []),
    ...(client?.phone ? [{ text: `WhatsApp: ${safeText(client.phone)}` }] : []),
  ];

  y = drawPartyCards({
    page,
    y,
    fontRegular,
    fontBold,
    leftTitle: "DARI",
    leftLines: fromLines,
    rightTitle: "TAGIHAN KEPADA",
    rightLines: clientLines,
  });

  // --- Soft Blue Metadata Strip ---
  y = drawMetaStrip({
    page,
    y,
    fontBold,
    items: [
      {
        label: "TANGGAL TERBIT",
        value: formatDateId(invoice?.issued_at || invoice?.invoice_date || invoice?.created_at),
      },
      {
        label: "JATUH TEMPO",
        value: invoice?.due_date ? formatDateId(invoice.due_date) : "-",
      },
      {
        label: "JENIS TAGIHAN",
        value: invoice?.milestone_label ? safeText(invoice.milestone_label) : typeLabel,
      },
      {
        label: "REF. QUOTATION",
        value: quotationNumber || "-",
      },
    ],
  });

  // --- Project Information ---
  page.drawText("PROYEK", {
    x: MARGIN_X,
    y,
    size: 7.2,
    font: fontBold,
    color: COLORS.primary,
  });
  y -= 13;
  for (const titleLine of wrapText(invoice?.project_name || "-", fontBold, 11.5, CONTENT_WIDTH)) {
    ensureSpace(14);
    page.drawText(titleLine, {
      x: MARGIN_X,
      y,
      size: 11.5,
      font: fontBold,
      color: COLORS.ink,
    });
    y -= 13;
  }
  if (invoice?.description) {
    for (const ln of wrapText(invoice.description, fontRegular, 8.6, CONTENT_WIDTH)) {
      ensureSpace(11.5);
      page.drawText(ln, {
        x: MARGIN_X,
        y,
        size: 8.6,
        font: fontRegular,
        color: COLORS.text2,
      });
      y -= 11;
    }
  }
  y -= 8;

  // --- Itemized Table ---
  ensureSpace(50);
  y = drawTableHeaderBar({
    page,
    y,
    fontBold,
    itemLabel: "ITEM TAGIHAN & DESKRIPSI",
  });

  items.forEach((item, idx) => {
    const nameLines = wrapText(item.item_name || "-", fontBold, 8.6, 236);
    const descLines = item.description
      ? wrapText(item.description, fontRegular, 7.8, 236)
      : [];
    const totalLineH = nameLines.length * 10.5 + descLines.length * 9.5;
    const rowH = Math.max(24, totalLineH + 10);

    if (y - rowH < BOTTOM_LIMIT) {
      addPage();
      y = drawTableHeaderBar({
        page,
        y,
        fontBold,
        itemLabel: "ITEM TAGIHAN & DESKRIPSI",
      });
    }

    const rowTop = y;
    const textStartY = rowTop - 11.5;

    if (idx % 2 === 1) {
      page.drawRectangle({
        x: MARGIN_X,
        y: rowTop - rowH,
        width: CONTENT_WIDTH,
        height: rowH,
        color: COLORS.rowAlt,
      });
    }

    page.drawText(String(idx + 1), {
      x: MARGIN_X + 11,
      y: textStartY,
      size: 8.2,
      font: fontRegular,
      color: COLORS.muted,
    });

    let ly = textStartY;
    for (const ln of nameLines) {
      page.drawText(ln, {
        x: MARGIN_X + 34,
        y: ly,
        size: 8.6,
        font: fontBold,
        color: COLORS.ink,
      });
      ly -= 10.5;
    }
    for (const dl of descLines) {
      page.drawText(dl, {
        x: MARGIN_X + 34,
        y: ly,
        size: 7.8,
        font: fontRegular,
        color: COLORS.muted,
      });
      ly -= 9.5;
    }

    drawRightText(
      page,
      `${item.quantity} ${safeText(item.unit || "paket")}`,
      MARGIN_X + 332,
      textStartY,
      fontRegular,
      8.2,
      COLORS.text2,
    );
    drawRightText(
      page,
      formatIdr(item.unit_price_idr),
      MARGIN_X + 418,
      textStartY,
      fontRegular,
      8.2,
      COLORS.text2,
    );
    drawRightText(
      page,
      formatIdr(item.line_total_idr),
      PAGE_WIDTH - MARGIN_X - 10,
      textStartY,
      fontBold,
      8.4,
      COLORS.ink,
    );

    y -= rowH;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_WIDTH - MARGIN_X, y },
      thickness: 0.5,
      color: COLORS.border,
    });
  });

  y -= 12;

  // --- Financial Summary Card ---
  const rows = [{ label: "Subtotal", value: formatIdr(invoice?.subtotal_idr || 0) }];
  if (Number(invoice?.discount_idr || 0) > 0) {
    rows.push({ label: "Diskon", value: `- ${formatIdr(invoice.discount_idr)}` });
  }
  if (invoice?.tax_enabled && Number(invoice?.tax_idr || 0) > 0) {
    rows.push({ label: `Pajak (${invoice.tax_rate}%)`, value: formatIdr(invoice.tax_idr) });
  }
  rows.push({ label: "Total Invoice", value: formatIdr(invoice?.total_idr || 0), bold: true });
  rows.push({ label: "Sudah Dibayar", value: formatIdr(invoice?.paid_idr || 0) });

  const cardW = 248;
  const cardX = PAGE_WIDTH - MARGIN_X - cardW;
  const rowsH = rows.length * 14 + 10;
  const totalBarH = 25;
  const sumCardH = rowsH + totalBarH;
  ensureSpace(sumCardH + 10);

  page.drawRectangle({
    x: cardX,
    y: y - sumCardH,
    width: cardW,
    height: sumCardH,
    color: COLORS.surfaceSubtle,
    borderColor: COLORS.border,
    borderWidth: 0.75,
  });

  let sy = y - 13;
  for (const r of rows) {
    page.drawText(safeText(r.label), {
      x: cardX + 12,
      y: sy,
      size: 8.6,
      font: r.bold ? fontBold : fontRegular,
      color: r.bold ? COLORS.ink : COLORS.text2,
    });
    drawRightText(
      page,
      r.value,
      cardX + cardW - 12,
      sy,
      r.bold ? fontBold : fontRegular,
      8.6,
      r.bold ? COLORS.ink : COLORS.text,
    );
    sy -= 14;
  }

  const barY = y - sumCardH;
  const isPaid = remainingIdr <= 0 && Number(invoice?.paid_idr || 0) > 0;
  const okColors = getStatusColors("success");
  page.drawRectangle({
    x: cardX,
    y: barY,
    width: cardW,
    height: totalBarH,
    color: isPaid ? okColors.bg : COLORS.primary,
    borderColor: isPaid ? okColors.bd : COLORS.primary,
    borderWidth: 0.75,
  });
  page.drawText(isPaid ? "LUNAS - SISA TAGIHAN" : "SISA TAGIHAN", {
    x: cardX + 12,
    y: barY + 9,
    size: 8,
    font: fontBold,
    color: isPaid ? okColors.fg : COLORS.white,
  });
  drawRightText(
    page,
    formatIdr(remainingIdr),
    cardX + cardW - 12,
    barY + 8.5,
    fontBold,
    10.8,
    isPaid ? okColors.fg : COLORS.white,
  );
  y = barY - 14;

  // --- Payment History Mini Table ---
  if (payments.length > 0) {
    ensureSpace(44 + payments.length * 19);
    page.drawText("RIWAYAT PEMBAYARAN", {
      x: MARGIN_X,
      y,
      size: 7.2,
      font: fontBold,
      color: COLORS.primary,
    });
    y -= 8;

    const pHeadH = 19;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - pHeadH,
      width: CONTENT_WIDTH,
      height: pHeadH,
      color: COLORS.tableHead,
      borderColor: COLORS.border,
      borderWidth: 0.75,
    });
    const phy = y - 12.5;
    page.drawText("ORDER ID", { x: MARGIN_X + 10, y: phy, size: 6.9, font: fontBold, color: COLORS.text2 });
    page.drawText("METODE", { x: MARGIN_X + 165, y: phy, size: 6.9, font: fontBold, color: COLORS.text2 });
    page.drawText("STATUS", { x: MARGIN_X + 250, y: phy, size: 6.9, font: fontBold, color: COLORS.text2 });
    page.drawText("TANGGAL", { x: MARGIN_X + 322, y: phy, size: 6.9, font: fontBold, color: COLORS.text2 });
    drawRightText(page, "NOMINAL", PAGE_WIDTH - MARGIN_X - 10, phy, fontBold, 6.9, COLORS.text2);
    y -= pHeadH;

    payments.forEach((p, idx) => {
      ensureSpace(20);
      const pRowH = 19;
      if (idx % 2 === 1) {
        page.drawRectangle({
          x: MARGIN_X,
          y: y - pRowH,
          width: CONTENT_WIDTH,
          height: pRowH,
          color: COLORS.rowAlt,
        });
      }
      const pty = y - 12.5;
      const stMeta = PAYMENT_STATUS_META[p.transaction_status] || {
        label: p.transaction_status || "-",
        tone: "neutral",
      };
      const stColors = getStatusColors(stMeta.tone);
      page.drawText(safeText(p.order_id || "-").slice(0, 28), {
        x: MARGIN_X + 10,
        y: pty,
        size: 7.6,
        font: fontRegular,
        color: COLORS.ink,
      });
      page.drawText(safeText(formatPaymentType(p.payment_type)), {
        x: MARGIN_X + 165,
        y: pty,
        size: 7.8,
        font: fontRegular,
        color: COLORS.text2,
      });
      page.drawText(safeText(stMeta.label), {
        x: MARGIN_X + 250,
        y: pty,
        size: 7.6,
        font: fontBold,
        color: stColors.fg,
      });
      page.drawText(safeText(formatDateTimeId(p.settlement_time || p.created_at)), {
        x: MARGIN_X + 322,
        y: pty,
        size: 7.4,
        font: fontRegular,
        color: COLORS.muted,
      });
      drawRightText(
        page,
        formatIdr(p.gross_amount_idr),
        PAGE_WIDTH - MARGIN_X - 10,
        pty,
        fontBold,
        8,
        COLORS.ink,
      );
      y -= pRowH;
      page.drawLine({
        start: { x: MARGIN_X, y },
        end: { x: PAGE_WIDTH - MARGIN_X, y },
        thickness: 0.5,
        color: COLORS.border,
      });
    });
    y -= 12;
  }

  // --- Payment Instructions (Left-Accent Card) ---
  if (businessSettings?.payment_instructions) {
    const instLines = wrapText(
      businessSettings.payment_instructions,
      fontRegular,
      8.2,
      CONTENT_WIDTH - 28,
    );
    const boxH = instLines.length * 11 + 12;
    ensureSpace(boxH + 18);
    page.drawText("INFORMASI PEMBAYARAN", {
      x: MARGIN_X,
      y,
      size: 7.2,
      font: fontBold,
      color: COLORS.primary,
    });
    y -= 8;

    page.drawRectangle({
      x: MARGIN_X,
      y: y - boxH,
      width: CONTENT_WIDTH,
      height: boxH,
      color: COLORS.surfaceSubtle,
      borderColor: COLORS.border,
      borderWidth: 0.75,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - boxH,
      width: 3,
      height: boxH,
      color: COLORS.primary,
    });

    let iy = y - 12;
    for (const ln of instLines) {
      page.drawText(ln, {
        x: MARGIN_X + 13,
        y: iy,
        size: 8.2,
        font: fontRegular,
        color: COLORS.text,
      });
      iy -= 11;
    }
    y = y - boxH - 12;
  }

  // --- Terms & Conditions ---
  if (invoice?.terms_and_conditions) {
    const tLines = wrapText(invoice.terms_and_conditions, fontRegular, 8, CONTENT_WIDTH);
    ensureSpace(18 + Math.min(tLines.length, 4) * 10);
    page.drawText("SYARAT & KETENTUAN", {
      x: MARGIN_X,
      y,
      size: 7.2,
      font: fontBold,
      color: COLORS.primary,
    });
    y -= 11;
    for (const ln of tLines) {
      ensureSpace(11);
      page.drawText(ln, {
        x: MARGIN_X,
        y,
        size: 8,
        font: fontRegular,
        color: COLORS.muted,
      });
      y -= 10.2;
    }
  }

  drawFooters({ pdfDoc, fontRegular, companyName, docNumber });

  return pdfDoc.save();
}
