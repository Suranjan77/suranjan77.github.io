export const siteConfig = {
  name: "Noise to Meaning",
  title: "From noise to meaning: an atlas of the maths behind AI",
  description:
    "Interactive visualisations of the probability, linear algebra and calculus behind AI, and the models built on them: classical machine learning, deep learning, diffusion models and large language models.",
  shortDescription: "An atlas of the maths behind AI",
  author: "Suranjan Poudel",
  locale: "en_GB",
  keywords: [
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
