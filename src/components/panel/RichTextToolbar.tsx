"use client";

import {
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  Quote,
  Table,
} from "lucide-react";
import type { ComponentType } from "react";

export type EditorAction =
  | "h2"
  | "h3"
  | "h4"
  | "bold"
  | "italic"
  | "ul"
  | "ol"
  | "quote"
  | "link"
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
    { action: "h2", label: "Heading 2", icon: Heading2 },
    { action: "h3", label: "Heading 3", icon: Heading3 },
    { action: "h4", label: "Heading 4", icon: Heading4 },
  ],
  [
    { action: "bold", label: "Bold", text: "B" },
    { action: "italic", label: "Italic", icon: Italic },
    { action: "link", label: "Insert link", icon: Link },
  ],
  [
    { action: "ul", label: "Bulleted list", icon: List },
    { action: "ol", label: "Numbered list", icon: ListOrdered },
    { action: "quote", label: "Personal thought quote", icon: Quote },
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
        <div key={groupIndex} className="flex items-center gap-1">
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
