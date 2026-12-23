/**
 * Shared content model for Meridian Press.
 * Post bodies are stored as structured blocks and rendered to semantic HTML
 * so every public page has a single <h1>, a logical <h2>/<h3> hierarchy,
 * <figure>/<figcaption> images and one <blockquote> per "personal thought".
 */

export type TextAlign = "left" | "center" | "right" | "justify";

export type Block =
  | { type: "p"; text: string; align?: TextAlign }
  | { type: "h2"; text: string; align?: TextAlign }
  | { type: "h3"; text: string; align?: TextAlign }
  | { type: "h4"; text: string; align?: TextAlign }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string; cite?: string }
  | { type: "image"; src: string; alt: string; caption: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "code"; language?: string; code: string }
  | { type: "hr" }
  | { type: "ad" };

export type TocItem = { id: string; level: 2 | 3; text: string };

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function splitRow(line: string): string[] {
  return line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSep(line: string): boolean {
  return /^\|[\s:|-]+\|$/.test(line.trim()) && line.includes("-");
}

/** Parse the lightweight semantic markup used by writers and the CMS. */
export function markdownToBlocks(source: string): Block[] {
  const lines = (source || "").replace(/\r/g, "").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  const isSpecial = (value: string) =>
    value === "[AD]" ||
    /^(-{3,}|\*{3,})$/.test(value) ||
    value.startsWith("```") ||
    /^(#{2,4})\s/.test(value) ||
    /^!\[/.test(value) ||
    /^>\s?/.test(value) ||
    /^[-*]\s+/.test(value) ||
    /^\d+\.\s+/.test(value) ||
    /^<p align="(left|center|right|justify)">/i.test(value) ||
    value.startsWith("|");

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) {
      i++;
      continue;
    }

    if (line === "[AD]") {
      blocks.push({ type: "ad" });
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const alignMatch = line.match(/^<p align="(left|center|right|justify)">([\s\S]*?)<\/p>$/i);
    if (alignMatch) {
      blocks.push({
        type: "p",
        align: alignMatch[1].toLowerCase() as TextAlign,
        text: alignMatch[2].trim(),
      });
      i++;
      continue;
    }

    if (line.startsWith("```")) {
      const language = line.slice(3).trim() || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", language, code: codeLines.join("\n") });
      continue;
    }

    const image = line.match(/^!\[(.*?)\]\((.*?)(?:\s+"(.*?)")?\)$/);
    if (image) {
      blocks.push({
        type: "image",
        alt: image[1] || "",
        src: image[2] || "",
        caption: image[3] || "",
      });
      i++;
      continue;
    }

    if (/^####\s+/.test(line)) {
      blocks.push({ type: "h4", text: line.replace(/^####\s+/, "") });
      i++;
      continue;
    }
    if (/^###\s+/.test(line)) {
      blocks.push({ type: "h3", text: line.replace(/^###\s+/, "") });
      i++;
      continue;
    }
    if (/^##\s+/.test(line)) {
      blocks.push({ type: "h2", text: line.replace(/^##\s+/, "") });
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "quote", text: quote.join(" ") });
      continue;
    }

    const ulLineMatch = raw.replace(/\t/g, "  ").match(/^(\s*)[-*]\s+(.*)$/);
    if (ulLineMatch) {
      const items: string[] = [];
      let isRootUl = true;
      while (i < lines.length) {
        const currentRaw = lines[i].replace(/\t/g, "  ");
        if (!currentRaw.trim()) break;
        const mUl = currentRaw.match(/^(\s*)[-*]\s+(.*)$/);
        const mOl = currentRaw.match(/^(\s*)\d+\.\s+(.*)$/);
        if (mUl) {
          const indent = mUl[1].length;
          if (indent === 0) {
            isRootUl = true;
            items.push(mUl[2].trim());
          } else {
            items.push(`${" ".repeat(indent)}- ${mUl[2].trim()}`);
          }
          i++;
        } else if (mOl && mOl[1].length > 0 && isRootUl) {
          items.push(`${" ".repeat(mOl[1].length)}1. ${mOl[2].trim()}`);
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    const olLineMatch = raw.replace(/\t/g, "  ").match(/^(\s*)\d+\.\s+(.*)$/);
    if (olLineMatch) {
      const items: string[] = [];
      while (i < lines.length) {
        const currentRaw = lines[i].replace(/\t/g, "  ");
        if (!currentRaw.trim()) break;
        const mOl = currentRaw.match(/^(\s*)\d+\.\s+(.*)$/);
        const mUl = currentRaw.match(/^(\s*)[-*]\s+(.*)$/);
        if (mOl) {
          const indent = mOl[1].length;
          if (indent === 0) {
            items.push(mOl[2].trim());
          } else {
            items.push(`${" ".repeat(indent)}1. ${mOl[2].trim()}`);
          }
          i++;
        } else if (mUl && mUl[1].length > 0) {
          items.push(`${" ".repeat(mUl[1].length)}- ${mUl[2].trim()}`);
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const dataRows = tableLines.filter((l) => !isTableSep(l));
      const head = dataRows[0] ? splitRow(dataRows[0]) : [];
      const rows = dataRows.slice(1).map((row) => splitRow(row));
      blocks.push({ type: "table", head, rows });
      continue;
    }

    const paragraph: string[] = [line];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || isSpecial(next)) break;
      paragraph.push(next);
      i++;
    }
    blocks.push({ type: "p", text: paragraph.join(" ") });
  }

  return blocks;
}

export function blocksToMarkdown(blocks: Block[]): string {
  const out: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case "h2":
        out.push(`## ${block.text}`);
        break;
      case "h3":
        out.push(`### ${block.text}`);
        break;
      case "h4":
        out.push(`#### ${block.text}`);
        break;
      case "p":
        out.push(block.text);
        break;
      case "ul":
        out.push(
          block.items
            .map((item) => (/^\s+([-*]|\d+\.)\s+/.test(item) ? item : `- ${item}`))
            .join("\n"),
        );
        break;
      case "ol": {
        let rootNum = 0;
        out.push(
          block.items
            .map((item) => {
              if (/^\s+([-*]|\d+\.)\s+/.test(item)) return item;
              rootNum += 1;
              return `${rootNum}. ${item}`;
            })
            .join("\n"),
        );
        break;
      }
      case "quote":
        out.push(`> ${block.text}`);
        break;
      case "image":
        out.push(
          `![${block.alt}](${block.src}${block.caption ? ` "${block.caption}"` : ""})`,
        );
        break;
      case "table": {
        const header = `| ${block.head.join(" | ")} |`;
        const sep = `| ${block.head.map(() => "---").join(" | ")} |`;
        const rows = block.rows.map((row) => `| ${row.join(" | ")} |`);
        out.push([header, sep, ...rows].join("\n"));
        break;
      }
      case "code":
        out.push(`\`\`\`${block.language ?? ""}\n${block.code}\n\`\`\``);
        break;
      case "hr":
        out.push("---");
        break;
      case "ad":
        out.push("[AD]");
        break;
    }
  }
  return out.join("\n\n");
}

export function blockText(block: Block): string {
  switch (block.type) {
    case "p":
    case "h2":
    case "h3":
    case "h4":
    case "quote":
      return block.text;
    case "ul":
    case "ol":
      return block.items.join(" ");
    case "table":
      return [...block.head, ...block.rows.flat()].join(" ");
    case "code":
      return block.code;
    case "image":
      return block.alt;
    default:
      return "";
  }
}

export function blocksToPlainText(blocks: Block[]): string {
  return blocks.map(blockText).filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

export function wordCount(blocks: Block[]): number {
  const text = blocksToPlainText(blocks).replace(/[*`#|>[\]()_-]/g, " ");
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

export function extractToc(blocks: Block[]): TocItem[] {
  const seen = new Map<string, number>();
  const items: TocItem[] = [];
  for (const block of blocks) {
    if (block.type === "h2" || block.type === "h3") {
      const base = slugify(block.text) || "section";
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count}`;
      items.push({ id, level: block.type === "h2" ? 2 : 3, text: block.text });
    }
  }
  return items;
}

export function headingId(text: string, taken: Set<string>): string {
  const base = slugify(text) || "section";
  let id = base;
  let n = 1;
  while (taken.has(id)) {
    n += 1;
    id = `${base}-${n}`;
  }
  taken.add(id);
  return id;
}

export type CheckStatus = "pass" | "warn" | "fail";

export type SeoCheck = {
  id: string;
  label: string;
  detail: string;
  status: CheckStatus;
};

export function runSeoChecks(input: {
  title: string;
  metaTitle: string;
  metaDescription: string;
  content: Block[];
  featuredImage?: boolean;
  featuredAlt?: string;
  tagsCount?: number;
}): SeoCheck[] {
  const blocks = input.content || [];
  const checks: SeoCheck[] = [];
  const h2 = blocks.filter((b) => b.type === "h2").length;
  const h3 = blocks.filter((b) => b.type === "h3").length;
  const h4 = blocks.filter((b) => b.type === "h4").length;
  const hasFeatured = Boolean(input.featuredImage);
  const featuredAlt = (input.featuredAlt ?? "").trim();
  const bodyImages = blocks.filter((b) => b.type === "image");
  const missingBodyAlt = bodyImages.filter((b) => b.type === "image" && !b.alt.trim()).length;
  const quotes = blocks.filter((b) => b.type === "quote").length;
  const words = wordCount(blocks);
  const metaTitle = input.metaTitle || input.title;
  const metaDescription = input.metaDescription;

  const trimmedTitle = input.title.trim();
  const hasBodyH1 = blocks.some(
    (b) => b.type === ("h1" as never) || (b.type === "p" && /^#\s+/.test(b.text.trim())),
  );
  checks.push({
    id: "h1",
    label: "Single <h1> per page",
    detail: hasBodyH1
      ? "Remove # H1 from the body — post title is the only <h1>"
      : !trimmedTitle
        ? "Add a post title (5+ chars) to create your page's <h1>"
        : trimmedTitle.length < 5
          ? "Title is short — aim for at least 5 characters"
          : "Title renders as the page's only <h1>",
    status: hasBodyH1 || !trimmedTitle ? "fail" : trimmedTitle.length < 5 ? "warn" : "pass",
  });

  checks.push({
    id: "h2",
    label: "Section headings (<h2>)",
    detail:
      h2 >= 2
        ? `${h2} section headings — good for scanning`
        : h2 === 1
          ? "Add at least one more <h2> section"
          : "No <h2> sections yet — add your main sections",
    status: h2 >= 2 ? "pass" : h2 === 1 ? "warn" : "fail",
  });

  checks.push({
    id: "hierarchy",
    label: "H2 → H3 hierarchy",
    detail:
      h3 === 0
        ? "No <h3> sub-sections — optional for short posts"
        : `${h3} sub-sections nested under <h2>`,
    status: h3 === 0 && h2 < 2 ? "warn" : "pass",
  });

  checks.push({
    id: "meta-title",
    label: "Meta title length",
    detail: `${metaTitle.length}/60 characters (aim 50–60)`,
    status: metaTitle.length >= 50 && metaTitle.length <= 60 ? "pass" : "warn",
  });

  checks.push({
    id: "meta-description",
    label: "Meta description length",
    detail: `${metaDescription.length}/160 characters (aim 120–155)`,
    status:
      metaDescription.length >= 120 && metaDescription.length <= 160 ? "pass" : "warn",
  });

  checks.push({
    id: "featured-image",
    label: "Featured image",
    detail: !hasFeatured
      ? "Upload or choose a Featured Image (inline images don't count)"
      : featuredAlt.length < 3
        ? "Featured image added — add descriptive alt text"
        : missingBodyAlt > 0
          ? `Featured image ready (${missingBodyAlt} body image missing alt)`
          : "Featured image uploaded with alt text",
    status: !hasFeatured ? "fail" : featuredAlt.length < 3 || missingBodyAlt > 0 ? "warn" : "pass",
  });

  checks.push({
    id: "thoughts",
    label: "Personal thought blockquote",
    detail: quotes === 0
      ? "Add a <blockquote> for a personal opinion"
      : `${quotes} personal thought(s) marked up as <blockquote>`,
    status: quotes > 0 ? "pass" : "warn",
  });

  checks.push({
    id: "words",
    label: "Word count",
    detail: `${words} words (aim 600+ for AdSense-quality articles)`,
    status: words >= 600 ? "pass" : words >= 300 ? "warn" : "fail",
  });

  const tagsCount = input.tagsCount ?? 0;
  checks.push({
    id: "tags",
    label: "Tags (Keywords)",
    detail:
      tagsCount > 0
        ? `${tagsCount} keyword tag(s) added`
        : "Required — add at least one keyword tag",
    status: tagsCount > 0 ? "pass" : "fail",
  });

  checks.push({
    id: "excerpt",
    label: "Excerpt present",
    detail: input.title ? "Excerpt is generated from the first paragraph" : "Add an excerpt",
    status: input.title ? "pass" : "fail",
  });

  return checks;
}

export function formatDate(
  value: string | Date | null | undefined,
  options?: { month?: "short" | "long"; year?: "numeric" | "2-digit"; lang?: string },
): string {
  if (!value) return "Draft";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "Draft";
  const locale = options?.lang === "hi" ? "hi-IN" : options?.lang === "gu" ? "gu-IN" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    month: options?.month ?? "long",
    day: "numeric",
    year: options?.year ?? "numeric",
  }).format(date);
}

export function readingTimeLabel(minutes: number): string {
  return `${minutes} min read`;
}

/** Stable heading ids shared by the renderer and the table of contents. */
export function assignHeadingIds(blocks: Block[]): Map<number, string> {
  const taken = new Set<string>();
  const ids = new Map<number, string>();
  blocks.forEach((block, index) => {
    if (block.type === "h2" || block.type === "h3") {
      ids.set(index, headingId(block.text, taken));
    }
  });
  return ids;
}

export function tocFromBlocks(blocks: Block[]): TocItem[] {
  const ids = assignHeadingIds(blocks);
  const items: TocItem[] = [];
  blocks.forEach((block, index) => {
    if (block.type === "h2" || block.type === "h3") {
      const id = ids.get(index);
      if (id) items.push({ id, level: block.type === "h2" ? 2 : 3, text: block.text });
    }
  });
  return items;
}
