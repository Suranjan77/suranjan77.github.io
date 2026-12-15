/**
 * Safe, zero-dependency arithmetic evaluator for Pip's notebook.
 * Uses a small recursive-descent parser (no eval / Function).
 */

type Token =
  | { kind: "num"; value: number }
  | { kind: "id"; value: string }
  | { kind: "op"; value: string }
  | { kind: "lparen" }
  | { kind: "rparen" }
  | { kind: "comma" };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  tau: Math.PI * 2,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  ln: (x) => Math.log(x),
  log: (x) => Math.log(x),
  log2: (x) => Math.log2(x),
  log10: (x) => Math.log10(x),
  exp: (x) => Math.exp(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x) => Math.round(x),
  sigmoid: (x) => 1 / (1 + Math.exp(-x)),
  min: (...xs) => (xs.length ? Math.min(...xs) : NaN),
  max: (...xs) => (xs.length ? Math.max(...xs) : NaN),
};

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function tokenize(source: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let end = i;
      let dots = 0;
      while (end < source.length && /[0-9.]/.test(source[end])) {
        if (source[end] === ".") dots++;
        end++;
      }
      if (dots > 1) return null;
      const raw = source.slice(i, end);
      if (raw === ".") return null;
      tokens.push({ kind: "num", value: Number(raw) });
      i = end;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let end = i;
      while (end < source.length && /[a-zA-Z0-9]/.test(source[end])) end++;
      tokens.push({ kind: "id", value: source.slice(i, end).toLowerCase() });
      i = end;
      continue;
    }
    if (ch === "(") { tokens.push({ kind: "lparen" }); i++; continue; }
    if (ch === ")") { tokens.push({ kind: "rparen" }); i++; continue; }
    if (ch === ",") { tokens.push({ kind: "comma" }); i++; continue; }
    if (ch === "*" && source[i + 1] === "*") {
      tokens.push({ kind: "op", value: "^" });
      i += 2;
      continue;
    }
    if ("+-*/^!%°".includes(ch)) {
      tokens.push({ kind: "op", value: ch });
      i++;
      continue;
    }
    return null;
  }
  return tokens;
}

