import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api";
import type { Block } from "@/lib/content";

export type LangCode = "en" | "hi" | "gu";

export const LANGUAGES: readonly { code: LangCode; label: string; title: string }[] = [
  { code: "en", label: "EN", title: "English" },
  { code: "hi", label: "हिं", title: "हिन्दी" },
  { code: "gu", label: "ગુ", title: "ગુજરાતી" },
];

const UI_STRINGS = {
  en: {
    latestBrief: "Latest brief",
    editorialPolicy: "Editorial Policy",
    contribute: "Contribute",
    about: "About",
    contact: "Contact",
    searchPlaceholder: "Search articles",
    writeLogin: "Write / Login",
    writer: "Writer",
    adminLogin: "Admin Login",
    admin: "Admin",
    all: "All",
    leadStory: "Lead Story",
    by: "By",
    minRead: "min read",
    minBrief: "min brief",
    quickSnippets: "Quick Snippets",
    openNewsroom: "Open Newsroom",
    publishWithUs: "Publish with Us",
    publishDesc:
      "Submit considered essays, reporting, and practical guides directly to our editorial review desk.",
    openWriterPanel: "Open Writer Panel",
    editorsSpotlight: "Editor's Spotlight",
    featured: "Featured",
    latestStories: "Latest Stories",
    browseArchive: "Browse Archive",
    moreIn: "More in",
    sections: "Sections",
    complianceInfo: "Compliance & Info",
    aboutUs: "About Us",
    contactUs: "Contact Us",
    privacyPolicy: "Privacy Policy",
    terms: "Terms of Service",
    disclaimer: "Disclaimer",
    platformSeo: "Platform & SEO",
    writerPanel: "Writer Panel",
    adminPanel: "Admin Panel",
    dynamicSitemap: "Dynamic Sitemap",
    robotsTxt: "Robots.txt",
    allRightsReserved: "All rights reserved.",
    footerDesc:
      "Ideas, carefully considered. An independent editorial publication covering technology, money, health, and personal perspectives.",
    published: "Published",
    updated: "Updated",
    reads: "reads",
    tags: "Tags",
    relatedArticles: "Related articles",
    translating: "Translating…",
  },
  hi: {
    latestBrief: "ताज़ा संक्षेप",
    editorialPolicy: "संपादकीय नीति",
    contribute: "योगदान करें",
    about: "हमारे बारे में",
    contact: "संपर्क करें",
    searchPlaceholder: "लेख खोजें",
    writeLogin: "लिखें / लॉगिन",
    writer: "लेखक",
    adminLogin: "एडमिन लॉगिन",
    admin: "एडमिन",
    all: "सभी",
    leadStory: "मुख्य समाचार",
    by: "द्वारा",
    minRead: "मिनट पढ़ें",
    minBrief: "मिनट संक्षेप",
    quickSnippets: "त्वरित झलक",
    openNewsroom: "ओपन न्यूज़ रूम",
    publishWithUs: "हमारे साथ प्रकाशित करें",
    publishDesc:
      "विचारशील निबंध, रिपोर्टिंग और व्यावहारिक गाइड सीधे हमारे संपादकीय समीक्षा डेस्क को भेजें।",
    openWriterPanel: "राइटर पैनल खोलें",
    editorsSpotlight: "संपादक की पसंद",
    featured: "विशेष",
    latestStories: "नवीनतम लेख",
    browseArchive: "संग्रह देखें",
    moreIn: "और पढ़ें:",
    sections: "श्रेणियाँ",
    complianceInfo: "नियम और जानकारी",
    aboutUs: "हमारे बारे में",
    contactUs: "संपर्क करें",
    privacyPolicy: "गोपनीयता नीति",
    terms: "सेवा की शर्तें",
    disclaimer: "अस्वीकरण",
    platformSeo: "प्लेटफ़ॉर्म और SEO",
    writerPanel: "राइटर पैनल",
    adminPanel: "एडमिन पैनल",
    dynamicSitemap: "डायनामिक साइटमैप",
    robotsTxt: "Robots.txt",
    allRightsReserved: "सर्वाधिकार सुरक्षित।",
    footerDesc:
      "विचार, सावधानी से सोचे गए। तकनीक, वित्त, स्वास्थ्य और व्यक्तिगत दृष्टिकोण पर एक स्वतंत्र प्रकाशन।",
    published: "प्रकाशित",
    updated: "अद्यतन",
    reads: "बार पढ़ा गया",
    tags: "टैग",
    relatedArticles: "संबंधित लेख",
    translating: "अनुवाद हो रहा है…",
  },
  gu: {
    latestBrief: "તાજા સમાચાર",
    editorialPolicy: "સંપાદકીય નીતિ",
    contribute: "યોગદાન આપો",
    about: "અમારા વિશે",
    contact: "સંપર્ક કરો",
    searchPlaceholder: "લેખ શોધો",
    writeLogin: "લખો / લૉગિન",
    writer: "લેખક",
    adminLogin: "એડમિન લૉગિન",
    admin: "એડમિન",
    all: "બધા",
    leadStory: "મુખ્ય સમાચાર",
    by: "દ્વારા",
    minRead: "મિનિટ વાંચન",
    minBrief: "મિનિટ સંક્ષેપ",
    quickSnippets: "ઝડપી અંશ",
    openNewsroom: "ઓપન ન્યૂઝરૂમ",
    publishWithUs: "અમારી સાથે પ્રકાશિત કરો",
    publishDesc:
      "વિચારપૂર્ણ નિબંધો, રિપોર્ટિંગ અને વ્યવહારુ માર્ગદર્શિકાઓ સીધા અમારા સંપાદકીય ડેસ્ક પર મોકલો.",
    openWriterPanel: "રાઇટર પેનલ ખોલો",
    editorsSpotlight: "સંપાદકની પસંદગી",
    featured: "વિશેષ",
    latestStories: "તાજેતરના લેખો",
    browseArchive: "આર્કાઇવ જુઓ",
    moreIn: "વધુ વાંચો:",
    sections: "વિભાગો",
    complianceInfo: "નિયમો અને માહિતી",
    aboutUs: "અમારા વિશે",
    contactUs: "સંપર્ક કરો",
    privacyPolicy: "ગોપનીયતા નીતિ",
    terms: "સેવાની શરતો",
    disclaimer: "અસ્વીકરણ",
    platformSeo: "પ્લેટફોર્મ અને SEO",
    writerPanel: "રાઇટર પેનલ",
    adminPanel: "એડમિન પેનલ",
    dynamicSitemap: "ડાયનેમિક સાઇટમેપ",
    robotsTxt: "Robots.txt",
    allRightsReserved: "સર્વ હક અબાધિત.",
    footerDesc:
      "વિચારો, કાળજીપૂર્વક વિચારેલા. ટેકનોલોજી, નાણાં, આરોગ્ય અને વ્યક્તિગત દ્રષ્ટિકોણ પર એક સ્વતંત્ર પ્રકાશન.",
    published: "પ્રકાશિત",
    updated: "અપડેટેડ",
    reads: "વાંચન",
    tags: "ટૅગ્સ",
    relatedArticles: "સંબંધિત લેખો",
    translating: "અનુવાદ થઈ રહ્યો છે…",
  },
} as const;

