import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
  reactCompiler: true,
  transpilePackages: ["shiki", "@shikijs/langs", "@shikijs/themes"],
  typedRoutes: true,
  webpack: (config) => {
    // Enable WebAssembly support for Shiki
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
    };
    return config;
  },
};
const withNextIntl = createNextIntlPlugin({
  requestConfig: "./lib/i18n.ts",
});

export default withNextIntl(nextConfig);
