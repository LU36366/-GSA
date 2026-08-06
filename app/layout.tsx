import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: "Resume OS · 鲁琨个人简历工作台",
  description: "本地经历知识库、JD 匹配与 STAR 简历生成工作台。",
  openGraph: {
    title: "Resume OS · 经历知识库 · JD 定制简历",
    description: "本地经历知识库、JD 匹配与 STAR 简历生成工作台。",
    images: [{ url: "/og.png", width: 1731, height: 909, alt: "Resume OS 分享封面" }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
