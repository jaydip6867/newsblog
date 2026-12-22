"use client";

import {
  Code,
  Heading2,
  Heading3,
  Heading4,
  Highlighter,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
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
  | "code"
  | "codeblock"
  | "link"
  | "ul"
  | "ol"
  | "quote"
  | "hr"
  | "image"
  | "table"
  | "ad";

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
    { action: "bold", label: "Bold", text: "B" },
    { action: "italic", label: "Italic", icon: Italic },
    { action: "underline", label: "Underline", icon: Underline },
    { action: "strike", label: "Strikethrough", icon: Strikethrough },
    { action: "highlight", label: "Highlight", icon: Highlighter },
    { action: "sup", label: "Superscript", icon: Superscript },
    { action: "sub", label: "Subscript", icon: Subscript },
  ],
  [
    { action: "code", label: "Inline code", icon: Code },
    { action: "codeblock", label: "Code block", icon: SquareCode },
    { action: "link", label: "Insert link", icon: Link },
  ],
  [
    { action: "ul", label: "Bulleted list", icon: List },
    { action: "ol", label: "Numbered list", icon: ListOrdered },
    { action: "quote", label: "Personal thought quote", icon: Quote },
    { action: "hr", label: "Horizontal divider", icon: Minus },
  ],
  [
    { action: "image", label: "Insert image with alt text", icon: ImagePlus },
    { action: "table", label: "Insert table", icon: Table },
    { action: "ad", label: "Insert in-article ad slot", text: "AD" },
  ],
];

export function RichTextToolbar({ onAction }: { onAction: (action: EditorAction) => void }) {
  return (
    <div
      role="toolbar"
      aria-label="Content formatting"
      className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-slate-50 p-1.5"
    >
      {GROUPS.map((group, groupIndex) => (
        <div key={groupIndex} className="flex flex-wrap items-center gap-0.5">
          {groupIndex > 0 ? <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" /> : null}
          {group.map((button) => {
            const Icon = button.icon;
            return (
              <button
                key={button.action}
                type="button"
                onClick={() => onAction(button.action)}
                title={button.label}
                aria-label={button.label}
                className="inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-brand hover:shadow-sm"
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
