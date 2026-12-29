import { getTrack, lessonPath, lessonsInTrack, type TrackId } from "./curriculum";

export type Entry = {
  slug: string;
  title: string;
  href: string;
  purpose: string;
  keywords: string;
  minutes: number;
  /** Set for a programming session. */
  parts?: number;
};

export type Topic = {
  id: TrackId;
  title: string;
  intro: string;
  href: string;
  lessons: Entry[];
};

export type Subject = {
  id: string; title: string;
  /** A shorter name for buttons. */
  short: string;
  /** Other words people search for. */
  also: string;
  topics: Topic[];
};

function topic(id: TrackId): Topic {
  const track = getTrack(id);
  return {
    id, title: track.title, intro: track.intro, href: `/atlas/${id}`,
    lessons: lessonsInTrack(id).filter(item => item.status === "live").map(item => ({
      slug: item.slug, title: item.title, href: lessonPath(item), purpose: item.purpose,
      keywords: [item.question, ...item.tags, ...(item.parts ?? []).map(([, name]) => name)].join(" "),
      minutes: item.minutes, parts: item.parts?.length,
    })),
  };
}

/** In the order one photo meets them on the home page: find it, edit it, shrink it, recognise it, share it. */
export const subjects: Subject[] = [
  { id: "dsa", title: "Data structures and algorithms", short: "Data and algorithms", also: "computing computer science DSA", topics: [topic("data-structures"), topic("search-algorithms")] },
  { id: "hpc", title: "High-performance computing", short: "High performance", also: "computing HPC supercomputer GPU", topics: [topic("parallel-computing")] },
  { id: "maths", title: "Maths", short: "Maths", also: "mathematics", topics: [topic("probability"), topic("linear-algebra"), topic("calculus"), topic("optimisation")] },
  { id: "ai", title: "AI", short: "AI", also: "artificial intelligence", topics: [topic("classical-ml"), topic("deep-learning"), topic("llms"), topic("diffusion")] },
  { id: "software", title: "Software engineering", short: "Software engineering", also: "computing programming", topics: [topic("software-systems")] },
];

export const topics = subjects.flatMap(subject => subject.topics);
export const entries = topics.flatMap(group => group.lessons);
export const topicFor = (slug: string) => topics.find(group => group.lessons.some(entry => entry.slug === slug))!;
