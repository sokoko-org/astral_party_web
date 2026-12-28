import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "星盘 · 吉星派对数据", template: "%s · 星盘" },
  description: "吉星派对玩家战绩与全服统计",
  openGraph: { siteName: "星盘 Astrolabe", locale: "zh_CN", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#10153a",
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="sky" aria-hidden />
        <header className="site-head">
          <nav className="wrap">
            <Link href="/" className="brand">
              <Logo />
              <span>星盘</span>
              <small>Astrolabe</small>
            </Link>
            <Link href="/">查战绩</Link>
          </nav>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-foot wrap">
          <p>
            <strong>星盘</strong> · 数据仅供参考，与游戏官方无关 · 联系{" "}
            <a href="mailto:contact@sokoko.org">contact@sokoko.org</a>
          </p>
        </footer>
      </body>
    </html>
  );
}
