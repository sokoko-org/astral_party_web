"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHead() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={`site-head${scrolled ? " is-scrolled" : ""}`}>
      <nav className="wrap">
        <Link href="/" className="brand">
          <Logo />
          <span>星盘</span>
          <small>Astrolabe</small>
        </Link>
        <Link href="/" className="nav-link">
          查战绩
        </Link>
        <Link href="/rank" className="nav-link">
          排行
        </Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}
