import { z } from "zod";

const optionalTrimmedString = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null));

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL referensi harus diawali http:// atau https://." },
  )
  .transform((val) => (val ? val : null));

const phoneSchema = z
  .string()
  .trim()
  .min(8, "Nomor WhatsApp minimal 8 digit.")
  .max(25, "Nomor WhatsApp maksimal 25 karakter.")
  .regex(/^[0-9+\-\s()]+$/, "Format nomor WhatsApp tidak valid.");

const nonNegativeInt = z.coerce
  .number()
  .finite()
  .int("Nominal harus berupa bilangan bulat Rupiah.")
  .min(0, "Nominal tidak boleh bernilai negatif.")
  .max(1_000_000_000_000, "Nominal melebihi batas maksimum.");

export const inquiryStatuses = [
  "new",
  "reviewing",
  "quotation_draft",
  "quotation_sent",
  "approved",
  "rejected",
  "cancelled",
];

export const quotationStatuses = [
  "draft",
  "sent",
  "viewed",
  "approved",
  "rejected",
  "expired",
  "cancelled",
  "converted",
];

export const invoiceStatuses = [
  "draft",
  "sent",
  "unpaid",
  "pending",
  "partially_paid",
  "paid",
  "overdue",
  "cancelled",
  "expired",
];

export const invoiceTypes = ["full", "dp", "milestone", "final"];

export const inquiryCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap wajib diisi.").max(120),
  email: z.string().trim().email("Format email tidak valid.").max(180),
  whatsapp: phoneSchema,
  companyName: optionalTrimmedString(150),
  serviceCategoryId: z.string().uuid().optional().nullable(),
  serviceType: z.string().trim().min(2, "Jenis layanan wajib dipilih.").max(120),
  projectDescription: z
    .string()
    .trim()
    .min(15, "Jelaskan kebutuhan proyek minimal 15 karakter.")
    .max(5000),
  requiredFeatures: optionalTrimmedString(3000),
  referenceUrl: optionalUrl,
  estimatedBudget: optionalTrimmedString(120),
  targetCompletion: optionalTrimmedString(120),
  additionalNotes: optionalTrimmedString(2000),
});

const patchableNullableString = (max = 500) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (val === null || val === "") return null;
      return val;
    });

export const inquiryUpdateSchema = z
  .object({
    status: z.enum(inquiryStatuses).optional(),
    internalNotes: patchableNullableString(3000),
    clientId: z.string().uuid().optional().nullable(),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.internalNotes !== undefined ||
      data.clientId !== undefined,
    {
      message: "Tidak ada perubahan yang dikirim.",
    },
  );

export const clientSchema = z.object({
  name: z.string().trim().min(2, "Nama pelanggan wajib diisi.").max(150),
  companyName: optionalTrimmedString(150),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .max(180)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  phone: z
    .string()
    .trim()
    .max(25)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  address: optionalTrimmedString(500),
  taxId: optionalTrimmedString(60),
  notes: optionalTrimmedString(2000),
});

export const quotationItemSchema = z.object({
  itemName: z.string().trim().min(2, "Nama item wajib diisi.").max(200),
  description: optionalTrimmedString(1000),
  quantity: z.coerce
    .number()
    .finite()
    .positive("Quantity harus lebih dari 0.")
    .max(100_000),
  unit: z.string().trim().min(1).max(40).default("paket"),
  unitPriceIdr: nonNegativeInt,
});

export const paymentTermSchema = z.object({
  label: z.string().trim().min(1).max(100),
  percentage: z.coerce.number().finite().min(0).max(100),
  amountIdr: nonNegativeInt.optional(),
  dueDescription: optionalTrimmedString(200),
});

const optionalDateOrDatetime = z
  .string()
  .trim()
  .optional()
  .nullable()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val) return true;
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return true;
      return !Number.isNaN(new Date(val).getTime());
    },
    { message: "Format tanggal tidak valid." },
  )
  .transform((val) => {
    if (!val) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return `${val}T23:59:59+07:00`;
    }
    return new Date(val).toISOString();
  });

const optionalDateOnly = z
  .string()
  .trim()
  .optional()
  .nullable()
  .or(z.literal(""))
  .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Format tanggal harus YYYY-MM-DD.",
  })
  .transform((val) => (val ? val : null));

export const paymentSchemes = ["full", "dp", "milestone"];

