import { useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Link, useNavigate, useParams } from "react-router-dom";
import MarkdownBody from "./MarkdownBody";
import "./WriterPage.css";

const blank = { title: "", description: "", content: "", cover: "", tags: "", status: "draft" };

export default function WriterPage({ dashboard = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(blank);
  const [posts, setPosts] = useState([]);
  const [ready, setReady] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/bloglist/mine", { signal: controller.signal })
      .then(async response => {
        if (response.status === 401) { setSignedOut(true); return null; }
        if (!response.ok) throw new Error("Could not load your writing.");
        return response.json();
      })
      .then(data => {
        if (!data) return;
        const ownPosts = Array.isArray(data.blogPost) ? data.blogPost : [];
        setPosts(ownPosts);
        if (id) {
          const found = ownPosts.find(item => item._id === id);
          if (!found) throw new Error("That story isn’t in your writing.");
          setPost({ title: found.title || "", description: found.description || "", content: found.content || "", cover: found.cover || "", tags: (found.tags || []).join(", "), status: found.status || "draft" });
        }
        setReady(true);
      })
      .catch(err => { if (err.name !== "AbortError") { setError(err.message); setReady(true); } });
    return () => controller.abort();
  }, [id]);

  function update(event) {
    const { name, value } = event.target;
    setPost(current => ({ ...current, [name]: value }));
  }

  async function uploadCover(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPEG, PNG, or WebP image."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Cover images must be 5 MB or smaller."); return; }
    setError("");
    setNotice("");
    setUploading(true);
    try {
      const fileName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "-").slice(0, 110) || "cover-image";
      const blob = await upload(`covers/${fileName}`, file, { access: "public", handleUploadUrl: "/api/upload/token" });
      setPost(current => ({ ...current, cover: blob.url }));
      setNotice("Cover uploaded. Save or publish the story to apply it.");
    } catch (err) {
      setError(err.message || "Could not upload that cover.");
    } finally {
      setUploading(false);
    }
  }

  async function save(status) {
    setError("");
    setNotice("");
    setBusy(true);
    const payload = { ...post, status, tags: post.tags.split(",").map(tag => tag.trim()).filter(Boolean) };
    try {
      const response = await fetch(id ? `/api/bloglist/${encodeURIComponent(id)}` : "/api/bloglist", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not save this story.");
      setPost(current => ({ ...current, status: data.status || status }));
      setNotice(status === "published" ? "Your story is live." : "Draft saved.");
      if (!id && data._id) navigate(`/write/${data._id}`, { replace: true });
      setPosts(current => [data, ...current.filter(item => item._id !== data._id)]);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(postId) {
    if (!window.confirm("Delete this story permanently?")) return;
    setError("");
    try {
      const response = await fetch(`/api/bloglist/${encodeURIComponent(postId)}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete this story.");
      setPosts(current => current.filter(item => item._id !== postId));
      if (id === postId) navigate("/my-stories");
    } catch (err) {
      setError(err.message || "Could not delete this story.");
    }
  }

  if (signedOut) return (
    <main className="writer-wrap">
      <section className="writer-panel glass-panel writer-empty">
        <span className="eyebrow"><span className="eyebrow-dot" /> Writer space</span>
        <h1>Sign in to keep writing.</h1>
        <p>Your drafts and published stories will be waiting here.</p>
        <Link className="writer-primary" to="/login">Log in to continue <span>↗</span></Link>
      </section>
    </main>
  );

  if (dashboard) return (
    <main className="writer-wrap">
      <header className="writer-heading">
        <div><span className="eyebrow"><span className="eyebrow-dot" /> Your work</span><h1>My writing</h1><p>Drafts and published stories, all in one place.</p></div>
        <Link className="writer-primary" to="/write">New story <span>↗</span></Link>
      </header>
      {error && <p className="writer-alert" role="alert">{error}</p>}
      {!ready && !error ? <div className="writer-panel glass-panel writer-empty">Loading your writing…</div>
        : posts.length === 0 ? <div className="writer-panel glass-panel writer-empty"><h2>Your first story starts here.</h2><p>Save a draft, or publish when you’re ready.</p><Link className="writer-primary" to="/write">Open the editor <span>↗</span></Link></div>
        : <div className="writer-list">{posts.map(item => <article className="writer-list-card glass-panel" key={item._id}>
            <div><span className={`writer-status ${item.status || "published"}`}>{item.status || "published"}</span><h2>{item.title}</h2><p>{item.description}</p><small>Updated {new Date(item.updatedAt || item.date).toLocaleDateString()}</small></div>
            <div className="writer-list-actions"><Link to={`/write/${item._id}`}>Edit <span>↗</span></Link><button type="button" onClick={() => remove(item._id)}>Delete</button></div>
          </article>)}</div>}
    </main>
  );

  return (
    <main className="writer-wrap">
      <header className="writer-heading">
        <div><span className="eyebrow"><span className="eyebrow-dot" /> Writer space</span><h1>{id ? "Shape your story." : "Start with a thought."}</h1><p>Save a draft whenever you like. Publish when it feels ready.</p></div>
        <Link className="writer-back" to="/my-stories">← My writing</Link>
      </header>
      {error && <p className="writer-alert" role="alert">{error}</p>}
      {!ready && !error ? <div className="writer-panel glass-panel writer-empty">Opening your editor…</div> : (
        <section className="writer-editor glass-panel">
          <div className="writer-fields">
            <label>Title<input name="title" value={post.title} onChange={update} maxLength={180} placeholder="Give your story a title" /></label>
            <label>Short description<textarea name="description" value={post.description} onChange={update} maxLength={500} rows="2" placeholder="A sentence to invite someone in" /></label>
            <div className="writer-story-field">
              <div className="writer-story-label"><span>Your story</span><div className="writer-editor-tabs"><button className={!preview ? "active" : ""} type="button" onClick={() => setPreview(false)}>Write</button><button className={preview ? "active" : ""} type="button" onClick={() => setPreview(true)}>Preview</button></div></div>
              {preview ? <div className="writer-markdown-preview"><MarkdownBody content={post.content || "Your formatted story will appear here."} /></div> : <textarea className="writer-content-input" name="content" value={post.content} onChange={update} placeholder={"Write in Markdown…\n\n# A heading\n\nUse **bold**, *italics*, links, lists, or fenced code blocks."} />}
            </div>
            <div className="writer-side-fields">
              <label>Cover image URL<input name="cover" type="url" value={post.cover} onChange={update} placeholder="https://…" /></label>\n              <label className="writer-upload-label">Upload cover image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadCover} disabled={uploading} /><small>{uploading ? "Uploading…" : "JPEG, PNG, or WebP · 5 MB max"}</small></label>
              <label>Tags<input name="tags" value={post.tags} onChange={update} placeholder="Writing, Ideas, Life" /><small>Separate tags with commas.</small></label>
            </div>
          </div>
          {notice && <p className="writer-success" role="status">{notice}</p>}
          <div className="writer-actions">
            {id && <button className="writer-delete" type="button" disabled={busy} onClick={() => remove(id)}>Delete story</button>}
            <div className="writer-action-right">
              <button className="writer-secondary" type="button" disabled={busy || uploading} onClick={() => save("draft")}>{busy ? "Saving…" : "Save draft"}</button>
              <button className="writer-primary" type="button" disabled={busy || uploading} onClick={() => save("published")}>{busy ? "Saving…" : uploading ? "Uploading…" : post.status === "published" ? "Update story" : "Publish story"} <span>↗</span></button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
