import type { CompareRequest, ProtectionRequest, RecallsRequest, ReturnsRequest } from "./validation";

export interface DemoScenario<T> {
  id: string;
  label: string;
  description: string;
  request: T;
}

export const COMPARE_DEMOS: DemoScenario<CompareRequest>[] = [
  {
    id: "headphones",
    label: "Headphones showdown",
    description: "Best Buy vs Target vs Walmart with shipping",
    request: {
      offers: [
        { retailer: "Best Buy", price: 349.99, shipping: 0 },
        { retailer: "Target", price: 379.99, shipping: 0 },
        { retailer: "Walmart", price: 359.99, shipping: 12.99 },
      ],
      return_probability: 0.15,
    },
  },
  {
    id: "camera",
    label: "Camera restocking trap",
    description: "A known restocking fee changes the ranking",
    request: {
      offers: [
        { retailer: "Best Buy", price: 849.99, shipping: 0, restocking_fee: 127.5 },
        { retailer: "Target", price: 879.99, shipping: 0 },
        { retailer: "Walmart", price: 859.99, shipping: 0 },
      ],
      return_probability: 0.3,
    },
  },
];

export const PROTECTION_DEMOS: DemoScenario<ProtectionRequest>[] = [
  {
    id: "safe",
    label: "Safe purchase",
    description: "New headphones at Best Buy",
    request: {
      description: "Sony WH-1000XM5 Wireless Headphones",
      retailer: "Best Buy",
      price: 349.99,
      condition: "new",
      channel: "online",
      member: false,
      final_sale: false,
      country: "US",
      check_recall: false,
    },
  },
  {
    id: "final-sale",
    label: "Final-sale open box",
    description: "Non-returnable retailer restriction",
    request: {
      description: "Open-box display laptop",
      retailer: "Best Buy",
      price: 899.99,
      condition: "open_box",
      final_sale: true,
      channel: "online",
      member: false,
      country: "US",
      check_recall: false,
    },
  },
  {
    id: "recall",
    label: "Recalled item",
    description: "CPSC recall + store return deadline",
    request: {
      description: "CLAM OCH01 Rechargeable Hand Warmer",
      retailer: "Best Buy",
      price: 49.99,
      brand: "CLAM",
      model: "OCH01",
      condition: "new",
      final_sale: false,
      channel: "online",
      member: false,
      country: "US",
      check_recall: true,
    },
  },
];

export const RECALL_DEMOS: DemoScenario<RecallsRequest>[] = [
  {
    id: "recalled",
    label: "Recalled hand warmer",
    description: "Strong CPSC match with do-not-sell resale verdict",
    request: {
      mode: "single",
      retailer: "Best Buy",
      purchase_date: "2026-12-20",
      items: [{ title: "CLAM OCH01 Rechargeable Hand Warmer", brand: "CLAM", model: "OCH01" }],
    },
  },
  {
    id: "clear",
    label: "No recall found",
    description: "Clear check on wireless headphones",
    request: {
      mode: "single",
      retailer: "Best Buy",
      purchase_date: "2026-12-20",
      items: [{ title: "Sony WH-1000XM5 Wireless Headphones" }],
    },
  },
  {
    id: "batch",
    label: "Batch inventory check",
    description: "Screen three items against CPSC, FDA and NHTSA",
    request: {
      mode: "batch",
      items: [
        { label: "CLAM OCH01 Hand Warmer", title: "CLAM OCH01 Rechargeable Hand Warmer", brand: "CLAM", model: "OCH01" },
        { label: "Sony WH-1000XM5", title: "Sony WH-1000XM5 Wireless Headphones" },
        { label: "Graco Extend2Fit Base", brand: "Graco", model: "Extend2Fit" },
      ],
    },
  },
];

export const RETURNS_DEMOS: DemoScenario<ReturnsRequest>[] = [
  {
    id: "holiday",
    label: "Best Buy holiday purchase",
    description: "Extended window, price adjustment, return steps",
    request: {
      retailer: "Best Buy",
      purchase_date: "2026-12-20",
      channel: "online",
      member: false,
      price_paid: 349.99,
      include_statutory: true,
      prepare_return: true,
    },
  },
  {
    id: "target",
    label: "Target 90-day window",
    description: "Opened item, long return window",
    request: {
      retailer: "Target",
      purchase_date: "2026-11-15",
      channel: "online",
      member: false,
      condition: "opened",
      price_paid: 199.99,
      include_statutory: true,
      prepare_return: true,
    },
  },
  {
    id: "expired",
    label: "Past the deadline",
    description: "See how an expired window is reported",
    request: {
      retailer: "Best Buy",
      purchase_date: "2026-09-01",
      channel: "online",
      member: false,
      price_paid: 129.99,
      include_statutory: true,
      prepare_return: false,
    },
  },
];
