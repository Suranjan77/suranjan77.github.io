import Image from "next/image";

export default function Emblem({ track, label }: { track: string; label: string }) {
  return <Image className="bk-emblem" src={`/book/${track}.webp`} width={320} height={320} alt={label} />;
}
