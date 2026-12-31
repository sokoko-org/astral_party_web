import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uid: string }>;
}): Promise<Metadata> {
  const { uid } = await params;
  if (!/^\d{1,19}$/.test(uid))
    return { title: "玩家", robots: { index: false } };
  return {
    title: `UID ${uid} 的战绩`,
    description: `吉星派对玩家 UID ${uid} 的战绩与偏好，常用角色、地图、筹码、对战数据与常见队友`,
    alternates: { canonical: `/player/${uid}` },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
