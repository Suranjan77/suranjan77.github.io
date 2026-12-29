import { useId } from "react";
import type { Act } from "./fieldNotes";
import Instruments from "./Instruments";
import "./feelings.css";
import "./actor.css";
import "./gestures.css";
import "./alive.css";

export type Mood = "wave" | "trip" | "slip" | "snack" | "love" | "sleep" | "think" | "idle" | "glee" | "curious"
  | "puzzled" | "proud" | "tired" | "read" | "oops";
export type Accessory = "Plain" | "Scarf" | "Crown";

const centres = [41, 81];

function Spectacles() {
  return (
    <g className="pip-glasses">
      {["#2c211b", "#f5b64b"].map((colour, i) => (
        <g key={colour} stroke={colour} strokeWidth={i ? 3.6 : 7.5}>
          <path d="M15 54l7 3m37 1q2-3 4 0m37-1 6-4" />
          {centres.map(x => <circle key={x} cx={x} cy="59" r="17.8" />)}
        </g>
      ))}
      {centres.map(x => <g key={x}>
        <path d={`M${x-15} 50q5-9 16-9`} stroke="#fff3b7" strokeWidth="2.2" />
        <path d={`M${x+9} 74q4-2 6-6`} stroke="#c37630" strokeWidth="2" />
        <path className="pip-glint" d={`M${x-12} 58l8-10m-3 11 6-7`} stroke="#fff" strokeWidth="3" />
      </g>)}
    </g>
  );
}

function Expression() {
  return <g className="pip-face" transform="rotate(-4 60 60)">
    {centres.map((x, i) => (
      <g key={x} stroke="none">
        <circle cx={x} cy="59" r="18" fill="#fff7db" />
        <path d={`M${x-16} 61a16 16 0 0 1 32-2q-10-21-32 2`} fill="#c9decd" />
        <g className="pip-eyes">
          <g className="pip-pupil">
            <ellipse cx={x + (i ? -1 : 1)} cy="59" rx="9" ry="11.8" fill="#193e40" />
            <ellipse cx={x + (i ? -1 : 1)} cy="57.5" rx="8.2" ry="9.5" fill="#201c20" />
            <circle cx={x-2.5} cy="54" r="3.6" fill="#fff" />
            <circle cx={x+3.5} cy="63" r="1.7" fill="#d3f9ed" />
          </g>
        </g>
        <path className="pip-closed-eyes" d={`M${x-9} 62q9-12 18 0`} stroke="#342523" strokeWidth="4.5" />
        <path className="pip-lids" d={`M${x-9} 58q9 9 18 0`} stroke="#342523" strokeWidth="4" />
      </g>
    ))}
    <g className="pip-brows" stroke="#153137" strokeWidth="5.6">
      {["M28 37q5-7 14-6", "M78 32q8-5 15 2"].map(d => <g key={d} className="pip-brow">
        <path d={d} />
        <path d={d} transform="translate(0 -1)" stroke="#c8ecda" strokeWidth="2.5" />
      </g>)}
    </g>
    <path className="pip-blush" d="M28 77l5 2m56-1 5-2" stroke="#ff996c" strokeWidth="5" />
    <g className="pip-heavy-lids">
      {centres.map(x => <g key={x}>
        <path d={`M${x-18} 60a18 18 0 0 1 36 0q-18 5-36 0Z`} fill="#2f7d73" />
        <path d={`M${x-17} 60q17 5 34 0`} stroke="#153137" strokeWidth="3.4" />
      </g>)}
    </g>
    <Spectacles />
    <g className="pip-fluster">
      <path d="M96 24l6-12m1 19 13-6" stroke="#bd5029" strokeWidth="4" />
      <path d="M106 49q-12 16 0 17 11-2 0-17Z" fill="#99e1dd" stroke="#163d40" strokeWidth="2.5" />
    </g>
    <g className="pip-shutters" stroke="#183436" strokeWidth="2.5">
      {centres.map(x => <g key={x}>
        <circle cx={x} cy="59" r="15" fill="#194642" />
        <path d={`M${x-10} 51h20m-23 8h26m-23 8h20`} stroke="#8dcfc1" strokeWidth="3" />
      </g>)}
    </g>
    <g className="pip-mouth" stroke="#232023" strokeWidth="2.7">
      <g className="pip-smile">
        <path d="M51 79q10 4 20-2c-1 13-16 17-20 2Z" fill="#432426" />
        <path d="M56 85q4-4 10-2-5 6-10 2" fill="#ff967d" stroke="none" />
      </g>
      <ellipse className="pip-gasp" cx="61" cy="83" rx="5" ry="6" fill="#532827" stroke="#1c2023" />
      <path className="pip-wobbly" d="M49 84q4-6 8-1t8-1 8-2" stroke="#ffedbd" strokeWidth="3.4" />
      <path className="pip-grin" d="M45 77q16 7 32-3-1 17-15 18-13 0-17-15Z" fill="#432426" />
      <path className="pip-grin" d="M48 79q14 4 27-3l-1 5q-12 6-25 2Z" fill="#fff7db" stroke="none" />
      <path className="pip-hmm" d="M55 83q5-4 13-2" stroke="#ffedbd" strokeWidth="3.4" />
    </g>
  </g>;
}

