import Image from "next/image";
import type { TrackId } from "@/content/curriculum";

export default function Emblem({ track, label }: { track: TrackId; label: string }) {
  return <Image className="bk-emblem" src={`/book/${track}.webp`} width={320} height={320} alt={label} />;
}
