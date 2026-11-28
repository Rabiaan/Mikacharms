"use client";

import { useEffect, useRef } from "react";
import { siteConfig } from "@/config/site";
import "./ticker.css";

type TickerProps = {
  rowA?: readonly string[];
  displayWord?: string;
};

function Row({ items, display = false }: { items: readonly string[]; display?: boolean }) {
  return (
    <div className="ticker-row">
      {items.map((text, index) => (
        <span className={`ticker-item${display ? " ticker-item--display" : ""}`} key={`${text}-${index}`}>
          {text}
          <i className="ticker-dot" />
        </span>
      ))}
    </div>
  );
}

function Band({
  items,
  variant,
  direction,
  display = false
}: {
  items: readonly string[];
  variant: "a" | "b";
  direction: "left" | "right";
  display?: boolean;
}) {
  return (
    <div className={`ticker-band ticker-band--${variant}`} aria-hidden="true">
      <div className={`ticker-track ticker-track--${direction}`}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((copy) => (
          <Row key={copy} items={items} display={display} />
        ))}
      </div>
    </div>
  );
}

export default function Ticker({
  rowA = siteConfig.tickerWords.rowA,
  displayWord = siteConfig.tickerWords.display
}: TickerProps) {
  const ref = useRef<HTMLElement>(null);
  const displayItems = Array.from({ length: 10 }, () => displayWord);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        element.dataset.paused = entry.isIntersecting ? "false" : "true";
      },
      { rootMargin: "120px 0px" }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className="ticker-x" aria-label="Jewellery highlights" data-paused="true">
      <p className="sr-only">{[displayWord, ...rowA].join(", ")}</p>
      <Band items={rowA} variant="a" direction="left" />
      <Band items={displayItems} variant="b" direction="right" display />
    </section>
  );
}
