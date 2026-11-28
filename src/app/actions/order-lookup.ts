"use server";

import { z } from "zod";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { assertSameOrigin, getClientIdentifier } from "@/lib/security/request";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const orderLookupSchema = z.object({
  orderNumber: z.string().regex(/^MK-\d{8}-\d{6}$/),
  lookupToken: z.string().regex(/^[0-9a-f]{64}$/).nullable().optional()
}).strict();

interface LookupItem {
  name: string;
  sku: string | null;
  price: number;
  quantity: number;
  image: string | null;
  options: Record<string, string>;
}

interface OrderLookupResult {
  ok: boolean;
  order?: {
    orderNumber: string;
    subtotal: number;
    shippingFee: number;
    discount: number;
    total: number;
    paymentMethod: string;
    paymentStatus: string;
    orderStatus: string;
    createdAt: string;
    items: LookupItem[];
  };
  error?: string;
}

export async function lookupOrder(input: unknown): Promise<OrderLookupResult> {
  try {
    await assertSameOrigin();
    enforceRateLimit("orderLookup", await getClientIdentifier());

    const parsed = orderLookupSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid order lookup details" };
    }

    const supabase = await createServerClient();
    if (!supabase) {
      return { ok: false, error: "Order lookup is temporarily unavailable" };
    }
    const { data: authData } = await supabase.auth.getUser();
    const user = authData.user ?? null;
    const token = parsed.data.lookupToken ?? null;

    if (!user && !token) {
      return { ok: false, error: "Order not found" };
    }

    const { data: orders, error } = user
      ? await supabase.rpc("get_order_by_number", { p_order_number: parsed.data.orderNumber })
      : await supabase.rpc("get_order_by_lookup_token", {
          p_order_number: parsed.data.orderNumber,
          p_lookup_token: token ?? ""
        });

    const order = orders?.[0];
    if (error || !order) {
      console.warn("Order lookup rejected");
      return { ok: false, error: "Order not found" };
    }

    console.info("Order lookup completed", { authenticated: Boolean(user), token: Boolean(token) });
    return {
      ok: true,
      order: {
        orderNumber: order.order_number,
        subtotal: order.subtotal,
        shippingFee: order.shipping_fee,
        discount: order.discount,
        total: order.total,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        createdAt: order.created_at,
        items: (order.items ?? []) as LookupItem[]
      }
    };
  } catch (caught) {
    if (caught instanceof Error && caught.message === "Too many requests") {
      return { ok: false, error: "Too many requests" };
    }
    console.warn("Order lookup rejected");
    return { ok: false, error: "Order not found" };
  }
}
