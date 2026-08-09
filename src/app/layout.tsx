import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "洛克王国 · 远行商人今日资源生成器",
  description: "复古魔法风格的远行商人资源卡片生成器，可自定义日期与资源，一键导出图片分享到社区。",
  keywords: ["洛克王国", "远行商人", "资源生成器", "html2canvas", "截图分享"],
  authors: [{ name: "Z.ai" }],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground">
        {children}
        <Toaster />
        <SonnerToaster position="top-center" richColors />
      </body>
    </html>
  );
}
