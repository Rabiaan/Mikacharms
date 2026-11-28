"use client";

import { useState, useTransition, type FormEvent } from "react";
import { lookupOrder } from "@/app/actions/order-lookup";
import { ArrowRightIcon } from "@/components/site/icons";
import { formatMoney } from "@/lib/utils";

type LookupResult = Awaited<ReturnType<typeof lookupOrder>>;

export default function OrderLookupForm() {
  const [orderNumber, setOrderNumber] = useState("");
  const [lookupToken, setLookupToken] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResult(null);
    startTransition(async () => {
      const response = await lookupOrder({
        orderNumber: orderNumber.trim(),
        lookupToken: lookupToken.trim() || null
      });
      setResult(response);
      if (response.ok) {
        setLookupToken("");
      }
    });
  };

  return (
    <div>
      <form onSubmit={onSubmit} className="max-w-2xl space-y-5 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
        <div>
          <label htmlFor="order-number" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
            Order number
          </label>
          <input
            id="order-number"
            name="orderNumber"
            required
            pattern="MK-[0-9]{8}-[0-9]{6}"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="MK-20261127-123456"
            className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm text-[#201E1C] outline-hidden focus:border-[#201E1C]"
          />
        </div>
        <div>
          <label htmlFor="lookup-token" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
            Guest lookup token <span className="normal-case tracking-normal text-[#9E9587]">(if you checked out as a guest)</span>
          </label>
          <input
            id="lookup-token"
            name="lookupToken"
            type="password"
            maxLength={64}
            value={lookupToken}
            onChange={(event) => setLookupToken(event.target.value)}
            autoComplete="off"
            className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm text-[#201E1C] outline-hidden focus:border-[#201E1C]"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5] disabled:opacity-60"
        >
          {pending ? "Checking..." : "Find order"}
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      </form>

      {result && !result.ok ? (
        <p role="alert" className="mt-6 rounded-none border border-[#D8D0C3] bg-[#FAF8F5] px-5 py-4 font-sans text-sm text-[#7D3B2E]">
          {result.error ?? "Order not found."}
        </p>
      ) : null}

      {result?.ok && result.order ? (
        <section className="mt-10 max-w-3xl rounded-none border border-[#D8D0C3] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">{result.order.orderNumber}</h2>
          <dl className="mt-6 grid grid-cols-2 gap-4 border-b border-[#E3DDD2] pb-6 font-sans text-xs text-[#665D50] sm:grid-cols-4">
            <div>
              <dt className="uppercase tracking-[0.14em] text-[#8A8174]">Status</dt>
              <dd className="mt-1 text-[#201E1C]">{result.order.orderStatus}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.14em] text-[#8A8174]">Payment</dt>
              <dd className="mt-1 text-[#201E1C]">{result.order.paymentStatus}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.14em] text-[#8A8174]">Method</dt>
              <dd className="mt-1 text-[#201E1C]">{result.order.paymentMethod}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.14em] text-[#8A8174]">Placed</dt>
              <dd className="mt-1 text-[#201E1C]">{new Date(result.order.createdAt).toLocaleDateString()}</dd>
            </div>
          </dl>
          <ul className="mt-6 space-y-3">
            {result.order.items.map((item, index) => (
              <li key={`${item.sku ?? item.name}-${index}`} className="flex items-center justify-between gap-4 font-sans text-xs text-[#4A443C]">
                <span>
                  {item.name} <span className="text-[#8A8174]">× {item.quantity}</span>
                </span>
                <span className="font-qilgabe text-sm text-[#201E1C]">{formatMoney(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center justify-between border-t border-[#E3DDD2] pt-5 font-sans text-sm text-[#4A443C]">
            <span>Total</span>
            <span className="font-qilgabe text-lg text-[#201E1C]">{formatMoney(result.order.total)}</span>
          </div>
        </section>
      ) : null}
    </div>
  );
}
