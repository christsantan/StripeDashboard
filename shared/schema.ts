import { z } from "zod";

// Stripe Payment Intent types
export const paymentIntentSchema = z.object({
  id: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: z.enum(['requires_payment_method', 'requires_confirmation', 'requires_action', 'processing', 'requires_capture', 'canceled', 'succeeded']),
  customer: z.string().nullable(),
  description: z.string().nullable(),
  created: z.number(),
  payment_method: z.string().nullable(),
  receipt_email: z.string().nullable(),
});

export type PaymentIntent = z.infer<typeof paymentIntentSchema>;

// Stripe Charge types
export const chargeSchema = z.object({
  id: z.string(),
  amount: z.number(),
  amount_refunded: z.number(),
  currency: z.string(),
  status: z.string(),
  customer: z.string().nullable(),
  description: z.string().nullable(),
  created: z.number(),
  paid: z.boolean(),
  refunded: z.boolean(),
  payment_method_details: z.object({
    type: z.string(),
    card: z.object({
      brand: z.string(),
      last4: z.string(),
    }).optional(),
  }).nullable(),
  receipt_url: z.string().nullable(),
  receipt_email: z.string().nullable(),
  billing_details: z.object({
    email: z.string().nullable(),
    name: z.string().nullable(),
  }).nullable().optional(),
  failure_message: z.string().nullable().optional(),
});

export type Charge = z.infer<typeof chargeSchema>;

// Stripe Product types
export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  active: z.boolean(),
  created: z.number(),
  updated: z.number(),
  default_price: z.string().nullable(),
  images: z.array(z.string()),
  metadata: z.record(z.string()),
});

export type Product = z.infer<typeof productSchema>;

// Stripe Price types
export const priceSchema = z.object({
  id: z.string(),
  product: z.string(),
  active: z.boolean(),
  currency: z.string(),
  unit_amount: z.number().nullable(),
  type: z.enum(['one_time', 'recurring']),
  recurring: z.object({
    interval: z.enum(['day', 'week', 'month', 'year']),
    interval_count: z.number(),
  }).nullable(),
});

export type Price = z.infer<typeof priceSchema>;

// Stripe Customer types
export const customerSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  created: z.number(),
  balance: z.number(),
  currency: z.string().nullable(),
  metadata: z.record(z.string()),
  totalSpent: z.number().optional(),
  totalRefunded: z.number().optional(),
  paymentCount: z.number().optional(),
  latestPayment: z.number().nullable().optional(),
});

export type Customer = z.infer<typeof customerSchema>;

// Balance types
export const balanceSchema = z.object({
  available: z.array(z.object({
    amount: z.number(),
    currency: z.string(),
  })),
  pending: z.array(z.object({
    amount: z.number(),
    currency: z.string(),
  })),
});

export type Balance = z.infer<typeof balanceSchema>;

// Dashboard metrics
export const dashboardMetricsSchema = z.object({
  totalRevenue: z.number(),
  paymentCount: z.number(),
  customerCount: z.number(),
  productCount: z.number(),
});

export type DashboardMetrics = z.infer<typeof dashboardMetricsSchema>;

// Checkout Session types
export const checkoutSessionSchema = z.object({
  id: z.string(),
  payment_status: z.enum(['paid', 'unpaid', 'no_payment_required']),
  status: z.enum(['complete', 'expired', 'open']).nullable(),
  amount_total: z.number().nullable(),
  currency: z.string().nullable(),
  customer: z.string().nullable(),
  customer_details: z.object({
    email: z.string().nullable(),
    name: z.string().nullable(),
    phone: z.string().nullable(),
  }).nullable(),
  created: z.number(),
  payment_intent: z.string().nullable(),
  mode: z.enum(['payment', 'setup', 'subscription']),
  metadata: z.record(z.string()),
});

export type CheckoutSession = z.infer<typeof checkoutSessionSchema>;