export const quotationCreateSchema = z.object({
  clientId: z.string().uuid("Pelanggan wajib dipilih."),
  inquiryId: z.string().uuid().optional().nullable(),
  serviceCategoryId: z.string().uuid().optional().nullable(),
  serviceType: optionalTrimmedString(120),
  quotationDate: optionalDateOnly,
  projectName: z.string().trim().min(3, "Nama proyek wajib diisi.").max(200),
  scopeDescription: optionalTrimmedString(5000),
  items: z
    .array(quotationItemSchema)
    .min(1, "Minimal harus ada 1 item pekerjaan.")
    .max(100),
  discountIdr: nonNegativeInt.default(0),
  taxEnabled: z.boolean().default(false),
  taxRate: z.coerce.number().finite().min(0).max(100).default(0),
  estimatedDuration: optionalTrimmedString(120),
  termsAndConditions: optionalTrimmedString(5000),
  customerNotes: optionalTrimmedString(2000),
  internalNotes: optionalTrimmedString(2000),
  validUntil: optionalDateOrDatetime,
  paymentScheme: z.enum(paymentSchemes).default("dp"),
  dpPercentage: z.coerce.number().int().min(0).max(100).default(30),
  paymentTerms: z.array(paymentTermSchema).max(12).default([]),
});

export const quotationUpdateSchema = quotationCreateSchema;

export const quotationCancelSchema = z.object({
  reason: optionalTrimmedString(500),
});

export const quotationRespondSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    approvedByName: z.string().trim().max(120).optional().or(z.literal("")),
    rejectedReason: z.string().trim().max(1000).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.decision === "approve" && !data.approvedByName?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["approvedByName"],
        message: "Nama penyetuju wajib diisi saat menyetujui penawaran.",
      });
    }
    if (data.decision === "reject" && !data.rejectedReason?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectedReason"],
        message: "Mohon sertakan alasan penolakan atau catatan revisi.",
      });
    }
  });

export const invoiceItemSchema = quotationItemSchema;

export const invoiceCreateSchema = z.object({
  clientId: z.string().uuid("Pelanggan wajib dipilih."),
  quotationId: z.string().uuid().optional().nullable(),
  invoiceType: z.enum(invoiceTypes).default("full"),
  milestoneLabel: optionalTrimmedString(120),
  invoiceDate: optionalDateOnly,
  paymentScheme: z.enum(paymentSchemes).default("full"),
  dpPercentage: z.coerce.number().int().min(0).max(100).optional().nullable(),
  paymentTerms: z.array(paymentTermSchema).max(12).default([]),
  projectName: z.string().trim().min(3, "Nama proyek wajib diisi.").max(200),
  description: optionalTrimmedString(3000),
  items: z
    .array(invoiceItemSchema)
    .min(1, "Minimal harus ada 1 item tagihan.")
    .max(100),
  discountIdr: nonNegativeInt.default(0),
  taxEnabled: z.boolean().default(false),
  taxRate: z.coerce.number().finite().min(0).max(100).default(0),
  dueDate: optionalDateOrDatetime,
  notes: optionalTrimmedString(2000),
  termsAndConditions: optionalTrimmedString(5000),
});

export const invoiceUpdateSchema = invoiceCreateSchema;

export const invoiceCancelSchema = z.object({
  reason: optionalTrimmedString(500),
});

export const quotationConvertToInvoiceSchema = z
  .object({
    invoiceType: z.enum(invoiceTypes).default("full"),
    milestoneLabel: optionalTrimmedString(120),
    percentage: z.coerce.number().finite().min(1).max(100).optional().nullable(),
    customAmountIdr: nonNegativeInt.optional().nullable(),
    dueDate: optionalDateOrDatetime,
    invoiceDate: optionalDateOnly,
    notes: optionalTrimmedString(2000),
    termsAndConditions: optionalTrimmedString(5000),
  })
  .superRefine((data, ctx) => {
    if (
      data.invoiceType === "milestone" &&
      !data.percentage &&
      !data.customAmountIdr
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["percentage"],
        message: "Isi persentase atau nominal termin.",
      });
    }
  });

export const midtransWebhookSchema = z
  .object({
    order_id: z.string().min(1),
    status_code: z.string().min(1),
    gross_amount: z.string().min(1),
    signature_key: z.string().min(1),
    transaction_status: z.string().min(1),
    transaction_id: z.string().optional(),
    payment_type: z.string().optional(),
    fraud_status: z.string().optional(),
    transaction_time: z.string().optional(),
    settlement_time: z.string().optional(),
    expiry_time: z.string().optional(),
    refund_amount: z.union([z.string(), z.number()]).optional(),
    refunds: z.array(z.record(z.string(), z.any())).optional(),
  })
  .passthrough();

export const uuidSchema = z.string().uuid("ID tidak valid.");

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(180),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(200, "Kata sandi terlalu panjang."),
});

