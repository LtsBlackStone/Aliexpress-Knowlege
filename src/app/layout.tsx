import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "速卖通论坛 Q&A 知识库生成器",
  description: "上传速卖通卖家论坛数据，通过 AI 提取结构化 Q&A 问答对",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased bg-gray-50 min-h-screen"
        style={{
          fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
