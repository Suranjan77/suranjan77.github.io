import type { Look, Mark } from "@/viz/kit/paint/Painted";

const hemp = [1, .79, .4] as const, ink = [.12, .065, .09] as const;
const chalk = [1, .98, .88] as const;
export const ferry = (lane: number) => 8 + 20 * lane;
const scale = (phone: boolean, master: boolean) => master ? (phone ? .61 : 1.06) : (phone ? .46 : .75);

// Keep a numeral on the blank front plank of each crate. If the hoist or
// an edit takes it behind another crate, hide the obscured numeral too.
export function cargo(m: readonly Mark[], phone: boolean, lane: number, pick: number) {
  const master = lane < 0, k = scale(phone, master);
  const loads = Array.from({ length: 8 }, (_, i) => {
    const at = master ? i : ferry(lane) + 3 + 2 * i;
    const { x, y, v: id } = m[at];
    const { x: turn, y: lift, v: side } = master ? { x: 0, y: 0, v: 0 } : m[at + 1];
    const offset = (12.5 + 2.55 * i) * k;
    const z = master ? +(id === pick) : Math.abs(lift) * 2 + +!!side;
    return { x, y, id, turn, lift, side, k, z, cx: x + offset * Math.sin(turn), cy: y - offset * Math.cos(turn) };
  }).sort((a, b) => a.z - b.z || b.lift - a.lift);
  return loads.map((c, i) => ({ ...c, hidden: loads.slice(i + 1).some(b =>
    Math.abs(c.cx - b.x) < (30 + 1.25 * b.id) * k && c.cy < b.y + 6 * k && c.cy > b.y - (35 + b.id * 5.5) * k) }));
}

function board({ put, line, tile, phone, marks }: Look, j: number) {
  const { x, y } = marks[j], { x: prior, v: used } = marks[j + 1];
  const k = phone ? .39 : .91, wide = phone ? 4.65 : 1.09;
  put("slate", x + 3, y + 3, { k, wide, fx: 1, fade: .62 });
  put("slate", x, y, { k, wide });
  // Two rows of fourteen, split into sevens. Only completed checks
  // leave a stroke. Small guide dots keep the unused places visible.
  for (let i = 0; i < 28; i++) {
    const col = i % 14, u = x + (phone ? -42 : -68) + col * (phone ? 7.7 : 6.35) + (col >= 7 ? 6 : 0);
    const v = y + (phone ? -26 : -44) + Math.floor(i / 14) * (phone ? 10 : 15);
    const h = phone ? 3.7 : 6;
    if (i < used) line([u - 1, v + h], [u + 1 + i % 3 * .4, v - h], 2, i < prior ? chalk : hemp);
    else tile(u, v, 2.6, 2.6, [.51, .66, .65], .72);
  }
}

// The shader's colour key also catches blue sky and paint. Submit only
// the open sea to fx 31, above the still plate and below all three boats.
const field = 12, air = field + 160 * 70;
const berth = (lane: number) => air + 12 + 48 * lane;
const unit = (phone: boolean) => phone ? 1 : .9;
const origin = (phone: boolean) => phone ? [-540, -155] : [-148, -88.5];
type Point = readonly [number, number];

// Lay rigid, overlapping strips between the link ends. Each cross-section
// stays normal to its own link, including when a pennant folds back down.
function cloth(look: Look, name: string, at: Point, k: number, from: number, base = 0, reverse = false) {
  const { art, cels, ink: data } = look;
  const { rect: [u, v, width, height], foot: [px, py] } = cels[name];
  const page = "scenes/sorting/cels", [sw, sh] = art.size(page)!;
  const length = reverse ? px : width, step = length * k / 16;
  let [x, y] = at;
  for (let i = 0; i < 8; i++) {
    const a = base + data[from + i * 2], c = Math.cos(a), s = Math.sin(a);
    const z = (height / 2 - py) * k / 2;
    const start = (reverse ? 7 - i : i) * length / 8;
    const edge = Math.min(2, start);
    art.add([page, (u + start - edge) / sw, v / sh, (length / 8 + edge + 1) / sw, height / sh],
      x + c * step / 2 - s * z, y + s * step / 2 + c * z, (reverse ? -1 : 1) * (step + 1.35 * k), height * k / 2, a, 1, 0);
    x += step * c;
    y += step * s;
  }
}