export const linkClientToInquirySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("existing"),
    clientId: uuidSchema,
  }),
  z.object({
    mode: z.literal("create_from_inquiry"),
  }),
]);

export const businessSettingsSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Nama perusahaan wajib diisi.")
    .max(150),
  companyTagline: optionalTrimmedString(200),
  companyEmail: z
    .string()
    .trim()
    .email("Format email bisnis tidak valid.")
    .max(180)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  companyWhatsapp: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp minimal 8 digit.")
    .max(25, "Nomor WhatsApp maksimal 25 karakter.")
    .regex(/^[0-9+\-\s()]+$/, "Format nomor WhatsApp tidak valid.")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  companyAddress: optionalTrimmedString(500),
  taxId: optionalTrimmedString(60),
  defaultTaxEnabled: z.boolean().default(false),
  defaultTaxRate: z.coerce
    .number()
    .finite()
    .min(0, "Tarif pajak minimal 0%.")
    .max(100, "Tarif pajak maksimal 100%.")
    .default(0),
  defaultDpPercentage: z.coerce
    .number()
    .int("Persentase DP harus bilangan bulat.")
    .min(0, "Persentase DP minimal 0%.")
    .max(100, "Persentase DP maksimal 100%.")
    .default(30),
  defaultQuotationValidityDays: z.coerce
    .number()
    .int("Masa berlaku harus bilangan bulat.")
    .min(1, "Masa berlaku minimal 1 hari.")
    .max(365, "Masa berlaku maksimal 365 hari.")
    .default(14),
  defaultQuotationTerms: optionalTrimmedString(5000),
  defaultInvoiceTerms: optionalTrimmedString(5000),
  paymentInstructions: optionalTrimmedString(2000),
});

const optionalNullableIdr = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed === "" ? null : trimmed;
  }
  return val;
}, z.union([
  z.null(),
  z.custom(
    (val) => typeof val !== "boolean",
    "Nominal harga awal harus berupa angka Rupiah yang valid.",
  ).pipe(nonNegativeInt),
]));

function validateConfirmedCategoryPrice(data, ctx, { requirePriceOrLabel }) {
  if (data.priceConfirmed !== true) return;

  if (
    typeof data.priceRangeLabel === "string" &&
    /menunggu konfirmasi/i.test(data.priceRangeLabel)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["priceRangeLabel"],
      message:
        "Hapus teks placeholder 'menunggu konfirmasi' sebelum mengonfirmasi harga.",
    });
  }

  const hasStartingPrice =
    data.startingPriceIdr !== null && data.startingPriceIdr !== undefined;
  const hasRangeLabel =
    typeof data.priceRangeLabel === "string" && data.priceRangeLabel.trim() !== "";

  if (requirePriceOrLabel) {
    if (!hasStartingPrice && !hasRangeLabel) {
      ctx.addIssue({
        code: "custom",
        path: ["priceRangeLabel"],
        message:
          "Isi harga awal (IDR) atau label rentang harga sebelum menandai harga sebagai terkonfirmasi.",
      });
    }
  } else if (data.startingPriceIdr === null && !hasRangeLabel) {
    ctx.addIssue({
      code: "custom",
      path: ["priceRangeLabel"],
      message:
        "Isi harga awal (IDR) atau label rentang harga sebelum menandai harga sebagai terkonfirmasi.",
    });
  }
}

export const serviceCategoryCreateSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, "Slug wajib diisi.")
      .max(80)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).",
      ),
    name: z.string().trim().min(2, "Nama kategori wajib diisi.").max(120),
    description: optionalTrimmedString(500),
    startingPriceIdr: optionalNullableIdr.optional(),
    priceRangeLabel: optionalTrimmedString(150),
    priceConfirmed: z.boolean().default(false),
    estimatedDuration: optionalTrimmedString(100),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(100),
  })
  .superRefine((data, ctx) =>
    validateConfirmedCategoryPrice(data, ctx, { requirePriceOrLabel: true }),
  );

export const serviceCategoryUpdateSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, "Slug wajib diisi.")
      .max(80)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).",
      )
      .optional(),
    name: z.string().trim().min(2, "Nama kategori wajib diisi.").max(120).optional(),
    description: patchableNullableString(500),
    startingPriceIdr: optionalNullableIdr.optional(),
    priceRangeLabel: patchableNullableString(150),
    priceConfirmed: z.boolean().optional(),
    estimatedDuration: patchableNullableString(100),
    isActive: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Tidak ada perubahan kategori yang dikirim.",
  })
  .superRefine((data, ctx) =>
    validateConfirmedCategoryPrice(data, ctx, { requirePriceOrLabel: false }),
  );
