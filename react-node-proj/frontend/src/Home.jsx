import { Link } from "react-router-dom";
import "./Home.css";

export default function Home() {
  return (
    <main className="home">
      <section className="hero">
        <h1>MY BLOG</h1>
        <p>Read powerful stories · Share real thoughts · Build your voice</p>
        <Link className="primary-btn" to="/blog">Explore blogs</Link>
      </section>
      <footer className="footer">
        <p>© 2026 Blog Hub · Think · Write · Inspire</p>
      </footer>
    </main>
  );
}
