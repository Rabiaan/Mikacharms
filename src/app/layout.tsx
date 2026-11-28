import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import HomeAnimations from "@/components/HomeAnimations";
import CartDrawer from "@/components/site/CartDrawer";
import Footer from "@/components/site/Footer";
import Navbar from "@/components/site/Navbar";
import SearchOverlay from "@/components/site/SearchOverlay";
import { StoreProvider } from "@/components/site/StoreProvider";
import Toast from "@/components/site/Toast";
import { siteConfig } from "@/config/site";
import "./globals.css";

const qilgabe = localFont({
  src: "../../font/Qilgabe.otf",
  variable: "--font-qilgabe",
  display: "swap"
});

const jakarta = localFont({
  src: "../../font/PlusJakartaSans-Variable.woff2",
  weight: "300 700",
  variable: "--font-jakarta",
  display: "swap"
});

const montaigne = localFont({
  src: "../../font/Montaigne/Montaigne-Medium.otf",
  weight: "500",
  variable: "--font-montaigne",
  display: "swap"
});

const plutoSans = localFont({
  src: "../../font/HvDTrial_PlutoSans-Light-BF648692ea282f8.otf",
  weight: "300",
  variable: "--font-pluto",
  display: "swap"
});

const fontVariables = [
  qilgabe.variable,
  jakarta.variable,
  montaigne.variable,
  plutoSans.variable
].join(" ");

export const metadata: Metadata = {
  title: siteConfig.brand.title,
  description: siteConfig.brand.description,
  openGraph: {
    title: siteConfig.brand.title,
    description: siteConfig.brand.description,
    type: "website"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`scroll-smooth ${fontVariables}`}>
      <body className="bg-canvas text-ink-soft antialiased selection:bg-ink selection:text-paper min-h-screen">
        <StoreProvider>
          <Navbar />
          {children}
          <Footer />
          <CartDrawer />
          <SearchOverlay />
          <Toast />
          <HomeAnimations />
        </StoreProvider>
      </body>
    </html>
  );
}
