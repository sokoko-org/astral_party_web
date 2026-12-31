import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "排行",
  description:
    "吉星派对角色胜率排行、难度概览与通关率走势、号位、双人组合、常用筹码与地图通关率，按难度和月份筛选",
  alternates: { canonical: "/rank" },
  openGraph: { title: "排行 · 星盘", url: "/rank" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
