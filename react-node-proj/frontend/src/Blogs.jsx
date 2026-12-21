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
        if (!response.ok) throw new Error("Could not load blogs. Check the API and database connection.");
        return response.json();
      })
      .then(data => setBlogs(Array.isArray(data.blogPost) ? data.blogPost : []))
      .catch(err => { if (err.name !== "AbortError") setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  if (loading) return <div className="container py-5 text-center"><h5>Loading articles...</h5></div>;
  if (error) return <div className="container py-5 text-center text-danger" role="alert"><h5>{error}</h5></div>;

  return (
    <main className="blogs-page">
      <section className="blogs-hero">
        <h1>Explore Ideas</h1>
        <p>Real thoughts · Real stories · Real voices</p>
      </section>
      <section className="container py-5">
        <h2 className="text-center mb-4 fw-bold">Our Blogs</h2>
        {blogs.length === 0 ? (
          <p className="text-center text-muted">No posts are published yet.</p>
        ) : (
          <div className="row g-4">
            {blogs.map(blog => (
              <article className="col-12 col-sm-6 col-md-4" key={blog._id}>
                <div className="card blog-card h-100">
                  {blog.cover && <img className="card-img-top" src={blog.cover} alt="" loading="lazy" />}
                  <div className="card-body">
                    <h3 className="card-title h5 fw-bold">{blog.title}</h3>
                    <p className="card-text text-muted">{blog.description}</p>
                    <Link to={`/blogdetail/${blog._id}`} className="btn read-btn">Read More →</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
