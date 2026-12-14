import type { PointerEvent } from "react";
import { DEG, polar, queryAtAngle, rankByDot, rankBySimilarity, words } from "./model";
import { projection, type Experiment } from "./experiment";

const cx = 360, cy = 322, scale = 103;
const ink = "#382e27", coral = "#b54126", blue = "#265f62";
const point = (degrees: number, radius: number, y = cy) => [
  cx + Math.cos(degrees * DEG) * radius, y - Math.sin(degrees * DEG) * radius,
];
export const fmt = (v: number) => Number.isFinite(v) ? v.toFixed(v !== 0 && Math.abs(v) < .005 ? 4 : 2).replace("-", "−") : "undefined";

export function fromPosition(x: number, y: number, search: boolean) {
  const dx = x - cx, dy = Math.max(0, (search ? 219 : cy) - y);
  const angle = Math.round(Math.atan2(dy, dx) / DEG);
  const length = Math.min(2.5, Math.round(Math.hypot(dx, dy) / scale * 20) / 20);
  return search ? { angle } : { angle, length };
}

function Grip({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} className="vector-grip">
    <circle r="14" stroke={ink} strokeWidth="2" fill="#fff3da" />
    <circle r="8" fill="#dc6a4c" stroke={coral} strokeWidth="1.5" />
    <circle r="2.5" fill="#fff3da" />
    <circle r="24" fill="transparent" stroke="transparent" strokeWidth="44" vectorEffect="non-scaling-stroke" />
  </g>;
}

function Scale() {
  return <>
    <path d="M74 322 A286 286 0 0 1 646 322" fill="none" stroke={ink} strokeWidth="1.45" />
    <path d="M80 322 A280 280 0 0 1 640 322" fill="none" stroke={ink} strokeWidth=".8" />
    {[103, 206, 257.5].map(r => <path key={r} d={`M${cx-r} 322 a${r} ${r} 0 0 1 ${r*2} 0`} stroke="#a8998a" strokeDasharray="4 5" fill="none" />)}
    {Array.from({length: 91}, (_, i) => {
      const a = i * 2, major = a % 30 === 0;
      const [x1,y1] = point(a, 280), [x2,y2] = point(a, major ? 261 : a % 10 ? 275 : 269);
      const [x,y] = point(a, a === 180 ? 323 : 307);
      return <g key={a}>
        {major && <line x1={cx} y1={cy} x2={x1} y2={y1} stroke="#a8998a" opacity=".64" />}
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={major ? 2 : 1} />
        {major && <text x={x} y={y+(a===180?-12:6)} textAnchor="middle" className={a % 90 ? "vector-minor" : ""}>{a}°</text>}
      </g>;
    })}
  </>;
}

function Shadow({ state, pinned }: {state: Experiment; pinned: Experiment | null}) {
  const {shadow} = projection(state);
  const x = cx + shadow * scale, y = cy - polar(state.angle,state.length)[1] * scale;
  const b = cx + state.base * scale;
  const [arcX,arcY] = point(state.angle, 54);
  return <>
    <defs>
      <pattern id="shadow-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V7" stroke={blue} strokeWidth="1.8" opacity=".52" />
      </pattern>
    </defs>
    <Scale />
    {pinned && <g stroke="#6f5442" strokeWidth="2.8" strokeDasharray="6 5" fill="none">
      <path d={`M360 322 L${point(pinned.angle,pinned.length*scale).join(" ")} V353 H360`} />
      <path d={`M360 315 h${pinned.base*scale}`} />
    </g>}
    <path d={`M360 322 L${x} ${y} V322Z`} fill="#acc9bd" opacity=".5" />
    <path d={`M360 322 L${x} ${y} V322Z`} fill="url(#shadow-hatch)" />
    {state.length > .65 && state.angle > 0 && <path d={`M360 322 h54 A54 54 0 0 0 ${arcX} ${arcY} Z`} fill="#efbe47" fillOpacity=".56" stroke="#976522" />}
    <line x1="78" x2="642" y1={cy} y2={cy} stroke={ink} strokeWidth="1.5" />
    <path d={`M360 322 H${b}`} stroke={ink} strokeWidth="4.5" />
    <path d={`M${b} 322 l-17 -8 v16Z`} fill={ink} />
    <text x={Math.abs(b-x)<18 ? b-23:b} y={cy+26} fontStyle="italic" fontSize="25" textAnchor="middle">b</text>
    <path d={`M${x} ${y} V363`} stroke={coral} strokeWidth="2.4" strokeDasharray="6 5" />
    {Math.abs(x-cx)>16 && y<cy-16 && <path d={`M${x} 309 h${shadow>0?-13:13} v13`} fill="none" stroke={coral} strokeWidth="1.5" />}
    <path d="M360 322 V372 M102.5 363 H617.5" stroke={ink} fill="none" />
    {Array.from({length:51},(_,i) => <line key={i} x1={102.5+i*10.3} x2={102.5+i*10.3} y1="358" y2={i%5 ? 367:373} stroke={ink} />)}
    {[-2,-1,0,1,2].map(v=><text key={v} x={cx+scale*v} y="398" textAnchor="middle">{v}</text>)}
    <path d={`M360 363 H${x}`} stroke={coral} strokeWidth="9" />
    <circle cx={x} cy="363" r="6" fill={coral} />
    <circle cx={cx} cy={cy} r="5" fill={ink} />
    <path d={`M360 322 L${x} ${y}`} stroke={blue} strokeWidth="5" />
    {state.length > .4 && <path transform={`translate(${x} ${y}) rotate(${-state.angle})`} d="M-11 0 L-31 -9 L-28 0 L-31 9Z" fill={blue}/>}
    {state.length > 0 && <text x={x+(x<cx?25:-25)} y={y-15} fill={blue} textAnchor="middle" fontStyle="italic" fontSize="27">a</text>}
    <Grip x={x} y={y} />
  </>;
}

