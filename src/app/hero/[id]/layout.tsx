import type { Metadata } from "next";
import { HERO_NAMES } from "@/lib/site";
import { splitName } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const full = HERO_NAMES[id];
  if (!full) return { title: "角色", robots: { index: false } };
  const [name, sub] = splitName(full, full);
  const title = sub ? `${name}（${sub}）` : name;
  const description = `吉星派对角色 ${title} 的通关率与名次、各项数据排名、分难度表现、号位、常见搭档、常拿筹码与按月走势`;
  return {
    title,
    description,
    alternates: { canonical: `/hero/${id}` },
    openGraph: {
      title: `${title} · 星盘`,
      description,
      url: `/hero/${id}`,
      images: [{ url: `/cards/${id}.webp` }],
    },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
