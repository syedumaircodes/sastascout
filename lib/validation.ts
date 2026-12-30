import { z } from "zod";

export const offerRowSchema = z.object({
  /** Canonical Pricemend store id or a retailer name that find_store can resolve. */
  retailer: z.string().trim().min(1, "Choose a retailer").max(100),
  price: z.number().positive("Price must be greater than 0").max(1_000_000).optional(),
  shipping: z.number().min(0).max(100_000).optional(),
  restocking_fee: z.number().min(0).max(100_000).optional(),
  currency: z.string().trim().length(3).optional(),
  product_url: z.string().trim().url("Enter a valid product URL").optional(),
});

export const compareRequestSchema = z.object({
  offers: z.array(offerRowSchema).min(2, "Add at least two offers").max(10, "Up to 10 offers per comparison"),
  return_probability: z.number().min(0).max(1).default(0.15),
  assumed_return_shipping: z.number().min(0).max(1000).nullable().optional(),
});
export type CompareRequest = z.infer<typeof compareRequestSchema>;

export const cartConditionSchema = z.enum(["new", "open_box", "refurbished", "final_sale"]);
export const channelSchema = z.enum(["online", "in_store"]);

export const protectionRequestSchema = z
  .object({
    description: z.string().trim().min(2).max(200).optional(),
    product_url: z.string().trim().url("Enter a valid product URL").optional(),
    retailer: z.string().trim().max(100).optional(),
    price: z.number().positive("Price must be greater than 0").max(1_000_000).optional(),
    condition: cartConditionSchema.default("new"),
    final_sale: z.boolean().default(false),
    member: z.boolean().default(false),
    country: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/, "Use a 2-letter country code")
      .optional(),
    channel: channelSchema.default("online"),
    check_recall: z.boolean().default(false),
    brand: z.string().trim().max(80).optional(),
    model: z.string().trim().max(80).optional(),
    upc: z.string().trim().max(32).optional(),
  })
  .refine(
    (data) => Boolean(data.description || data.product_url || data.upc || data.model),
    "Enter a product description, checkout URL, UPC or model number",
  );
export type ProtectionRequest = z.infer<typeof protectionRequestSchema>;

export const itemConditionSchema = z.enum(["unopened", "opened", "used"]);

export const returnsRequestSchema = z.object({
  retailer: z.string().trim().min(1, "Enter a retailer").max(100),
  purchase_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use an ISO date (YYYY-MM-DD)")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Use a valid date"),
  channel: channelSchema.default("online"),
  member: z.boolean().default(false),
  member_tier: z.string().trim().max(60).optional(),
  condition: itemConditionSchema.optional(),
  price_paid: z.number().positive().max(1_000_000).optional(),
  include_statutory: z.boolean().default(true),
  prepare_return: z.boolean().default(false),
});
export type ReturnsRequest = z.infer<typeof returnsRequestSchema>;

export const recallItemSchema = z
  .object({
    label: z.string().trim().max(120).optional(),
    upc: z.string().trim().max(32).optional(),
    title: z.string().trim().max(200).optional(),
    brand: z.string().trim().max(80).optional(),
    model: z.string().trim().max(80).optional(),
    lot: z.string().trim().max(80).optional(),
    receipt_line: z.string().trim().max(200).optional(),
  })
  .refine(
    (item) => Boolean(item.upc || item.title || item.brand || item.model || item.lot || item.receipt_line),
    "Provide at least one identifier (UPC, title, brand, model, lot or receipt line)",
  );

const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use an ISO date (YYYY-MM-DD)")
  .refine((value) => !Number.isNaN(Date.parse(value)), "Use a valid date");

export const recallsRequestSchema = z.object({
  mode: z.enum(["single", "batch"]).default("single"),
  retailer: z.string().trim().max(100).optional(),
  purchase_date: isoDateSchema.optional(),
  items: z.array(recallItemSchema).min(1).max(5, "Up to 5 items per batch"),
});
export type RecallsRequest = z.infer<typeof recallsRequestSchema>;

export const statusQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  country: z.string().trim().regex(/^[A-Za-z]{2}$/).optional(),
});

export function validationIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}
