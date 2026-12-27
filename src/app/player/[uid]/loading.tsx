import { Loading } from '@/components/ui';

// 动态路由切换时先显示，不等服务端返回页面
export default function PlayerLoading() {
  return <Loading label="正在读取战绩…" />;
}
