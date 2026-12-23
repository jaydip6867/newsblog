import type { ReactNode } from "react";

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20})$/;
const SAFE_SIZE_RE = /^(12|14|16|18|20|22|24|28|32)px$/;

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (/^(https?:\/\/|mailto:|\/)/i.test(trimmed)) return trimmed;
  return "#";
}

const TOKEN =
  /(\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*|\*[^*\n]+\*|~~[\s\S]+?~~|==[\s\S]+?==|`[^`\n]+`|<u>[\s\S]*?<\/u>|<s>[\s\S]*?<\/s>|<sup>[\s\S]*?<\/sup>|<sub>[\s\S]*?<\/sub>|<mark style="background-color:\s*([^";]+)">([\s\S]*?)<\/mark>|<span style="color:\s*([^";]+)">([\s\S]*?)<\/span>|<span style="font-size:\s*([^";]+)">([\s\S]*?)<\/span>|\[([^\]]+)\]\(([^)]+)\))/;

function parseInline(input: string, keyPrefix: string, depth = 0): ReactNode[] {
  if (!input || depth > 5) return [input];
  const nodes: ReactNode[] = [];
  let remaining = input;
  let idx = 0;

  while (remaining.length > 0) {
    const match = remaining.match(TOKEN);
    if (!match || match.index === undefined) {
      nodes.push(<span key={`${keyPrefix}-t-${idx++}`}>{remaining}</span>);
      break;
    }
    if (match.index > 0) {
      nodes.push(<span key={`${keyPrefix}-t-${idx++}`}>{remaining.slice(0, match.index)}</span>);
    }

    const part = match[0];
    const k = `${keyPrefix}-${idx++}`;

    if (part.startsWith("***") && part.endsWith("***") && part.length > 6) {
      nodes.push(
        <strong key={k}>
          <em>{parseInline(part.slice(3, -3), k, depth + 1)}</em>
        </strong>,
      );
    } else if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      nodes.push(<strong key={k}>{parseInline(part.slice(2, -2), k, depth + 1)}</strong>);
    } else if (part.startsWith("~~") && part.endsWith("~~") && part.length > 4) {
      nodes.push(
        <s key={k} className="text-slate-500 line-through">
          {parseInline(part.slice(2, -2), k, depth + 1)}
        </s>,
      );
    } else if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      nodes.push(
        <mark key={k} className="rounded bg-amber-100 px-1 py-0.5 text-ink">
          {parseInline(part.slice(2, -2), k, depth + 1)}
        </mark>,
      );
    } else if (part.startsWith("<u>") && part.endsWith("</u>")) {
      nodes.push(
        <u key={k} className="underline decoration-brand/70 underline-offset-2">
          {parseInline(part.slice(3, -4), k, depth + 1)}
        </u>,
      );
    } else if (part.startsWith("<s>") && part.endsWith("</s>")) {
      nodes.push(
        <s key={k} className="text-slate-500 line-through">
          {parseInline(part.slice(3, -4), k, depth + 1)}
        </s>,
      );
    } else if (part.startsWith("<sup>") && part.endsWith("</sup>")) {
      nodes.push(<sup key={k}>{parseInline(part.slice(5, -6), k, depth + 1)}</sup>);
    } else if (part.startsWith("<sub>") && part.endsWith("</sub>")) {
      nodes.push(<sub key={k}>{parseInline(part.slice(5, -6), k, depth + 1)}</sub>);
    } else if (part.startsWith("<mark style=")) {
      const bg = (match[2] ?? "").trim();
      const inner = match[3] ?? "";
      nodes.push(
        <mark
          key={k}
          className="rounded px-1 py-0.5 text-ink"
          style={SAFE_COLOR_RE.test(bg) ? { backgroundColor: bg } : undefined}
        >
          {parseInline(inner, k, depth + 1)}
        </mark>,
      );
    } else if (part.startsWith("<span style=\"color:")) {
      const color = (match[4] ?? "").trim();
      const inner = match[5] ?? "";
      nodes.push(
        <span key={k} style={SAFE_COLOR_RE.test(color) ? { color } : undefined}>
          {parseInline(inner, k, depth + 1)}
        </span>,
      );
    } else if (part.startsWith("<span style=\"font-size:")) {
      const size = (match[6] ?? "").trim();
      const inner = match[7] ?? "";
      nodes.push(
        <span key={k} style={SAFE_SIZE_RE.test(size) ? { fontSize: size, lineHeight: 1.45 } : undefined}>
          {parseInline(inner, k, depth + 1)}
        </span>,
      );
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      nodes.push(<code key={k}>{part.slice(1, -1)}</code>);
    } else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      nodes.push(<em key={k}>{parseInline(part.slice(1, -1), k, depth + 1)}</em>);
    } else if (match[8] !== undefined && match[9] !== undefined) {
      nodes.push(
        <a key={k} href={safeHref(match[9])} target="_blank" rel="noopener noreferrer">
          {parseInline(match[8], k, depth + 1)}
        </a>,
      );
    } else {
      nodes.push(<span key={k}>{part}</span>);
    }

    remaining = remaining.slice(match.index + part.length);
  }

  return nodes;
}

export function RichText({ text }: { text: string }) {
  return <>{parseInline(text, "rt")}</>;
}
