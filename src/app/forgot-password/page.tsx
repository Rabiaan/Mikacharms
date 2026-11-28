import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: `Reset password | ${siteConfig.brand.name}` };

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot" />;
}
