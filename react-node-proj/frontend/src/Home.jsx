import { Link } from "react-router-dom";
import "./Home.css";

export default function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="hero-panel glass-panel">
          <span className="eyebrow"><span className="eyebrow-dot" /> A space for thoughtful writing</span>
          <h1>Ideas deserve<br /><em>room to breathe.</em></h1>
          <p>Read something that stays with you. Share something worth saying.</p>
          <div className="hero-actions">
            <Link className="button-primary glass-button" to="/blog">Explore stories <span aria-hidden="true">↗</span></Link>
            <Link className="button-secondary" to="/signup">Start writing</Link>
          </div>
        </div>
        <div className="hero-orbit orbit-top" aria-hidden="true" />
        <div className="hero-orbit orbit-bottom" aria-hidden="true" />
      </section>
      <footer className="home-footer"><span>between</span><span>Stories, saved in good company.</span><span>© 2026</span></footer>
    </main>
  );
}
