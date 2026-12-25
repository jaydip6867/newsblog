import { blocksToPlainText } from "@/lib/content";
import type { Catalog, PostDetail } from "@/lib/types";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\u0a80-\u0aff\s]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((word) => word.length >= 2);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const maxDist = Math.max(a.length, b.length);
  if (Math.abs(a.length - b.length) > 2) return maxDist;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

function isFuzzyMatch(queryToken: string, candidateToken: string): boolean {
  if (candidateToken === queryToken) return true;
  if (candidateToken.includes(queryToken) || (queryToken.length >= 4 && queryToken.includes(candidateToken))) {
    return true;
  }
  if (queryToken.length >= 4 && candidateToken.length >= 4) {
    const allowed = queryToken.length >= 6 ? 2 : 1;
    return levenshtein(queryToken, candidateToken) <= allowed;
  }
  return false;
}

function postCorpus(post: PostDetail) {
  const title = normalize(post.title);
  const excerpt = normalize(post.excerpt ?? "");
  const category = normalize(
    `${post.category.name} ${post.parentCategory?.name ?? ""}`,
  );
  const tags = normalize((post.tags ?? []).map((t) => t.name).join(" "));
  const author = normalize(post.author.name);
  const body = normalize(blocksToPlainText(post.content));
  const full = `${title} ${category} ${tags} ${excerpt} ${author} ${body}`;
  const tokens = Array.from(new Set(full.split(" ").filter((w) => w.length >= 2)));
  const titleTokens = title.split(" ").filter((w) => w.length >= 2);
  return { title, excerpt, category, tags, author, body, full, tokens, titleTokens };
}

export function searchPostsWithSimilar(
  posts: PostDetail[],
  rawQuery: string,
): { exact: PostDetail[]; similar: PostDetail[] } {
  const needle = normalize(rawQuery);
  if (!needle) return { exact: posts, similar: [] };
  const queryTokens = tokenize(needle);

  const scored = posts.map((post) => {
    const c = postCorpus(post);
    let score = 0;
    let exactPhrase = false;
    let matchedTokens = 0;

    if (c.title.includes(needle)) {
      score += 120;
      exactPhrase = true;
    } else if (c.category.includes(needle) || c.tags.includes(needle)) {
      score += 75;
      exactPhrase = true;
    } else if (c.excerpt.includes(needle)) {
      score += 55;
      exactPhrase = true;
    } else if (c.author.includes(needle) || c.body.includes(needle)) {
      score += 40;
      exactPhrase = true;
    }

    for (const qt of queryTokens) {
      if (c.titleTokens.some((tt) => tt.startsWith(qt))) {
        score += 30;
        matchedTokens += 1;
      } else if (c.category.includes(qt) || c.tags.includes(qt)) {
        score += 22;
        matchedTokens += 1;
      } else if (c.full.includes(qt)) {
        score += 14;
        matchedTokens += 1;
      } else if (c.tokens.some((ct) => isFuzzyMatch(qt, ct))) {
        score += 10;
        matchedTokens += 1;
      }
    }

    const isExact = exactPhrase || (queryTokens.length > 0 && matchedTokens === queryTokens.length && c.full.includes(queryTokens[0]));
    return { post, score, isExact, matchedTokens };
  });

  const exact = scored
    .filter((entry) => entry.isExact)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.post);

  const exactIds = new Set(exact.map((p) => p.id));
  const exactCats = new Set(exact.map((p) => p.category.id));
  const exactParents = new Set(
    exact.map((p) => p.parentCategory?.id ?? p.category.id),
  );
  const exactTagIds = new Set(
    exact.flatMap((p) => (p.tags ?? []).map((t) => t.id)),
  );

  const similarScored = scored
    .filter((entry) => !exactIds.has(entry.post.id))
    .map((entry) => {
      let simScore = entry.score;
      const p = entry.post;
      if (exactCats.has(p.category.id)) simScore += 18;
      else if (exactParents.has(p.parentCategory?.id ?? p.category.id)) simScore += 10;
      if ((p.tags ?? []).some((t) => exactTagIds.has(t.id))) simScore += 12;
      return { post: p, simScore };
    })
    .filter((entry) => entry.simScore > 0)
    .sort((a, b) => b.simScore - a.simScore)
    .slice(0, 6);

  return {
    exact,
    similar: similarScored.map((entry) => entry.post),
  };
}

export type SearchSuggestions = {
  keywords: string[];
  articles: { id: number; title: string; slug: string; category: string }[];
};

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "into", "over",
  "than", "more", "most", "about", "how", "why", "what", "when", "where", "who",
  "are", "was", "were", "have", "has", "had", "not", "but", "you", "our", "all",
]);

export function getSearchSuggestions(
  catalog: Catalog | null,
  posts: PostDetail[],
  rawQuery: string,
): SearchSuggestions {
  if (!catalog) return { keywords: [], articles: [] };
  const needle = normalize(rawQuery);
  const queryTokens = tokenize(needle);

  // Build candidate keyword pool from categories, tags, and meaningful title words
  const phrasePool = new Map<string, string>();
  const addPhrase = (raw: string) => {
    const clean = raw.trim();
    if (clean.length < 2) return;
    const key = normalize(clean);
    if (!key || STOP_WORDS.has(key)) return;
    if (!phrasePool.has(key)) phrasePool.set(key, clean);
  };

  for (const cat of catalog.categories) addPhrase(cat.name);
  for (const tag of catalog.tags) addPhrase(tag.name);
  for (const post of posts) {
    for (const word of post.title.split(/\s+/)) {
      const cleaned = word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
      if (cleaned.length >= 3 && !STOP_WORDS.has(cleaned.toLowerCase())) {
        addPhrase(cleaned);
      }
    }
  }

  let keywords: string[] = [];
  if (!needle) {
    // Helpful default suggestions when user focuses empty search bar
    keywords = [
      ...catalog.categories.slice(0, 4).map((c) => c.name),
      ...catalog.tags.slice(0, 4).map((t) => t.name),
    ];
    const seen = new Set<string>();
    keywords = keywords.filter((k) => {
      const key = k.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  } else {
    const ranked = [...phrasePool.entries()]
      .map(([key, display]) => {
        let score = 0;
        if (key === needle) score += 100;
        else if (key.startsWith(needle)) score += 60;
        else if (key.includes(needle)) score += 35;
        else if (queryTokens.some((qt) => key.startsWith(qt) || isFuzzyMatch(qt, key))) {
          score += 18;
        }
        return { display, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.display.localeCompare(b.display))
      .slice(0, 6);
    keywords = ranked.map((r) => r.display);
  }

  const { exact, similar } = needle
    ? searchPostsWithSimilar(posts, rawQuery)
    : { exact: [], similar: [] };
  const combined = [...exact, ...similar].slice(0, 4);

  return {
    keywords,
    articles: combined.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      category: p.category.name,
    })),
  };
}
