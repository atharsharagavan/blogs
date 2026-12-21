import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

export default function BlogDetails() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/bloglist/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 404 ? "Blog not found." : "Could not load this blog.");
        return response.json();
      })
      .then(setPost)
      .catch(err => { if (err.name !== "AbortError") setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  if (loading) return <div className="container py-5 text-center">Loading blog...</div>;
  if (error) return <div className="container py-5 text-center" role="alert">{error}</div>;
  if (!post) return <div className="container py-5 text-center">Blog not found.</div>;

  return (
    <main className="container my-4">
      {post.cover && <img className="img-fluid rounded-3 w-100 mb-4" src={post.cover} alt="" style={{ maxHeight: 420, objectFit: "cover" }} />}
      <article className="mx-auto" style={{ maxWidth: 820 }}>
        <p className="text-muted">{post.author} · {new Date(post.date).toLocaleDateString()} · {post.readTime}</p>
        <h1 className="display-5 fw-bold">{post.title}</h1>
        <p className="lead">{post.description}</p>
        <div className="blog-content">{post.content.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        {post.tags?.length > 0 && <div className="mt-4">{post.tags.map(tag => <span key={tag} className="badge bg-primary me-2">#{tag}</span>)}</div>}
        <Link className="btn btn-outline-dark mt-4" to="/blog">← Back to all blogs</Link>
      </article>
    </main>
  );
}
