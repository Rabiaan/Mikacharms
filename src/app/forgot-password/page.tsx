import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Reset password | MIKUCHARMS" };

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot" />;
}
