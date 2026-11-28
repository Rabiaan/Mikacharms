"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { assertSameOrigin, getClientIdentifier } from "@/lib/security/request";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  CART_SESSION_COOKIE,
  verifyCartSessionToken
} from "@/lib/security/session";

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
  idempotencyKey: z.string().uuid()
}).strict();

interface CheckoutResult {
  ok: boolean;
  orderNumber?: string;
  lookupToken?: string;
  lookupTokenExpiresAt?: string;
  duplicate?: boolean;
  error?: string;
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
    const authClient = await createServerClient();
    if (!authClient) {
      return { ok: false, error: "Checkout is temporarily unavailable" };
    }
    const { data: authData } = await authClient.auth.getUser();
    const user = authData.user ?? null;

    let sessionIdHash: string | null = null;
    if (!user) {
      const cookieStore = await cookies();
      const session = verifyCartSessionToken(cookieStore.get(CART_SESSION_COOKIE)?.value);
      if (!session) {
        return { ok: false, error: "Checkout session expired" };
      }
      sessionIdHash = session.sessionIdHash;
    }

    const admin = createAdminClient();
    const { data: orders, error } = await admin.rpc("place_order", {
      p_user_id: user?.id ?? null,
      p_session_id_hash: sessionIdHash,
      p_idempotency_key: data.idempotencyKey,
      p_email: data.email,
      p_phone: data.phone ?? null,
      p_shipping_address: data.shippingAddress,
      p_shipping_method: data.shippingMethod ?? null,
      p_payment_method: "cod",
      p_coupon_code: data.couponCode ?? null,
      p_notes: data.notes ?? null
    });

    const order = orders?.[0];
    if (error || !order) {
      console.error("Checkout RPC failed");
      return { ok: false, error: "Unable to place order" };
    }

    if (!order.duplicate) {
      const cookieStore = await cookies();
      cookieStore.delete(CART_SESSION_COOKIE);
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
    console.warn("Checkout rejected");
    return { ok: false, error: "Unable to place order" };
  }
}
