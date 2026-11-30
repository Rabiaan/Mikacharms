"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitCheckout } from "@/app/actions/checkout";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { useStore } from "@/hooks/useStore";
import { formatCompactMoney } from "@/lib/utils";

type CheckoutResult = Awaited<ReturnType<typeof submitCheckout>>;

interface AddressState {
  line1: string;
  line2: string;
  city: string;
  region: string;
  postal_code: string;
  country: string;
}

const emptyAddress: AddressState = {
  line1: "",
  line2: "",
  city: "",
  region: "",
  postal_code: "",
  country: "US"
};

export default function CheckoutForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState<AddressState>(emptyAddress);
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [pending, setPending] = useState(false);
  const { cartItems, clearCart } = useStore();
  const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, []);

  const updateAddress = (field: keyof AddressState, value: string) => {
    setAddress((current) => ({ ...current, [field]: value }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await submitCheckout({
        email,
        phone: phone.trim() || null,
        shippingAddress: {
          line1: address.line1,
          line2: address.line2 || null,
          city: address.city,
          region: address.region || null,
          postal_code: address.postal_code,
          country: address.country.toUpperCase()
        },
        shippingMethod: null,
        paymentMethod: "cod",
        couponCode: couponCode.trim() || null,
        notes: notes.trim() || null,
        idempotencyKey,
        items: cartItems.map((item) => ({ slug: item.slug, quantity: item.quantity }))
      });
      setResult(response);
      if (response.ok) {
        clearCart();
        setIdempotencyKey(crypto.randomUUID());
        router.refresh();
      } else {
        setError(response.error ?? "Unable to place order");
      }
    } catch {
      setError("Unable to place order");
    } finally {
      setPending(false);
    }
  };

  return (
    <PageShell
      eyebrow="Final step"
      title="Checkout"
      breadcrumb="Checkout"
      description="Your details are validated on the server. Prices, shipping, and discounts are recalculated from the catalogue."
      wide
    >
      <section
        aria-labelledby="checkout-summary-heading"
        className="mb-8 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="checkout-summary-heading"
            className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]"
          >
            Order summary
          </h2>
          <span className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Indicative</span>
        </div>

        {cartItems.length === 0 ? (
          <p className="mt-4 font-sans text-xs leading-relaxed text-[#665D50]">
            Your bag is empty.{" "}
            <Link href={siteConfig.routes.shop} className="underline underline-offset-4">
              Explore the collection
            </Link>{" "}
            before placing an order.
          </p>
        ) : (
          <ul className="mt-5 space-y-3 border-t border-[#E3DDD2] pt-4">
            {cartItems.map((item) => (
              <li key={item.productId} className="flex justify-between gap-4 font-sans text-xs text-[#4A443C]">
                <span>
                  {item.name} <span className="text-[#8A8174]">× {item.quantity}</span>
                </span>
                <span className="price-spacing">{formatCompactMoney(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex justify-between gap-4 border-t border-[#E3DDD2] pt-4 font-sans text-sm text-[#4A443C]">
          <span>Subtotal</span>
          <span className="price-spacing font-qilgabe text-lg text-[#201E1C]">{formatCompactMoney(subtotal)}</span>
        </div>
        <p className="mt-2 font-sans text-[10px] leading-relaxed text-[#857B6C]">
          Shipping and discounts are recalculated on the server. Your final total is confirmed with your order.
        </p>

        <div className="mt-5 border-t border-[#E3DDD2] pt-4">
          <p className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Payment method</p>
          <p className="mt-2 flex items-center gap-2 font-sans text-sm text-[#201E1C]">
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 items-center justify-center border border-[#201E1C] bg-[#201E1C] text-[10px] text-[#FAF8F5]"
            >
              ✓
            </span>
            Cash on Delivery (COD)
          </p>
          <p className="mt-2 font-sans text-[10px] leading-relaxed text-[#857B6C]">
            Pay in cash when your order arrives. No card details are collected on this site.
          </p>
        </div>
      </section>

      {result?.ok ? (
        <section className="mb-8 rounded-none border border-[#D8D0C3] bg-[#FAF8F5] p-6">
          <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Order received</h2>
          <p className="mt-3 font-sans text-sm text-[#4A443C]">
            {result.orderNumber ? `Order number: ${result.orderNumber}` : "Your order has been recorded."}
          </p>
          {result.lookupToken ? (
            <p className="mt-3 font-sans text-xs leading-relaxed text-[#4A443C]">
              Save this guest lookup token to check your order status:{" "}
              <code className="break-all rounded-none bg-[#E3DDD2] px-2 py-1">{result.lookupToken}</code>
            </p>
          ) : null}
          <Link
            href={siteConfig.routes.trackOrder}
            className="mt-5 inline-block rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
          >
            Track order
          </Link>
        </section>
      ) : null}

      <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-5 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Contact</h2>
          <div>
            <label htmlFor="email" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
            />
          </div>
          <div>
            <label htmlFor="phone" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Phone <span className="normal-case tracking-normal text-[#9E9587]">(optional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              maxLength={32}
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
            />
          </div>

          <h2 className="border-t border-[#E3DDD2] pt-6 font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">
            Shipping address
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="line1" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                Address
              </label>
              <input
                id="line1"
                required
                maxLength={200}
                autoComplete="address-line1"
                value={address.line1}
                onChange={(event) => updateAddress("line1", event.target.value)}
                className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="line2" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                Apartment, suite <span className="normal-case tracking-normal text-[#9E9587]">(optional)</span>
              </label>
              <input
                id="line2"
                maxLength={100}
                autoComplete="address-line2"
                value={address.line2}
                onChange={(event) => updateAddress("line2", event.target.value)}
                className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
              />
            </div>
            <div>
              <label htmlFor="city" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                City
              </label>
              <input
                id="city"
                required
                maxLength={100}
                autoComplete="address-level2"
                value={address.city}
                onChange={(event) => updateAddress("city", event.target.value)}
                className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
              />
            </div>
            <div>
              <label htmlFor="region" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                Region <span className="normal-case tracking-normal text-[#9E9587]">(optional)</span>
              </label>
              <input
                id="region"
                maxLength={100}
                autoComplete="address-level1"
                value={address.region}
                onChange={(event) => updateAddress("region", event.target.value)}
                className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
              />
            </div>
            <div>
              <label htmlFor="postal_code" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                Postal code
              </label>
              <input
                id="postal_code"
                required
                maxLength={32}
                autoComplete="postal-code"
                value={address.postal_code}
                onChange={(event) => updateAddress("postal_code", event.target.value)}
                className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
              />
            </div>
            <div>
              <label htmlFor="country" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                Country code
              </label>
              <input
                id="country"
                required
                minLength={2}
                maxLength={2}
                autoComplete="country"
                value={address.country}
                onChange={(event) => updateAddress("country", event.target.value)}
                className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-5 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Order details</h2>
          <div>
            <label htmlFor="coupon" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Coupon code <span className="normal-case tracking-normal text-[#9E9587]">(optional)</span>
            </label>
            <input
              id="coupon"
              maxLength={40}
              value={couponCode}
              onChange={(event) => setCouponCode(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm uppercase outline-hidden focus:border-[#201E1C]"
            />
          </div>
          <div>
            <label htmlFor="notes" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Notes <span className="normal-case tracking-normal text-[#9E9587]">(optional)</span>
            </label>
            <textarea
              id="notes"
              maxLength={1000}
              rows={5}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
            />
          </div>
          {error ? (
            <p role="alert" className="font-sans text-xs text-[#7D3B2E]">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={pending || !idempotencyKey || cartItems.length === 0}
            className="w-full rounded-none bg-[#201E1C] px-6 py-4 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5] disabled:opacity-60"
          >
            {pending ? "Placing order..." : "Place order"}
          </button>
          <Link
            href={siteConfig.routes.cart}
            className="block text-center font-sans text-[10px] uppercase tracking-[0.16em] text-[#665D50] underline underline-offset-4"
          >
            Return to bag
          </Link>
        </div>
      </form>
    </PageShell>
  );
}
