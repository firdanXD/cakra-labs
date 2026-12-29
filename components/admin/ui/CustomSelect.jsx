"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Accessible custom-styled dropdown replacing native <select> elements in Admin.
 * Supports controlled (`value`) and uncontrolled (`defaultValue`) modes,
 * plus hidden <input name={name}> for native <form method="get"> submissions.
 */
export default function CustomSelect({
  id,
  name,
  value,
  defaultValue = "",
  onChange,
  options = [],
  placeholder = "Pilih...",
  ariaLabel,
  disabled = false,
  required = false,
  className = "",
  compact = false,
}) {
  const autoId = useId();
  const controlId = id || `cselect-${autoId}`;
  const listboxId = `${controlId}-listbox`;

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? ""));
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState("bottom");
  const [activeIndex, setActiveIndex] = useState(-1);

  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      (options || []).map((opt) =>
        typeof opt === "string"
          ? { value: opt, label: opt }
          : {
              value: String(opt?.value ?? ""),
              label: String(opt?.label ?? opt?.value ?? ""),
              hint: opt?.hint ? String(opt.hint) : "",
              disabled: Boolean(opt?.disabled),
            },
      ),
    [options],
  );

  const currentValue = isControlled ? String(value ?? "") : internalValue;
  const selectedIndex = normalizedOptions.findIndex(
    (opt) => opt.value === currentValue,
  );
  const selectedOption = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;

  useEffect(() => {
    if (!isControlled) {
      setInternalValue(String(defaultValue ?? ""));
    }
  }, [defaultValue, isControlled]);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function openMenu() {
    if (disabled || normalizedOptions.length === 0) return;
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const estimatedHeight = Math.min(260, normalizedOptions.length * 40 + 16);
      setPlacement(spaceBelow < estimatedHeight && rect.top > estimatedHeight ? "top" : "bottom");
    }
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function selectOption(opt) {
    if (!opt || opt.disabled) return;
    if (!isControlled) {
      setInternalValue(opt.value);
    }
    if (typeof onChange === "function") {
      onChange(opt.value, opt);
    }
    setOpen(false);
    triggerRef.current?.focus();
  }

  function findNextEnabled(start, step) {
    const len = normalizedOptions.length;
    if (len === 0) return -1;
    let idx = start;
    for (let i = 0; i < len; i += 1) {
      idx = (idx + step + len) % len;
      if (!normalizedOptions[idx]?.disabled) return idx;
    }
    return -1;
  }

  function handleTriggerKeyDown(event) {
    if (disabled) return;

    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => findNextEnabled(prev < 0 ? -1 : prev, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        findNextEnabled(prev < 0 ? normalizedOptions.length : prev, -1),
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(findNextEnabled(-1, 1));
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(findNextEnabled(normalizedOptions.length, -1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (activeIndex >= 0 && normalizedOptions[activeIndex]) {
        selectOption(normalizedOptions[activeIndex]);
      }
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const rootClasses = [
    "admin-cselect",
    compact ? "admin-cselect--compact" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={rootRef}
      className={rootClasses}
      data-open={open ? "true" : "false"}
      data-disabled={disabled ? "true" : "false"}
    >
      {name && (
        <input
          type="hidden"
          name={name}
          value={currentValue}
          required={required}
        />
      )}
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        disabled={disabled}
        className="admin-cselect-trigger"
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={
            selectedOption
              ? "admin-cselect-value"
              : "admin-cselect-value is-placeholder"
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className="admin-cselect-chevron"
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="admin-cselect-menu"
          data-placement={placement}
          aria-label={ariaLabel || placeholder}
        >
          {normalizedOptions.map((opt, idx) => {
            const isSelected = opt.value === currentValue;
            const isActive = idx === activeIndex;
            return (
              <li
                key={`${opt.value}-${idx}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled || undefined}
                className="admin-cselect-option"
                data-selected={isSelected ? "true" : "false"}
                data-active={isActive ? "true" : "false"}
                data-disabled={opt.disabled ? "true" : "false"}
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIndex(idx);
                }}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectOption(opt);
                }}
              >
                <span className="admin-cselect-option-text">
                  <span>{opt.label}</span>
                  {opt.hint && (
                    <span className="admin-cselect-option-hint">{opt.hint}</span>
                  )}
                </span>
                {isSelected && (
                  <Check
                    size={15}
                    className="admin-cselect-check"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
