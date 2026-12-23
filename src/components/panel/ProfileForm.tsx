"use client";

import { useState } from "react";
import { ImagePlus, LoaderCircle, Save, X } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { apiFetch } from "@/lib/api";
import type { UserListItem } from "@/lib/types";

export function ProfileForm({ user }: { user: UserListItem }) {
  const { refresh } = useCatalog();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio ?? "");
  const [website, setWebsite] = useState(user.website ?? "");
  const [twitter, setTwitter] = useState(user.twitter ?? "");
  const [linkedin, setLinkedin] = useState(user.linkedin ?? "");
  const [instagram, setInstagram] = useState(user.instagram ?? "");
  const [facebook, setFacebook] = useState(user.facebook ?? "");
  const [avatar, setAvatar] = useState(user.avatar ?? "");
  const [avatarDataUrl, setAvatarDataUrl] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const hasUnsavedChanges =
    name.trim() !== user.name.trim() ||
    bio.trim() !== (user.bio ?? "").trim() ||
    website.trim() !== (user.website ?? "").trim() ||
    twitter.trim() !== (user.twitter ?? "").trim() ||
    linkedin.trim() !== (user.linkedin ?? "").trim() ||
    instagram.trim() !== (user.instagram ?? "").trim() ||
    facebook.trim() !== (user.facebook ?? "").trim() ||
    Boolean(avatarDataUrl) ||
    Boolean(password);

  async function handleAvatarFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile image must be under 5 MB.");
      return;
    }
    setError("");
    setMessage("");
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      // Preview only — never auto-save until the user clicks "Save profile".
      setAvatarDataUrl(dataUrl);
    } catch {
      setError("Could not read the selected image file.");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch(`/api/admin/users?id=${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          bio: bio.trim(),
          website: website.trim(),
          twitter: twitter.trim(),
          linkedin: linkedin.trim(),
          instagram: instagram.trim(),
          facebook: facebook.trim(),
          ...(avatarDataUrl ? { avatarDataUrl } : {}),
          ...(password ? { password } : {}),
        }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        avatar?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not save your profile.");
        return;
      }
      if (data.avatar) setAvatar(data.avatar);
      setAvatarDataUrl("");
      setMessage(data.message ?? "Profile updated.");
      setPassword("");
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="card p-5" aria-labelledby="profile-visual-title">
        <h2 id="profile-visual-title" className="text-sm font-semibold text-ink">Avatar &amp; display</h2>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2">
            <img
              src={avatarDataUrl || avatar || "/images/author-elena.webp"}
              alt={`Preview of ${name || "your"} avatar`}
              width={600}
              height={900}
              className="h-20 w-20 rounded-full border border-line object-cover"
            />
            <label className="btn btn-secondary cursor-pointer px-2.5 py-1 text-[11px]">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Change photo
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                className="sr-only"
              />
            </label>
            {avatarDataUrl ? (
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-medium text-brand">
                  New photo ready — click Save profile
                </span>
                <button
                  type="button"
                  onClick={() => setAvatarDataUrl("")}
                  className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-slate-500 hover:text-ink"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Cancel photo
                </button>
              </div>
            ) : null}
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-[11px] font-semibold text-slate-500">
                Display name
              </label>
              <input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
                required
              />
            </div>
            <p className="text-xs text-slate-500">
              Changes made here are previewed locally and saved only when you click{" "}
              <span className="font-semibold text-ink">Save profile</span> at the bottom.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <label htmlFor="profile-bio" className="mb-1 block text-[11px] font-semibold text-slate-500">
            Bio
          </label>
          <textarea
            id="profile-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={4}
            className="field resize-y"
            placeholder="A short author bio shown in the E-E-A-T author box."
          />
          <p className="mt-1 text-[10px] text-slate-500">{bio.length} characters</p>
        </div>
      </section>

      <section className="card p-5" aria-labelledby="profile-links-title">
        <h2 id="profile-links-title" className="text-sm font-semibold text-ink">Social links</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="profile-website" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Website
            </label>
            <input
              id="profile-website"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              className="field"
              placeholder="https://"
            />
          </div>
          <div>
            <label htmlFor="profile-twitter" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Twitter / X
            </label>
            <input
              id="profile-twitter"
              value={twitter}
              onChange={(event) => setTwitter(event.target.value)}
              className="field"
              placeholder="https://x.com/"
            />
          </div>
          <div>
            <label htmlFor="profile-linkedin" className="mb-1 block text-[11px] font-semibold text-slate-500">
              LinkedIn
            </label>
            <input
              id="profile-linkedin"
              value={linkedin}
              onChange={(event) => setLinkedin(event.target.value)}
              className="field"
              placeholder="https://www.linkedin.com/"
            />
          </div>
          <div>
            <label htmlFor="profile-instagram" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Instagram
            </label>
            <input
              id="profile-instagram"
              value={instagram}
              onChange={(event) => setInstagram(event.target.value)}
              className="field"
              placeholder="https://instagram.com/"
            />
          </div>
          <div>
            <label htmlFor="profile-facebook" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Facebook
            </label>
            <input
              id="profile-facebook"
              value={facebook}
              onChange={(event) => setFacebook(event.target.value)}
              className="field"
              placeholder="https://facebook.com/"
            />
          </div>
        </div>
      </section>

      <section className="card p-5" aria-labelledby="profile-security-title">
        <h2 id="profile-security-title" className="text-sm font-semibold text-ink">Account</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-email" className="mb-1 block text-[11px] font-semibold text-slate-500">
              Email
            </label>
            <input id="profile-email" value={user.email} readOnly className="field bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label htmlFor="profile-password" className="mb-1 block text-[11px] font-semibold text-slate-500">
              New password
            </label>
            <input
              id="profile-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field"
              placeholder="Leave blank to keep it"
              autoComplete="new-password"
            />
          </div>
        </div>
        <p className="mt-2 text-[10px] text-slate-500">
          Signed in as {user.role}. {user.postCount} {user.postCount === 1 ? "post" : "posts"} on your profile.
        </p>
      </section>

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

      <div className="flex flex-wrap items-center justify-end gap-3">
        {hasUnsavedChanges ? (
          <span className="text-xs font-medium text-amber-700">
            You have unsaved changes.
          </span>
        ) : null}
        <button type="submit" disabled={busy} className="btn btn-primary cursor-pointer disabled:opacity-60">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save profile
        </button>
      </div>
    </form>
  );
}
