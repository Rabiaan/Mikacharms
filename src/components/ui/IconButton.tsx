"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type SharedProps = {
  children: ReactNode;
  "aria-label": string;
};

type ButtonProps = SharedProps &
  Omit<ComponentPropsWithoutRef<"button">, "children" | "aria-label">;

type LinkProps = SharedProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "children" | "aria-label">;

export default function IconButton(props: ButtonProps | LinkProps) {
  if ("href" in props) {
    const { children, className = "", href, ...linkProps } = props;
    return (
      <Link {...linkProps} href={href} className={`icon-btn ${className}`.trim()}>
        {children}
      </Link>
    );
  }

  const { children, className = "", type = "button", ...buttonProps } = props;
  return (
    <button {...buttonProps} type={type} className={`icon-btn ${className}`.trim()}>
      {children}
    </button>
  );
}
