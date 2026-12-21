import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Blogs.css";

export default function Blogs() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/bloglist", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Could not load stories. Please try again.");
        return response.json();
      })
      .then(data => setBlogs(Array.isArray(data.blogPost) ? data.blogPost : []))
      .catch(err => { if (err.name !== "AbortError") setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const tags = [...new Set(blogs.flatMap(blog => Array.isArray(blog.tags) ? blog.tags : []))].sort((a, b) => a.localeCompare(b));
  const normalizedQuery = query.trim().toLowerCase();
  const visibleBlogs = blogs.filter(blog => {
    const values = [blog.title, blog.description, blog.author, ...(blog.tags || [])];
    const matchesQuery = !normalizedQuery || values.some(value => String(value || "").toLowerCase().includes(normalizedQuery));
    const matchesTag = !activeTag || (blog.tags || []).some(tag => tag.toLowerCase() === activeTag.toLowerCase());
    return matchesQuery && matchesTag;
  });

  return (
    <main className="stories-page">
      <section className="stories-heading glass-panel">
        <span className="eyebrow"><span className="eyebrow-dot" /> From the community</span>
        <h1>Stories with <em>something to say.</em></h1>
        <p>Browse ideas, lessons, and moments from our writers.</p>
      </section>
      <section className="stories-tools glass-panel" aria-label="Search and filter stories">
        <label className="story-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search stories or writers" aria-label="Search stories or writers" />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}</label>
        <div className="story-filter-list"><button className={!activeTag ? "selected" : ""} type="button" onClick={() => setActiveTag("")}>All stories</button>{tags.map(tag => <button className={activeTag === tag ? "selected" : ""} key={tag} type="button" onClick={() => setActiveTag(current => current === tag ? "" : tag)}>{tag}</button>)}</div>
      </section>
      <section className="stories-content">
        {loading ? <div className="state-panel glass-panel">Loading stories…</div>
          : error ? <div className="state-panel glass-panel" role="alert">{error}</div>
          : blogs.length === 0 ? <div className="state-panel glass-panel">No stories are published yet.</div>
          : visibleBlogs.length === 0 ? <div className="state-panel glass-panel">No stories match this search.</div>
          : <div className="stories-grid">
              {visibleBlogs.map(blog => (
                <article className="story-card glass-panel" key={blog._id}>
                  {blog.cover && <img className="story-cover" src={blog.cover} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
                  <div className="story-body">
                    <div className="story-tags">{blog.tags?.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div>
                    <h2>{blog.title}</h2>
                    <p>{blog.description}</p>
                    <div className="story-footer">
                      <span>{blog.authorId ? <Link className="story-author-link" to={`/author/${blog.authorId}`}>{blog.author}</Link> : blog.author} <i>·</i> {blog.readTime}</span>
                      <Link to={`/blogdetail/${blog._id}`} aria-label={`Read ${blog.title}`}>Read story <span aria-hidden="true">↗</span></Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>}
      </section>
    </main>
  );
}