function harbour(look: Look) {
  const { art, area: [left, top, w, h], phone, ink: data, put, line, glow } = look;
  const k = unit(phone), [x, y] = origin(phone);
  const mid = phone ? 180 : 500, centre = phone ? 250 : 276;
  const w0 = 1440 * k, h0 = 810 * k;
  const page = ["scenes/sorting/plate", 0, 0, 1, 1] as const;
  const water = data.subarray(field, air);
  art.water([x, y + 150 * k, w0, 371 * k], water);
  for (let i = Math.floor((left - mid) / w0 + .5); mid + (i - .5) * w0 < left + w; i++) {
    for (let j = Math.floor((top - centre) / h0 + .5); centre + (j - .5) * h0 < top + h; j++) {
      art.add(page, mid + w0 * i, centre + h0 * j, i % 2 ? -w0 : w0, j % 2 ? -h0 : h0);
    }
  }
  function sea(u: number, v: number, right: number, bottom: number) {
    art.add([page[0], u / 1440, v / 810, (right-u) / 1440, (bottom-v) / 810],
      x + (u + right) * k / 2, y + (v + bottom) * k / 2, (right-u)*k, (bottom-v)*k, 0, 1, 31);
  }
  sea(232, 157, 1440, 238);
  sea(190, 238, 1440, 504);
  sea(196, 504, 1288, 518);
  const t = data[air];
  if (!phone) {
    // A high cloud bank moves more slowly than the gulls crossing below it.
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 277 + 68 + t * 8) % 1385) + 55;
      const fade = Math.max(0, Math.min(1, (cx - 191) / 210, (1280 - cx) / 175));
      put("cloud" + (i % 3), x + cx * k, y + k * (81 + 4 * (i % 2)), { k: k*.68, wide:1.38, fade, fx: 0 });
    }
    for (let i = 0; i < 7; i++) {
      const u = (i * 191 + 220 + (23 + i * 3) * t) % 1320;
      const rise = 8 * Math.exp(-(((u - 795) / 120) ** 2));
      const v = 96 + (i * 23 % 36) - rise;
      put(i % 2 ? "tern" : "gull", x + k * u, y + k * v, {
        k: k * (.31 + (i % 3) * .19), turn: rise * (u - 795) / 7200,
        fade: Math.max(0, Math.min(1, (u - 202) / 155, (1300 - u) / 105)), fx: 0,
      });
    }
    cloth(look, "port", [x + 161*k, y + 88*k], k, air + 160);
    cloth(look, "port", [x + 198*k, y + 144*k], k * .42, air + 160);
    put("lamp", x + k * 1268.5, y + k * 546.5, { k, turn: -data[air + 1] });
    glow(x + k * (1269 + 42 * Math.sin(data[air + 1])), y + k*585, 82, 96, [1,.59,.1], .39);
  }
  // Trace the sub-cell peak of each short wave. Interpolating its
  // position avoids a moving crest jumping between 9-unit samples.
  for (let j = 3; j < 69; j += 2) {
    for (let i = 26; i < 159; i++) {
      const p = j * 160 + i, z = water[p], l = z - water[p-1], r = z - water[p+1];
      if (l < 0 || r <= 0 || l + r < .048) continue;
      const u = x + (i + .5 + .5 * (l-r) / (l+r)) * 9*k;
      const v = y + (150 + 5.3*j - z * 2)*k;
      const strength = Math.min(1, (l+r-.048)*6.8) * Math.max(0, Math.min(1, z + 1.04));
      if (u < left - 36 || u > left + w + 36 || strength < .02) continue;
      put("crest", u, v, { k: k * (.205 + j * .001), wide: 2.4, fade: strength, fx: 0 });
      line([u-6,v], [u+5,v-.6], .95, chalk, strength*.73, 9);
      for(let b=0;b<4;b++){
        const drift = (t*2.2 + b*.247 + j*.15)%1;
        const px = u + (drift-.47)*18, py = v-3.5*drift*(1-drift)*4;
        line([px, py], [px+2,py+.4], 1.05, chalk, strength * (1-drift));
      }
    }
  }
  // Reflected sky in separate wet seams picks up changes of light
  // from the corresponding strip of water at the edge of the quay.
  for (let i = 0; i < 135; i++) {
    const u = 229 + (i * 79) % 982, v = 526 + (i * 31) % 164;
    const z = water[(67 - i % 7) * 160 + Math.floor(u / 9)];
    const bright = Math.max(0, Math.min(.67, z * .42 + .17));
    if (!bright) continue;
    const cx = x + k * u, cy = y + k * v;
    line([cx, cy], [cx + 4 + 13 * bright, cy], 1.25, chalk, bright);
    glow(cx, cy, 45, 6, [1,.82,.48], bright * .55);
  }
}

