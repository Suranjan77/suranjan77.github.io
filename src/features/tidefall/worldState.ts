import { entries, subjects } from "@/content/library";
import { roundsWon, type Won } from "./progress";

export const areas = ["Great Tree", "Windmill Fields", "Star Heights", "Crystal Sanctuary", "Forge Crossing"];
export const districts = subjects.map(s => s.topics.flatMap(t => t.lessons));

export function lanterns(won: Won) {
  const counts = districts.map(places => places.reduce((n, e) => n + roundsWon(won[e.slug]), 0));
  const total = counts.reduce((n, count) => n + count, 0);
  return { counts, total, shares: entries.map(e => Math.min(1, roundsWon(won[e.slug]) / 3)) };
}
