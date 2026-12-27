"use client";

import { useEffect, useState } from "react";

const LINKS = [
  { href: "#listen", label: "Listen" },
  { href: "#watch", label: "Watch" },
  { href: "#silver-tide", label: "Silver Tide" },
  { href: "#catalog", label: "Catalog" },
  { href: "#about", label: "About" },
  { href: "#updates", label: "Updates" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 860) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#top" aria-label="FALSEWAVE home">
          <img src="/assets/falsewave-logo-transparent.png" alt="FALSEWAVE" width={1337} height={275} />
        </a>
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <span />
          <span />
        </button>
        <nav id="site-nav" className={open ? "site-nav is-open" : "site-nav"} aria-label="Primary">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
          <a
            className="btn btn-small"
            href="https://distrokid.com/hyperfollow/falsewave/bright-little-earthquake"
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
          >
            Pre-Save
          </a>
        </nav>
      </div>
    </header>
  );
}
