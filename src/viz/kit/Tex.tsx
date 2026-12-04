import katex from "katex";

/**
 * Renders TeX to HTML at build time. Use only in server components: KaTeX
 * then never reaches a client bundle, and only its stylesheet is loaded
 * (on lesson pages).
 */
export function Tex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    output: "htmlAndMathml",
    strict: "ignore",
  });
  return display ? (
    <div className="min-w-0" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}
