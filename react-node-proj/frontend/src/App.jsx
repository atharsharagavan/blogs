import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Home";
import Blogs from "./Blogs";
import Navbar from "./Navbar";
import BlogDetails from "./BlogDetails";
import AuthPage from "./AuthPage";
import WriterPage from "./WriterPage";
import ProfilePage from "./ProfilePage";
import BookmarksPage from "./BookmarksPage";
import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <div className="ambient ambient-one" aria-hidden="true" />
        <div className="ambient ambient-two" aria-hidden="true" />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/blog" element={<Blogs />} />
          <Route path="/blogdetail/:id" element={<BlogDetails />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/write" element={<WriterPage />} />
          <Route path="/write/:id" element={<WriterPage />} />
          <Route path="/my-stories" element={<WriterPage dashboard />} />
          <Route path="/author/:id" element={<ProfilePage />} />
          <Route path="/profile" element={<ProfilePage edit />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
export default App;
