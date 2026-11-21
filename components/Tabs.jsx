"use client";
export default function Tabs({ labels, active, select, prefix, panel, title }) {
  return (
    <div role="tablist" className="tabs" aria-label={title}>
      {labels.map((label, i) => (
        <button
          type="button"
          key={label}
          id={prefix + i}
          aria-controls={panel}
          role="tab"
          className="tab"
          aria-selected={active === i}
          tabIndex={active === i ? 0 : -1}
          onClick={() => select(i)}
          onKeyDown={(event) => {
            const dest = {
              ArrowRight: (i + 1) % labels.length,
              ArrowLeft: (i + labels.length - 1) % labels.length,
              Home: 0,
              End: labels.length - 1,
            }[event.key];
            if (dest !== undefined) {
              event.preventDefault();
              select(dest);
              document.getElementById(prefix + dest)?.focus();
            }
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
