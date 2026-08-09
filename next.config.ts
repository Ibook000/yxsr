import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Playwright 运行于 Node 服务端，不参与打包
  serverExternalPackages: ["playwright"],
  // 关闭 dev 模式左下角调试按钮，避免被服务端截图带入
  devIndicators: false,
  /* config options here */
  typescript: {
    // 构建期拦截 TS 类型错误，避免把坏代码发布到生产
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
};

export default nextConfig;
