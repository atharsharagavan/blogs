import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MarkdownBody from "./MarkdownBody";
import "./BlogDetails.css";

const emptyEngagement = { likes: 0, bookmarks: 0, comments: 0, liked: false, bookmarked: false };

export default function BlogDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [engagement, setEngagement] = useState(emptyEngagement);
  const [comments, setComments] = useState([]);
  const [user, setUser] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);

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

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`/api/bloglist/${encodeURIComponent(id)}/engagement`, { signal: controller.signal }).then(response => response.ok ? response.json() : emptyEngagement),
      fetch(`/api/bloglist/${encodeURIComponent(id)}/comments`, { signal: controller.signal }).then(response => response.ok ? response.json() : { comments: [] }),
      fetch("/api/auth/me", { signal: controller.signal }).then(response => response.ok ? response.json() : null),
    ]).then(([activity, commentData, account]) => {
      setEngagement(activity || emptyEngagement);
      setComments(Array.isArray(commentData?.comments) ? commentData.comments : []);
      setUser(account?.user || null);
    }).catch(err => { if (err.name !== "AbortError") setCommentError("Could not load story activity."); });
    return () => controller.abort();
  }, [id]);

  async function toggle(kind) {
    if (!user) { navigate("/login"); return; }
    const key = kind === "like" ? "liked" : "bookmarked";
    try {
      const response = await fetch(`/api/bloglist/${encodeURIComponent(id)}/${kind}`, { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not update story activity.");
      setEngagement(current => ({ ...current, [key]: data.active, [kind === "like" ? "likes" : "bookmarks"]: Math.max(0, current[kind === "like" ? "likes" : "bookmarks"] + (data.active ? 1 : -1)) }));
    } catch (err) {
      setCommentError(err.message || "Could not update story activity.");
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    if (!user) { navigate("/login"); return; }
    setCommentError("");
    setCommentBusy(true);
    try {
      const response = await fetch(`/api/bloglist/${encodeURIComponent(id)}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: commentText }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not add your comment.");
      setComments(current => [...current, data.comment]);
      setCommentText("");
      setEngagement(current => ({ ...current, comments: current.comments + 1 }));
    } catch (err) {
      setCommentError(err.message || "Could not add your comment.");
    } finally {
      setCommentBusy(false);
    }
  }

  async function deleteComment(commentId) {
    try {
      const response = await fetch(`/api/bloglist/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete this comment.");
      setComments(current => current.filter(item => item.id !== commentId));
      setEngagement(current => ({ ...current, comments: Math.max(0, current.comments - 1) }));
    } catch (err) {
      setCommentError(err.message || "Could not delete this comment.");
    }
  }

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
        <div className="reading-engagement glass-panel">
          <button className={engagement.liked ? "active" : ""} type="button" onClick={() => toggle("like")} aria-pressed={engagement.liked}><span aria-hidden="true">♡</span> {engagement.likes} {engagement.likes === 1 ? "like" : "likes"}</button>
          <button className={engagement.bookmarked ? "active" : ""} type="button" onClick={() => toggle("bookmark")} aria-pressed={engagement.bookmarked}><span aria-hidden="true">⌑</span> {engagement.bookmarked ? "Saved" : "Save"} · {engagement.bookmarks}</button>
          <span>{engagement.comments} {engagement.comments === 1 ? "comment" : "comments"}</span>
        </div>
        <section className="comments-section">
          <div className="comments-heading"><h2>Conversation</h2><span>{comments.length}</span></div>
          {user ? <form className="comment-form" onSubmit={submitComment}><textarea value={commentText} onChange={event => setCommentText(event.target.value)} maxLength={2000} rows="3" placeholder="Add a thoughtful comment…" required /><button className="writer-primary" type="submit" disabled={commentBusy || !commentText.trim()}>{commentBusy ? "Posting…" : "Post comment"} <span>↗</span></button></form> : <p className="comment-signin"><Link to="/login">Log in</Link> to join the conversation.</p>}
          {commentError && <p className="comment-error" role="alert">{commentError}</p>}
          {comments.length === 0 ? <p className="no-comments">No comments yet.</p> : <div className="comment-list">{comments.map(comment => <article className="comment-card" key={comment.id}><div><Link to={`/author/${comment.authorId}`}>{comment.authorName}</Link><time>{new Date(comment.createdAt).toLocaleDateString()}</time></div><p>{comment.text}</p>{user?.id === comment.authorId && <button type="button" onClick={() => deleteComment(comment.id)}>Delete</button>}</article>)}</div>}
        </section>
        <Link className="reading-back" to="/blog">← Back to stories</Link>
      </article>
    </main>
  );
}
