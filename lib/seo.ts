import type { Metadata } from "next";

export const siteConfig = {
  creator: "Lensocraft Team",
  description:
    "Lensocraft 是一个 Minecraft 资源分享平台，提供模组、整合包、材质包、光影包与服务端插件的下载与分享。",
  keywords: [
    "Minecraft",
    "我的世界",
    "模组",
    "Mod",
    "模组下载",
    "整合包",
    "Modpack",
    "材质包",
    "Resource Pack",
    "光影",
    "Shader",
    "光影包下载",
    "插件",
    "Plugin",
    "Bukkit 插件",
    "Paper 插件",
    "服务器",
    "Server",
    "Lensocraft",
    "MC 资源",
    "Minecraft 资源站",
  ],
  locale: "zh-CN",
  name: "Lensocraft",
  ogImage: "/api/og",
  social: {
    github: "#",
  },
  tagline: "模组、整合包、材质、光影与服务端插件",
  themeColor: "#ffffff",
  title: "Lensocraft 资源站",
  url: "http://localhost:3000",
};

export const defaultMetadata: Metadata = {
  alternates: {
    canonical: siteConfig.url,
  },
  authors: [{ name: siteConfig.creator }],
  category: "games",
  creator: siteConfig.creator,
  description: siteConfig.description,
  icons: { icon: "/lensocraft-icon.svg" },
  keywords: siteConfig.keywords,
  manifest: "/site.webmanifest",
  metadataBase: new URL(siteConfig.url),
  openGraph: {
    description: siteConfig.description,
    images: [
      {
        alt: siteConfig.title,
        height: 630,
        url: siteConfig.ogImage,
        width: 1200,
      },
    ],
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: siteConfig.title,
    type: "website",
    url: siteConfig.url,
  },
  publisher: siteConfig.name,
  robots: {
    follow: false,
    googleBot: {
      follow: false,
      index: false,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    index: false,
  },
  title: {
    default: siteConfig.title,
    template: `%s - ${siteConfig.name}`,
  },
  twitter: {
    card: "summary_large_image",

    description: siteConfig.description,
    images: [siteConfig.ogImage],

    title: siteConfig.title,
  },
  verification: {
    google: "",
  },
};

export const generatePageMetadata = ({
  title,
  description,
  path = "",
  image,
  noIndex = false,
  keywords,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
  keywords?: string[];
}): Metadata => {
  const url = `${siteConfig.url}${path}`;
  const ogImage =
    image ||
    `${siteConfig.url}/api/og?title=${encodeURIComponent(title)}&description=${encodeURIComponent(description)}`;

  return {
    alternates: {
      canonical: url,
    },
    description,
    ...(keywords && { keywords: [...siteConfig.keywords, ...keywords] }),
    openGraph: {
      description,
      images: [{ alt: title, height: 630, url: ogImage, width: 1200 }],
      title,
      url,
    },
    ...(noIndex && {
      robots: {
        follow: false,
        index: false,
      },
    }),
    title,
    twitter: {
      card: "summary_large_image",
      description,
      images: [ogImage],
      title,
    },
  };
};
