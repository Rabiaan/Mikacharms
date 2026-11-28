import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: `Sign in | ${siteConfig.brand.name}` };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
