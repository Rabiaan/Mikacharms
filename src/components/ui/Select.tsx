"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string> {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  label: string;
  shortLabel?: string;
  className?: string;
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`custom-select-chevron${open ? " is-open" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

export default function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  shortLabel,
  className = ""
}: SelectProps<T>) {
  const id = useId().replace(/:/g, "");
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const listId = `${id}-list`;

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [placement, setPlacement] = useState<"bottom" | "top">("bottom");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const typeaheadRef = useRef({ text: "", timestamp: 0, timer: 0 });

  const selectedIndex = useMemo(() => {
    const index = options.findIndex((option) => option.value === value);
    return index === -1 ? 0 : index;
  }, [options, value]);

  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selectedOption = options[selectedIndex];

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openPanel = useCallback(
    (index: number) => {
      clearCloseTimer();
      setActiveIndex(Math.min(Math.max(index, 0), options.length - 1));
      setMounted(true);
      setOpen(true);
    },
    [clearCloseTimer, options.length]
  );

  const closePanel = useCallback(
    (returnFocus: boolean) => {
      if (!open) {
        return;
      }
      setOpen(false);
      if (returnFocus) {
        triggerRef.current?.focus();
      }
      clearCloseTimer();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setMounted(false);
        return;
      }
      closeTimerRef.current = window.setTimeout(() => {
        setMounted(false);
        closeTimerRef.current = null;
      }, 180);
    },
    [clearCloseTimer, open]
  );

  const selectOption = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option) {
        return;
      }
      onChange(option.value);
      closePanel(true);
    },
    [closePanel, onChange, options]
  );

  useEffect(() => {
    if (!open) {
      setActiveIndex(selectedIndex);
    }
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        closePanel(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [closePanel, open]);

  useEffect(
    () => () => {
      clearCloseTimer();
      if (typeaheadRef.current.timer) {
        window.clearTimeout(typeaheadRef.current.timer);
      }
    },
    [clearCloseTimer]
  );

  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) {
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const panelHeight = panel.offsetHeight || options.length * 44;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setPlacement(spaceBelow < panelHeight + 8 && spaceAbove > spaceBelow ? "top" : "bottom");
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open || !mounted) {
      return;
    }
    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);
    return () => {
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [mounted, open, updatePlacement]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const key = event.key;

    if (key === "Tab") {
      if (open) {
        closePanel(false);
      }
      return;
    }

    if (key === "Escape") {
      if (open) {
        event.preventDefault();
        closePanel(true);
      }
      return;
    }

    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (!open) {
        openPanel(selectedIndex);
      } else {
        selectOption(activeIndex);
      }
      return;
    }

    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openPanel(key === "ArrowDown" ? Math.min(selectedIndex + 1, options.length - 1) : selectedIndex);
        return;
      }
      const delta = key === "ArrowDown" ? 1 : -1;
      setActiveIndex((current) => (current + delta + options.length) % options.length);
      return;
    }

    if (key === "Home" || key === "End") {
      event.preventDefault();
      openPanel(key === "Home" ? 0 : options.length - 1);
      return;
    }

    if (key.length !== 1) {
      return;
    }

    const now = Date.now();
    const state = typeaheadRef.current;
    state.text = now - state.timestamp > 600 ? key : `${state.text}${key}`;
    state.timestamp = now;
    const normalized = state.text.toLowerCase();
    const match = options.findIndex((option) => option.label.toLowerCase().startsWith(normalized));
    if (match !== -1) {
      openPanel(match);
    }
    if (state.timer) {
      window.clearTimeout(state.timer);
    }
    state.timer = window.setTimeout(() => {
      state.text = "";
    }, 600);
  };

  const visibleLabel = shortLabel ?? label;

  return (
    <div ref={rootRef} className={`custom-select ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-activedescendant={open && mounted ? `${listId}-option-${activeIndex}` : undefined}
        data-open={open}
        className="custom-select-trigger"
        onClick={() => (open ? closePanel(false) : openPanel(selectedIndex))}
        onKeyDown={onKeyDown}
      >
        <span id={labelId} className="custom-select-label" aria-label={label}>
          {visibleLabel}
          <span aria-hidden="true">:</span>
        </span>
        <span id={valueId} className="custom-select-value">
          {selectedOption?.label ?? ""}
        </span>
        <ChevronDownIcon open={open} />
      </button>

      <div
        id={listId}
        ref={panelRef}
        role="listbox"
        aria-labelledby={labelId}
        aria-hidden={!open}
        tabIndex={-1}
        hidden={!mounted}
        data-state={open ? "open" : "closed"}
        data-placement={placement}
        className="custom-select-panel"
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          return (
            <div
              key={option.value}
              id={`${listId}-option-${index}`}
              role="option"
              aria-selected={isSelected}
              data-active={open && index === activeIndex}
              data-selected={isSelected}
              className="custom-select-option"
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectOption(index)}
            >
              <span>{option.label}</span>
              {isSelected ? <CheckIcon /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
