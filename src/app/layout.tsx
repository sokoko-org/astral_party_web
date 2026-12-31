import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const DESCRIPTION =
  "吉星派对 (Astral Party) 数据站. 按 UID 查玩家战绩与偏好，角色胜率、双人组合、常用筹码、难度与号位统计";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "星盘 · 吉星派对数据", template: "%s · 星盘" },
  description: DESCRIPTION,
  keywords: [
    "吉星派对",
    "Astral Party",
    "战绩查询",
    "角色胜率",
    "筹码",
    "排行",
    "星引擎 Party"
  ],
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "星盘 Astrolabe",
    locale: "zh_CN",
    type: "website",
    title: "星盘 · 吉星派对数据",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "星盘 · 吉星派对数据",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "星盘",
  alternateName: "Astrolabe",
  url: SITE_URL,
  description: DESCRIPTION,
  inLanguage: "zh-CN",
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/player/{uid}`,
    "query-input": "required name=uid",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#10153a",
  colorScheme: "light dark",
};

import { SiteHead } from "@/components/SiteHead";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {`try { var t = localStorage.getItem("astrolabe-theme"); if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); } catch (e) {}`}
        </Script>
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <div className="sky" aria-hidden />
        <SiteHead />
        <main className="wrap">{children}</main>
        <footer className="site-foot wrap">
          <p>
            <strong>星盘</strong> · 数据仅供参考，与游戏官方无关
          </p>
          <nav className="site-foot-links">
            <a href="mailto:contact@sokoko.org">contact@sokoko.org</a>
            <a
              href="https://github.com/sokoko-org/astral_party_web"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub 源码"
            >
              <svg
                viewBox="0 0 16 16"
                width="18"
                height="18"
                fill="currentColor"
                aria-hidden
              >
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
            </a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
