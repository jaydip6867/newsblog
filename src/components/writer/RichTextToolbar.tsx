"use client";

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Code,
  Eraser,
  Heading2,
  Heading3,
  Heading4,
  Highlighter,
  ImagePlus,
  Indent,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Outdent,
  Palette,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Underline,
  Undo2,
} from "lucide-react";
import type { ComponentType } from "react";

export type EditorAction =
  | "undo"
  | "redo"
  | "h2"
  | "h3"
  | "h4"
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "highlight"
  | "sup"
  | "sub"
  | "clear"
  | "align-left"
  | "align-center"
  | "align-right"
  | "align-justify"
  | "indent"
  | "outdent"
  | "code"
  | "codeblock"
  | "link"
  | "ul"
  | "ol"
  | "checklist"
  | "quote"
  | "hr"
  | "image"
  | "table"
  | "ad"
  | `color:${string}`
  | `size:${string}`;

type ButtonDef = {
  action: EditorAction;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  text?: string;
};

const GROUPS: ButtonDef[][] = [
  [
    { action: "undo", label: "Undo (Ctrl+Z)", icon: Undo2 },
    { action: "redo", label: "Redo (Ctrl+Y)", icon: Redo2 },
  ],
  [
    { action: "h2", label: "Heading 2", icon: Heading2 },
    { action: "h3", label: "Heading 3", icon: Heading3 },
    { action: "h4", label: "Heading 4", icon: Heading4 },
  ],
  [
    { action: "bold", label: "Bold (Ctrl+B)", text: "B" },
    { action: "italic", label: "Italic (Ctrl+I)", icon: Italic },
    { action: "underline", label: "Underline (Ctrl+U)", icon: Underline },
    { action: "strike", label: "Strikethrough", icon: Strikethrough },
    { action: "highlight", label: "Highlight", icon: Highlighter },
    { action: "sup", label: "Superscript", icon: Superscript },
    { action: "sub", label: "Subscript", icon: Subscript },
    { action: "clear", label: "Clear formatting", icon: Eraser },
  ],
  [
    { action: "align-left", label: "Align left", icon: AlignLeft },
    { action: "align-center", label: "Align center", icon: AlignCenter },
    { action: "align-right", label: "Align right", icon: AlignRight },
    { action: "align-justify", label: "Justify", icon: AlignJustify },
  ],
  [
    { action: "ul", label: "Bulleted list", icon: List },
    { action: "ol", label: "Numbered list", icon: ListOrdered },
    { action: "checklist", label: "Checklist", icon: ListChecks },
    { action: "indent", label: "Increase indent", icon: Indent },
    { action: "outdent", label: "Decrease indent", icon: Outdent },
  ],
  [
    { action: "code", label: "Inline code", icon: Code },
    { action: "codeblock", label: "Code block", icon: SquareCode },
    { action: "link", label: "Insert link (Ctrl+K)", icon: Link },
    { action: "quote", label: "Personal thought quote", icon: Quote },
    { action: "hr", label: "Horizontal divider", icon: Minus },
  ],
  [
    { action: "image", label: "Insert image with alt text", icon: ImagePlus },
    { action: "table", label: "Insert table", icon: Table },
    { action: "ad", label: "Insert in-article ad slot", text: "AD" },
  ],
];

const TEXT_COLORS = ["#0f172a", "#1d4ed8", "#dc2626", "#15803d", "#b45309", "#7c3aed"];
const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px"];

export function RichTextToolbar({ onAction }: { onAction: (action: EditorAction) => void }) {
  return (
    <div
      role="toolbar"
      aria-label="Content formatting"
      className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-slate-50 p-1.5"
    >
      <div className="flex items-center gap-1 pr-1">
        <select
          defaultValue=""
          aria-label="Font size"
          onChange={(e) => {
            if (!e.target.value) return;
            onAction(`size:${e.target.value}`);
            e.target.value = "";
          }}
          className="h-7 cursor-pointer rounded-md border border-line bg-white px-1.5 text-[11px] font-semibold text-slate-700 focus:border-brand focus:outline-none"
        >
          <option value="">Size</option>
          {FONT_SIZES.map((sz) => (
            <option key={sz} value={sz}>
              {sz}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-0.5 rounded-md border border-line bg-white px-1 py-0.5">
          <Palette className="mr-0.5 h-3 w-3 text-slate-500" aria-hidden="true" />
          {TEXT_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onAction(`color:${hex}`)}
              title={`Text color ${hex}`}
              aria-label={`Text color ${hex}`}
              className="h-4 w-4 cursor-pointer rounded-sm border border-black/10 transition hover:scale-110"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {GROUPS.map((group, groupIndex) => (
        <div key={groupIndex} className="flex flex-wrap items-center gap-0.5">
          <span className="mx-0.5 h-5 w-px bg-line" aria-hidden="true" />
          {group.map((button) => {
            const Icon = button.icon;
            return (
              <button
                key={button.action}
                type="button"
                onClick={() => onAction(button.action)}
                title={button.label}
                aria-label={button.label}
                className="inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-brand hover:shadow-sm"
              >
                {Icon ? <Icon className="h-3.5 w-3.5" /> : button.text}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
