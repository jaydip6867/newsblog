"use client";

import { useLocation, useNavigate } from "react-router-dom";
import { useCatalog } from "@/context/CatalogContext";
import { useRouter } from "@/lib/next-compat";
import { useMemo, useRef, useState } from "react";
import {
  Eye,
  ImagePlus,
  LoaderCircle,
  Save,
  Send,
  ShieldCheck,
  Trash,
  Upload,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  markdownToBlocks,
  runSeoChecks,
  slugify,
  tocFromBlocks,
  wordCount,
} from "@/lib/content";
import type { CategoryItem, MediaItem, PostDetail, TagItem } from "@/lib/types";
import { ImagePickerModal } from "@/components/writer/ImagePickerModal";
import { RichTextToolbar, type EditorAction } from "@/components/writer/RichTextToolbar";
import { SeoChecker } from "@/components/writer/SeoChecker";
import { TableBuilderModal } from "@/components/writer/TableBuilderModal";
import { Modal } from "@/components/panel/Modal";

type Props = {
  post: PostDetail | null;
  userId: number;
  categories: CategoryItem[];
  tags: TagItem[];
  media: MediaItem[];
};

export function PostEditor({ post, userId, categories, tags, media }: Props) {
  const router = useRouter();
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useCatalog();
  const isAdminEditor = location.pathname.startsWith("/admin");
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [body, setBody] = useState(post ? post.content.map((block) => blockMarkdown(block)).join("\n\n") : "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [categoryId, setCategoryId] = useState<number>(post?.category.id ?? categories[0]?.id ?? 1);
  const [tagInput, setTagInput] = useState(post?.tags.map((tag) => tag.name).join(", ") ?? "");
  const [featuredImage, setFeaturedImage] = useState(post?.image ?? "");
  const [featuredAlt, setFeaturedAlt] = useState(post?.imageAlt ?? "");
  const [featuredCaption, setFeaturedCaption] = useState(post?.imageCaption ?? "");
  const [featuredFile, setFeaturedFile] = useState<File | null>(null);
  const [featuredPreview, setFeaturedPreview] = useState(post?.image ?? "");
  const [metaTitle, setMetaTitle] = useState(post?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? "");
  const [originality, setOriginality] = useState(Boolean(post));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"write" | "split" | "preview">("split");
  const [imageOpen, setImageOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [insertTarget, setInsertTarget] = useState<"body" | "featured">("body");
  type BodySnapshot = { value: string; start: number; end: number };
  const undoStackRef = useRef<BodySnapshot[]>([]);
  const redoStackRef = useRef<BodySnapshot[]>([]);
  const lastTypedRef = useRef<number>(0);

  function pushUndoSnapshot(snapshot: BodySnapshot) {
    const stack = undoStackRef.current;
    const prev = stack[stack.length - 1];
    if (prev && prev.value === snapshot.value) return;
    stack.push(snapshot);
    if (stack.length > 150) stack.shift();
  }

  function commitBody(nextValue: string, nextStart?: number, nextEnd?: number) {
    const textarea = editorRef.current;
    pushUndoSnapshot({
      value: body,
      start: textarea?.selectionStart ?? body.length,
      end: textarea?.selectionEnd ?? body.length,
    });
    redoStackRef.current = [];
    lastTypedRef.current = 0;
    setBody(nextValue);
    if (textarea && nextStart !== undefined) {
      selectText(textarea, nextStart, nextEnd ?? nextStart);
    }
  }

  function handleBodyChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = event.target.value;
    const now = Date.now();
    const prevStart = Math.max(0, event.target.selectionStart - Math.max(0, next.length - body.length));
    // Group fast character runs, but snapshot on pauses or word/line boundaries
    const insertedChunk = next.slice(Math.max(0, event.target.selectionStart - 1), event.target.selectionStart);
    if (now - lastTypedRef.current > 350 || /[\s.,!?;:\n]/.test(insertedChunk) || Math.abs(next.length - body.length) > 1) {
      pushUndoSnapshot({ value: body, start: prevStart, end: prevStart });
    }
    lastTypedRef.current = now;
    redoStackRef.current = [];
    setBody(next);
  }

  function undoBody() {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    const textarea = editorRef.current;
    redoStackRef.current.push({
      value: body,
      start: textarea?.selectionStart ?? body.length,
      end: textarea?.selectionEnd ?? body.length,
    });
    lastTypedRef.current = 0;
    setBody(prev.value);
    if (textarea) selectText(textarea, prev.start, prev.end);
  }

  function redoBody() {
    const next = redoStackRef.current.pop();
    if (!next) return;
    const textarea = editorRef.current;
    undoStackRef.current.push({
      value: body,
      start: textarea?.selectionStart ?? body.length,
      end: textarea?.selectionEnd ?? body.length,
    });
    lastTypedRef.current = 0;
    setBody(next.value);
    if (textarea) selectText(textarea, next.start, next.end);
  }

  function renumberOrderedLists(text: string, cursorPos: number): { value: string; cursor: number } {
    const lines = text.split("\n");
    let offset = 0;
    let deltaBeforeCursor = 0;
    const counters = new Map<number, number>();
    let inOrdered = false;

    const out = lines.map((line) => {
      const lineStart = offset;
      offset += line.length + 1;
      const trimmed = line.trim();
      if (!trimmed) {
        counters.clear();
        inOrdered = false;
        return line;
      }
      const olMatch = line.match(/^(\s*)(\d+)(\.\s+.*)$/);
      if (olMatch) {
        const indent = olMatch[1];
        const level = Math.floor(indent.replace(/\t/g, "  ").length / 2);
        const oldNum = olMatch[2];
        const rest = olMatch[3];
        if (!inOrdered && level > 0) {
          counters.clear();
        }
        inOrdered = true;
        for (const key of Array.from(counters.keys())) {
          if (key > level) counters.delete(key);
        }
        const nextNum = (counters.get(level) ?? 0) + 1;
        counters.set(level, nextNum);
        const newNum = String(nextNum);
        if (newNum !== oldNum) {
          const numStart = lineStart + indent.length;
          if (numStart < cursorPos) {
            deltaBeforeCursor += newNum.length - oldNum.length;
          }
          return `${indent}${newNum}${rest}`;
        }
        return line;
      }
      const ulMatch = line.match(/^(\s*)[-*]\s+/);
      if (ulMatch && inOrdered) {
        const ulLevel = Math.floor(ulMatch[1].replace(/\t/g, "  ").length / 2);
        if (ulLevel === 0) {
          counters.clear();
          inOrdered = false;
        }
        return line;
      }
      counters.clear();
      inOrdered = false;
      return line;
    });

    return {
      value: out.join("\n"),
      cursor: Math.max(0, cursorPos + deltaBeforeCursor),
    };
  }

  const blocks = useMemo(() => markdownToBlocks(body), [body]);
  const hasFeaturedImage = Boolean(featuredPreview || featuredImage);
  const parsedTags = useMemo(
    () =>
      tagInput
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length >= 2),
    [tagInput],
  );
  const checks = useMemo(
    () =>
      runSeoChecks({
        title,
        metaTitle: metaTitle || title,
        metaDescription,
        content: blocks,
        featuredImage: hasFeaturedImage,
        featuredAlt,
        tagsCount: parsedTags.length,
      }),
    [title, metaTitle, metaDescription, blocks, hasFeaturedImage, featuredAlt, parsedTags.length],
  );
  const words = useMemo(() => wordCount(blocks), [blocks]);
  const toc = useMemo(() => tocFromBlocks(blocks), [blocks]);
  const slugPreview = slug || slugify(title) || "your-post-url";
  const parents = categories.filter((category) => !category.parentId);

  function updateSlug(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugTouched) setSlug(slugify(nextTitle));
  }

  function selectText(textarea: HTMLTextAreaElement, start: number, end: number) {
    window.setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, end);
    }, 0);
  }

  function blockPrefix(prefix: string, placeholder: string) {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = body.slice(start, end) || placeholder;
    const insert = `${prefix}${selected}\n`;
    commitBody(
      body.slice(0, start) + insert + body.slice(end),
      start + prefix.length,
      start + prefix.length + selected.length,
    );
  }

  function wrap(before: string, after: string, placeholder: string) {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = body.slice(start, end) || placeholder;
    const insert = `${before}${selected}${after}`;
    commitBody(
      body.slice(0, start) + insert + body.slice(end),
      start + before.length,
      start + before.length + selected.length,
    );
  }

  function applyListFormat(ordered: boolean) {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = body.slice(start, end);
    const needsLeadingNewline = start > 0 && body[start - 1] !== "\n";
    const prefixNewline = needsLeadingNewline ? "\n" : "";

    if (selected.trim()) {
      const lines = selected.split("\n");
      let counter = 0;
      const formatted = lines
        .map((rawLine) => {
          if (!rawLine.trim()) return "";
          const indentMatch = rawLine.match(/^(\s*)/);
          const indent = indentMatch ? indentMatch[1] : "";
          const cleaned = rawLine.trim().replace(/^([-*]|\d+\.)\s+/, "");
          if (ordered) {
            if (!indent) counter += 1;
            return `${indent}${indent ? "1." : `${counter}.`} ${cleaned}`;
          }
          return `${indent}- ${cleaned}`;
        })
        .join("\n");
      const insert = `${prefixNewline}${formatted}\n`;
      const rawNext = body.slice(0, start) + insert + body.slice(end);
      if (ordered) {
        const renum = renumberOrderedLists(rawNext, start + prefixNewline.length + formatted.length);
        commitBody(renum.value, start + prefixNewline.length, renum.cursor);
      } else {
        commitBody(rawNext, start + prefixNewline.length, start + prefixNewline.length + formatted.length);
      }
      return;
    }

    const template = ordered ? "1. First item\n2. Second item" : "- First item\n- Second item";
    const insert = `${prefixNewline}${template}\n`;
    const rawNext = body.slice(0, start) + insert + body.slice(end);
    const selStart = start + prefixNewline.length + (ordered ? 3 : 2);
    const selEnd = start + prefixNewline.length + (ordered ? 13 : 12);
    if (ordered) {
      const renum = renumberOrderedLists(rawNext, selEnd);
      const delta = renum.cursor - selEnd;
      commitBody(renum.value, selStart + delta, renum.cursor);
    } else {
      commitBody(rawNext, selStart, selEnd);
    }
  }

  function handleEditorKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Reliable Undo / Redo + Word formatting shortcuts (Ctrl+Z/Y/B/I/U/K)
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undoBody();
        return;
      }
      if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redoBody();
        return;
      }
      if (key === "b") {
        event.preventDefault();
        wrap("**", "**", "bold text");
        return;
      }
      if (key === "i") {
        event.preventDefault();
        wrap("*", "*", "italic text");
        return;
      }
      if (key === "u") {
        event.preventDefault();
        wrap("<u>", "</u>", "underlined text");
        return;
      }
      if (key === "k") {
        event.preventDefault();
        wrap("[", "](https://)", "link text");
        return;
      }
    }

    const textarea = event.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = body.lastIndexOf("\n", start - 1) + 1;
    const lineEndIdx = body.indexOf("\n", start);
    const lineEnd = lineEndIdx === -1 ? body.length : lineEndIdx;
    const currentLine = body.slice(lineStart, lineEnd);

    if (event.key === "Tab") {
      const listMatch = currentLine.match(/^(\s*)([-*]|\d+\.)\s+/);
      if (listMatch) {
        event.preventDefault();
        if (event.shiftKey) {
          if (currentLine.startsWith("  ")) {
            const rawNext = body.slice(0, lineStart) + currentLine.slice(2) + body.slice(lineEnd);
            const renum = renumberOrderedLists(rawNext, Math.max(lineStart, start - 2));
            commitBody(renum.value, renum.cursor);
          }
        } else {
          const rawNext = body.slice(0, lineStart) + "  " + currentLine + body.slice(lineEnd);
          const renum = renumberOrderedLists(rawNext, start + 2);
          commitBody(renum.value, renum.cursor);
        }
      }
      return;
    }

    if (event.key === "Enter" && start === end) {
      const ulMatch = currentLine.match(/^(\s*)([-*])\s+(.*)$/);
      const olMatch = currentLine.match(/^(\s*)(\d+)\.\s+(.*)$/);
      if (!ulMatch && !olMatch) return;

      event.preventDefault();
      if (ulMatch) {
        const [, indent, marker, text] = ulMatch;
        if (!text.trim()) {
          commitBody(body.slice(0, lineStart) + body.slice(lineEnd), lineStart);
          return;
        }
        const insert = `\n${indent}${marker} `;
        commitBody(body.slice(0, start) + insert + body.slice(end), start + insert.length);
      } else if (olMatch) {
        const [, indent, numStr, text] = olMatch;
        if (!text.trim()) {
          const rawNext = body.slice(0, lineStart) + body.slice(lineEnd);
          const renum = renumberOrderedLists(rawNext, lineStart);
          commitBody(renum.value, renum.cursor);
          return;
        }
        const nextNum = Number(numStr) + 1;
        const insert = `\n${indent}${nextNum}. `;
        const rawNext = body.slice(0, start) + insert + body.slice(end);
        const renum = renumberOrderedLists(rawNext, start + insert.length);
        commitBody(renum.value, renum.cursor);
      }
    }
  }

  function applyAlign(align: "left" | "center" | "right" | "justify") {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = body.slice(start, end) || "Aligned paragraph";
    const cleaned = selected.replace(/^<p align="(left|center|right|justify)">([\s\S]*?)<\/p>$/i, "$2");
    const insert = `<p align="${align}">${cleaned}</p>`;
    commitBody(body.slice(0, start) + insert + body.slice(end), start + insert.length);
  }

  function shiftIndent(direction: 1 | -1) {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = body.lastIndexOf("\n", start - 1) + 1;
    const lineEndIdx = body.indexOf("\n", end);
    const lineEnd = lineEndIdx === -1 ? body.length : lineEndIdx;
    const blockText = body.slice(lineStart, lineEnd);
    const transformed = blockText
      .split("\n")
      .map((line) => (direction === 1 ? `  ${line}` : line.replace(/^ {1,2}/, "")))
      .join("\n");
    const rawNext = body.slice(0, lineStart) + transformed + body.slice(lineEnd);
    const renum = renumberOrderedLists(rawNext, lineStart + transformed.length);
    commitBody(renum.value, lineStart, renum.cursor);
  }

  function clearFormatting() {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;
    const cleaned = body
      .slice(start, end)
      .replace(/<p align="(?:left|center|right|justify)">([\s\S]*?)<\/p>/gi, "$1")
      .replace(/<\/?(?:u|s|sup|sub|mark|span)(?:\s+[^>]*)?>/gi, "")
      .replace(/\*{1,3}([\s\S]*?)\*{1,3}/g, "$1")
      .replace(/~~([\s\S]*?)~~/g, "$1")
      .replace(/==([\s\S]*?)==/g, "$1")
      .replace(/`([^`]*)`/g, "$1");
    commitBody(body.slice(0, start) + cleaned + body.slice(end), start, start + cleaned.length);
  }

  function applyAction(action: EditorAction) {
    if (action.startsWith("color:")) {
      const color = action.slice(6);
      wrap(`<span style="color:${color}">`, "</span>", "colored text");
      return;
    }
    if (action.startsWith("size:")) {
      const size = action.slice(5);
      wrap(`<span style="font-size:${size}">`, "</span>", "sized text");
      return;
    }
    switch (action) {
      case "undo":
        undoBody();
        break;
      case "redo":
        redoBody();
        break;
      case "clear":
        clearFormatting();
        break;
      case "align-left":
        applyAlign("left");
        break;
      case "align-center":
        applyAlign("center");
        break;
      case "align-right":
        applyAlign("right");
        break;
      case "align-justify":
        applyAlign("justify");
        break;
      case "indent":
        shiftIndent(1);
        break;
      case "outdent":
        shiftIndent(-1);
        break;
      case "checklist":
        blockPrefix("- [ ] ", "Task item");
        break;
      case "h2":
        blockPrefix("## ", "Section heading");
        break;
      case "h3":
        blockPrefix("### ", "Sub-section");
        break;
      case "h4":
        blockPrefix("#### ", "Detail heading");
        break;
      case "bold":
        wrap("**", "**", "bold text");
        break;
      case "italic":
        wrap("*", "*", "italic text");
        break;
      case "underline":
        wrap("<u>", "</u>", "underlined text");
        break;
      case "strike":
        wrap("~~", "~~", "strikethrough text");
        break;
      case "highlight":
        wrap("==", "==", "highlighted text");
        break;
      case "sup":
        wrap("<sup>", "</sup>", "2");
        break;
      case "sub":
        wrap("<sub>", "</sub>", "2");
        break;
      case "code":
        wrap("`", "`", "code");
        break;
      case "codeblock": {
        const textarea = editorRef.current;
        const start = textarea?.selectionStart ?? body.length;
        const end = textarea?.selectionEnd ?? body.length;
        const selected = body.slice(start, end) || "// write code here";
        const block = `\`\`\`js\n${selected}\n\`\`\`\n`;
        commitBody(body.slice(0, start) + block + body.slice(end), start + 6, start + 6 + selected.length);
        break;
      }
      case "hr":
        blockPrefix("\n---\n", "");
        break;
      case "ul":
        applyListFormat(false);
        break;
      case "ol":
        applyListFormat(true);
        break;
      case "quote":
        blockPrefix("> ", "A personal thought, in your own words");
        break;
      case "link":
        wrap("[", "](https://)", "link text");
        break;
      case "table":
        setTableOpen(true);
        break;
      case "ad":
        blockPrefix("[AD]", "");
        break;
      case "image":
        setInsertTarget("body");
        setImageOpen(true);
        break;
      default:
        break;
    }
  }

  function insertTable(tableMarkdown: string) {
    const textarea = editorRef.current;
    const cursor = textarea?.selectionStart ?? body.length;
    const before = body.slice(0, cursor);
    const after = body.slice(cursor);
    const prefix = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const suffix = after && !after.startsWith("\n\n") ? (after.startsWith("\n") ? "\n" : "\n\n") : "\n\n";
    const next = `${before}${prefix}${tableMarkdown}${suffix}${after}`;
    commitBody(next, (before + prefix + tableMarkdown).length);
  }

  function insertImage(image: { src: string; alt: string; caption: string }) {
    if (insertTarget === "featured") {
      setFeaturedImage(image.src);
      setFeaturedAlt(image.alt);
      setFeaturedCaption(image.caption);
      setFeaturedPreview(image.src);
      return;
    }
    const snippet = `\n\n![${image.alt}](${image.src} "${image.caption}")\n`;
    const next = body ? `${body}${snippet}` : snippet.trim();
    commitBody(next, next.length);
  }

  function onFeaturedFile(file: File | null) {
    if (!file) return;
    setFeaturedFile(file);
    const reader = new FileReader();
    reader.onload = () => setFeaturedPreview(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function uploadFeatured(file: File): Promise<string> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const response = await apiFetch("/api/admin/media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl, alt: featuredAlt, caption: featuredCaption, format: "webp" }),
    });
    const data = (await response.json()) as { media?: { url: string }; error?: string };
    if (!response.ok || !data.media) throw new Error(data.error ?? "Upload failed.");
    return data.media.url;
  }

  function removeFeaturedImage() {
    setFeaturedFile(null);
    setFeaturedImage("");
    setFeaturedPreview("");
  }

  function validate(action: "draft" | "submit"): string | null {
    if (action === "draft") {
      if (title.trim().length < 3) return "Add a title of at least three characters to save a draft.";
      return null;
    }
    if (title.trim().length < 5) return "Add a title of at least five characters.";
    if (body.trim().length < 40) return "Add some article content before submitting.";
    if (!categoryId) return "Choose a category and sub-category.";
    if (parsedTags.length === 0) {
      return "Add at least one valid tag in Tags (Keywords for Search) — tags are required.";
    }
    if (!originality) return "Confirm that the article is original work.";
    if (hasFeaturedImage && featuredAlt.trim().length < 3) return "Add alt text to the featured image.";
    return null;
  }

  async function save(action: "draft" | "submit") {
    setError("");
    setMessage("");
    const problem = validate(action);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      let imageUrl = featuredImage;
      if (featuredFile) imageUrl = await uploadFeatured(featuredFile);
      const parsedTags = tagInput
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length >= 2);
      const payload = {
        title: title.trim(),
        slug: slug || slugify(title),
        excerpt: excerpt.trim(),
        content: body,
        categoryId,
        tags: parsedTags,
        featuredImage: imageUrl,
        featuredAlt: featuredAlt.trim(),
        featuredCaption: featuredCaption.trim(),
        metaTitle: metaTitle.trim() || title.trim(),
        metaDescription: metaDescription.trim(),
        authorId: userId,
        ...(action === "submit"
          ? { action: "submit" }
          : !isAdminEditor && post && (post.status === "rejected" || post.status === "pending")
            ? { status: "draft" }
            : {}),
      };
      const response = await apiFetch(post ? `/api/admin/posts?id=${post.id}` : "/api/admin/posts", {
        method: post ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        post?: { id: number; slug: string };
      };
      if (!response.ok) {
        setError(data.error ?? "Could not save the post.");
        return;
      }
      if (featuredFile && imageUrl) {
        setFeaturedImage(imageUrl);
        setFeaturedPreview(imageUrl);
        setFeaturedFile(null);
      }
      await refresh();
      if (action === "submit") {
        const notice = "Article submitted for review! Our editors will take a look shortly.";
        setMessage(notice);
        navigate(isAdminEditor ? "/admin/posts" : "/writer/posts", {
          replace: true,
          state: { notice },
        });
        return;
      }
      if (isAdminEditor && post) {
        const notice = "Post updated successfully.";
        setMessage(notice);
        navigate("/admin/posts", {
          replace: true,
          state: { notice },
        });
        return;
      }
      setMessage(data.message ?? "Draft saved.");
      if (!post && data.post) {
        router.push(`${isAdminEditor ? "/admin/editor" : "/writer/editor"}?post=${data.post.id}`);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Sticky full-width Live Steps / SEO checklist bar directly below navbar */}
      <div className="sticky top-16 z-20 -mx-4 bg-slate-50/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <SeoChecker checks={checks} variant="banner" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <div className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="post-title" className="text-xs font-semibold text-ink">
              Post title <span className="font-normal text-slate-500">— auto-rendered as a single <code>&lt;h1&gt;</code></span>
            </label>
            {post ? <StatusBadge status={post.status} /> : <span className="text-[11px] text-slate-500">New draft</span>}
          </div>
          <input
            id="post-title"
            value={title}
            onChange={(event) => updateSlug(event.target.value)}
            placeholder="A clear, specific title"
            className="mt-2 w-full border-0 border-b border-line bg-transparent pb-2 font-serif text-2xl text-ink placeholder:text-slate-300 focus:border-brand focus:outline-none sm:text-3xl"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="font-mono text-slate-400">meridian.press/blog/</span>
            <input
              value={slugPreview}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(slugify(event.target.value));
              }}
              className="min-w-0 flex-1 rounded border border-transparent bg-slate-50 px-1.5 py-1 font-mono text-xs text-ink focus:border-brand focus:outline-none"
              aria-label="URL slug"
            />
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-ink">Article body</h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] text-slate-500">
                {words} words · {blocks.length} blocks · {toc.length} sections
              </span>
              <div className="flex rounded-md border border-line bg-slate-50 p-0.5 text-[11px] font-semibold">
                {(["write", "split", "preview"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setEditorMode(mode)}
                    className={`cursor-pointer rounded px-2 py-0.5 capitalize transition ${
                      editorMode === mode ? "bg-white text-brand shadow-sm" : "text-slate-500 hover:text-ink"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <RichTextToolbar onAction={applyAction} />
          </div>
          <label htmlFor="post-body" className="sr-only">
            Article body
          </label>
          <div className={`mt-3 grid gap-3 ${editorMode === "split" ? "lg:grid-cols-2" : ""}`}>
            {editorMode !== "preview" ? (
              <textarea
                id="post-body"
                ref={editorRef}
                value={body}
                onChange={handleBodyChange}
                onKeyDown={handleEditorKeyDown}
                rows={22}
                className="w-full resize-y rounded-lg border border-line bg-white p-3 font-mono text-[13px] leading-relaxed text-ink placeholder:text-slate-300 focus:border-brand focus:outline-none"
                placeholder={"## Start with a section\n\nWrite the first paragraph…\n\n- Bullet item\n  - Nested bullet item\n\n- [ ] Checklist item\n\n1. First numbered step\n2. Second numbered step\n\n> Add a personal thought here"}
              />
            ) : null}
            {editorMode !== "write" ? (
              <div
                aria-label="Live formatted document preview"
                className="max-h-[540px] min-h-[260px] overflow-y-auto rounded-lg border border-line bg-canvas p-4"
              >
                {blocks.length ? (
                  <ArticleBody blocks={blocks} showAds={false} />
                ) : (
                  <p className="text-xs italic text-slate-400">
                    Start writing to see your live formatted Word-style preview here.
                  </p>
                )}
              </div>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Word shortcuts: <code>Ctrl+B</code> bold, <code>Ctrl+I</code> italic, <code>Ctrl+U</code> underline,{" "}
            <code>Ctrl+K</code> link, <code>Ctrl+Z</code>/<code>Y</code> undo/redo, <code>Tab</code> indent lists.
          </p>
        </div>

        <div className="card p-4 sm:p-5">
          <h2 className="text-xs font-semibold text-ink">Excerpt</h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Shown on cards and at the top of the article. Aim for 150–180 characters.
          </p>
          <label htmlFor="post-excerpt" className="sr-only">
            Excerpt
          </label>
          <textarea
            id="post-excerpt"
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            rows={3}
            className="field mt-3 resize-y"
            placeholder="One clear sentence about what this article covers."
          />
        </div>
      </div>

      <div className="space-y-4 xl:sticky xl:top-[225px] xl:self-start">
        <div className="card p-4">
          <h2 className="text-xs font-semibold text-ink">Publication</h2>
          <div className="mt-3">
            <label htmlFor="post-category" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Category &amp; sub-category
            </label>
            <select
              id="post-category"
              value={categoryId}
              onChange={(event) => setCategoryId(Number(event.target.value))}
              className="field"
            >
              {parents.map((parent) => (
                <optgroup key={parent.id} label={parent.name}>
                  <option value={parent.id}>{parent.name} (parent)</option>
                  {categories
                    .filter((category) => category.parentId === parent.id)
                    .map((child) => (
                      <option key={child.id} value={child.id}>
                        {child.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="mt-3">
            <label htmlFor="post-tags" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Tags (Keywords for Search) <span className="text-red-600">*</span>
            </label>
            <input
              id="post-tags"
              required
              aria-required="true"
              aria-invalid={parsedTags.length === 0}
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              className={`field ${parsedTags.length === 0 ? "border-red-300 focus:border-red-500" : ""}`}
              placeholder="seo, writing, slow-living"
            />
            <p className={`mt-1 text-[10px] ${parsedTags.length === 0 ? "font-medium text-red-600" : "text-slate-500"}`}>
              {parsedTags.length === 0
                ? "Required: add at least one keyword tag (min 2 chars), separated by commas."
                : `${parsedTags.length} tag(s) ready · `}
              {parsedTags.length > 0 && tags.length
                ? `Available: ${tags.slice(0, 5).map((tag) => tag.name).join(", ")}`
                : ""}
            </p>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-ink">Featured image</h2>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">
              WebP
            </span>
          </div>
          {featuredPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={featuredPreview}
              alt={featuredAlt || "Featured image preview"}
              className="mt-3 aspect-[16/10] w-full rounded-lg border border-line object-cover"
            />
          ) : (
            <div className="mt-3 flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-slate-50 text-slate-400">
              <ImagePlus className="h-5 w-5" />
              <span className="text-[11px]">No image yet</span>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="btn btn-secondary cursor-pointer text-xs">
              <Upload className="h-3.5 w-3.5" />
              Upload
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => onFeaturedFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setInsertTarget("featured");
                setImageOpen(true);
              }}
              className="btn btn-secondary text-xs"
            >
              Choose from library
            </button>
            {hasFeaturedImage ? (
              <button
                type="button"
                onClick={removeFeaturedImage}
                className="btn btn-danger text-xs"
              >
                <Trash className="h-3.5 w-3.5" />
                Remove
              </button>
            ) : null}
          </div>
          <p className="mt-2 text-[10px] text-slate-500">Uploads are converted to WebP automatically.</p>
          <div className="mt-3 space-y-2">
            <div>
              <label htmlFor="featured-alt" className="mb-1 block text-[11px] font-semibold text-slate-500">
                Alt text <span className="text-red-600">*</span>
              </label>
              <input
                id="featured-alt"
                value={featuredAlt}
                onChange={(event) => setFeaturedAlt(event.target.value)}
                className="field"
                placeholder="Describe the image"
              />
            </div>
            <div>
              <label htmlFor="featured-caption" className="mb-1 block text-[11px] font-semibold text-slate-500">
                Caption
              </label>
              <input
                id="featured-caption"
                value={featuredCaption}
                onChange={(event) => setFeaturedCaption(event.target.value)}
                className="field"
                placeholder="Optional figcaption"
              />
            </div>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="text-xs font-semibold text-ink">Search settings</h2>
          <div className="mt-3 space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="meta-title" className="text-[11px] font-semibold text-slate-500">
                  Meta title
                </label>
                <span className="text-[10px] text-slate-400">{metaTitle.length || title.length}/60</span>
              </div>
              <input
                id="meta-title"
                value={metaTitle}
                onChange={(event) => setMetaTitle(event.target.value)}
                className="field"
                placeholder={title || "Meta title"}
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="meta-description" className="text-[11px] font-semibold text-slate-500">
                  Meta description
                </label>
                <span className="text-[10px] text-slate-400">{metaDescription.length}/160</span>
              </div>
              <textarea
                id="meta-description"
                value={metaDescription}
                onChange={(event) => setMetaDescription(event.target.value)}
                rows={3}
                className="field resize-y"
                placeholder="A summary for search results (120–155 characters)."
              />
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-white p-3">
          <input
            type="checkbox"
            checked={originality}
            onChange={(event) => setOriginality(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-line text-brand focus:ring-brand"
          />
          <span className="text-[11px] leading-relaxed text-ink">
            <span className="font-semibold">Originality confirmation.</span> I confirm this article is my
            own work, does not reproduce another source, and that all images are licensed or created by me.
          </span>
        </label>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700" role="status">
            {message}
          </p>
        ) : null}

        <div className="space-y-2">
          <button type="button" onClick={() => setPreviewOpen(true)} className="btn btn-secondary w-full cursor-pointer">
            <Eye className="h-4 w-4" />
            Preview article
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => save("draft")}
              disabled={busy}
              className="btn btn-secondary cursor-pointer disabled:cursor-not-allowed"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save as draft
            </button>
            <button
              type="button"
              onClick={() => save("submit")}
              disabled={busy}
              className="btn btn-primary cursor-pointer disabled:cursor-not-allowed"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit for review
            </button>
          </div>
          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Writers cannot publish directly. Submissions go to an editor for review.
          </p>
        </div>
      </div>

      <TableBuilderModal
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        onInsert={insertTable}
      />

      <ImagePickerModal
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        images={media}
        onSelect={insertImage}
      />

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Article preview"
        description="This is how the post renders with semantic HTML."
        wide
      >
        <div className="rounded-xl border border-line bg-canvas p-5 sm:p-8">
          <p className="eyebrow">
            {categories.find((category) => category.id === categoryId)?.name ?? "Uncategorised"}
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-tight text-ink">{title || "Untitled post"}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{excerpt}</p>
          <p className="mt-3 text-[11px] text-slate-500">
            {userId ? "By you" : ""} · {words} words · {checks.length} SEO checks
          </p>
          <div className="my-6 border-t border-line" />
          {blocks.length ? (
            <ArticleBody blocks={blocks} showAds={false} />
          ) : (
            <p className="text-sm text-slate-500">Start writing to see the preview.</p>
          )}
        </div>
      </Modal>
      </div>
    </div>
  );
}

function blockMarkdown(block: import("@/lib/content").Block): string {
  switch (block.type) {
    case "h2":
      return `## ${block.text}`;
    case "h3":
      return `### ${block.text}`;
    case "h4":
      return `#### ${block.text}`;
    case "p":
      return block.align ? `<p align="${block.align}">${block.text}</p>` : block.text;
    case "ul":
      return block.items
        .map((item) => (/^\s+([-*]|\d+\.)\s+/.test(item) ? item : `- ${item}`))
        .join("\n");
    case "ol": {
      let rootNum = 0;
      return block.items
        .map((item) => {
          if (/^\s+([-*]|\d+\.)\s+/.test(item)) return item;
          rootNum += 1;
          return `${rootNum}. ${item}`;
        })
        .join("\n");
    }
    case "quote":
      return `> ${block.text}`;
    case "image":
      return `![${block.alt}](${block.src}${block.caption ? ` "${block.caption}"` : ""})`;
    case "table":
      return [
        `| ${block.head.join(" | ")} |`,
        `| ${block.head.map(() => "---").join(" | ")} |`,
        ...block.rows.map((row) => `| ${row.join(" | ")} |`),
      ].join("\n");
    case "code":
      return `\`\`\`${block.language ?? ""}\n${block.code}\n\`\`\``;
    case "hr":
      return "---";
    case "ad":
      return "[AD]";
    default:
      return "";
  }
}
