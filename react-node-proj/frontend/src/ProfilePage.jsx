import { useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./ProfilePage.css";

export default function ProfilePage({ edit = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [stories, setStories] = useState([]);
  const [form, setForm] = useState({ name: "", bio: "", avatar: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        if (edit) {
          const response = await fetch("/api/auth/me", { signal: controller.signal });
          if (response.status === 401) { setSignedOut(true); setLoading(false); return; }
          if (!response.ok) throw new Error("Could not load your profile.");
          const data = await response.json();
          setProfile(data.user);
          setForm({ name: data.user.name || "", bio: data.user.bio || "", avatar: data.user.avatar || "" });
        } else {
          const response = await fetch(`/api/users/${encodeURIComponent(id)}`, { signal: controller.signal });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error || "Could not load this profile.");
          setProfile(data.user);
          const storiesResponse = await fetch(`/api/users/${encodeURIComponent(id)}/stories`, { signal: controller.signal });
          const storiesData = await storiesResponse.json().catch(() => ({}));
          if (!storiesResponse.ok) throw new Error(storiesData.error || "Could not load published stories.");
          setStories(Array.isArray(storiesData.blogPost) ? storiesData.blogPost : []);
        }
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message || "Could not load this profile.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [edit, id]);

  function update(event) {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPEG, PNG, or WebP image."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Profile images must be 5 MB or smaller."); return; }
    setError("");
    setNotice("");
    setUploading(true);
    try {
      const fileName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "-").slice(0, 110) || "profile-image";
      const blob = await upload(`avatars/${fileName}`, file, { access: "public", handleUploadUrl: "/api/upload/token" });
      setForm(current => ({ ...current, avatar: blob.url }));
      setNotice("Image uploaded. Save your profile to apply it.");
    } catch (err) {
      setError(err.message || "Could not upload that image.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not save your profile.");
      setProfile(data.user);
      setNotice("Profile saved.");
      window.dispatchEvent(new Event("blogs:auth-changed"));
    } catch (err) {
      setError(err.message || "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="profile-wrap"><div className="profile-message glass-panel">Loading profile…</div></main>;
  if (signedOut) return <main className="profile-wrap"><div className="profile-message glass-panel"><h1>Sign in to edit your profile.</h1><Link className="writer-primary" to="/login">Log in <span>↗</span></Link></div></main>;
  if (error && !profile) return <main className="profile-wrap"><div className="profile-message glass-panel" role="alert">{error}</div></main>;

  if (edit) return (
    <main className="profile-wrap">
      <header className="profile-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> Your account</span><h1>Profile settings</h1><p>Introduce yourself to the people reading your work.</p></div><Link className="profile-back" to="/my-stories">← My writing</Link></header>
      <form className="profile-form glass-panel" onSubmit={save}>
        <label>Name<input name="name" value={form.name} onChange={update} required minLength={2} maxLength={80} /></label>
        <label>Short bio<textarea name="bio" value={form.bio} onChange={update} rows="4" maxLength={500} placeholder="A few words about what you write." /></label>
        <label>Profile picture URL<input type="url" name="avatar" value={form.avatar} onChange={update} placeholder="https://…" /><small>Paste an image URL or upload a file below.</small></label>\n        <label className="profile-upload-label">Upload profile picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadAvatar} disabled={uploading} /><small>{uploading ? "Uploading…" : "JPEG, PNG, or WebP · 5 MB max"}</small></label>
        {error && <p className="profile-error" role="alert">{error}</p>}
        {notice && <p className="profile-success" role="status">{notice}</p>}
        <div className="profile-form-actions"><button className="writer-secondary" type="button" onClick={() => navigate(-1)}>Cancel</button><button className="writer-primary" type="submit" disabled={busy || uploading}>{busy ? "Saving…" : uploading ? "Uploading…" : "Save profile"} <span>↗</span></button></div>
      </form>
    </main>
  );

  return (
    <main className="profile-wrap">
      <section className="profile-card glass-panel">
        <div className="profile-avatar">{profile.avatar ? <img src={profile.avatar} alt="" /> : <span>{profile.name?.trim().charAt(0).toUpperCase() || "W"}</span>}</div>
        <div className="profile-identity"><span className="eyebrow"><span className="eyebrow-dot" /> Writer profile</span><h1>{profile.name}</h1><p>{profile.bio || "This writer hasn’t added a bio yet."}</p><small>Writing here since {new Date(profile.joinedAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</small></div>
      </section>
      <section className="profile-stories">
        <div className="profile-stories-head"><h2>Published stories</h2><span>{stories.length}</span></div>
        {stories.length === 0 ? <div className="profile-message glass-panel">No published stories yet.</div> : <div className="stories-grid">{stories.map(story => (
          <article className="story-card glass-panel" key={story._id}>
            {story.cover && <img className="story-cover" src={story.cover} alt="" loading="lazy" />}
            <div className="story-body">
              <div className="story-tags">{story.tags?.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div>
              <h2>{story.title}</h2><p>{story.description}</p>
              <div className="story-footer"><span>{story.readTime}</span><Link to={`/blogdetail/${story._id}`}>Read story <span aria-hidden="true">↗</span></Link></div>
            </div>
          </article>
        ))}</div>}
      </section>
    </main>
  );
}
