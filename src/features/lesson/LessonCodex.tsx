import Link from "next/link";
import CopyButton from "@/components/cosmos/CopyButton";
import { lessonPath, trackPath, type Lesson } from "@/content/curriculum";
import { Tex } from "@/viz/kit/Tex";

/**
 * The reference half of a field lesson, for its codex drawer: the summary,
 * every equation, where it shows up in AI, what the picture simplifies,
 * further reading, neighbours in the atlas and sharing. Server-rendered, so it
 * is in the page for search and for readers without the field.
 */
export default function LessonCodex({ lesson, prerequisites, next, embed }: { lesson: Lesson; prerequisites: readonly Lesson[]; next: readonly Lesson[]; embed: string }) {
  const neighbour = (item: Lesson) => (
    <li key={item.slug} data-track={item.track}>
      <Link href={item.status === "live" ? lessonPath(item) : trackPath(item.track)} className="flex items-center gap-2 text-ink-muted hover:text-ink">
        <span className={`size-1.5 rounded-pill ${item.status === "live" ? "bg-accent" : "border border-accent"}`} aria-hidden="true" />
        {item.title}
      </Link>
    </li>
  );

  return (
    <>
      <p className="text-ink-muted text-pretty">{lesson.summary}</p>

      {lesson.codex?.length || lesson.steps?.some((s) => s.claim) ? (
        <section aria-label="Explanation of the Plate" className="grid gap-3">
          <h2 className="instrument-label">Explanation of the Plate</h2>
          {lesson.codex?.map((paragraph) => (
            <p key={paragraph} className="text-ink text-pretty">
              {paragraph}
            </p>
          ))}
          <ol className="grid gap-2.5">
            {lesson.steps?.flatMap((step) =>
              step.claim ? [
                <li key={step.title} className="grid gap-0.5">
                  <span className="instrument-label">{step.title}</span>
                  <p className="text-sm text-ink text-pretty">{step.claim}</p>
                </li>,
              ] : [],
            )}
          </ol>
        </section>
      ) : null}

      {lesson.maths?.length ? (
        <section aria-labelledby="codex-maths" className="grid gap-3">
          <h2 id="codex-maths" className="instrument-label">
            Equations
          </h2>
          <dl className="grid gap-2">
            {lesson.maths.map((line) => (
              <div key={line.label} className="grid gap-1 border-l border-accent/40 py-1 pl-4">
                <dt className="font-mono text-[0.7rem] text-ink-faint">{line.label}</dt>
                <dd className="min-w-0 overflow-x-auto">
                  <Tex tex={line.tex} display />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section aria-labelledby="codex-ai" className="grid gap-2">
        <h2 id="codex-ai" className="instrument-label text-accent">
          In AI
        </h2>
        <p className="text-ink text-pretty">{lesson.inAI}</p>
      </section>

      {lesson.assumptions?.length ? (
        <section aria-labelledby="codex-simplifies" className="grid gap-2">
          <h2 id="codex-simplifies" className="instrument-label">
            What this picture simplifies
          </h2>
          <ul className="grid gap-2 text-sm text-ink-muted">
            {lesson.assumptions.map((item) => (
              <li key={item} className="text-pretty">
                {item}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <section aria-labelledby="codex-before" className="grid content-start gap-2 text-sm">
          <h2 id="codex-before" className="instrument-label">
            Builds on
          </h2>
          {prerequisites.length ? <ul className="grid gap-1.5">{prerequisites.map(neighbour)}</ul> : <p className="text-ink-muted">Nothing: this is a starting point.</p>}
        </section>
        {next.length ? (
          <section aria-labelledby="codex-after" className="grid content-start gap-2 text-sm">
            <h2 id="codex-after" className="instrument-label">
              Leads to
            </h2>
            <ul className="grid gap-1.5">{next.map(neighbour)}</ul>
          </section>
        ) : null}
      </div>

      {lesson.references?.length ? (
        <section aria-labelledby="codex-reading" className="grid gap-2 text-sm">
          <h2 id="codex-reading" className="instrument-label">
            Further reading
          </h2>
          <ul className="grid gap-1.5">
            {lesson.references.map((reference) => (
              <li key={reference.href}>
                <a href={reference.href} className="text-ink-muted underline decoration-line-strong hover:text-ink hover:decoration-accent" rel="noopener">
                  {reference.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="codex-share" className="grid gap-3 text-sm">
        <h2 id="codex-share" className="instrument-label">
          Share or embed
        </h2>
        <div className="flex flex-wrap gap-2">
          <CopyButton label="Copy link" />
          <CopyButton text={embed} label="Copy embed code" />
        </div>
      </section>
    </>
  );
}