// One rigid frame for each hull. All algorithm marks stay in deck
// coordinates, including the paired numerals and the tackle endpoints.
function aboard(look: Look, lane: number, deck: number, labels: SVGGElement | null) {
  const { phone, ink: data } = look, a = berth(lane), k = unit(phone);
  const angle = lane < 0 ? 0 : data[a+2], cx = phone ? 180 : 500;
  const dx = lane < 0 ? 0 : k*data[a+4], dy = lane < 0 ? 0 : k*data[a];
  const c = Math.cos(angle), s = Math.sin(angle);
  const at = (x: number, y: number): Point => [cx + dx + c*(x-cx) - s*(y-deck), deck + dy + s*(x-cx) + c*(y-deck)];
  const group = lane < 0 ? null : labels?.querySelector<SVGGElement>(`[data-deck="${lane}"]`);
  if (group) group.setAttribute("transform", `translate(${dx} ${dy}) rotate(${angle*180/Math.PI} ${cx} ${deck})`);
  const local: Look = { ...look,
    put: (name,x,y,opt) => look.put(name,...at(x,y),{...opt, turn: (opt?.turn ?? 0) + angle}),
    line: (p,q,...args) => look.line(at(...p),at(...q),...args),
    glow: (x,y,...args) => look.glow(...at(x,y),...args),
    tile: (x,y,...args) => look.tile(...at(x,y),...args),
  };
  return { local, at, angle };
}

