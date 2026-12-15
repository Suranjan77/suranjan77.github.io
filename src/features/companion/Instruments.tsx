import type { Act } from "./fieldNotes";
import "./instruments.css";

const ink = "#302820", gold = "#f5b846", coral = "#e46746", teal = "#318877", paper = "#fff6de";

function Kit({ act }: { act: Act }) {
  switch (act) {
    case "toss":
      return <g className="pip-coin">
        <circle cx="94" cy="41" r="14" fill={gold} /><circle cx="94" cy="41" r="10" stroke="#ac601d" strokeWidth="2" />
        <path d="M91 44l6-6m-6 0h.1m6 6h.1" stroke={ink} strokeWidth="3.7" />
        <path d="M82 34l4-4" stroke={paper} />
      </g>;
    case "weigh":
      return <>
        <path d="M60 42V14" /><g className="pip-beam">
          <path d="M20 14h80" strokeWidth="5" /><circle cx="60" cy="14" r="6" fill={gold} />
          {[20, 100].map((x, i) => <g key={x} className="pip-pan">
            <path d={`M${x-14} 32l14-18 14 18`} strokeWidth="2.5" />
            <circle cx={x} cy="25" r="7" fill={i ? coral : teal} strokeWidth="2"/>
            <path d={`M${x-15} 31h30q-15 21-30 0Z`} fill={gold}/>
          </g>)}
        </g>
      </>;
    case "compass":
      return <g>
        <path d="M18 40a42 42 0 0 1 84 0" stroke={teal} strokeDasharray="2 7" strokeWidth="5"/>
        <path d="M13 40h94" strokeWidth="3.5"/>
        <g className="pip-needle">
          <path d="M60 40h41" stroke={ink} strokeWidth="7"/>
          <path d="M60 40h41" stroke={coral} strokeWidth="3.5"/>
          <path d="M90 31l19 9-19 9Z" fill={coral} />
        </g>
        <circle cx="60" cy="40" r="6" fill={gold} />
      </g>;
    case "stack":
      return <g>{[teal, gold, coral].map((fill,i) =>
        <path key={fill} className={`pip-layer pip-layer-${i}`} d={`M23 ${33-11*i}l37-11 37 11-37 12Z`} fill={fill} />
      )}</g>;
    case "pendulum":
      return <g>
        <path d="M18 31q42 28 84 0" stroke={teal} strokeWidth="3" strokeDasharray="2 7"/>
        <g className="pip-bob">
          <path d="M60 4v31" strokeWidth="4" />
          <circle cx="60" cy="35" r="11" fill={coral} /><path d="M54 33q1-4 5-4" stroke={paper} />
        </g>
        <circle cx="60" cy="5" r="5" fill={gold}/>
      </g>;
    case "scan":
      return <g className="pip-loupe">
        <path d="M107 67L90 50" strokeWidth="11"/><path d="M107 67L90 50" stroke={gold} strokeWidth="5" />
        <circle cx="79" cy="39" r="22" fill={paper} strokeWidth="6" />
        <circle cx="79" cy="39" r="22" stroke={gold} strokeWidth="2.4" />
        <path d="M65 46l8-9 7 6 12-15" stroke={teal} strokeWidth="4"/>
        <circle cx="80" cy="43" r="4" fill={coral} strokeWidth="1.5" />
      </g>;
    case "pulse":
      return <g>
        <path d="M15 11l44 11-44 11m44-11 45-11m-45 11 45 11" strokeWidth="3.5"/>
        {[[15,11],[15,33],[59,22],[104,11],[104,33]].map(([x,y],i) =>
          <circle className="pip-neuron" key={i} cx={x} cy={y} r={i===2?10:7} fill={i===2?gold:paper} style={{animationDelay:`${Math.floor(i/2 + .5*(i===3?1:0)) * 160}ms`}} />
        )}
      </g>;
    case "scatter":
      return <g>{Array.from({ length: 16 }, (_, i) => {
        const angle = i * 2.4;
        return <circle key={i} className="pip-speck" cx={60+(i%4-1.5)*11} cy={21+(Math.floor(i/4)-1.5)*11}
          r="4.6" fill={[teal,coral,gold][i%3]} strokeWidth="1.7"
          style={{"--dx": Math.cos(angle)*36+"px", "--dy": Math.sin(angle)*18+"px"} as React.CSSProperties}/>;
      })}</g>;
    case "merge":
      return <g>{[0,1,2].map(i => <g key={i} className={`pip-block pip-block-${i}`}>
        <rect x={21+i*27} y="9" rx="5" width="25" height="27" fill={[gold,coral,teal][i]} />
        <path d={["M28 22h11m-5-5v10","M54 18l13 10m0-10-13 10","M81 19h13m-13 7h13"][i]} stroke={i?paper:ink} strokeWidth="3.2"/>
      </g>)}</g>;
    case "orbit":
      return <g className="pip-orbit">
        <ellipse cx="60" cy="22" rx="48" ry="17" stroke={teal} strokeWidth="2.5" strokeDasharray="6 5"/>
        <circle cx="60" cy="22" r="10" fill={gold}/>
        <circle className="pip-moon" cx="12" cy="22" r="7" fill={coral} />
        <circle className="pip-moon pip-moon-two" cx="108" cy="22" r="6" fill={teal} />
      </g>;
    case "spring":
      return <g className="pip-coil">
        <path d="M12 22h13L32 6l10 32L54 6l11 32L76 6l10 32 8-16h14" strokeWidth="5"/>
        <circle cx="12" cy="22" r="8" fill={teal} /><circle cx="108" cy="22" r="8" fill={coral} />
      </g>;
    case "signal":
      return <g>
        <rect x="21" y="2" width="78" height="40" rx="10" fill="#17383a"/>
        <path d="M28 22h63" stroke="#527770" strokeWidth="2" />
        <path className="pip-waveform" d="M29 23h13l6-11 10 22 8-24 8 13h17" stroke="#ffcc73" strokeWidth="4" pathLength="1" />
        <circle cx="91" cy="23" r="3.4" stroke="none" fill={coral} />
      </g>;
  }
}

export default function Instruments({ act }: { act: Act }) {
  return <g className="pip-kit" data-act={act} stroke={ink} strokeWidth="3.2">
    <Kit act={act} />
  </g>;
}
