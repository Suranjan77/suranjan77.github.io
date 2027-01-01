import WorldSlot from "./worldSlot";
import { subjects } from "@/content/library";
import { BookOpen, Boxes, Orbit, Cog, Wind, Pause, Play } from "lucide-react";

const signs = {
  maths: { icon: Orbit, title: "Maths" },
  dsa: { icon: BookOpen, title: "Data & algorithms" },
  hpc: { icon: Wind, title: "High performance" },
  ai: { icon: Boxes, title: "Artificial intelligence" },
  software: { icon: Cog, title: "Software engineering" },
};

export default function Valley() {
  return <section className="tf-valley" aria-labelledby="valley-title">
    <WorldSlot />
    <div className="tf-scene">
      <canvas hidden aria-hidden="true" />
      <nav aria-label="Explore subjects">
        {subjects.map(subject => {
          const sign = Object.entries(signs).find(([id]) => id === subject.id)?.[1];
          const count = subject.topics.reduce((sum, topic) => sum + topic.lessons.length, 0);
          // The world picks these up and starts there.
          return <a key={subject.id} href={`/?at=${subject.topics[0].lessons[0].slug}`}
            data-region={subject.id} aria-label={`${subject.title}, ${count} lessons`}>
            {sign && <span><sign.icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>}
            <strong>{sign?.title ?? subject.title}</strong>
          </a>;
        })}
      </nav>
    </div>
    <div className="tf-caption">
      <h2 id="valley-title">Tidefall</h2>
    </div>
    <button className="tf-motion" hidden type="button" aria-label="Pause map animation">
      <Play size={18} aria-hidden="true" /><Pause size={18} aria-hidden="true" />
    </button>
  </section>;
}
