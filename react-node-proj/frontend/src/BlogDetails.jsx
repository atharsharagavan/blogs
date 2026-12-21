import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import MarkdownBody from "./MarkdownBody";
import "./BlogDetails.css";

export default function BlogDetails() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/bloglist/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 404 ? "Story not found." : "Could not load this story.");
        return response.json();
      })
      .then(setPost)
      .catch(err => { if (err.name !== "AbortError") setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  if (loading) return <main className="reading-wrap"><div className="reading-state glass-panel">Loading story…</div></main>;
  if (error) return <main className="reading-wrap"><div className="reading-state glass-panel" role="alert">{error}</div></main>;
  if (!post) return <main className="reading-wrap"><div className="reading-state glass-panel">Story not found.</div></main>;

  return (
    <main className="reading-wrap">
      {post.cover && <img className="reading-cover" src={post.cover} alt="" />}
      <article className="reading-panel glass-panel">
        <p className="reading-meta">{post.authorId ? <Link className="reading-author-link" to={`/author/${post.authorId}`}>{post.author}</Link> : post.author} <span>·</span> {new Date(post.date).toLocaleDateString()} <span>·</span> {post.readTime}</p>
        <h1>{post.title}</h1>
        <p className="reading-description">{post.description}</p>
        <MarkdownBody content={post.content} />
        {post.tags?.length > 0 && <div className="reading-tags">{post.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
        <Link className="reading-back" to="/blog">← Back to stories</Link>
      </article>
    </main>
  );
}
