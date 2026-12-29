export const siteConfig = {
  name: "How Computers Work",
  title: "How Computers Work · Algorithms, parallel computing, maths and AI you can try",
  description:
    "Follow what a computer does: how it stores and finds things, shares work, learns from examples and stays reliable when it changes. Interactive lessons in your browser. Start anywhere.",
  shortDescription: "Algorithms, high-performance computing, maths, AI and software engineering, one experiment at a time",
  author: "Suranjan Poudel",
  locale: "en_GB",
  keywords: [
    "computer science",
    "data structures",
    "algorithms",
    "parallel computing",
    "high-performance computing",
    "GPU",
    "software engineering",
    "machine learning",
    "deep learning",
    "probability",
    "linear algebra",
    "calculus",
    "diffusion models",
    "large language models",
    "transformers",
    "interactive visualisations",
    "AI education",
  ],
} as const;

export function getSiteUrl() {
  const value =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    "https://suranjan77.github.io";

  return value.replace(/\/+$/, "");
}

export function getAbsoluteUrl(path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}
