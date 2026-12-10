import type { ReactNode } from "react";

/*
  A small, SAFE Markdown renderer for story text written in the CMS.

  Supported (what editors need for stories):
    blank line        new paragraph
    ## Heading        sub-heading (### for a smaller one)
    - item / * item   bullet list      1. item  numbered list
    > quote           quote
    **bold**  *italic*  [link text](https://…)

  Safety: it builds React elements only and never inserts HTML, so any HTML
  or script an editor types is shown as plain text. Links must be http(s);
  anything else (e.g. "javascript:") stays plain text. External links open
  in a new tab without passing on who sent the visitor.
*/

/** **bold**, *italic* and [text](url) inside one line. */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${n++}`;
    if (m[2]) out.push(<strong key={key}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={key}>{m[3]}</em>);
    else if (m[4] && /^https?:\/\//i.test(m[5])) {
      out.push(
        <a key={key} href={m[5]} target="_blank" rel="noopener noreferrer" className="font-bold text-verm-dark underline underline-offset-4">
          {m[4]}
        </a>,
      );
    } else out.push(m[0]); // not a safe link: keep the text as typed
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  return (
    <div className={`grid gap-4 ${className}`}>
      {blocks.map((block, i) => {
        const key = `b${i}`;
        const lines = block.split("\n").map((l) => l.trim());

        const heading = /^(#{1,3})\s+(.*)$/.exec(block);
        if (heading && lines.length === 1) {
          return heading[1].length <= 2 ? (
            <h2 key={key} className="mt-2 text-[26px]">{inline(heading[2], key)}</h2>
          ) : (
            <h3 key={key} className="mt-1 text-[21px]">{inline(heading[2], key)}</h3>
          );
        }
        if (lines.every((l) => /^[-*]\s+/.test(l))) {
          return (
            <ul key={key} className="list-disc space-y-1 pl-6">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^[-*]\s+/, ""), `${key}-${j}`)}</li>)}
            </ul>
          );
        }
        if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
          return (
            <ol key={key} className="list-decimal space-y-1 pl-6">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+[.)]\s+/, ""), `${key}-${j}`)}</li>)}
            </ol>
          );
        }
        if (lines.every((l) => l.startsWith(">"))) {
          return (
            <blockquote key={key} className="border-l-4 border-gold pl-4 italic">
              {inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "), key)}
            </blockquote>
          );
        }
        // A paragraph: single line breaks are kept.
        return (
          <p key={key}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(l, `${key}-${j}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
