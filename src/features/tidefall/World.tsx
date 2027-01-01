"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Chart } from "./Chart";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, Flame, Footprints, List, Map as MapIcon, Moon, Pause, Play, Sun, X, Volume2, VolumeX } from "lucide-react";
import { entries, subjects } from "@/content/library";
import { journey } from "./ModeSwitch";
import { useWon } from "./progress";
import { explore, type Controls, type Panel } from "./worldEngine";
import { areas, lanterns } from "./worldState";
import "./world.css";

export default function World() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null), sign = useRef<HTMLAnchorElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [live, ready] = useState(false), [panel, change] = useState<Panel>(() => new URLSearchParams(location.search).has("at") ? "walk" : "title");
  const [where, here] = useState({ district: 4, place: -1, dragon: 0, berth: false, evening: false });
  const [sound, hear] = useState(false);
  const [map, setMap] = useState<Controls['chart']>();
  const won = useWon(), light = lanterns(won);
  const controls = useRef<Controls>({ panel, light, wake: () => {} });
  const entry = entries[where.place];
  const boat = where.place - entries.length;
  useLayoutEffect(() => {
    const control = controls.current;
    control.panel = panel;
    control.light = light;
    control.wake();
  });
  const started = panel !== "title";
  useEffect(() => {
    if (started) return;
    // A landmark on the title is a way in, like the button.
    const signs = [...document.querySelectorAll<HTMLAnchorElement>(".tf-scene nav a")], stop = new AbortController();
    signs.forEach((link, i) => link.addEventListener("click", e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      controls.current.travel = [3, i];
      change("walk");
    }, { signal: stop.signal }));
    return () => stop.abort();
  }, [started]);
  useEffect(() => {
    if (!started) return;
    return explore( box.current!, sign.current!, controls.current, change, active => {
      ready(active);
      if(active)setMap(controls.current.chart);
      try { if (active && sessionStorage.getItem("tidefall.worldPaused") === "yes") change(now => now === "walk" ? "pause" : now); } catch { /* Optional. */ }
    },
      (district, place, dragon, berth, evening) => here({ district, place, dragon, berth, evening }), href => {
        const place = entries.find(e => e.href === href);
        if (place) {
          const back = new URL(location.href);
          back.searchParams.set("at", place.slug);
          history.replaceState(history.state, "", back);
        }
        router.push(href);
      });
  }, [router, started]);
  useEffect(() => {
    if (live && (panel === "walk" || panel === "pause")) {
      try { sessionStorage.setItem("tidefall.worldPaused", panel === "pause" ? "yes" : "no"); } catch { /* Optional. */ }
    }
    if (panel === "places") modal.current?.showModal();
    else modal.current?.close();
    if (panel === "walk" && live && document.activeElement?.closest(".tf-world, .tf-scene")) box.current?.focus({ preventScroll: true });
  }, [panel, live]);
  const travel = (kind: number, index: number) => {
    controls.current.travel = [kind, index];
    const target=kind===2?index:map?.land.sites.findIndex(s=>s.country===index);
    if(map&&target!==undefined&&target>=0)here({district:map.land.sites[target].country,place:target,dragon:0,berth:false,evening:where.evening});
    change("walk");
    box.current?.focus({ preventScroll: true });
  };
  return <div className="tf-world" data-shore data-panel={live || !started ? panel : "loading"}>
    <div ref={box} className="tf-ground" role="group" tabIndex={live && panel === "walk" ? 0 : -1}
      aria-label="Explore Tidefall with WASD or arrow keys. Shift to run. Enter to visit the nearest place. M opens the map. F calls the dragon, climbs on, and lands. B boards a boat."><div className="tf-steer"/></div>
    <button className="tf-leave" aria-label="Switch to Notebook" onClick={e => void journey(e.currentTarget)}><BookOpen size={19} aria-hidden="true"/><span>Leave</span></button>
    {panel === "title" && <button className="tf-begin" onClick={() => change("walk")}><Footprints size={21} aria-hidden="true"/> Explore on foot</button>}
    {live && panel !== "title" && <div className="tf-hud">
      <div className="tf-tally" role="status" aria-label={light.total + " lanterns lit"}>
        <Flame size={22} aria-hidden="true"/><b>{light.total}</b><span>lit</span>
      </div>
      <div className="tf-location" aria-live="polite">{panel === "map" ? "Tidefall" : areas[where.district]}</div>
      <div className="tf-actions">
        <button onClick={() => change(panel === "map" ? "walk" : "map")} aria-label={panel === "map" ? "Close map" : "Map"} aria-keyshortcuts="M">
          {panel === "map" ? <X size={19}/> : <MapIcon size={19}/>} <span>{panel === "map" ? "Return" : "Map"}</span>
        </button>
        <button onClick={() => change("places")} aria-label="Places"><List size={20}/><span>Places</span></button>
        {panel !== "map" && <button aria-label={where.evening ? "Bring back the day" : "Bring the evening"} onClick={() => {
          controls.current.turn = true; controls.current.wake();
        }}>{where.evening ? <Sun size={18}/> : <Moon size={18}/>}</button>}
        {panel !== "map" && <button aria-label="World sounds" aria-pressed={sound} onClick={() => {
          controls.current.sound?.(!sound);
          hear(!sound);
        }}>{sound ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button>}
        {panel !== "map" && <button onClick={() => change(panel === "pause" ? "walk" : "pause")} aria-label={panel === "pause" ? "Play world" : "Pause world"}>
          {panel === "pause" ? <Play size={18}/> : <Pause size={18}/>}
        </button>}
      </div>
    </div>}
    <a ref={sign} className="tf-entry" hidden={!live || panel !== "walk" || !entry} href={entry?.href}
      onClick={e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); controls.current.go = where.place; controls.current.wake();
      }}>
      <strong>{entry?.title}</strong><span>Enter <kbd>E</kbd></span>
    </a>
    {/* Both prompts of a journey stay drawn and trade opacity. Drawing text afresh over a busy scene freezes it for a moment. */}
    {live && panel === "walk" && (boat > 3 ? [4, 5] : boat > 1 ? [3, 2] : []).map(k => k === 2 || k === 5
      ? <div key={k} className="tf-sail" data-on={k === boat} aria-hidden={k !== boat}>{k === 5 ? "Fly over clear ground to land" : "Steer to a bank to land"}</div>
      : <button key={k} className="tf-sail" data-on={k === boat} inert={k !== boat} aria-keyshortcuts="E Enter" onClick={() => {
          controls.current.boat = true;
          controls.current.wake();
        }}>{k === 4 ? "Land dragon" : "Go ashore"} <kbd>E</kbd></button>)}
    {live && panel === "walk" && where.berth && <button className="tf-flight tf-ferry" aria-keyshortcuts="B" onClick={()=>{
      controls.current.boat=true;controls.current.wake();
    }}>Board boat <kbd>B</kbd></button>}
    {live && panel === "walk" && where.dragon < 3 && <button className="tf-flight" aria-keyshortcuts="F" onClick={()=>{
      controls.current.fly=true;controls.current.wake();
    }}>{["Call dragon", "Dragon coming", "Climb on"][where.dragon]} <kbd>F</kbd></button>}
    {live && panel === "walk" && boat <= 0 && <div className="tf-intro">
      <p><span className="tf-keyhint"><kbd>W A S D</kbd> Move <kbd>Shift</kbd> Run <kbd>E</kbd> Enter <kbd>F</kbd> Dragon</span>
        <span className="tf-taphint">Tap to walk, drag to steer. Double tap to run.</span></p>
    </div>}
    {live && panel === "pause" && <button className="tf-resume" onClick={() => change("walk")}><Play size={20}/> Resume</button>}
    {live && map && panel === "map" && <Chart {...map} travel={travel}/>}
    <dialog className="tf-directory" ref={modal} onCancel={() => change("walk")} aria-label="Places">
      <div className="tf-directory-head"><h2>Places</h2><button aria-label="Close places" onClick={() => change("walk")}><X size={21}/></button></div>
      {subjects.map((subject, i) => <section key={subject.id}>
        <h3>{areas[i]} <small>{subject.short}</small></h3>
        {subject.topics.map(topic => <div key={topic.id}>
          <h4>{topic.title}</h4>
          {topic.lessons.map(place => <div className="tf-place" key={place.slug}>
            <button onClick={() => travel(2, entries.indexOf(place))} aria-label={`Travel to ${place.title}`}><Footprints size={17}/>Travel</button>
            <a href={place.href}>{place.title}<ArrowUpRight size={15}/></a>
            <span data-lit={!!won[place.slug]}>{won[place.slug] ? "Lit" : "Unlit"}</span>
          </div>)}
        </div>)}
      </section>)}
    </dialog>
  </div>;
}
