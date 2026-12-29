import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  QUOTATION_STATUS_META,
  formatDateId,
  formatIdr,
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

export async function generateQuotationPdf({
  quotation,
  items = [],
  client = {},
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
  const companyEmail = safeText(businessSettings?.company_email || "");
  const companyWhatsapp = safeText(businessSettings?.company_whatsapp || "");
  const companyAddress = safeText(businessSettings?.company_address || "");
  const companyTaxId = safeText(businessSettings?.tax_id || "");

  const statusMeta = QUOTATION_STATUS_META[quotation?.status] || {
    label: quotation?.status || "Draft",
    tone: "neutral",
  };
  const docNumber = safeText(quotation?.quotation_number || "QT-DRAFT");

  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = drawDocumentHeader({
    page,
    logoImage,
    fontRegular,
    fontBold,
    companyName,
    companyTagline,
    docEyebrow: "PENAWARAN HARGA (QUOTATION)",
    docNumber,
    statusLabel: statusMeta.label,
    statusTone: statusMeta.tone,
  });

  function addPage() {
    page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    drawTopAccentBar(page);
    y = PAGE_HEIGHT - 44;
  }

  function ensureSpace(requiredHeight) {
    if (y - requiredHeight < BOTTOM_LIMIT) {
      addPage();
    }
  }

  // --- Party Info Cards ---
  const fromLines = [
    { text: companyName, bold: true },
    ...(companyAddress ? [{ text: companyAddress }] : []),
    ...(companyEmail ? [{ text: `Email: ${companyEmail}` }] : []),
    ...(companyWhatsapp ? [{ text: `WhatsApp: ${companyWhatsapp}` }] : []),
    ...(companyTaxId ? [{ text: `NPWP: ${companyTaxId}` }] : []),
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
    rightTitle: "DITUJUKAN KEPADA",
    rightLines: clientLines,
  });

  // --- Soft Blue Metadata Strip ---
  y = drawMetaStrip({
    page,
    y,
    fontBold,
    items: [
      {
        label: "TANGGAL QUOTATION",
        value: formatDateId(quotation?.quotation_date || quotation?.created_at),
      },
      {
        label: "BERLAKU HINGGA",
        value: quotation?.valid_until ? formatDateId(quotation.valid_until) : "-",
      },
      {
        label: "ESTIMASI PENGERJAAN",
        value: quotation?.estimated_duration || "Sesuai kesepakatan",
      },
      {
        label: "MATA UANG",
        value: quotation?.currency || "IDR",
      },
    ],
  });

  // --- Project Information ---
  page.drawText("INFORMASI PROYEK", {
    x: MARGIN_X,
    y,
    size: 7.2,
    font: fontBold,
    color: COLORS.primary,
  });
  y -= 13;
  for (const titleLine of wrapText(quotation?.project_name || "-", fontBold, 11.5, CONTENT_WIDTH)) {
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

  if (quotation?.service_type) {
    page.drawText(safeText(`Kategori layanan: ${quotation.service_type}`), {
      x: MARGIN_X,
      y,
      size: 8.4,
      font: fontRegular,
      color: COLORS.text2,
    });
    y -= 11;
  }

  if (quotation?.scope_description) {
    for (const line of wrapText(quotation.scope_description, fontRegular, 8.6, CONTENT_WIDTH)) {
      ensureSpace(11.5);
      page.drawText(line, {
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
    itemLabel: "ITEM PEKERJAAN & DESKRIPSI",
  });

  items.forEach((item, index) => {
    const nameLines = wrapText(item.item_name || "-", fontBold, 8.6, 236);
    const descLines = item.description
      ? wrapText(item.description, fontRegular, 7.8, 236)
      : [];
    const totalLineH =
      nameLines.length * 10.5 + descLines.length * 9.5;
    const rowH = Math.max(24, totalLineH + 10);

    if (y - rowH < BOTTOM_LIMIT) {
      addPage();
      y = drawTableHeaderBar({
        page,
        y,
        fontBold,
        itemLabel: "ITEM PEKERJAAN & DESKRIPSI",
      });
    }

    const rowTop = y;
    const textStartY = rowTop - 11.5;

    if (index % 2 === 1) {
      page.drawRectangle({
        x: MARGIN_X,
        y: rowTop - rowH,
        width: CONTENT_WIDTH,
        height: rowH,
        color: COLORS.rowAlt,
      });
    }

    page.drawText(String(index + 1), {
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
  const sumRows = [
    { label: "Subtotal", value: formatIdr(quotation?.subtotal_idr || 0) },
  ];
  if (Number(quotation?.discount_idr || 0) > 0) {
    sumRows.push({
      label: "Diskon",
      value: `- ${formatIdr(quotation.discount_idr)}`,
    });
  }
  if (quotation?.tax_enabled && Number(quotation?.tax_idr || 0) > 0) {
    sumRows.push({
      label: `Pajak (${quotation.tax_rate}%)`,
      value: formatIdr(quotation.tax_idr),
    });
  }

  const cardW = 240;
  const cardX = PAGE_WIDTH - MARGIN_X - cardW;
  const rowsH = sumRows.length * 14 + 10;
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
  for (const row of sumRows) {
    page.drawText(safeText(row.label), {
      x: cardX + 12,
      y: sy,
      size: 8.6,
      font: fontRegular,
      color: COLORS.text2,
    });
    drawRightText(page, row.value, cardX + cardW - 12, sy, fontRegular, 8.6, COLORS.text);
    sy -= 14;
  }

  const barY = y - sumCardH;
  page.drawRectangle({
    x: cardX,
    y: barY,
    width: cardW,
    height: totalBarH,
    color: COLORS.primary,
  });
  page.drawText("TOTAL QUOTATION", {
    x: cardX + 12,
    y: barY + 9,
    size: 8.2,
    font: fontBold,
    color: COLORS.white,
  });
  drawRightText(
    page,
    formatIdr(quotation?.total_idr || 0),
    cardX + cardW - 12,
    barY + 8.5,
    fontBold,
    10.8,
    COLORS.white,
  );
  y = barY - 14;

  // --- Payment Terms (Left-Accent Card) ---
  const paymentTerms = Array.isArray(quotation?.payment_terms)
    ? quotation.payment_terms
    : [];
  if (paymentTerms.length > 0) {
    const termsH = paymentTerms.length * 14 + 12;
    ensureSpace(termsH + 16);
    page.drawText("SKEMA PEMBAYARAN", {
      x: MARGIN_X,
      y,
      size: 7.2,
      font: fontBold,
      color: COLORS.primary,
    });
    y -= 8;

    page.drawRectangle({
      x: MARGIN_X,
      y: y - termsH,
      width: CONTENT_WIDTH,
      height: termsH,
      color: COLORS.surfaceSubtle,
      borderColor: COLORS.border,
      borderWidth: 0.75,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - termsH,
      width: 3,
      height: termsH,
      color: COLORS.primary,
    });

    let ty = y - 13;
    for (const term of paymentTerms) {
      const label = safeText(term.label || "Termin");
      const due = term.dueDescription ? ` (${safeText(term.dueDescription)})` : "";
      page.drawText(safeText(`${label}${due}`), {
        x: MARGIN_X + 13,
        y: ty,
        size: 8.4,
        font: fontRegular,
        color: COLORS.text,
      });
      if (term.amountIdr !== undefined && term.amountIdr !== null) {
        drawRightText(
          page,
          formatIdr(term.amountIdr),
          PAGE_WIDTH - MARGIN_X - 13,
          ty,
          fontBold,
          8.4,
          COLORS.ink,
        );
      }
      ty -= 14;
    }
    y = y - termsH - 12;
  }

  // --- Customer Notes ---
  if (quotation?.customer_notes) {
    const noteLines = wrapText(quotation.customer_notes, fontRegular, 8.4, CONTENT_WIDTH);
    ensureSpace(18 + noteLines.length * 11);
    page.drawText("CATATAN UNTUK PELANGGAN", {
      x: MARGIN_X,
      y,
      size: 7.2,
      font: fontBold,
      color: COLORS.primary,
    });
    y -= 11;
    for (const line of noteLines) {
      ensureSpace(11.5);
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: 8.4,
        font: fontRegular,
        color: COLORS.text2,
      });
      y -= 10.8;
    }
    y -= 8;
  }

  // --- Terms & Conditions ---
  if (quotation?.terms_and_conditions) {
    const termLines = wrapText(
      quotation.terms_and_conditions,
      fontRegular,
      8,
      CONTENT_WIDTH,
    );
    ensureSpace(18 + Math.min(termLines.length, 4) * 10);
    page.drawText("SYARAT & KETENTUAN", {
      x: MARGIN_X,
      y,
      size: 7.2,
      font: fontBold,
      color: COLORS.primary,
    });
    y -= 11;
    for (const line of termLines) {
      ensureSpace(11);
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: 8,
        font: fontRegular,
        color: COLORS.muted,
      });
      y -= 10.2;
    }
    y -= 10;
  }

  // --- Approval confirmation block ---
  if (quotation?.status === "approved" && quotation?.approved_at) {
    const okColors = getStatusColors("success");
    ensureSpace(34);
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 28,
      width: CONTENT_WIDTH,
      height: 28,
      color: okColors.bg,
      borderColor: okColors.bd,
      borderWidth: 0.75,
    });
    page.drawText(
      safeText(
        `DISETUJUI OLEH: ${quotation.approved_by_name || "Pelanggan"} pada ${formatDateId(quotation.approved_at)}`,
      ),
      {
        x: MARGIN_X + 12,
        y: y - 17,
        size: 8.4,
        font: fontBold,
        color: okColors.fg,
      },
    );
  }

  drawFooters({ pdfDoc, fontRegular, companyName, docNumber });

  return pdfDoc.save();
}
