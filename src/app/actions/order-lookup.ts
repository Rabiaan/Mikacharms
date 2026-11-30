"use server";

import { z } from "zod";
import type { QueryResultRow } from "pg";
import { auth } from "@/lib/auth/server";
import { query } from "@/lib/db";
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

interface OrderSummary {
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
}

export interface OrderLookupResult {
  ok: boolean;
  order?: OrderSummary;
  error?: string;
}

interface OrderLookupRow extends QueryResultRow {
  order_number: string;
  subtotal: string | number;
  shipping_fee: string | number;
  discount: string | number;
  total: string | number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  items: LookupItem[] | string;
}

async function findOrder(orderNumber: string, token: string | null, userId: string | null): Promise<OrderLookupResult> {
  if (!userId && !token) {
    return { ok: false, error: "Order not found" };
  }

  const { rows } = userId
    ? await query<OrderLookupRow>(
        "select * from public.get_order_by_number($1, $2)",
        [orderNumber, userId],
        userId
      )
    : await query<OrderLookupRow>(
        "select * from public.get_order_by_lookup_token($1, $2)",
        [orderNumber, token ?? ""],
        null
      );

  const order = rows[0];
  if (!order) {
    console.warn("Order lookup rejected");
    return { ok: false, error: "Order not found" };
  }

  const items = typeof order.items === "string"
    ? (JSON.parse(order.items) as LookupItem[])
    : order.items;

  return {
    ok: true,
    order: {
      orderNumber: order.order_number,
      subtotal: Number(order.subtotal),
      shippingFee: Number(order.shipping_fee),
      discount: Number(order.discount),
      total: Number(order.total),
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      orderStatus: order.order_status,
      createdAt: order.created_at,
      items
    }
  };
}

export async function lookupOrder(input: unknown): Promise<OrderLookupResult> {
  try {
    await assertSameOrigin();
    enforceRateLimit("orderLookup", await getClientIdentifier());

    const parsed = orderLookupSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid order lookup details" };
    }

    const { data: session } = await auth.getSession();
    const userId = session?.user?.id ?? null;
    const token = parsed.data.lookupToken ?? null;
    const result = await findOrder(parsed.data.orderNumber, token, userId);
    console.info("Order lookup completed", { authenticated: Boolean(userId), token: Boolean(token) });
    return result;
  } catch (caught) {
    if (caught instanceof Error && caught.message === "Too many requests") {
      return { ok: false, error: "Too many requests" };
    }
    console.warn("Order lookup rejected");
    return { ok: false, error: "Order not found" };
  }
}

export async function lookupOrderForPage(orderNumber: string): Promise<OrderLookupResult> {
  if (!/^MK-\d{8}-\d{6}$/.test(orderNumber)) {
    return { ok: false, error: "Invalid order number" };
  }

  try {
    const { data: session } = await auth.getSession();
    return await findOrder(orderNumber, null, session?.user?.id ?? null);
  } catch {
    console.warn("Order lookup rejected");
    return { ok: false, error: "Order not found" };
  }
}
