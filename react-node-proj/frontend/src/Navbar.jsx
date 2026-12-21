import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const refreshUser = useCallback(() => {
    fetch("/api/auth/me")
      .then(response => response.ok ? response.json() : null)
      .then(data => setUser(data?.user || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshUser();
    window.addEventListener("blogs:auth-changed", refreshUser);
    return () => window.removeEventListener("blogs:auth-changed", refreshUser);
  }, [refreshUser]);

  async function logout() {
    try { await fetch("/api/auth/logout", { method: "POST" }); }
    finally { setUser(null); navigate("/"); }
  }

  return (
    <header className="site-header">
      <nav className="nav-glass" aria-label="Main navigation">
        <Link className="brand" to="/" aria-label="Open home"><span className="brand-mark">b.</span><span>between</span></Link>
        <div className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/blog">Stories</NavLink>
        </div>
        <div className="nav-actions">
          {user ? (
            <>
              <Link className="nav-login" to="/my-stories">My writing</Link>
              <Link className="nav-login profile-nav-link" to="/bookmarks">Saved</Link>
              <Link className="nav-join" to="/write">Write <span aria-hidden="true">↗</span></Link>
              <Link className="nav-login profile-nav-link" to="/profile">Profile</Link>
              <button className="nav-login" type="button" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link className="nav-login" to="/login">Log in</Link>
              <Link className="nav-join" to="/signup">Create account <span aria-hidden="true">↗</span></Link>
            </>
          )}
        </div>
      <button className="nav-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? "Close" : "Menu"}<span aria-hidden="true">{menuOpen ? "×" : "☰"}</span></button>
      {menuOpen && <div className="mobile-navigation glass-panel" id="mobile-navigation">
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink to="/blog" onClick={() => setMenuOpen(false)}>Stories</NavLink>
        {user ? <>
          <Link to="/my-stories" onClick={() => setMenuOpen(false)}>My writing</Link>
          <Link to="/bookmarks" onClick={() => setMenuOpen(false)}>Saved stories</Link>
          <Link to="/write" onClick={() => setMenuOpen(false)}>Write a story ↗</Link>
          <Link to="/profile" onClick={() => setMenuOpen(false)}>Profile</Link>
          <button type="button" onClick={() => { setMenuOpen(false); logout(); }}>Log out</button>
        </> : <>
          <Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
          <Link to="/signup" onClick={() => setMenuOpen(false)}>Create account ↗</Link>
        </>}
      </div>}
      </nav>
    </header>
  );
}
