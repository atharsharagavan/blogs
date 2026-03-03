import React, { useEffect, useState } from "react";
import "./Home.css";

const Home = () => {

  const [blogs, setBlogs] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/blogs")
      .then(res => res.json())
      .then(data => setBlogs(data.slice(0, 3)));
  }, []);

  return (
    <div className="home">

      

      {/* HERO SECTION */}
      <section className="hero">
        <h1>MY BLOG</h1>
        <p>Read powerful stories • Share real thoughts • Build your voice</p>

        
      </section>

      
      {/* FOOTER */}
      <footer className="footer">
        <p>© 2026 BLOG HUB • Think • Write • Inspire</p>
      </footer>

    </div>
  );
};

export default Home;
