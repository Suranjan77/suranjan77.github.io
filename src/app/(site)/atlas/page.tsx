import type { Metadata } from "next";
import Link from "next/link";
import { subjects } from "@/content/library";
import Directory from "@/features/atlas/Directory";
import StarChart from "@/features/atlas/StarChart";
import Itinerary from "@/features/atlas/Itinerary";

export const metadata: Metadata = {
  title: "All lessons",
  description: "Interactive lessons in algorithms, high-performance computing, software engineering, maths and AI. Search by example or topic, from undo buttons and photos to language models.",
  alternates: { canonical: "/atlas" },
};

export default function AtlasPage() {
  return (
    <div className="bk-wrap">
      <Directory subjects={subjects} />
      <section className="bk-section topic-crossings" aria-labelledby="connections">
        <h2 id="connections" className="bk-example-title">Follow an idea across subjects</h2>
        <p>How does a computer find an edge in a photo? <Link href="/atlas/parallel-computing/pixels">Follow a pixel through memory</Link>, then <Link href="/atlas/deep-learning/convolutions">see how its neighbours reveal an edge</Link>.</p>
        <p>Why do estimates vary? <Link href="/atlas/probability/lln-and-clt">Compare sample averages</Link>, then <Link href="/atlas/classical-ml/bias-variance-overfitting">see how training examples change a prediction</Link>.</p>
        <p>How does a program find what it needs? <Link href="/atlas/data-structures/search-trees">Look up an alarm in a search tree</Link>, then <Link href="/atlas/classical-ml/decision-trees">trace a prediction through a decision tree</Link>.</p>
      </section>
      <section className="bk-section" aria-labelledby="chart-title">
        <header className="bk-section-head">
          <h2 id="chart-title" className="bk-example-title">How the lessons connect</h2>
          <p className="bk-sub bk-quiet">Focus a point to see which ideas it uses. Open the point to try the lesson.</p>
        </header>
        <StarChart />
      </section>
      <section id="routes" className="bk-section">
        <h2 className="bk-example-title text-center">Routes to follow</h2>
        <div className="grid gap-14 lg:grid-cols-3 lg:gap-12">
          <Itinerary targets={["search-trees", "counting-work", "graphs"]} title="Finding things" blurb="From numbered slots to the shortest way across town." />
          <Itinerary targets={["pixel-threads", "messages"]} title="Many workers" blurb="From sharing files to thousands of machines." />
          <Itinerary targets={["rollouts", "deadlines"]} title="Software that keeps running" blurb="From a job that waits to a safe update." />
        </div>
        <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-20">
          <Itinerary targets={["sampling-and-decoding"]} title="Language models" blurb="From chance and vectors to a model that writes." />
          <Itinerary targets={["guidance"]} title="Diffusion" blurb="From random noise to an image guided by a prompt." />
        </div>
      </section>
    </div>
  );
}