/** `load` is what he carries in his front hand, such as the number on a card. */
export default function Inkling({ mood, accessory, treat, act, load }: {
  mood: Mood; accessory: Accessory; treat: string; act?: Act; load?: string;
}) {
  const id = useId();
  return (
    <svg aria-hidden="true" className="pip-art" data-mood={mood} viewBox="0 0 120 124" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <radialGradient id={id} cx=".35" cy=".23" r=".78">
          <stop stopColor="#68b8a5" /><stop offset=".42" stopColor="#2c8277" /><stop offset=".84" stopColor="#155054" /><stop offset="1" stopColor="#10393d" />
        </radialGradient>
        <pattern id={id+"h"} width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(31)">
          <path d="M0 0V5" stroke="#b6ddcc" strokeWidth="1.5" opacity=".42" />
        </pattern>
      </defs>
      <ellipse className="pip-shadow" cx="60" cy="115" rx="38" ry="4" fill="#442c1b" />
      <g className="pip-pocket">
        <path className="pip-perch" d="M15 9h90" stroke="#235958" strokeWidth="4" />
        <g className="pip-marble">
          <circle r="10" fill="#cf6139" stroke="#652c21" strokeWidth="2" />
          <path d="M-6-2q1-3 5-4" stroke="#fff5ce" strokeWidth="3" />
        </g>
        <g className="pip-spots" fill="#18605a">
          <ellipse cx="61" cy="110" rx="43" ry="8" />
          {[15,32,84,108].map((x,i) => <circle key={x} cx={x} cy={108-i%2*6} r={i%2?4:6} />)}
        </g>
      </g>
      <g className="pip-original">
      <g className="pip-actor" id={id+"ink"} stroke="#232127" strokeWidth="4">
        <g className="pip-foot pip-foot-back">
          <path d="M45 95q3 11-2 16" />
          <path d="M45 110q-5-4-11 1t12 3Z" fill="#995034" strokeWidth="3"/>
        </g>
        <g className="pip-foot pip-foot-front">
          <path d="M73 95q-3 11 3 16" />
          <path d="M74 110q5-4 12 0t-13 4Z" fill="#995034" strokeWidth="3"/>
        </g>
        <g className="pip-hooks" stroke="#183c3d" strokeWidth="5">
          <path d="M43 98q4 11-4 18t-10-4M74 98q-3 11 5 18t10-4"/>
          <path d="M38 116q-8 7-9-4m51 4q8 7 9-4" stroke="#df7440" strokeWidth="3"/>
        </g>
        <g className="pip-torso">
          <g className="pip-arm pip-arm-back">
            <path d="M23 74Q4 65 3 83" />
            <path d="M8 82C9 94-6 89-3 81q0-7 5-3 3-3 6 4" fill="#368478" strokeWidth="3"/>
          </g>
          <g className="pip-arm pip-arm-front">
            {load !== undefined && <g className="pip-load" strokeWidth="2.6">
              <path d="M101 16l37-3 3 49-37 3Z" fill="#fbf4e2" />
              <path d="M105 21l29-2 2 38-28 3Z" stroke="#8a6a3a" strokeWidth="1.2" />
              <text className="pip-upright" x="121" y="46" textAnchor="middle" stroke="none" fill="#1c1510" fontSize="19" fontWeight="bold">{load}</text>
            </g>}
            <path d="M97 73q18 4 21-12" />
            <path d="M114 64c-8-8-2-11 0-8 2-14 16-2 7 7Z" fill="#489788" strokeWidth="3" />
          </g>
          <path d="M58 105C25 105 13 87 15 63Q16 39 33 22Q44 13 41 3C53 5 63 11 72 20C94 34 105 47 105 67C105 92 87 106 58 105Z"
            fill={`url(#${id})`} stroke="#102e34" strokeWidth="3.6" />
          <path d="M16 72Q34 104 77 93Q95 91 103 74Q90 108 46 101Q23 97 16 72Z" fill={`url(#${id}h)`} stroke="none" />
          <path d="M20 47q3-10 11-18m7-8 3-4" stroke="#c5ecda" strokeWidth="3.1" />
          <path d="M97 80q-4 5-8 7" stroke="#70ae9b" strokeWidth="2" />
          <Expression />
          {accessory === "Scarf" ? <g strokeWidth="2.7">
            <path d="M24 88q31 17 70 0l-4 9-12 4 16 6-6 8-18-13Q38 106 24 88Z" fill="#d6633e" />
            <path d="M37 96q18 6 41 1m5 9 4 3" stroke="#ffbd6d" strokeWidth="2.4"/>
          </g> : null}
          {accessory === "Crown" && <path d="M65 22l4-19 7 12 12-9-1 14 14-5-10 18Z" fill="#efbd52" strokeWidth="2.7" />}
          {mood === "snack" && <g className="pip-treat">
            <circle cx="96" cy="89" r="15" strokeWidth="2.6" fill="#edbd64" />
            <text className="pip-upright" x="96" y="95" textAnchor="middle" stroke="none" fill="#3d2614" fontSize="24">{treat}</text>
          </g>}
        </g>
      </g>
      </g>
      <use className="pip-twin" href={"#"+id+"ink"} />
      <g className="pip-juggle-props" fontSize="24" fontWeight="bold" textAnchor="middle">
        {["π","Σ","∞"].map((s,i) => <g key={s} className={`pip-prop pip-prop-${i+1}`}>
          <text className="pip-upright" x={34+28*i} y={i===1?4:15} fill={["#24635f","#b54837","#885914"][i]}>{s}</text>
        </g>)}
      </g>
      <g className="pip-notes" fontSize="24" fontWeight="bold">
        <text className="pip-note pip-note-1" x="1" y="28" fill="#24635f">♪</text>
        <text className="pip-note pip-note-2" x="101" y="20" fill="#b54837">♫</text>
      </g>
      <g className="pip-sparkles" fill="#f7b942" stroke="#925418" strokeWidth="1.2">
        <path className="pip-spark pip-spark-1" d="M14 21l3 8 7 3-7 2-3 9-3-9-7-2 7-3z" />
        <path className="pip-spark pip-spark-2" d="M103 18l2 6 6 2-6 2-2 7-2-7-6-2 6-2z" />
      </g>
      {mood === "puzzled" && <text className="pip-query pip-upright" x="12" y="28" fill="#a3432f" fontSize="34" fontWeight="bold">?</text>}
      {mood === "love" && <path className="pip-heart" d="M87 8C74-9 58 13 87 26C116 7 97-5 87 8Z" fill="#e15c40" stroke="#7d352b" strokeWidth="2.3" />}
      {mood === "sleep" && <text className="pip-badge pip-upright" x="78" y="26" fill="#245b57" fontSize="26" fontWeight="bold">Zz</text>}
      {act && <Instruments act={act} />}
    </svg>
  );
}
