import { useEffect } from "react";

type SeoOptions = {
  title: string;
  description?: string;
  image?: string | null;
  type?: "website" | "article";
  path?: string;
};

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(url: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", url);
}

export function usePageSeo({ title, description, image, type = "website", path }: SeoOptions) {
  useEffect(() => {
    const fullTitle = title.includes("Meridian Press") ? title : `${title} — Meridian Press`;
    document.title = fullTitle;
    const origin = window.location.origin;
    const canonical = `${origin}${path ?? window.location.pathname}`;
    const desc =
      description?.trim() ||
      "An independent editorial publication covering technology, personal thoughts, lifestyle, and business.";
    const imgUrl = image
      ? image.startsWith("http")
        ? image
        : `${origin}${image.startsWith("/") ? image : `/${image}`}`
      : `${origin}/images/workspace.webp`;

    setMeta("name", "description", desc);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:type", type);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", imgUrl);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", desc);
    setMeta("name", "twitter:image", imgUrl);
    setCanonical(canonical);
  }, [title, description, image, type, path]);
}
