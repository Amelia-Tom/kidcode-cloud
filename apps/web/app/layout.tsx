import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = {
  title: '童码云 KidCode Cloud｜少儿编程教务工作台',
  description: '为少儿编程机构提供招生、排课、教学和家校协作的一体化工作台。',
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