// Painted publishes SVG marks through React. During fast traverses that
// commit can be a frame behind WebGL. Apply the current transform to the
// same text and hit area in the drawing callback, before the browser paints.
export function draw(look: Look, labels: SVGGElement | null = null) {
  const { art, point, marks: m, phone, input } = look;
  harbour(look);
  const pick = input[4];
  const numbers = labels?.querySelectorAll<SVGTextElement>("text[data-crate]");
  for (const lane of [0, 1, 2, -1]) {
    const master = lane < 0, j = ferry(lane);
    const deck = master ? 436 : m[j + 1].y;
    const { local, at, angle } = aboard(look, lane, deck, labels);
    const { put, line, glow } = local;
    function rope(x: number, y: number, u: number, v: number, width: number) {
      line([x, y], [u, v], width + 1.8, ink);
      line([x, y], [u, v], width, hemp);
      line([x, y], [u, v], width, chalk, .8, Math.hypot(u - x, v - y) * 1.4);
    }
    function shadow(x: number, y: number, width: number, depth: number, opacity: number) {
      art.add(["scenes/sorting/cels", 0, 0, 1, 1], ...at(x + width * .11, y), width * 1.46, depth, angle, opacity, 22);
    }
    const mast = phone ? 284 : 826, rail = deck - (phone ? 59 : 78);
    const crates = cargo(m, phone, lane, pick);
    if (!master) {

      const a = berth(lane), data = look.ink, [ox, oy] = origin(phone), size = unit(phone);
      const bow = ox + [1230,1282,1325][lane] * size;
      shadow(phone ? 180 : 500, deck + 32 * size, 760 * size, 36 * size, .84);
      put("boat"+lane, phone ? 180 : 500, deck, { k: size, fx: 0 });
      // A low far rail, with daylight between the top rail and toe rail.
      const far = deck - 26 * size;
      const stern = ox + 209 * size;
      for (let i = 0; i <= 17; i++) {
        const x = stern + (bow - 45 * size - stern) * i / 17;
        line([x,far+1],[x,far-10],3.7,ink);
        line([x-1,far],[x-1,far-10],1.5,hemp);
      }
      line([stern,far-10],[bow-45*size,far-10],4,ink);
      line([stern,far-11],[bow-45*size,far-11],1.6,hemp);
      if (!phone) {
        const pennant = at(ox + size * [1212,1261,1299][lane], oy + size * [176,279,385][lane]);
        cloth(look,"flag"+lane,pennant,size,a+8,angle);
        const x0=ox+[154,140,143][lane]*size, y0=oy+[250,329,445][lane]*size;
        const [x1,y1]=at(ox+[209,195,204][lane]*size,oy+[241,346,458][lane]*size);
        let prev: Point = [x0,y0];
        for (let i=1;i<=12;i++) {
          const p=i/12;
          const next: Point = [x0+p*(x1-x0),y0+p*(y1-y0)+(i===12 ? 0 : data[air+184+22*lane+2*(i-1)])*size];
          look.line(prev,next,5,ink);
          look.line(prev,next,3.6,hemp);
          look.line(prev,next,2,chalk,.88,11);
          prev=next;
        }
        // The bow throws spray when it ploughs into a rising wave.
        const impact = Math.min(1,Math.max(0, .28 + .09*data[a+1] + .17*data[field+(22+20*lane)*160+143]));
        put("crest",bow-10,deck+23,{k:.66,wide:1.55,fade:.66,fx:0});
        for(let i=0;i<23;i++){
          const age=(data[air]*1.55+i*.38197)%1;
          const x=bow-29+(i%8)*5+(19+i%4*7)*age;
          const y=deck+27-(44+impact*52+i%5*6)*age+110*age*age;
          if(y<deck+30) line([x,y],[x+1.1,y+.025*(220*age-70)],1.45,chalk,(1-age)*(.4+impact));
        }
      }
      const { x: start, y: pitch, v: sorted } = m[j + 2];
      const k = phone ? .57 : .8;
      shadow(mast, deck, 54 * k, 12 * k, .95);
      put("tower", mast, deck, { k, wide: .8 });
      const worker = phone ? 326 : 892;
      // The operator's ratchet winds the same line that moves the trolley.
      const { x: tx, v: load, y: reach } = m[j + 19];
      const shaft = worker - 27 * k;
      shadow(worker, deck + 4, 86 * k, 16 * k, .95);
      rope(mast, deck - 29 * k, shaft, deck - 10 * k, 1.45);
      rope(mast, deck - 21 * k, shaft, deck - 3 * k, 1.45);
      put("wheel", mast + 5 * k, deck - 29 * k, { k: .41 * k, turn: (tx - mast) / 8 });
      const active = data[a+40] === 1, cheer = data[a+40] === 2;
      const reachBack = data[a+41], foot = deck+5;
      const hipX = worker + (92 - [91,93,82][lane]) * k / 2;
      const hipY = foot - (208 - [94,107,96][lane]) * k / 2;
      const how = {k,wide:-1,turn:reachBack};
      const [handX,handY] = active ? point("pull"+lane,"loop",hipX,hipY,how) : [shaft+8*k,deck-39*k];
      line([shaft,deck-8*k],[handX,handY],6*k,ink);
      line([shaft-1,deck-8*k],[handX-1,handY],3*k,hemp);
      line([shaft-1,deck-8*k],[handX-1,handY],1.8*k,[.45,.18,.07]);
      put("wheel",shaft,deck-6*k,{k:.26*k,turn:reachBack});
      if (active) {
        put("boots"+lane,hipX,hipY,{k,wide:-1});
        put("pull"+lane,hipX,hipY,how);
      } else {
        put((cheer?"cheer":"rest")+lane,worker+6*k,foot,{k,wide:-1});
      }
      if (lane!==1) {
        const knot: Point = active ? point("pull"+lane,"mast",hipX,hipY,how)
          : [worker + (lane ? 7 : 11)*k, foot - (lane ? 75 : 85)*k];
        cloth(look,"silk"+lane,at(...knot),k,a+24,angle+(active?reachBack:0),true);
      }
      const anchor = phone ? look.area[0] : 211;
      if (!phone) put("tower", anchor, deck, { k, wide: -.61 });
      line([anchor, rail], [mast, rail], 2.3, ink);
      line([anchor, rail], [mast, rail], 1, hemp);
      const crate = crates.find(c => c.id === load);
      const [ex, ey] = crate ? point("crate" + load, "loop", crate.x, crate.y, crate) : [tx, rail + 14 * k];
      const hx = tx + (ex - tx) * reach, hy = rail + 15 * k + (ey - rail - 15 * k) * reach;
      const top = Math.min(rail, hy - 12 * k);
      if (top < rail) rope(tx, top, tx, rail, 2);
      rope(tx, top, hx, hy, 1.4);
      put("wheel", tx, top, { k: .34 * k, turn: tx / 7 });
      put("hook", hx, hy + 2 * k, { k: .19 * k, turn: crate?.turn });
      if (sorted) {
        const left = start + ((lane === 2 ? 8 - sorted : 0) - .45) * pitch;
        const y = deck + (phone ? 5 : 7), right = left + (sorted - .1) * pitch;
        rope(left, y, right, y, phone ? 2.5 : 4);
        for (const x of [left, right]) put("wheel", x, y, { k: phone ? .15 : .26 });
      }
    }
    for (const c of crates) {
      const { x, k, lift, id } = c;
      const w = (48 + 2.5 * (id - 1)) * k;
      const raised = Math.max(0, lift);
      const y = deck + Math.max(0, -lift) * (phone ? 6 : 11);
      shadow(x + 13 * raised, y, w*1.17, 23 * k, .96 - .65 * raised);
      // Short, broken reflection at the foot on the wet timber.
      put("crate" + id, x, y, { wide: -3, k: k / 3, turn: Math.PI, fade: (master ? .28 : .2) * (1 - raised), fx: 0, up: master ? 1 : .5 });
    }
    for (const c of crates) {
      const { x, y, turn, id, k, side } = c;
      const how = { k, turn }, name = "crate" + id;
      if (side || (master && id === pick)) glow(x, c.cy, k * 134, k * 132, [1, .64, .22], .78, .1);
      put(name, x, y, how);
      const number = numbers?.[(master ? 24 : lane * 8) + id - 1];
      if (number && number.parentElement) {
        const el = master ? number.parentElement : number;
        const transform = `translate(${c.cx}px, ${c.cy}px)`;
        if (el.style.transform !== transform) el.style.transform = transform;
        const visibility = c.hidden ? "hidden" : "visible";
        if (number.style.visibility !== visibility) number.style.visibility = visibility;
      }
      if (side || (master && id === pick)) {
        const w = 17 * k, base = y + 1.5;
        line([x - w, base], [x + w, base], 3.5, ink);
        line([x - w, base], [x + w, base], 1.9, chalk);
      }
    }
    if (!master) board(local, j);
  }
}