function parse(tokens: Token[]): number {
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function expr(): number {
    let left = term();
    while (peek()?.kind === "op" && (peek() as { value: string }).value === "+" || peek()?.kind === "op" && (peek() as { value: string }).value === "-") {
      const op = (consume() as { value: string }).value;
      const right = term();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function term(): number {
    let left = power();
    while (true) {
      const next = peek();
      if (next?.kind === "op" && (next.value === "*" || next.value === "/")) {
        consume();
        const right = power();
        left = next.value === "*" ? left * right : left / right;
      } else if (next?.kind === "lparen" || next?.kind === "id") {
        // Implicit multiplication, e.g. 2pi or 3(4+1), but not "deg" suffix.
        if (next.kind === "id" && (next.value === "deg" || next.value === "degrees")) break;
        left *= power();
      } else {
        break;
      }
    }
    return left;
  }

  function power(): number {
    const base = unary();
    if (peek()?.kind === "op" && (peek() as { value: string }).value === "^") {
      consume();
      return Math.pow(base, power());
    }
    return base;
  }

  function unary(): number {
    const next = peek();
    if (next?.kind === "op" && (next.value === "+" || next.value === "-")) {
      consume();
      return next.value === "-" ? -unary() : unary();
    }
    return postfix();
  }

  function postfix(): number {
    let value = primary();
    while (true) {
      const next = peek();
      if (next?.kind === "op" && next.value === "!") {
        consume();
        value = factorial(value);
      } else if (next?.kind === "op" && next.value === "%") {
        consume();
        value /= 100;
      } else if (next?.kind === "op" && next.value === "°") {
        consume();
        value = (value * Math.PI) / 180;
      } else if (next?.kind === "id" && (next.value === "deg" || next.value === "degrees")) {
        consume();
        value = (value * Math.PI) / 180;
      } else {
        break;
      }
    }
    return value;
  }

  function primary(): number {
    const next = peek();
    if (!next) return NaN;
    if (next.kind === "num") {
      consume();
      return next.value;
    }
    if (next.kind === "id") {
      consume();
      if (next.value in CONSTANTS) return CONSTANTS[next.value];
      if (next.value in FUNCTIONS) {
        const fn = FUNCTIONS[next.value];
        if (peek()?.kind === "lparen") {
          consume();
          const args: number[] = [];
          if (peek()?.kind !== "rparen") {
            args.push(expr());
            while (peek()?.kind === "comma") {
              consume();
              args.push(expr());
            }
          }
          if (peek()?.kind !== "rparen") return NaN;
          consume();
          return fn(...args);
        }
        // Allow shorthand like "sqrt 16" or "cos 60 deg"
        return fn(unary());
      }
      return NaN;
    }
    if (next.kind === "lparen") {
      consume();
      const value = expr();
      if (peek()?.kind !== "rparen") return NaN;
      consume();
      return value;
    }
    return NaN;
  }

  const value = expr();
  return pos === tokens.length ? value : NaN;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const cleaned = Math.abs(n) < 1e-12 ? 0 : n;
  if (Number.isInteger(cleaned) && Math.abs(cleaned) < 1e12) return String(cleaned);
  if (Math.abs(cleaned) >= 1e9 || (Math.abs(cleaned) > 0 && Math.abs(cleaned) < 1e-4)) {
    return cleaned.toExponential(4).replace(/\.?0+e/, "e");
  }
  return Number(cleaned.toPrecision(6)).toString();
}

export type MathResult =
  | { ok: true; expression: string; value: number; formatted: string }
  | { ok: false; reason: "infinity" | "nan" };

/**
 * Detects and evaluates a standalone or lightly wrapped arithmetic expression.
 * Returns null if the input is not a math query.
 */
export function evaluateMath(raw: string): MathResult | null {
  let text = raw
    .normalize("NFKC")
    .trim()
    .replace(/^(?:(?:hi|hello|hey)\s+)?pip[,:\s]+/i, "")
    .replace(/^(?:please\s+|can you\s+|could you\s+)?(?:calculate|compute|evaluate|solve|what(?:'s| is))\s+/i, "")
    .replace(/[?.]+$/, "")
    .replace(/(?<![0-9)])!+$/, "")
    .trim();

  if (!text || text.length > 80) return null;

  // Handle "X% of Y"
  const percentOf = text.match(/^([0-9.]+)\s*%\s*of\s*([0-9.]+)$/i);
  if (percentOf) {
    const value = (Number(percentOf[1]) / 100) * Number(percentOf[2]);
    return Number.isFinite(value)
      ? { ok: true, expression: `${percentOf[1]}% of ${percentOf[2]}`, value, formatted: formatNumber(value) }
      : { ok: false, reason: "nan" };
  }

  // Normalise unicode math symbols and simple English operators.
  const normalized = text
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/π/g, "pi")
    .replace(/√\s*\(/g, "sqrt(")
    .replace(/√\s*([0-9.]+)/g, "sqrt($1)")
    .replace(/\bplus\b/gi, "+")
    .replace(/\bminus\b/gi, "-")
    .replace(/\btimes\b/gi, "*")
    .replace(/\bdivided by\b/gi, "/")
    .replace(/\bto the power of\b/gi, "^");

  // Must contain at least one digit or math function/constant AND an operator or function call.
  const hasMathSignal =
    /[+\-*/^!%°]/.test(normalized) ||
    /\b(?:sqrt|abs|sin|cos|tan|asin|acos|atan|ln|log|log2|log10|exp|floor|ceil|round|sigmoid|min|max)\b/i.test(normalized);
  if (!hasMathSignal) return null;

  const tokens = tokenize(normalized);
  if (!tokens || tokens.length < 2) return null;

  // Every identifier must be a known constant, function, or angle unit.
  const allKnownIds = tokens.every(
    (t) => t.kind !== "id" || t.value in CONSTANTS || t.value in FUNCTIONS || t.value === "deg" || t.value === "degrees",
  );
  if (!allKnownIds) return null;

  // Reject bare single-word triggers or purely alphabetic non-math strings.
  const hasNumberOrConst = tokens.some(
    (t) => t.kind === "num" || (t.kind === "id" && t.value in CONSTANTS),
  );
  if (!hasNumberOrConst) return null;

  // Avoid catching bare "e" or "pi" without an operation (e.g. "pi" alone isn't a calculation).
  const hasOpOrFn = tokens.some(
    (t) => t.kind === "op" || (t.kind === "id" && t.value in FUNCTIONS),
  );
  if (!hasOpOrFn) return null;

  const value = parse(tokens);
  if (Number.isNaN(value)) return { ok: false, reason: "nan" };
  if (!Number.isFinite(value)) return { ok: false, reason: "infinity" };

  text = text.replace(/\s+/g, " ");
  return { ok: true, expression: text, value, formatted: formatNumber(value) };
}
