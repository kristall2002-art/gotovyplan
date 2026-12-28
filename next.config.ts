import type { NextConfig } from "next";

// Папка сайта на хостинге: /gotovyplan на GitHub Pages, у копии в России своя (deploy-ru.sh)
const base = process.env.SITE_BASE ?? "/gotovyplan";

const nextConfig: NextConfig = {
  output: "export",
  basePath: base,
  env: { NEXT_PUBLIC_BASE: base },
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
