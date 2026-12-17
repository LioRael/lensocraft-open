/* oxlint-disable react/no-danger */
import { siteConfig } from "@/lib/seo";

interface WebsiteJsonLdProps {
  url?: string;
  name?: string;
  description?: string;
}

export const WebsiteJsonLd = ({
  url = siteConfig.url,
  name = siteConfig.name,
  description = siteConfig.description,
}: WebsiteJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    description,
    inLanguage: siteConfig.locale,
    name,
    potentialAction: {
      "@type": "SearchAction",
      "query-input": "required name=search_term_string",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${url}/search?q={search_term_string}`,
      },
    },
    url,
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};

interface OrganizationJsonLdProps {
  url?: string;
  name?: string;
  logo?: string;
}

export const OrganizationJsonLd = ({
  url = siteConfig.url,
  name = siteConfig.name,
  logo = `${siteConfig.url}/android-chrome-512x512.png`,
}: OrganizationJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    logo: {
      "@type": "ImageObject",
      url: logo,
    },
    name,
    url,
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface BreadcrumbJsonLdProps {
  items: BreadcrumbItem[];
}

export const BreadcrumbJsonLd = ({ items }: BreadcrumbJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      item: item.url,
      name: item.name,
      position: index + 1,
    })),
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};

interface SoftwareApplicationJsonLdProps {
  name: string;
  description: string;
  url: string;
  image?: string;
  author?: string;
  downloadCount?: number;
  version?: string;
  applicationCategory?: string;
  operatingSystem?: string;
}

export const SoftwareApplicationJsonLd = ({
  name,
  description,
  url,
  image,
  author,
  downloadCount,
  version,
  applicationCategory = "Game",
  operatingSystem = "Windows, macOS, Linux",
}: SoftwareApplicationJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    applicationCategory,
    ...(author && {
      author: {
        "@type": "Person",
        name: author,
      },
    }),
    description,
    ...(downloadCount && {
      interactionStatistic: {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/DownloadAction",
        userInteractionCount: downloadCount,
      },
    }),
    ...(image && { image }),
    name,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CNY",
    },
    operatingSystem,
    ...(version && { softwareVersion: version }),
    url,
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};

interface CollectionPageJsonLdProps {
  name: string;
  description: string;
  url: string;
}

export const CollectionPageJsonLd = ({
  name,
  description,
  url,
}: CollectionPageJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    description,
    inLanguage: siteConfig.locale,
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    name,
    url,
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQPageJsonLdProps {
  items: FAQItem[];
}

export const FAQPageJsonLd = ({ items }: FAQPageJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
      name: item.question,
    })),
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};

interface ArticleJsonLdProps {
  title: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  author?: string;
  image?: string;
}

export const ArticleJsonLd = ({
  title,
  description,
  url,
  datePublished,
  dateModified,
  author,
  image,
}: ArticleJsonLdProps) => {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    ...(author && {
      author: {
        "@type": "Person",
        name: author,
      },
    }),
    ...(dateModified && { dateModified }),
    datePublished,
    description,
    headline: title,
    ...(image && { image }),
    publisher: {
      "@type": "Organization",
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.url}/android-chrome-512x512.png`,
      },
      name: siteConfig.name,
    },
    url,
  };

  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      type="application/ld+json"
    />
  );
};