const labelAngles = [10, 29, -9, -28, 108, 129, 88, -110, -131, -89];
function Search({angle}: {angle:number}) {
  const q = queryAtAngle(angle);
  const first = rankByDot(q)[0], nearest = rankBySimilarity(q)[0];
  const [tx,ty] = point(angle, 150, 219);
  return <>
    <circle cx={cx} cy="219" r="175" stroke={ink} strokeWidth="1.4" fill="none" />
    <circle cx={cx} cy="219" r="100" stroke="#a8998a" strokeDasharray="5 4" fill="none" />
    <path d="M210 219 A150 150 0 0 1 510 219" fill="none" stroke={coral} strokeDasharray="4 6" />
    {words.map(({word, vector},i) => {
      const x = cx + vector[0]*100, y = 219-vector[1]*100;
      const [lx,ly] = point(labelAngles[i], 196, 219);
      const color = first.word===word ? blue : nearest.word===word ? coral : ink;
      return <g key={word} fill={color}>
        <path d={`M360 219 L${x} ${y}`} stroke={color} strokeWidth={color===ink ? 1.5 : 4} />
        <path d={`M${x} ${y} L${lx} ${ly}`} stroke={color} strokeDasharray="3 4" />
        <circle cx={x} cy={y} r="4" />
        <text x={lx + (lx>cx ? 6 : -6)} y={ly+6} fontWeight={color===ink ? 400:700} textAnchor={lx>cx ? "start":"end"}>{word}</text>
      </g>;
    })}
    <path d={`M360 219 L${tx} ${ty}`} stroke={coral} strokeWidth="4" />
    <Grip x={tx} y={ty} />
  </>;
}

export function Diagram({state, change, pinned}: {state:Experiment;pinned:Experiment|null; change:(patch:Partial<Experiment>)=>void}) {
  const search = state.mode==="search";
  function move(e:PointerEvent<SVGSVGElement>) {
    const svg=e.currentTarget, matrix=svg.getScreenCTM();
    if (!matrix) return;
    const p = svg.createSVGPoint();
    p.x=e.clientX; p.y=e.clientY;
    const {x,y}=p.matrixTransform(matrix.inverse());
    change(fromPosition(x,y,search));
  }
  return <svg className="vector-diagram" viewBox={search?"0 0 720 440":"0 -10 720 425"} role="img"
    aria-label={search ? "Word vectors, with a movable query on the upper arc" : "Vector a projected onto a signed ruler parallel to b"}
    onPointerDown={e=>{
      if (!e.isPrimary || e.button!==0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!(e.target as Element).closest(".vector-grip")) move(e);
    }}
    onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)) move(e);}}>
    {search ? <Search angle={state.angle} /> : <Shadow state={state} pinned={pinned} />}
  </svg>;
}
