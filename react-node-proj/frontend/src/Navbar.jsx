import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

export default function Navbar() {
  const [user, setUser] = useState(null);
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
      </nav>
    </header>
  );
}