export type UiStrings = (typeof UI_STRINGS)["en"];

type LanguageContextValue = {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  t: UiStrings;
  tx: (text: string) => string;
  txBlocks: (blocks: Block[]) => Block[];
  ensureTranslated: (texts: string[]) => Promise<void>;
  translating: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadLocalCache(target: "hi" | "gu"): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`meridian_tx_${target}`);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => {
    if (typeof window === "undefined") return "en";
    const saved = window.localStorage.getItem("meridian_lang");
    return saved === "hi" || saved === "gu" ? saved : "en";
  });
  const [cache, setCache] = useState<Record<string, Record<string, string>>>(() => ({
    hi: loadLocalCache("hi"),
    gu: loadLocalCache("gu"),
  }));
  const [translating, setTranslating] = useState(false);

  const pendingRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<number | null>(null);
  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((code: LangCode) => {
    setLangState(code);
    window.localStorage.setItem("meridian_lang", code);
    document.documentElement.lang = code;
  }, []);

  const ensureTranslated = useCallback(
    async (texts: string[]) => {
      if (lang === "en") return;
      const target = lang;
      const existing = cacheRef.current[target] ?? {};
      const missing = Array.from(
        new Set(texts.map((s) => s.trim()).filter((s) => s && !existing[s])),
      );
      if (!missing.length) return;

      setTranslating(true);
      try {
        const res = await apiFetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target, texts: missing }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { map?: Record<string, string> };
        if (data.map) {
          setCache((prev) => {
            const merged = { ...(prev[target] ?? {}), ...data.map };
            try {
              window.localStorage.setItem(`meridian_tx_${target}`, JSON.stringify(merged));
            } catch {}
            return { ...prev, [target]: merged };
          });
        }
      } finally {
        setTranslating(false);
      }
    },
    [lang],
  );

  const flushPending = useCallback(() => {
    const batch = Array.from(pendingRef.current);
    pendingRef.current.clear();
    if (batch.length) {
      void ensureTranslated(batch);
    }
  }, [ensureTranslated]);

  const tx = useCallback(
    (text: string): string => {
      if (!text || lang === "en") return text;
      const trimmed = text.trim();
      if (!trimmed) return text;
      const hit = cache[lang]?.[trimmed];
      if (hit) return hit;

      if (!pendingRef.current.has(trimmed)) {
        pendingRef.current.add(trimmed);
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(flushPending, 25);
      }
      return text;
    },
    [lang, cache, flushPending],
  );

  const txBlocks = useCallback(
    (blocks: Block[]): Block[] => {
      if (lang === "en") return blocks;
      return blocks.map((block) => {
        if (block.type === "p" || block.type === "h2" || block.type === "h3" || block.type === "h4") {
          return { ...block, text: tx(block.text) };
        }
        if (block.type === "quote") {
          return {
            ...block,
            text: tx(block.text),
            cite: block.cite ? tx(block.cite) : undefined,
          };
        }
        if (block.type === "ul" || block.type === "ol") {
          return { ...block, items: block.items.map((item) => tx(item)) };
        }
        if (block.type === "table") {
          return {
            ...block,
            head: block.head.map((h) => tx(h)),
            rows: block.rows.map((row) => row.map((cell) => tx(cell))),
          };
        }
        if (block.type === "image") {
          return {
            ...block,
            alt: tx(block.alt),
            caption: tx(block.caption),
          };
        }
        return block;
      });
    },
    [lang, tx],
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: UI_STRINGS[lang] as UiStrings,
        tx,
        txBlocks,
        ensureTranslated,
        translating,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
