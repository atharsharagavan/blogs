import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./BookmarksPage.css";

export default function BookmarksPage() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/bloglist/bookmarks", { signal: controller.signal })
      .then(async response => {
        if (response.status === 401) { setSignedOut(true); return null; }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Could not load saved stories.");
        return data;
      })
      .then(data => { if (data) setStories(Array.isArray(data.blogPost) ? data.blogPost : []); })
      .catch(err => { if (err.name !== "AbortError") setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function unsave(id) {
    try {
      const response = await fetch(`/api/bloglist/${encodeURIComponent(id)}/bookmark`, { method: "POST" });
      if (!response.ok) throw new Error("Could not remove this story from saved items.");
      setStories(current => current.filter(item => item._id !== id));
    } catch (err) {
      setError(err.message || "Could not update saved stories.");
    }
  }

  if (signedOut) return <main className="bookmarks-wrap"><section className="bookmarks-empty glass-panel"><h1>Sign in to see your saved stories.</h1><Link className="writer-primary" to="/login">Log in <span>↗</span></Link></section></main>;
  return (
    <main className="bookmarks-wrap">
      <header className="writer-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> Keep for later</span><h1>Saved stories</h1><p>A quiet shelf for pieces you want to return to.</p></div></header>
      {error && <p className="writer-alert" role="alert">{error}</p>}
      {loading ? <div className="bookmarks-empty glass-panel">Loading saved stories…</div>
        : stories.length === 0 ? <section className="bookmarks-empty glass-panel"><h2>No saved stories yet.</h2><p>Save one from any story page to find it here.</p><Link className="writer-primary" to="/blog">Explore stories <span>↗</span></Link></section>
        : <div className="stories-grid">{stories.map(story => <article className="story-card glass-panel" key={story._id}>
            {story.cover && <img className="story-cover" src={story.cover} alt="" loading="lazy" />}
            <div className="story-body"><div className="story-tags">{story.tags?.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div><h2>{story.title}</h2><p>{story.description}</p>
              <div className="saved-story-actions"><Link to={`/blogdetail/${story._id}`}>Read story <span aria-hidden="true">↗</span></Link><button type="button" onClick={() => unsave(story._id)}>Remove</button></div>
            </div>
          </article>)}</div>}
    </main>
  );
}
