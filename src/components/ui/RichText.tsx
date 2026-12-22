const TOKEN =
  /(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|==[^=]+==|`[^`]+`|<u>[^<]+<\/u>|<sup>[^<]+<\/sup>|<sub>[^<]+<\/sub>|\[[^\]]+\]\([^)]+\))/g;

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (/^(https?:\/\/|mailto:|\/)/i.test(trimmed)) return trimmed;
  return "#";
}

export function RichText({ text }: { text: string }) {
  const parts = text.split(TOKEN).filter((part) => part.length > 0);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("~~") && part.endsWith("~~")) {
          return (
            <s key={index} className="text-slate-500 line-through">
              {part.slice(2, -2)}
            </s>
          );
        }
        if (part.startsWith("==") && part.endsWith("==")) {
          return (
            <mark key={index} className="rounded bg-amber-100 px-1 py-0.5 text-ink">
              {part.slice(2, -2)}
            </mark>
          );
        }
        if (part.startsWith("<u>") && part.endsWith("</u>")) {
          return (
            <u key={index} className="underline decoration-brand/70 underline-offset-2">
              {part.slice(3, -4)}
            </u>
          );
        }
        if (part.startsWith("<sup>") && part.endsWith("</sup>")) {
          return <sup key={index}>{part.slice(5, -6)}</sup>;
        }
        if (part.startsWith("<sub>") && part.endsWith("</sub>")) {
          return <sub key={index}>{part.slice(5, -6)}</sub>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return <code key={index}>{part.slice(1, -1)}</code>;
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return <em key={index}>{part.slice(1, -1)}</em>;
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          return (
            <a key={index} href={safeHref(link[2])} target="_blank" rel="noopener noreferrer">
              {link[1]}
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}
