import { between, clamp, distance, type Point } from "./world";

function shape<K extends keyof SVGElementTagNameMap>(
  parent: SVGElement | HTMLElement, tag: K, attrs: Record<string, number | string>,
) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  parent.append(node);
  return node;
}

function move(node: SVGElement, transform: string) {
  node.setAttribute("transform", transform);
}

function slide(t: number, start: number, end: number) {
  const u = clamp((t - start) / (end - start), 0, 1);
  return u * u * (3 - 2 * u);
}

/** Secondary motion lives on transparent paper. Never move, clone or restyle a source mark. */
export function inkEffects(actor: HTMLElement) {
  const paper = shape(document.body, "svg", {
    class: "pip-effects", "aria-hidden": "true", focusable: "false",
  });
  const trail = shape(paper, "g", { class: "pip-trail", fill: "#105351" });
  const stage = shape(paper, "g", {});
  let last: Point | undefined;
  let drops = 0;

  function drip(p: Point, size: number) {
    if (last && distance(last, p) < size * .28) return;
    const r = size * [.072, .032, .045, .026, .052][drops++ % 5];
    const angle = last ? Math.atan2(p.y-last.y,p.x-last.x) * 180 / Math.PI : 0;
    last = p;
    const mark = shape(trail, "g", { transform: `translate(${p.x} ${p.y})` });
    const blob = shape(mark, "path", {
      d: "M-1 0C-1-1.25 .45-1.3 1.9 0C.36 1.1-1 1.25-1 0Z", transform: `rotate(${angle}) scale(${r})`,
    });
    if (drops % 3 === 0) shape(mark, "circle", { cx: -r*.9, cy: r*1.7, r: .39*r });
    // Separate the fall of the drop from the direction in which it was stretched.
    blob.setAttribute("opacity", ".9");
    const leak = mark.animate([
      { translate: "0 0", opacity: .96 },
      { translate: `0 ${r*1.1}px`, opacity: .68, offset: .35 },
      { translate: `0 ${r*3.8}px`, opacity: 0 },
    ], { duration: 720 + r * 96, easing: "ease-in", fill: "forwards" });
    leak.onfinish = () => mark.remove();
    if (trail.childElementCount > 42) trail.firstElementChild?.remove();
  }

  function splash(at: Point, size: number) {
    const spill = shape(stage, "g", {
      class: "pip-spill", transform: `translate(${at.x} ${at.y}) scale(${size / 120})`,
      fill: "#175958", stroke: "#103439", "stroke-linecap": "round",
    });
    const pool = shape(spill, "g", {});
    shape(pool, "path", {
      d: "M-67 0Q-86-6-54-9Q-46-10-51-16Q-57-24-33-18Q-18-15-8-23T20-18Q30-12 48-18Q65-20 52-11Q91-8 70-2Q59 0 46-2Q28 0 36 4Q38 9 16 5Q-2 0-23 4T-42 0Q-53-4-67 0Z",
      "stroke-width": 2.5,
    });
    shape(pool, "path", { d:"M-56-5l8-1m6-7q10 5 17 2M35-9q11-3 16-1", fill:"none", stroke:"#78b4a4", "stroke-width":3.5 });
    // Independent launch angle, airtime and landing depth. One stubborn pearl
    // hangs back, then races in to make the curl at the top of Pip's head.
    const scatter = (i: number) => {
      const f = Math.sin(i*77.47 + 3.28)*9419.37;
      return f - Math.floor(f);
    };
    const beads = Array.from({length: 22}, (_,i) => {
      const side = i%2 ? 1 : -1;
      const late = i===21;
      const r = late ? 7 : 2.1 + scatter(3*i)*4.5;
      const node = shape(spill, "ellipse", { rx:r, ry:r, fill:i%4 ? "#1a615d" : "#388378", "stroke-width":1.2 });
      const reach = late ? 106 : 23 + scatter(3*i+1)*114;
      const height = late ? 105 : 14 + scatter(3*i+2)*110;
      const depth = Math.min((innerHeight-at.y)*120/size-6, (scatter(76+i)-.65)*39);
      return { node, side, r, late, reach, height, depth, delay:scatter(104+i)*.054 };
    });
    const frames = shape(spill, "g", { class: "pip-loose-specs", stroke:"#2c211b", "stroke-width":6 });
    shape(frames, "path", { d:"M-41-4l5 4M-4-1q4-5 8 0M36 0l5-5", fill:"none" });
    const pupils = [-20,20].map(cx => {
      shape(frames,"circle",{ cx, cy:0, r:16, fill:"#fff6d9" });
      shape(frames,"circle",{ cx, cy:0, r:16, fill:"none", stroke:"#f6b748", "stroke-width":3.5 });
      const eye = shape(frames, "g", { stroke:"none" });
      shape(eye, "ellipse", { cx, cy:1, rx:7.8, ry:10, fill:"#252029" });
      shape(eye, "circle", { cx:cx-2.3, cy:-3.6, r:3.1, fill:"white" });
      return eye;
    });
    return (t: number) => {
      // Contact, ballistic spray, a suspicious blink, then surface tension wins.
      const hit = slide(t, 0, .105);
      const gather = slide(t, .52, .79);
      const lift = slide(t, .69, .88);
      const surge = Math.sin(slide(t,.76,1)*Math.PI);
      const height = 1 - .96*hit + .96*lift + .14*surge;
      actor.style.setProperty("--rise", String(height));
      actor.style.setProperty("--spread", String(1 + .54*(1-height)));
      actor.style.setProperty("--solid", String(1-slide(t,.045,.094)+slide(t,.70,.83)));
      const spread = (hit - slide(t,.73,.92)) * (1 + .26*Math.sin(Math.PI*slide(t,.06,.23)));
      move(pool, `scale(${spread} ${spread*(1+.7*gather)})`);
      for (const b of beads) {
        const u = clamp((t-.035-b.delay) / (.12 + Math.sqrt(b.height)*.021), 0, 1);
        const back = b.late ? slide(t,.64,.966) : slide(t,.42+b.delay*3,.705+b.delay*2);
        const soar = Math.sin(Math.PI*back);
        const x = b.side * (22 + b.reach*u) * (1-back);
        const y = (b.depth*u-b.r*.6 - 4*u*(1-u)*b.height)*(1-back)
          - (b.late ? 109*back + 48*soar : 20*back + 12*soar);
        const s = slide(t,.035+b.delay,.07+b.delay) * (1-back**4);
        const flat = 1 + .64*(1-slide(u,0,.42)) - .44*slide(u,.89,1)*(1-back);
        const angle = b.side * (22+b.reach*.16) * (1-slide(u,0,.48));
        move(b.node,`translate(${x} ${y}) rotate(${angle}) scale(${s/flat} ${s*flat})`);
      }
      const bounce = Math.sin(Math.PI*slide(t,.05,.285));
      const bob = Math.sin(Math.PI*slide(t,.28,.39));
      const y = -55 + 34*hit - 41*bounce - 8*bob - 32*lift;
      const tilt = 16*bounce - 13*hit + 18*slide(t,.43,.58) - 5*lift;
      move(frames, `translate(${-7*bounce} ${y}) rotate(${tilt})`);
      frames.setAttribute("opacity", String(slide(t,.025,.08) - slide(t,.71,.83)));
      const dx = -4 + 8*slide(t,.36,.435) - 4*slide(t,.56,.64);
      const blink = 1 - .96*Math.sin(Math.PI*slide(t,.466,.54));
      for (const eye of pupils) move(eye, `translate(${dx} 0) scale(1 ${blink})`);
    };
  }

  function ball(origin: Point, size: number, colour: string) {
    const ripple = shape(stage,"circle",{ cx:origin.x, cy:origin.y, fill:"none", stroke:colour, "stroke-width":2 });
    const orb = shape(stage,"g",{ class:"pip-ball" });
    shape(orb, "ellipse", { cx:0, cy:0, rx:10, ry:10, fill:colour, stroke:"#5f3929", "stroke-width":1.8 });
    shape(orb, "path", { d:"M-7-2q1-4 5-5", stroke:"#fff5cb", "stroke-width":2.5, "stroke-linecap":"round", fill:"none" });
    return (from: Point, to: Point, lift: number, t: number, scale: number) => {
      const p = between(from,to,t);
      p.y -= 4*t*(1-t)*lift;
      const radius = size / 78 * scale;
      ripple.setAttribute("r",String(6+16*scale));
      ripple.setAttribute("opacity",String(1-scale));
      const squash = 1 - (t > .88 ? (t-.88)*1.6 : 0);
      move(orb, `translate(${p.x} ${p.y}) rotate(${(p.x-origin.x)*1.8}) scale(${radius/squash} ${radius*squash})`);
      return p;
    };
  }

  // The two ends of the bracket are the rendered observation and prediction.
  function measure(dot: Point, fit: Point, size: number) {
    const group = shape(stage,"g",{class:"pip-measure",fill:"none",stroke:"#773319","stroke-width":2.4,"stroke-linecap":"round"});
    const circle = shape(group,"circle",{cx:dot.x,cy:dot.y,r:size*.17});
    const brace = shape(group,"path",{});
    const flag = shape(group,"text",{fill:"#773319",stroke:"#fff8df","paint-order":"stroke","font-size":size*.29,"font-style":"italic"});
    flag.textContent = "Δy";
    return (t: number) => {
      const y = dot.y + (fit.y-dot.y)*slide(t,.14,.54);
      const x = dot.x + size*.15;
      circle.setAttribute("r",String(size*(.15+.036*Math.sin(4*t*Math.PI))));
      brace.setAttribute("d",`M${x} ${dot.y}h6V${y}h-6`);
      move(flag,`translate(${x+10} ${(dot.y+y)*.5+5})`);
      flag.setAttribute("opacity",String(slide(t,.38,.56)));
      group.setAttribute("opacity",String(slide(t,0,.1)-slide(t,.86,1)));
    };
  }

  function clear() {
    last = undefined;
    trail.replaceChildren();
    stage.replaceChildren();
    for (const key of ["--spread","--solid","--rise","--squash","--lean","--kick"]) actor.style.removeProperty(key);
  }

  return { clear, drip, splash, ball, measure, destroy: () => paper.remove() };
}
