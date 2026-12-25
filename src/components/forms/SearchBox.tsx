import { Search } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function SearchBox({
  initialQuery = "",
  placeholder,
  large = false,
}: {
  initialQuery?: string;
  placeholder?: string;
  large?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <form action="/search" role="search" className="w-full">
      <label htmlFor={large ? "search-large" : "search-compact"} className="sr-only">
        {t.searchPlaceholder}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id={large ? "search-large" : "search-compact"}
          name="q"
          type="search"
          defaultValue={initialQuery}
          placeholder={placeholder ?? t.searchBoxPlaceholder}
          className="field pl-10"
        />
      </div>
    </form>
  );
}
