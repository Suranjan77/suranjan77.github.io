import Link from "next/link";
import Emblem from "@/components/book/Emblem";
import { lessonsInTrack, trackPath, type Track } from "@/content/curriculum";
import { partNumber, plateRange, roman } from "@/content/curriculum/plates";

/** A Part of the book: its number, its engraved emblem, its name and its wash. */
export default function PartCard({ track }: { track: Track }) {
  const count = lessonsInTrack(track.id).length;
  return (
    <Link href={trackPath(track.id)} data-track={track.id} className="bk-card is-part">
      <span className="bk-card-top">
        <span className="bk-label">Part {roman(partNumber(track.id))}.</span>
        <span className="bk-label bk-quiet">{plateRange(track.id)}</span>
      </span>
      <Emblem kind={track.glyph} track={track.id} label={`Emblem of ${track.title}`} />
      <span className="bk-h3">{track.title}</span>
      <span className="tag">{track.tagline}</span>
      <span className="bk-card-foot">
        <span className="bk-swatch" aria-hidden="true" />
        <span className="bk-label bk-quiet">{count} plates</span>
      </span>
    </Link>
  );
}
