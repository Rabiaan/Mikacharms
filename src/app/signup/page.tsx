import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: `Create account | ${siteConfig.brand.name}` };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
