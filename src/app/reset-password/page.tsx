import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "New password | MIKUCHARMS" };

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}
