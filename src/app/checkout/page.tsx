import { cookies } from "next/headers";
import CheckoutForm from "@/components/orders/CheckoutForm";
import { CART_SESSION_COOKIE } from "@/lib/security/cookie-names";
import { verifyCartSessionToken } from "@/lib/security/session";

export default async function CheckoutPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(CART_SESSION_COOKIE)?.value;
  let cartReady = false;

  if (token) {
    try {
      cartReady = Boolean(verifyCartSessionToken(token));
    } catch {
      cartReady = false;
    }
  }

  return <CheckoutForm cartReady={cartReady} />;
}
