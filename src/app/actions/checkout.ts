"use server";

import { z } from "zod";
import type { QueryResultRow } from "pg";
import { auth } from "@/lib/auth/server";
import { query } from "@/lib/db";
import { assertSameOrigin, getClientIdentifier } from "@/lib/security/request";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const checkoutSchema = z.object({
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(32).nullable().optional(),
  shippingAddress: z.object({
    line1: z.string().trim().min(1).max(200),
    line2: z.string().trim().max(100).nullable().optional(),
    city: z.string().trim().min(1).max(100),
    region: z.string().trim().max(100).nullable().optional(),
    postal_code: z.string().trim().min(1).max(32),
    country: z.string().trim().regex(/^[A-Za-z]{2}$/)
  }).strict(),
  shippingMethod: z.string().trim().max(120).nullable().optional(),
  paymentMethod: z.literal("cod"),
  couponCode: z.string().trim().regex(/^[A-Z0-9_-]{3,40}$/).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  idempotencyKey: z.string().uuid(),
  items: z.array(z.object({
    slug: z.string().regex(/^[a-z0-9-]{1,120}$/),
    quantity: z.number().int().min(1).max(100)
  }).strict()).min(1).max(50)
}).strict();

interface CheckoutResult {
  ok: boolean;
  orderNumber?: string;
  lookupToken?: string;
  lookupTokenExpiresAt?: string;
  duplicate?: boolean;
  error?: string;
}

interface OrderRow extends QueryResultRow {
  order_id: string;
  order_number: string;
  total: string | number;
  lookup_token: string | null;
  lookup_token_expires_at: string | null;
  duplicate: boolean;
}

export async function submitCheckout(input: unknown): Promise<CheckoutResult> {
  try {
    await assertSameOrigin();
    enforceRateLimit("checkout", await getClientIdentifier());

    const parsed = checkoutSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid checkout details" };
    }

    const data = parsed.data;
    const { data: session } = await auth.getSession();
    const userId = session?.user?.id ?? null;
    const email = session?.user?.email?.toLowerCase() ?? null;
    if (email && email !== data.email.toLowerCase()) {
      return { ok: false, error: "Use the email address on your account" };
    }

    const { rows } = await query<OrderRow>(
      "select * from public.place_order($1, $2::jsonb, $3, $4, $5, $6::jsonb, $7, $8, $9, $10)",
      [
        userId,
        JSON.stringify(data.items),
        data.idempotencyKey,
        data.email.toLowerCase(),
        data.phone ?? null,
        JSON.stringify(data.shippingAddress),
        data.shippingMethod ?? null,
        data.paymentMethod,
        data.couponCode ?? null,
        data.notes ?? null
      ],
      userId
    );

    const order = rows[0];
    if (!order) {
      console.warn("Checkout RPC returned no order");
      return { ok: false, error: "Unable to place order" };
    }

    console.info("Checkout completed", { duplicate: order.duplicate });
    return {
      ok: true,
      orderNumber: order.order_number,
      lookupToken: order.lookup_token ?? undefined,
      lookupTokenExpiresAt: order.lookup_token_expires_at ?? undefined,
      duplicate: order.duplicate
    };
  } catch (caught) {
    if (caught instanceof Error && caught.message === "Too many requests") {
      return { ok: false, error: "Too many requests" };
    }
    console.warn("Checkout rejected", { reason: caught instanceof Error ? caught.message : "unknown" });
    return { ok: false, error: "Unable to place order" };
  }
}
