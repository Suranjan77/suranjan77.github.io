import Image from "next/image";

export default function Frontispiece() {
  return (
    <figure className="bk-frontis m-0">
      <picture>
        <source srcSet="/book/frontispiece-small.webp 1080w, /book/frontispiece.webp 2160w" sizes="(max-width: 1120px) 100vw, 1072px" />
        <Image
          src="/book/frontispiece.webp"
          width={2160}
          height={684}
          loading="eager"
          fetchPriority="high"
          alt="Fig. 1: points scattered at random on the left gather, moving right, under a bell-shaped curve, which is shaded in ochre on the right."
        />
      </picture>
      <figcaption className="bk-figs">
        <span className="bk-label">Noise</span>
        <span className="bk-label">Meaning</span>
      </figcaption>
    </figure>
  );
}
