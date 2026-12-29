// Run node scripts/render-computing-emblems.mjs to refresh the four transparent
// book illustrations. Draw in 320-unit squares with a slightly offset wash.
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ink = "#140d09";
const jade = "#448679", gold = "#c18a26", clay = "#bd5f40", blue = "#5d79ab";
const polar = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const sequence = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
const group = (transform, children) => `<g transform="${transform}">${children}</g>`;
const line = (d, width = 2, opacity = 1, colour = ink) =>
  `<path d="${d}" stroke="${colour}" stroke-width="${width}" opacity="${opacity}"/>`;
const wash = (d, colour) => group("translate(5 4)",
  `<path d="${d}" fill="${colour}" fill-rule="evenodd" stroke="${colour}" stroke-width="6" opacity=".5"/>`);

// Two etching passes, just out of register, and a fine tapered cut.
const outline = d => line(d, 2.6) + group("translate(-2 -1.4)", line(d, 1.1, .85));
const cut = (x, y, u, v, weight = 2.6) =>
  `<path d="M${x} ${y} L${u - weight * .7} ${v + weight} l${weight * 1.4} ${-weight * 2} Z" fill="${ink}"/>`;

function engravedBox(width, height, colour) {
  const d = `M0 0H${width}V${height}H0Z`;
  return wash(d, colour) + outline(d)
    + line(`M4 ${height - 3}H${width - 2}V4`, 3.2)
    + sequence(17, i => {
      const offset = i * 9 + 6;
      if (offset >= width + height - 6) return "";
      const x = Math.min(offset, width - 5), y = Math.max(5, offset - x);
      const u = Math.max(5, offset - height + 5), v = Math.min(offset - u, height - 5);
      return line(`M${u} ${v}L${x} ${y}`, .6 + i * .13)
        + (i < 5 ? "" : cut(x, y, x - (x - u) * .27, v, 1.8));
    });
}

function list() {
  return group("translate(160 160) scale(.925) rotate(-33) translate(-148 -41)",
    sequence(3, i => group(`translate(${i * 111} 0)`, engravedBox(74, 82, jade)))
    + sequence(2, i => group(`translate(${i * 111} 0)`,
      line("M77 41H107L90 28M107 41L90 54", 5) + line("M79 39L107 41L90 53", 1.4))));
}

function bead(x, y, r, colour) {
  const ring = `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  return group(`translate(${x} ${y}) scale(1 .96)`, wash(ring, colour) + outline(ring)
    + sequence(5, i => {
      const n = r - 3 - i * r / 7;
      return line(`M${-n} ${n * .23}q${n * .56} ${n * 1.5} ${n * 1.7} ${n * .37}L${n} 0l${-n * .43} ${-n * .75}`, 3.8 - .62 * i);
    }));
}

function routes() {
  const nodes = [[49, 202], [98, 71], [175, 159], [249, 54], [137, 262], [267, 227]];
  const edges = [[0, 1], [1, 3], [1, 2], [0, 4], [4, 2], [4, 5], [5, 3], [2, 5], [0, 2], [2, 3]];
  return edges.map(([a, b], i) => {
    const [x, y] = nodes[a], [u, v] = nodes[b];
    const angle = Math.atan2(v - y, u - x);
    const d = `M${polar(x, y, 24, angle)}L${polar(u, v, -24, angle)}`;
    return i < 8 ? line(d, 2) + group("translate(1 -2)", line(d, .85))
      : line(d, 15, .75, gold) + line(d, 5.5);
  }).join("") + nodes.map(([x, y], i) => bead(x, y, 24, [0, 2, 3].includes(i) ? gold : "#b19e80")).join("");
}

function gear(x, y, teeth, phase) {
  const pitch = teeth * 7.6;
  const hub = pitch * .39;
  const angle = 2 * Math.PI / teeth;
  const rim = sequence(teeth, i => [
    [-.5, -13], [-.31, -13], [-.17, 10], [.17, 10], [.31, -13],
  ].map(([step, depth]) => polar(0, 0, pitch + depth, (i + step) * angle + phase).join(" ")).join(" ") + " ");
  const d = `M${rim}ZM${-hub} 0a${hub} ${hub} 0 1 0 ${hub * 2} 0a${hub} ${hub} 0 1 0 ${-hub * 2} 0Z`;
  return group(`translate(${x} ${y})`, wash(d, clay) + outline(d)
    + sequence(teeth, i => group(`rotate(${(phase + angle * i) * 180 / Math.PI})`,
      line(`M${pitch - 10} -11L${pitch + 7} -6V6L${pitch - 9} 10`, 1.5)))
    + sequence(teeth * 3, i => {
      const a = i * angle / 3, shadow = (1 + Math.cos(a - 1)) / 2;
      const start = polar(0, 0, hub + 3 + (pitch * .35 - 8) * (1 - shadow), a);
      const end = polar(0, 0, pitch - 15, a - .24);
      return line(`M${start}L${end}`, .65 + 1.65 * shadow)
        + (shadow < .6 ? "" : line(`M${polar(0, 0, hub + 5, a)}L${polar(0, 0, pitch - 14, a + .15)}`, 1.6));
    })
    + line(`M${-hub - 4} 0a${hub + 4} ${hub + 4} 0 1 0 ${hub * 2 + 8} 0`, 2.6));
}

function gears() {
  const phase = Math.atan2(-106, 110);
  return group("translate(9 8) scale(.94)", gear(116, 194, 12, phase) + gear(226, 88, 8, phase + Math.PI / 8));
}

function parallel() {
  return group("translate(9 0) scale(.94 1)", sequence(3, i => {
    const y = 71 + 89 * i;
    const start = 160 + (i - 1) * 14;
    const lane = `M55 ${start}L91 ${y}H116M204 ${y}H229L265 ${start}`;
    return line(lane, 3.1) + group("translate(0 2)", line(lane, 1.2))
      + group(`translate(116 ${y - 26})`, engravedBox(88, 52, blue));
  }) + bead(39, 160, 22, blue) + bead(281, 160, 22, blue));
}

const illustrations = {
  "data-structures": list,
  "search-algorithms": routes,
  "software-systems": gears,
  "parallel-computing": parallel,
};

for (const [name, draw] of Object.entries(illustrations)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" fill="none"
    stroke-linejoin="round" stroke-linecap="round">${draw()}</svg>`;
  await sharp(Buffer.from(svg), { density: 288 }).resize(320)
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(fileURLToPath(new URL(`../public/book/${name}.webp`, import.meta.url)));
}
