import type { Block } from "@/lib/content";
import { assignHeadingIds } from "@/lib/content";
import { imageSize, responsiveImageProps } from "@/lib/image-dimensions";
import { AdSlot } from "@/components/ui/AdSlot";
import { RichText } from "@/components/blog/RichText";

type ListNode = {
  text: string;
  children: ListGroup[];
};

type ListGroup = {
  type: "ul" | "ol";
  items: ListNode[];
};

function buildNestedList(rootType: "ul" | "ol", rawItems: string[]): ListGroup {
  const root: ListGroup = { type: rootType, items: [] };
  const stack: { level: number; group: ListGroup }[] = [{ level: 0, group: root }];

  for (const raw of rawItems) {
    const normalized = raw.replace(/\t/g, "  ");
    const nestedUl = normalized.match(/^(\s+)[-*]\s+(.*)$/);
    const nestedOl = normalized.match(/^(\s+)\d+\.\s+(.*)$/);

    let level = 0;
    let type: "ul" | "ol" = rootType;
    let text = normalized.trim();

    if (nestedUl) {
      level = Math.max(1, Math.floor(nestedUl[1].length / 2));
      type = "ul";
      text = nestedUl[2].trim();
    } else if (nestedOl) {
      level = Math.max(1, Math.floor(nestedOl[1].length / 2));
      type = "ol";
      text = nestedOl[2].trim();
    }

    if (level === 0) {
      stack.length = 1;
      root.items.push({ text, children: [] });
      continue;
    }

    while (stack.length > 1 && stack[stack.length - 1].level > level) {
      stack.pop();
    }

    const top = stack[stack.length - 1];
    if (top.level === level && top.group.type === type) {
      top.group.items.push({ text, children: [] });
    } else if (top.level === level) {
      // Different list type at same indent — attach as sibling group to parent item
      stack.pop();
      const parentGroup = stack[stack.length - 1].group;
      const parentItem = parentGroup.items[parentGroup.items.length - 1];
      const nextGroup: ListGroup = { type, items: [{ text, children: [] }] };
      if (parentItem) {
        parentItem.children.push(nextGroup);
      } else {
        parentGroup.items.push({ text, children: [] });
      }
      stack.push({ level, group: nextGroup });
    } else {
      const parentItem = top.group.items[top.group.items.length - 1];
      if (!parentItem) {
        top.group.items.push({ text, children: [] });
      } else {
        const childGroup: ListGroup = { type, items: [{ text, children: [] }] };
        parentItem.children.push(childGroup);
        stack.push({ level, group: childGroup });
      }
    }
  }

  return root;
}

function renderListGroup(group: ListGroup, key: string | number, depth = 0): React.ReactNode {
  const Tag = group.type;
  const listClass =
    group.type === "ol"
      ? depth === 0
        ? "list-decimal"
        : depth === 1
          ? "list-[lower-alpha]"
          : "list-[lower-roman]"
      : depth === 0
        ? "list-disc"
        : "list-[circle]";

  return (
    <Tag key={key} className={`${depth > 0 ? "mt-1.5 mb-1.5 pl-6" : ""} ${listClass}`}>
      {group.items.map((node, idx) => {
        const todoMatch = node.text.match(/^\[([ xX])\]\s+(.*)$/);
        return (
          <li key={idx} className={todoMatch ? "list-none -ml-4 flex items-start gap-2" : undefined}>
            {todoMatch ? (
              <>
                <input
                  type="checkbox"
                  checked={todoMatch[1].toLowerCase() === "x"}
                  readOnly
                  className="mt-1 h-4 w-4 shrink-0 rounded border-line text-brand"
                  aria-label={todoMatch[2]}
                />
                <span className={todoMatch[1].toLowerCase() === "x" ? "line-through text-slate-400" : undefined}>
                  <RichText text={todoMatch[2]} />
                </span>
              </>
            ) : (
              <RichText text={node.text} />
            )}
            {node.children.map((child, childIdx) =>
              renderListGroup(child, `${key}-${idx}-${childIdx}`, depth + 1),
            )}
          </li>
        );
      })}
    </Tag>
  );
}

const ALIGN_CLASS: Record<string, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
  justify: "text-justify",
};

export function ArticleBody({
  blocks,
  showAds = true,
  adCodes,
}: {
  blocks: Block[];
  showAds?: boolean;
  adCodes?: Partial<Record<"header" | "sidebar" | "in-content" | "footer", string>>;
}) {
  const headingIds = assignHeadingIds(blocks);

  return (
    <div className="article-body">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return (
              <h2 key={index} id={headingIds.get(index)} className={block.align ? ALIGN_CLASS[block.align] : undefined}>
                <RichText text={block.text} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={index} id={headingIds.get(index)} className={block.align ? ALIGN_CLASS[block.align] : undefined}>
                <RichText text={block.text} />
              </h3>
            );
          case "h4":
            return (
              <h4 key={index} className={block.align ? ALIGN_CLASS[block.align] : undefined}>
                <RichText text={block.text} />
              </h4>
            );
          case "p":
            return (
              <p key={index} className={block.align ? ALIGN_CLASS[block.align] : undefined}>
                <RichText text={block.text} />
              </p>
            );
          case "ul":
            return renderListGroup(buildNestedList("ul", block.items), index, 0);
          case "ol":
            return renderListGroup(buildNestedList("ol", block.items), index, 0);
          case "quote":
            return (
              <blockquote key={index}>
                <RichText text={block.text} />
              </blockquote>
            );
          case "image": {
            const size = imageSize(block.src);
            return (
              <figure key={index}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={block.src}
                  {...responsiveImageProps(block.src, "(max-width: 768px) 100vw, 720px")}
                  alt={block.alt}
                  width={size?.width}
                  height={size?.height}
                  loading="lazy"
                  decoding="async"
                />
                {block.caption ? (
                  <figcaption>
                    <RichText text={block.caption} />
                  </figcaption>
                ) : null}
              </figure>
            );
          }
          case "table":
            return (
              <div key={index} className="overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      {block.head.map((cell, cellIndex) => (
                        <th key={cellIndex} scope="col">
                          <RichText text={cell} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex}>
                            <RichText text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "code":
            return (
              <pre
                key={index}
                className="my-6 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 p-4 font-mono text-[13px] leading-relaxed text-slate-100"
              >
                <code>{block.code}</code>
              </pre>
            );
          case "hr":
            return <hr key={index} className="my-8 border-t border-line" />;
          case "ad":
            return showAds ? (
              <div key={index} className="my-8">
                <AdSlot variant="in-content" code={adCodes?.["in-content"]} />
              </div>
            ) : (
              <div
                key={index}
                className="my-8 flex min-h-[250px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400"
              >
                In-article ad slot · fixed height to prevent layout shift
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
