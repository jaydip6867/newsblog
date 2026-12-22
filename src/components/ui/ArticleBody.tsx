import type { Block } from "@/lib/content";
import { assignHeadingIds } from "@/lib/content";
import { imageSize, responsiveImageProps } from "@/lib/image-dimensions";
import { AdSlot } from "./AdSlot";
import { RichText } from "./RichText";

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
              <h2 key={index} id={headingIds.get(index)}>
                <RichText text={block.text} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={index} id={headingIds.get(index)}>
                <RichText text={block.text} />
              </h3>
            );
          case "h4":
            return <h4 key={index}>{block.text}</h4>;
          case "p":
            return (
              <p key={index}>
                <RichText text={block.text} />
              </p>
            );
          case "ul":
            return (
              <ul key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <RichText text={item} />
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <RichText text={item} />
                  </li>
                ))}
              </ol>
            );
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
                {block.caption ? <figcaption>{block.caption}</figcaption> : null}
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
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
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
