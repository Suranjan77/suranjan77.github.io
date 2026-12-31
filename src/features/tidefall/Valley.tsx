import Link from "next/link";
import { subjects } from "@/content/library";
import { BookOpen, Boxes, Orbit, Cog, Wind, ChevronDown, Pause, Play } from "lucide-react";

const signs = {
  maths: { icon: Orbit, title: "Maths" },
  dsa: { icon: BookOpen, title: "Data & algorithms" },
  hpc: { icon: Wind, title: "High performance" },
  ai: { icon: Boxes, title: "Artificial intelligence" },
  software: { icon: Cog, title: "Software engineering" },
};

export default function Valley() {
  return <section className="tf-valley" aria-labelledby="valley-title">
    <div className="tf-scene">
      <canvas aria-hidden="true" />
      <nav aria-label="Explore subjects">
        {subjects.map(subject => {
          const sign = Object.entries(signs).find(([id]) => id === subject.id)?.[1];
          const count = subject.topics.reduce((sum, topic) => sum + topic.lessons.length, 0);
          return <Link key={subject.id} href={`/atlas?subject=${subject.id}`} prefetch={false}
            data-region={subject.id} aria-label={`${subject.title}, ${count} lessons`}>
            {sign && <span><sign.icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>}
            <strong>{sign?.title ?? subject.title}</strong>
          </Link>;
        })}
      </nav>
    </div>
    <div className="tf-caption">
      <h2 id="valley-title">Tidefall</h2>
      <p>Choose a landmark to explore a subject.</p>
    </div>
    <a className="tf-down" href="#watch"><ChevronDown aria-hidden="true" size={20}/> Try an example</a>
    <button className="tf-motion" hidden type="button" aria-label="Pause map animation">
      <Play size={18} aria-hidden="true" /><Pause size={18} aria-hidden="true" />
    </button>
  </section>;
}
