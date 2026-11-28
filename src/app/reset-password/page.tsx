import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: `New password | ${siteConfig.brand.name}` };

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}
