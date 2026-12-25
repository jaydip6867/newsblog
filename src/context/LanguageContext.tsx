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
    home: "Home",
    latestBrief: "Latest brief",
    editorialPolicy: "Editorial Policy",
    contribute: "Contribute",
    about: "About",
    contact: "Contact",
    opinion: "Opinion",
    search: "Search",
    searchPlaceholder: "Search articles",
    searchBoxPlaceholder: "Search articles, authors or topics",
    writeLogin: "Write / Login",
    writer: "Writer",
    adminLogin: "Admin Login",
    admin: "Admin",
    logout: "Logout",
    all: "All",
    browse: "Browse",
    categories: "Categories",
    category: "Category",
    articles: "Articles",
    article: "article",
    articlesPlural: "articles",
    authors: "Authors",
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
      "Ideas, carefully considered. An independent editorial publication covering technology, personal thoughts, lifestyle, and business.",
    published: "Published",
    updated: "Updated",
    lastUpdated: "Last updated",
    reads: "reads",
    readsLabel: "Reads",
    tags: "Tags",
    relatedArticles: "Related articles",
    translating: "Translating…",
    trendingThisWeek: "Trending this week",
    inThisArticle: "In this article",
    onThisPage: "On this page",
    aboutTheAuthor: "About the author",
    editorInChief: "Editor-in-chief",
    contributingWriter: "Contributing writer",
    viewAllArticles: "View all articles",
    website: "Website",
    share: "Share",
    copyLink: "Copy link",
    copied: "Copied",
    comments: "Comments",
    noCommentsYet: "No comments yet. Start the conversation below.",
    leaveComment: "Leave a comment",
    commentReviewNote: "Comments are reviewed before they appear.",
    name: "Name",
    email: "Email",
    comment: "Comment",
    postComment: "Post comment",
    yourName: "Your name",
    emailAddress: "Email address",
    contactNumber: "Contact number",
    contactNumberPlaceholder: "+91 98765 43210",
    commentPlaceholder: "Add to the conversation.",
    sundayNote: "The Sunday note",
    sundayNoteShort: "One considered email each week. No noise.",
    sundayNoteLong:
      "One carefully edited email each week: the best thing we published, one idea worth thinking about, and a link or two. No noise, unsubscribe in one click.",
    subscribe: "Subscribe",
    subscribePrivacy: "By subscribing you agree to our privacy policy. We never share your address.",
    sendMessage: "Send a message",
    sendMessageBtn: "Send message",
    replyNote: "We reply within two working days.",
    subject: "Subject",
    message: "Message",
    subjectPlaceholder: "Story pitch, correction, advertising…",
    messagePlaceholder: "Tell us what you have in mind. Include links if you have them.",
    searchArchive: "Search the archive",
    findStory: "Find a story worth reading",
    searchDesc:
      "Search by title, topic, author or a phrase from an article. Try something specific — most readers find what they need in two or three words.",
    allCategories: "All categories",
    allAuthors: "All authors",
    author: "Author",
    date: "Date",
    anyTime: "Any time",
    last7Days: "Last 7 days",
    last30Days: "Last 30 days",
    last90Days: "Last 90 days",
    applyFilters: "Apply filters",
    clearFilters: "Clear filters",
    noSearchMatches: "No articles matched your search.",
    matching: "matching",
    editorialTeam: "Editorial team & writers",
    contactDesk: "Contact the desk",
    getInTouch: "Get in touch",
    contactDesc:
      "Send pitches, corrections, advertising enquiries or general feedback directly to the editorial desk.",
    pageNotFound: "Page not found",
    pageNotFoundDesc: "The page you are looking for may have moved or been unpublished.",
    backToHome: "Back to homepage",
    previous: "Previous",
    next: "Next",
    page: "Page",
    of: "of",
    nothingHereYet: "Nothing here yet",
    nothingHereDesc:
      "We are still writing in this section. Try another sub-category or browse the latest stories.",
    inThisSubCategory: "in this sub-category",
    publishedWork: "Published work",
    articlesBy: "Articles by",
    browseAllStories: "Browse all stories →",
    noPublishedYet: "No published articles yet",
    checkBackSoon: "Check back soon — this writer is still in review.",
  },
  hi: {
    home: "होम",
    latestBrief: "ताज़ा संक्षेप",
    editorialPolicy: "संपादकीय नीति",
    contribute: "योगदान करें",
    about: "हमारे बारे में",
    contact: "संपर्क करें",
    opinion: "विचार",
    search: "खोजें",
    searchPlaceholder: "लेख खोजें",
    searchBoxPlaceholder: "लेख, लेखक या विषय खोजें",
    writeLogin: "लिखें / लॉगिन",
    writer: "लेखक",
    adminLogin: "एडमिन लॉगिन",
    admin: "एडमिन",
    logout: "लॉगआउट",
    all: "सभी",
    browse: "ब्राउज़ करें",
    categories: "श्रेणियाँ",
    category: "श्रेणी",
    articles: "लेख",
    article: "लेख",
    articlesPlural: "लेख",
    authors: "लेखक",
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
      "विचार, सावधानी से सोचे गए। तकनीक, व्यक्तिगत विचार, जीवनशैली और व्यवसाय पर एक स्वतंत्र प्रकाशन।",
    published: "प्रकाशित",
    updated: "अद्यतन",
    lastUpdated: "अंतिम अपडेट",
    reads: "बार पढ़ा गया",
    readsLabel: "पठन",
    tags: "टैग",
    relatedArticles: "संबंधित लेख",
    translating: "अनुवाद हो रहा है…",
    trendingThisWeek: "इस सप्ताह ट्रेंडिंग",
    inThisArticle: "इस लेख में",
    onThisPage: "इस पृष्ठ पर",
    aboutTheAuthor: "लेखक के बारे में",
    editorInChief: "प्रधान संपादक",
    contributingWriter: "सहयोगी लेखक",
    viewAllArticles: "सभी लेख देखें",
    website: "वेबसाइट",
    share: "शेयर करें",
    copyLink: "लिंक कॉपी करें",
    copied: "कॉपी हो गया",
    comments: "टिप्पणियाँ",
    noCommentsYet: "अभी कोई टिप्पणी नहीं है। नीचे बातचीत शुरू करें।",
    leaveComment: "टिप्पणी लिखें",
    commentReviewNote: "टिप्पणियाँ प्रकाशित होने से पहले समीक्षा की जाती हैं।",
    name: "नाम",
    email: "ईमेल",
    comment: "टिप्पणी",
    postComment: "टिप्पणी पोस्ट करें",
    yourName: "आपका नाम",
    emailAddress: "ईमेल पता",
    contactNumber: "संपर्क नंबर",
    contactNumberPlaceholder: "+91 98765 43210",
    commentPlaceholder: "बातचीत में शामिल हों।",
    sundayNote: "संडे नोट",
    sundayNoteShort: "हर सप्ताह एक विचारशील ईमेल। कोई शोर नहीं।",
    sundayNoteLong:
      "हर सप्ताह एक संपादित ईमेल: हमारा सर्वश्रेष्ठ लेख, एक महत्वपूर्ण विचार और उपयोगी लिंक। एक क्लिक में अनसब्सक्राइब करें।",
    subscribe: "सब्सक्राइब करें",
    subscribePrivacy: "सब्सक्राइब करके आप हमारी गोपनीयता नीति से सहमत होते हैं।",
    sendMessage: "संदेश भेजें",
    sendMessageBtn: "संदेश भेजें",
    replyNote: "हम दो कार्यदिवसों के भीतर उत्तर देते हैं।",
    subject: "विषय",
    message: "संदेश",
    subjectPlaceholder: "स्टोरी पिच, सुधार, विज्ञापन…",
    messagePlaceholder: "अपने विचार लिखें। यदि लिंक हों तो शामिल करें।",
    searchArchive: "संग्रह खोजें",
    findStory: "पढ़ने लायक लेख खोजें",
    searchDesc: "शीर्षक, विषय, लेखक या लेख के किसी वाक्यांश से खोजें।",
    allCategories: "सभी श्रेणियाँ",
    allAuthors: "सभी लेखक",
    author: "लेखक",
    date: "तारीख",
    anyTime: "किसी भी समय",
    last7Days: "पिछले 7 दिन",
    last30Days: "पिछले 30 दिन",
    last90Days: "पिछले 90 दिन",
    applyFilters: "फ़िल्टर लागू करें",
    clearFilters: "फ़िल्टर हटाएँ",
    noSearchMatches: "आपकी खोज से मेल खाने वाला कोई लेख नहीं मिला।",
    matching: "परिणाम:",
    editorialTeam: "संपादकीय टीम और लेखक",
    contactDesk: "डेस्क से संपर्क करें",
    getInTouch: "संपर्क में रहें",
    contactDesc: "पिच, सुधार, विज्ञापन पूछताछ या सामान्य प्रतिक्रिया सीधे संपादकीय डेस्क को भेजें।",
    pageNotFound: "पृष्ठ नहीं मिला",
    pageNotFoundDesc: "आप जो पृष्ठ खोज रहे हैं वह स्थानांतरित या अप्रकाशित हो सकता है।",
    backToHome: "होमपेज पर वापस जाएँ",
    previous: "पिछला",
    next: "अगला",
    page: "पृष्ठ",
    of: "का",
    nothingHereYet: "यहाँ अभी कुछ नहीं है",
    nothingHereDesc: "हम अभी इस अनुभाग में लिख रहे हैं। कोई अन्य उप-श्रेणी आज़माएँ।",
    inThisSubCategory: "इस उप-श्रेणी में",
    publishedWork: "प्रकाशित कार्य",
    articlesBy: "लेखक के लेख:",
    browseAllStories: "सभी लेख देखें →",
    noPublishedYet: "अभी कोई प्रकाशित लेख नहीं है",
    checkBackSoon: "जल्द ही फिर देखें — यह लेखक अभी समीक्षा में है।",
  },
  gu: {
    home: "હોમ",
    latestBrief: "તાજા સમાચાર",
    editorialPolicy: "સંપાદકીય નીતિ",
    contribute: "યોગદાન આપો",
    about: "અમારા વિશે",
    contact: "સંપર્ક કરો",
    opinion: "અભિપ્રાય",
    search: "શોધો",
    searchPlaceholder: "લેખ શોધો",
    searchBoxPlaceholder: "લેખ, લેખક અથવા વિષય શોધો",
    writeLogin: "લખો / લૉગિન",
    writer: "લેખક",
    adminLogin: "એડમિન લૉગિન",
    admin: "એડમિન",
    logout: "લૉગઆઉટ",
    all: "બધા",
    browse: "બ્રાઉઝ કરો",
    categories: "વિભાગો",
    category: "વિભાગ",
    articles: "લેખો",
    article: "લેખ",
    articlesPlural: "લેખો",
    authors: "લેખકો",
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
      "વિચારો, કાળજીપૂર્વક વિચારેલા. ટેકનોલોજી, વ્યક્તિગત વિચારો, જીવનશૈલી અને વ્યવસાય પર એક સ્વતંત્ર પ્રકાશન.",
    published: "પ્રકાશિત",
    updated: "અપડેટેડ",
    lastUpdated: "છેલ્લે અપડેટ",
    reads: "વાંચન",
    readsLabel: "વાંચન",
    tags: "ટૅગ્સ",
    relatedArticles: "સંબંધિત લેખો",
    translating: "અનુવાદ થઈ રહ્યો છે…",
    trendingThisWeek: "આ અઠવાડિયે ટ્રેન્ડિંગ",
    inThisArticle: "આ લેખમાં",
    onThisPage: "આ પેજ પર",
    aboutTheAuthor: "લેખક વિશે",
    editorInChief: "મુખ્ય સંપાદક",
    contributingWriter: "સહયોગી લેખક",
    viewAllArticles: "બધા લેખો જુઓ",
    website: "વેબસાઇટ",
    share: "શેર કરો",
    copyLink: "લિંક કૉપિ કરો",
    copied: "કૉપિ થઈ ગયું",
    comments: "ટિપ્પણીઓ",
    noCommentsYet: "હજુ કોઈ ટિપ્પણી નથી. નીચે ચર્ચા શરૂ કરો.",
    leaveComment: "ટિપ્પણી લખો",
    commentReviewNote: "ટિપ્પણીઓ પ્રકાશિત થાય તે પહેલાં સમીક્ષા કરવામાં આવે છે.",
    name: "નામ",
    email: "ઇમેઇલ",
    comment: "ટિપ્પણી",
    postComment: "ટિપ્પણી પોસ્ટ કરો",
    yourName: "તમારું નામ",
    emailAddress: "ઇમેઇલ સરનામું",
    contactNumber: "સંપર્ક નંબર",
    contactNumberPlaceholder: "+91 98765 43210",
    commentPlaceholder: "તમારા વિચારો અહીં લખો.",
    sundayNote: "સન્ડે નોટ",
    sundayNoteShort: "દર અઠવાડિયે એક વિચારશીલ ઇમેઇલ. કોઈ અવાજ નહીં.",
    sundayNoteLong:
      "દર અઠવાડિયે એક ખાસ ઇમેઇલ: અમારો શ્રેષ્ઠ લેખ, એક મહત્વનો વિચાર અને ઉપયોગી લિંક્સ.",
    subscribe: "સબ્સ્ક્રાઇબ કરો",
    subscribePrivacy: "સબ્સ્ક્રાઇબ કરીને તમે અમારી ગોપનીયતા નીતિ સાથે સંમત થાઓ છો.",
    sendMessage: "સંદેશ મોકલો",
    sendMessageBtn: "સંદેશ મોકલો",
    replyNote: "અમે બે કામકાજના દિવસોમાં જવાબ આપીએ છીએ.",
    subject: "વિષય",
    message: "સંદેશ",
    subjectPlaceholder: "સ્ટોરી પિચ, સુધારો, જાહેરાત…",
    messagePlaceholder: "તમારો સંદેશ વિગતવાર લખો.",
    searchArchive: "આર્કાઇવ શોધો",
    findStory: "વાંચવા જેવો લેખ શોધો",
    searchDesc: "શીર્ષક, વિષય, લેખક અથવા લેખના કોઈ શબ્દ દ્વારા શોધો.",
    allCategories: "બધા વિભાગો",
    allAuthors: "બધા લેખકો",
    author: "લેખક",
    date: "તારીખ",
    anyTime: "કોઈ પણ સમયે",
    last7Days: "છેલ્લા 7 દિવસ",
    last30Days: "છેલ્લા 30 દિવસ",
    last90Days: "છેલ્લા 90 દિવસ",
    applyFilters: "ફિલ્ટર લાગુ કરો",
    clearFilters: "ફિલ્ટર હટાવો",
    noSearchMatches: "તમારી શોધ મુજબ કોઈ લેખ મળ્યો નથી.",
    matching: "પરિણામ:",
    editorialTeam: "સંપાદકીય ટીમ અને લેખકો",
    contactDesk: "ડેસ્કનો સંપર્ક કરો",
    getInTouch: "સંપર્કમાં રહો",
    contactDesc: "પિચ, સુધારા, જાહેરાત પૂછપરછ અથવા પ્રતિસાદ સીધા સંપાદકીય ડેસ્કને મોકલો.",
    pageNotFound: "પેજ મળ્યું નથી",
    pageNotFoundDesc: "તમે જે પેજ શોધી રહ્યા છો તે ખસેડવામાં આવ્યું હોય અથવા અપ્રકાશિત હોય શકે.",
    backToHome: "હોમપેજ પર પાછા જાઓ",
    previous: "પાછલું",
    next: "આગલું",
    page: "પેજ",
    of: "માંથી",
    nothingHereYet: "અહીં હજુ કંઈ નથી",
    nothingHereDesc: "અમે હજુ આ વિભાગમાં લખી રહ્યા છીએ. અન્ય પેટા-વિભાગ જુઓ.",
    inThisSubCategory: "આ પેટા-વિભાગમાં",
    publishedWork: "પ્રકાશિત લેખો",
    articlesBy: "લેખકના લેખો:",
    browseAllStories: "બધા લેખો જુઓ →",
    noPublishedYet: "હજુ કોઈ પ્રકાશિત લેખ નથી",
    checkBackSoon: "ટૂંક સમયમાં ફરી તપાસો.",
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

const CACHE_PREFIX = "meridian_tx_v2_";

function hasUsefulTargetText(source: string, translated: string): boolean {
  const s = source.trim();
  const t = translated.trim();
  return Boolean(t) && t.toLowerCase() !== s.toLowerCase();
}

function loadLocalCache(target: "hi" | "gu"): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    window.localStorage.removeItem(`meridian_tx_${target}`);
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${target}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string" && hasUsefulTargetText(k, v)) {
        clean[k] = v;
      }
    }
    return clean;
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
  const attemptedRef = useRef<Record<string, Set<string>>>({ hi: new Set(), gu: new Set() });
  const inFlightRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  useEffect(() => {
    document.documentElement.lang = lang;
    // Lazy-load Devanagari / Gujarati webfonts only when the user switches language
    if (lang === "hi" || lang === "gu") {
      const id = `meridian-font-${lang}`;
      if (!document.getElementById(id)) {
        const link = document.createElement("link");
        link.id = id;
        link.rel = "stylesheet";
        link.href =
          lang === "hi"
            ? "https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600&display=swap"
            : "https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600&display=swap";
        document.head.appendChild(link);
      }
    }
  }, [lang]);

  const setLang = useCallback((code: LangCode) => {
    setLangState(code);
    window.localStorage.setItem("meridian_lang", code);
    document.documentElement.lang = code;
    if (code !== "en") {
      attemptedRef.current[code]?.clear();
    }
  }, []);

  const ensureTranslated = useCallback(
    async (texts: string[]) => {
      if (lang === "en") return;
      const target = lang;
      const existing = cacheRef.current[target] ?? {};
      const attempted = attemptedRef.current[target];
      const missing = Array.from(
        new Set(
          texts
            .map((s) => s.trim())
            .filter((s) => s && !existing[s] && !attempted.has(s)),
        ),
      );
      if (!missing.length) return;
      for (const s of missing) attempted.add(s);

      inFlightRef.current += 1;
      setTranslating(true);
      try {
        const res = await apiFetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target, texts: missing }),
        });
        if (!res.ok) {
          for (const s of missing) attempted.delete(s);
          return;
        }
        const data = (await res.json()) as { map?: Record<string, string> };
        if (data.map) {
          const valid: Record<string, string> = {};
          for (const [k, v] of Object.entries(data.map)) {
            if (typeof v === "string" && hasUsefulTargetText(k, v)) {
              valid[k] = v;
            }
          }
          if (Object.keys(valid).length) {
            setCache((prev) => {
              const merged = { ...(prev[target] ?? {}), ...valid };
              try {
                window.localStorage.setItem(`${CACHE_PREFIX}${target}`, JSON.stringify(merged));
              } catch {}
              return { ...prev, [target]: merged };
            });
          }
        }
      } catch {
        for (const s of missing) attempted.delete(s);
      } finally {
        inFlightRef.current = Math.max(0, inFlightRef.current - 1);
        setTranslating(inFlightRef.current > 0);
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
      if (hit && hasUsefulTargetText(trimmed, hit)) return hit;

      if (!pendingRef.current.has(trimmed) && !attemptedRef.current[lang]?.has(trimmed)) {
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
