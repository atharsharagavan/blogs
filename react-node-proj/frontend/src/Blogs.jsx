import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Blogs.css";

export default function Blogs() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <main className="stories-page">
      <section className="stories-heading glass-panel">
        <span className="eyebrow"><span className="eyebrow-dot" /> From the community</span>
        <h1>Stories with <em>something to say.</em></h1>
        <p>Browse ideas, lessons, and moments from our writers.</p>
      </section>
      <section className="stories-content">
        {loading ? <div className="state-panel glass-panel">Loading stories…</div>
          : error ? <div className="state-panel glass-panel" role="alert">{error}</div>
          : blogs.length === 0 ? <div className="state-panel glass-panel">No stories are published yet.</div>
          : <div className="stories-grid">
              {blogs.map(blog => (
                <article className="story-card glass-panel" key={blog._id}>
                  {blog.cover && <img className="story-cover" src={blog.cover} alt="" loading="lazy" />}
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
