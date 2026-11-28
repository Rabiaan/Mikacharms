"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { useStore } from "@/hooks/useStore";
import {
  ArrowRightIcon,
  BagIcon,
  BrandWordmark,
  CloseIcon,
  HeartIcon,
  SearchIcon,
  UserIcon
} from "@/components/site/icons";
import { createClient } from "@/lib/supabase/client";

export default function Navbar() {
  const { cartCount, wishlistCount, setCartOpen, setSearchOpen } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      return;
    }
    let active = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (active) setUserEmail(data.user?.email ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", menuOpen);
    return () => document.body.classList.remove("overflow-hidden");
  }, [menuOpen]);

  useEffect(() => {
    const navbar = document.getElementById("site-navbar");
    if (!navbar) return;
    const update = () => navbar.classList.toggle("is-scrolled", window.scrollY > 20);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const signOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAccountOpen(false);
  };

  return (
    <>
      <header id="site-navbar" className="fixed top-0 left-0 right-0 z-40 transition-all duration-300 bg-transparent py-5">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 flex items-center justify-between">
          <button
            id="menu-toggle"
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? "Close menu navigation" : "Open menu navigation"}
            className="group flex cursor-pointer items-center gap-2.5 text-xs tracking-[0.2em] uppercase font-sans font-medium text-[#FAF8F5] hover:text-white transition-colors py-1.5 focus-visible:outline-hidden"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path id="menu-line-top" d="M3 5H21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
              <path id="menu-line-middle" d="M3 12H21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
              <path id="menu-line-bottom" d="M3 19H21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span id="menu-toggle-label" className="font-sans font-semibold text-[11px] tracking-[0.18em]">
              {menuOpen ? "CLOSE" : "MENU"}
            </span>
          </button>

          <div className="flex items-center gap-4 sm:gap-6 text-[#FAF8F5]">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="text-[#FAF8F5] hover:text-white transition-colors p-1"
              aria-label="Search creations"
            >
              <SearchIcon className="h-[17px] w-[17px]" />
            </button>

            <Link
              href={siteConfig.routes.wishlist}
              className="relative text-[#FAF8F5] hover:text-white transition-colors p-1"
              aria-label={`Saved creations, ${wishlistCount} items`}
            >
              <HeartIcon className="h-[17px] w-[17px]" />
              {wishlistCount > 0 ? (
                <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 bg-[#201E1C] text-[#FAF8F5] text-[8px] font-bold rounded-none flex items-center justify-center">
                  {wishlistCount > 99 ? "99" : wishlistCount}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative text-[#FAF8F5] hover:text-white transition-colors p-1"
              aria-label={`Shopping bag, ${cartCount} items`}
            >
              <BagIcon className="h-[18px] w-[18px]" />
              {cartCount > 0 ? (
                <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 bg-[#201E1C] text-[#FAF8F5] text-[8px] font-bold rounded-none flex items-center justify-center">
                  {cartCount > 99 ? "99" : cartCount}
                </span>
              ) : null}
            </button>

            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                aria-label="Account and VIP Salon"
                className="text-[#FAF8F5] hover:text-white transition-colors p-0.5 rounded-none border border-[#FAF8F5]/80 hover:border-white"
              >
                <UserIcon className="m-0.5 h-[15px] w-[15px]" />
              </button>

              {accountOpen ? (
                <div
                  id="account-menu"
                  className="absolute right-0 top-10 w-56 rounded-none border border-[#D8D0C3] bg-[#FAF8F5] p-2 font-sans text-xs text-[#4A443C] shadow-2xl"
                >
                  {userEmail ? (
                    <p className="truncate border-b border-[#E3DDD2] px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                      {userEmail}
                    </p>
                  ) : null}
                  {(userEmail
                    ? siteConfig.accountLinks.filter((link) => link.href !== siteConfig.routes.login && link.href !== siteConfig.routes.signup)
                    : siteConfig.accountLinks
                  ).map((link) => (
                    <Link
                      key={`${link.href}-${link.label}`}
                      href={link.href}
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-none px-3 py-2 transition-colors hover:bg-[#E3DDD2]"
                    >
                      {link.label}
                    </Link>
                  ))}
                  {userEmail ? (
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="block w-full rounded-none px-3 py-2 text-left transition-colors hover:bg-[#E3DDD2]"
                    >
                      Sign out
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <div
        id="site-menu"
        className={`fixed inset-0 z-50 overscroll-contain bg-[#201E1C] text-[#FAF8F5] transition-opacity duration-0 ${
          menuOpen ? "pointer-events-auto visible opacity-100" : "pointer-events-none invisible opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!menuOpen}
      >
        <div className="flex h-full flex-col px-6 sm:px-12 py-6 sm:py-8">
          <div className="flex items-center justify-between">
            <BrandWordmark data-menu-item className="font-serif text-lg sm:text-xl font-light uppercase tracking-[0.32em]" />
            <button
              id="menu-close"
              data-menu-item
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-none border border-white/30 text-[#FAF8F5] transition-colors hover:border-white hover:bg-white/10"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 items-center justify-center py-8">
            <nav className="grid w-full max-w-6xl grid-cols-1 gap-x-16 gap-y-3 sm:gap-y-5 lg:grid-cols-2" aria-label="Main menu">
              {siteConfig.navLinks.map((link, index) => (
                <Link
                  key={`${link.href}-${link.label}`}
                  data-menu-item
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="group flex items-baseline gap-4 border-b border-white/15 pb-3 sm:pb-4"
                >
                  <span className="font-sans text-[10px] tracking-[0.2em] text-white/40">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-serif text-4xl sm:text-5xl lg:text-6xl font-light uppercase tracking-[0.06em] transition-colors group-hover:text-[#B89B7E]">
                    {link.label}
                  </span>
                  <ArrowRightIcon className="ml-auto h-4 w-4 -translate-x-2 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              ))}
            </nav>
          </div>

          <div data-menu-item className="flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-5 sm:flex-row sm:items-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/50">Fine jewelry, made to be remembered.</p>
            <div className="flex items-center gap-5 font-sans text-[10px] uppercase tracking-[0.2em] text-white/60">
              {siteConfig.socialLinks.filter((link) => link.label !== "Facebook").map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">
                  {link.label}
                </a>
              ))}
              <a href={`mailto:${siteConfig.brand.email}`} className="transition-colors hover:text-white">
                Email
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
