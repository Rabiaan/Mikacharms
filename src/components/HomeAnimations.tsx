"use client";

import { useEffect } from "react";
import { gsap } from "gsap";

export default function HomeAnimations() {
  useEffect(() => {
    const year = document.getElementById("footer-year");
    if (year) year.textContent = String(new Date().getFullYear());

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];

    const menuToggle = document.getElementById("menu-toggle");
    const menu = document.getElementById("site-menu");
    const menuClose = document.getElementById("menu-close");
    const menuItems = menu ? menu.querySelectorAll("[data-menu-item]") : [];
    const menuCloseTargets = menu ? Array.from(menu.querySelectorAll<HTMLElement>("a[data-menu-item], button[data-menu-item]")) : [];
    const topLine = document.getElementById("menu-line-top");
    const middleLine = document.getElementById("menu-line-middle");
    const bottomLine = document.getElementById("menu-line-bottom");

    let menuOpen = false;
    let menuTl: ReturnType<typeof gsap.timeline> | undefined;

    if (menuToggle && menu) {
      const getOrigin = () => {
        const rect = menuToggle.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      };

      const collapsedClip = () => {
        const { x, y } = getOrigin();
        return `circle(0px at ${x}px ${y}px)`;
      };

      const expandedClip = () => {
        const { x, y } = getOrigin();
        return `circle(150vmax at ${x}px ${y}px)`;
      };

      const setIcon = (open: boolean) => {
        if (!topLine || !middleLine || !bottomLine) return;
        gsap.set(topLine, { rotate: open ? 45 : 0, y: open ? 7 : 0, transformOrigin: "50% 50%" });
        gsap.set(middleLine, { autoAlpha: open ? 0 : 1, scaleX: open ? 0 : 1, transformOrigin: "50% 50%" });
        gsap.set(bottomLine, { rotate: open ? -45 : 0, y: open ? -7 : 0, transformOrigin: "50% 50%" });
      };

      const setState = (open: boolean) => {
        menuOpen = open;
      };

      const openMenu = () => {
        setState(true);
        menuTl?.kill();
        menuClose?.focus({ preventScroll: true });

        if (reduceMotion) {
          gsap.set(menu, { autoAlpha: 1, clipPath: "none" });
          gsap.set(menuItems, { autoAlpha: 1, y: 0 });
          setIcon(true);
          return;
        }

        menuTl = gsap.timeline({ defaults: { ease: "power3.inOut" } });
        menuTl
          .set(menu, { autoAlpha: 1, clipPath: collapsedClip() })
          .to(menu, { clipPath: expandedClip(), duration: 0.75 }, 0)
          .fromTo(
            menuItems,
            { autoAlpha: 0, y: 26 },
            { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.06, ease: "power3.out" },
            0.28,
          )
          .to(topLine, { rotate: 45, y: 7, duration: 0.35, transformOrigin: "50% 50%", ease: "power2.out" }, 0)
          .to(middleLine, { autoAlpha: 0, scaleX: 0, duration: 0.2, transformOrigin: "50% 50%", ease: "power2.out" }, 0)
          .to(bottomLine, { rotate: -45, y: -7, duration: 0.35, transformOrigin: "50% 50%", ease: "power2.out" }, 0);
      };

      const closeMenu = () => {
        setState(false);
        menuTl?.kill();
        menuToggle.focus({ preventScroll: true });

        if (reduceMotion) {
          gsap.set(menu, { autoAlpha: 0, clipPath: collapsedClip() });
          gsap.set(menuItems, { autoAlpha: 0, y: 0 });
          setIcon(false);
          return;
        }

        menuTl = gsap.timeline({ defaults: { ease: "power3.inOut" } });
        menuTl
          .to(menuItems, { autoAlpha: 0, y: 16, duration: 0.25, stagger: 0.025, ease: "power2.in" }, 0)
          .to(topLine, { rotate: 0, y: 0, duration: 0.35, transformOrigin: "50% 50%", ease: "power2.out" }, 0)
          .to(middleLine, { autoAlpha: 1, scaleX: 1, duration: 0.25, transformOrigin: "50% 50%", ease: "power2.out" }, 0)
          .to(bottomLine, { rotate: 0, y: 0, duration: 0.35, transformOrigin: "50% 50%", ease: "power2.out" }, 0)
          .to(menu, { clipPath: collapsedClip(), duration: 0.6 }, 0)
          .set(menu, { autoAlpha: 0 });
      };

      const onToggle = () => (menuOpen ? closeMenu() : openMenu());
      const onClose = () => closeMenu();
      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape" && menuOpen) closeMenu();
      };

      menuToggle.addEventListener("click", onToggle);
      menuCloseTargets.forEach((target) => target.addEventListener("click", onClose));
      document.addEventListener("keydown", onKey);

      cleanups.push(() => {
        menuToggle.removeEventListener("click", onToggle);
        menuCloseTargets.forEach((target) => target.removeEventListener("click", onClose));
        document.removeEventListener("keydown", onKey);
        menuTl?.kill();
      });
    }

    if (reduceMotion) {
      return () => cleanups.forEach((fn) => fn());
    }

    const hero = document.getElementById("hero");
    const wordmark = document.getElementById("hero-wordmark");
    const image = document.getElementById("hero-image-inner");
    const tilt = document.getElementById("hero-image-tilt");
    const left = document.getElementById("hero-copy-left");
    const right = document.getElementById("hero-copy-right");

    if (!hero || !wordmark || !image || !left || !right) {
      return () => cleanups.forEach((fn) => fn());
    }

    const ctx = gsap.context(() => {
      const isSm = () => window.matchMedia("(min-width: 640px)").matches;
      const wordmarkRestY = () => (isSm() ? -20 : -8);
      const leftRestY = () => (isSm() ? -40 : -24);

      const wordmarkCenterY = () => {
        const heroRect = hero.getBoundingClientRect();
        const wordmarkRect = wordmark.getBoundingClientRect();
        return wordmarkRestY() + heroRect.top + heroRect.height / 2 - (wordmarkRect.top + wordmarkRect.height / 2);
      };

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(
        wordmark,
        { autoAlpha: 0, y: wordmarkCenterY, scale: 0.55, transformOrigin: "center center" },
        { autoAlpha: 1, scale: 1.18, duration: 0.85, ease: "power2.out" },
      )
        .to(wordmark, {
          y: wordmarkRestY,
          scale: 1,
          duration: 0.75,
          ease: "power3.inOut",
          clearProps: "transform,opacity,visibility",
        })
        .fromTo(
          image,
          { autoAlpha: 0, yPercent: 45 },
          {
            autoAlpha: 1,
            yPercent: 0,
            duration: 1,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",
          },
          "-=0.35",
        )
        .fromTo(
          left,
          { autoAlpha: 0, y: () => leftRestY() + 32 },
          {
            autoAlpha: 1,
            y: leftRestY,
            duration: 0.7,
            clearProps: "transform,opacity,visibility",
          },
          ">",
        )
        .fromTo(
          right,
          { autoAlpha: 0, y: 32 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            clearProps: "transform,opacity,visibility",
          },
          "<",
        );

      gsap.to("#collection-stamp", {
        rotation: 360,
        duration: 18,
        ease: "none",
        repeat: -1,
        transformOrigin: "50% 50%",
      });
    });

    let onPointerMove: ((event: PointerEvent) => void) | undefined;
    let onPointerLeave: (() => void) | undefined;

    if (tilt && window.matchMedia("(pointer: fine)").matches) {
      const rotateX = gsap.quickTo(tilt, "rotationX", { duration: 0.45, ease: "power2.out" });
      const rotateY = gsap.quickTo(tilt, "rotationY", { duration: 0.45, ease: "power2.out" });
      const shiftX = gsap.quickTo(tilt, "x", { duration: 0.45, ease: "power2.out" });
      const shiftY = gsap.quickTo(tilt, "y", { duration: 0.45, ease: "power2.out" });

      onPointerMove = (event: PointerEvent) => {
        const rect = hero.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        rotateY(x * 5);
        rotateX(-y * 5);
        shiftX(x * 6);
        shiftY(y * 4);
      };

      onPointerLeave = () => {
        rotateX(0);
        rotateY(0);
        shiftX(0);
        shiftY(0);
      };

      hero.addEventListener("pointermove", onPointerMove);
      hero.addEventListener("pointerleave", onPointerLeave);
    }

    return () => {
      cleanups.forEach((fn) => fn());
      if (onPointerMove) hero.removeEventListener("pointermove", onPointerMove);
      if (onPointerLeave) hero.removeEventListener("pointerleave", onPointerLeave);
      if (tilt) gsap.set(tilt, { clearProps: "transform" });
      ctx.revert();
    };
  }, []);

  return null;
}
