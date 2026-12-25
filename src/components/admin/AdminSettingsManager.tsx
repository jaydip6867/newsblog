"use client";

import { useRouter } from "@/lib/next-compat";
import { useState } from "react";
import { Check, ExternalLink, LoaderCircle, Save, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";

const TABS = ["Head scripts", "ads.txt", "Ad slots", "SEO status"] as const;

const SLOTS = [
  { key: "header", label: "Header leaderboard", size: "728 × 90" },
  { key: "sidebar", label: "Sidebar rectangle", size: "300 × 250" },
  { key: "incontent", label: "In-article", size: "Responsive, min-height 250px" },
  { key: "footer", label: "Footer leaderboard", size: "728 × 90" },
] as const;

function validateAdsTxt(text: string): { ok: boolean; message: string } {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (!lines.length) return { ok: false, message: "ads.txt is empty — add at least one authorisation line." };
  const invalid = lines.filter((line) => {
    const parts = line.split(",").map((part) => part.trim());
    return parts.length < 3 || !["DIRECT", "RESELLER"].includes(parts[2]);
  });
  if (invalid.length) {
    return { ok: false, message: `${invalid.length} line(s) look invalid. Each line needs 3–4 comma-separated fields with DIRECT or RESELLER.` };
  }
  return { ok: true, message: `${lines.length} authorisation line(s) look valid.` };
}

export function AdminSettingsManager({ settings }: { settings: Record<string, string> }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Head scripts");
  const [values, setValues] = useState<Record<string, string>>({ ...settings });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(patch: Record<string, string>) {
    setBusy(true);
    setMessage("");
    setError("");
    setValues((current) => ({ ...current, ...patch }));
    try {
      const response = await apiFetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: patch }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save settings.");
        return;
      }
      setMessage(data.message ?? "Settings saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const adsValidation = validateAdsTxt(values.ads_txt ?? "");
  const adsLines = (values.ads_txt ?? "")
    .split("\n")
    .filter((line) => line.trim() && !line.trim().startsWith("#")).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-ink">SEO &amp; Google AdSense</h1>
        <p className="text-sm text-slate-500">
          Head scripts, ads.txt, ad slot toggles and crawl status.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setTab(item);
              setMessage("");
              setError("");
            }}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition",
              tab === item ? "bg-ink text-white" : "text-muted hover:bg-slate-50 hover:text-ink",
            )}
          >
            {item}
          </button>
        ))}
      </div>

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

      {tab === "Head scripts" ? (
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Head script injection</h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
                AdSense verification, analytics and Search Console snippets. Scripts are injected
                site-wide only while the switch is enabled.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={values.head_scripts_enabled === "true"}
                onChange={(event) =>
                  setValues({ ...values, head_scripts_enabled: String(event.target.checked) })
                }
                className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
              />
              Enable site-wide
            </label>
          </div>
          <div className="mt-4">
            <label htmlFor="head-scripts" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Script &amp; meta snippet
            </label>
            <textarea
              id="head-scripts"
              value={values.head_scripts ?? ""}
              onChange={(event) => setValues({ ...values, head_scripts: event.target.value })}
              rows={12}
              className="field resize-y font-mono text-[12px] leading-relaxed"
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              AdSense account: <span className="font-mono">{values.ad_sense_account || "not set"}</span>
            </p>
            <button
              type="button"
              onClick={() =>
                save({
                  head_scripts: values.head_scripts ?? "",
                  head_scripts_enabled: String(values.head_scripts_enabled === "true"),
                  ad_sense_account: values.ad_sense_account ?? "",
                })
              }
              disabled={busy}
              className="btn btn-primary"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save scripts
            </button>
          </div>
        </section>
      ) : null}

      {tab === "ads.txt" ? (
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">ads.txt direct editor</h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
                Served at <span className="font-mono">/ads.txt</span>. One authorisation line per row,
                comma-separated.
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                adsValidation.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
              )}
            >
              {adsValidation.ok ? <Check className="h-3.5 w-3.5" /> : null}
              {adsValidation.ok ? "Valid" : "Needs review"}
            </span>
          </div>
          <div className="mt-4">
            <label htmlFor="ads-txt" className="mb-1 block text-[11px] font-semibold text-slate-500">
              ads.txt content
            </label>
            <textarea
              id="ads-txt"
              value={values.ads_txt ?? ""}
              onChange={(event) => setValues({ ...values, ads_txt: event.target.value })}
              rows={8}
              className="field resize-y font-mono text-[12px] leading-relaxed"
              spellCheck={false}
            />
          </div>
          <p className={cn("mt-2 text-xs", adsValidation.ok ? "text-emerald-600" : "text-amber-700")}>
            {adsValidation.message}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">{adsLines} authorisation line(s)</p>
            <button
              type="button"
              onClick={() => save({ ads_txt: values.ads_txt ?? "" })}
              disabled={busy}
              className="btn btn-primary"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save &amp; validate
            </button>
          </div>
        </section>
      ) : null}

      {tab === "Ad slots" ? (
        <section className="space-y-3">
          {SLOTS.map((slot) => {
            const enabledKey = `ad_${slot.key}_enabled`;
            const codeKey = `ad_${slot.key}_code`;
            const enabled = values[enabledKey] === "true";
            return (
              <div key={slot.key} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${slot.label}`}
                      onClick={() => setValues({ ...values, [enabledKey]: String(!enabled) })}
                      className={cn(
                        "relative inline-flex h-6 w-11 items-center rounded-full transition",
                        enabled ? "bg-brand" : "bg-slate-300",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white shadow transition",
                          enabled ? "translate-x-6" : "translate-x-1",
                        )}
                      />
                    </button>
                    <div>
                      <p className="text-sm font-semibold text-ink">{slot.label}</p>
                      <p className="text-[11px] text-slate-500">{slot.size}</p>
                    </div>
                  </div>
                  <span className={enabled ? "text-[11px] font-semibold text-emerald-600" : "text-[11px] text-slate-500"}>
                    {enabled ? "Active" : "Hidden"}
                  </span>
                </div>
                <div className="mt-3">
                  <label htmlFor={`slot-${slot.key}`} className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Ad slot code (optional)
                  </label>
                  <textarea
                    id={`slot-${slot.key}`}
                    value={values[codeKey] ?? ""}
                    onChange={(event) => setValues({ ...values, [codeKey]: event.target.value })}
                    rows={2}
                    className="field resize-y font-mono text-[11px]"
                    placeholder="Paste your ad unit markup or leave empty to show the placeholder."
                  />
                </div>
              </div>
            );
          })}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                save(
                  SLOTS.reduce<Record<string, string>>((acc, slot) => {
                    acc[`ad_${slot.key}_enabled`] = String(values[`ad_${slot.key}_enabled`] === "true");
                    acc[`ad_${slot.key}_code`] = values[`ad_${slot.key}_code`] ?? "";
                    return acc;
                  }, {}),
                )
              }
              disabled={busy}
              className="btn btn-primary"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save ad slots
            </button>
          </div>
        </section>
      ) : null}

      {tab === "SEO status" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-brand" />
              Crawl status
            </h2>
            <ul className="mt-3 space-y-3 text-xs">
              <li className="flex items-center justify-between gap-2">
                <span className="text-muted">Sitemap</span>
                <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                  /sitemap.xml <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-muted">robots.txt</span>
                <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                  /robots.txt <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-muted">ads.txt</span>
                <a href="/ads.txt" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                  /ads.txt <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </section>
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">AdSense configuration</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Publisher account</dt>
                <dd className="font-mono text-ink">{values.ad_sense_account || "not set"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Head scripts</dt>
                <dd className={values.head_scripts_enabled === "true" ? "text-emerald-600" : "text-slate-500"}>
                  {values.head_scripts_enabled === "true" ? "Enabled" : "Disabled"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">ads.txt lines</dt>
                <dd className="text-ink">{adsLines}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Ad slots active</dt>
                <dd className="text-ink">
                  {SLOTS.filter((slot) => values[`ad_${slot.key}_enabled`] === "true").length}/4
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}
    </div>
  );
}
