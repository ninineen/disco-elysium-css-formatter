import { useEffect, useState } from "react";
import Formatter from "./pages/Formatter";
import Guide from "./pages/Guide";
import Footer from "./components/Footer";
import ThemeToggle from "./components/ThemeToggle";

type Page = "formatter" | "guide";

const SITE_TITLE = "Disco Elysium CSS Formatter";
const PAGE_TITLES: Record<Page, string> = {
  formatter: SITE_TITLE,
  guide: `Guide · ${SITE_TITLE}`,
};

// Hash routing keeps the page in the URL (refresh, Back, shareable links)
// without needing server rewrites on GitHub Pages.
function pageFromHash(): Page {
  return window.location.hash === "#/guide" ? "guide" : "formatter";
}

export default function App() {
  const [page, setPage] = useState<Page>(pageFromHash);

  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[page];
  }, [page]);

  function navigate(next: Page) {
    if (next === page) return;
    window.location.hash = next === "guide" ? "#/guide" : "#/";
    window.scrollTo(0, 0);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Disco Elysium CSS Formatter</h1>
        <nav className="app-nav">
          <button
            className={page === "formatter" ? "nav-btn active" : "nav-btn"}
            aria-current={page === "formatter" ? "page" : undefined}
            onClick={() => navigate("formatter")}
          >
            Formatter
          </button>
          <button
            className={page === "guide" ? "nav-btn active" : "nav-btn"}
            aria-current={page === "guide" ? "page" : undefined}
            onClick={() => navigate("guide")}
          >
            Guide
          </button>
          <ThemeToggle />
        </nav>
      </header>
      <main className="app-main">
        {page === "formatter" ? (
          <Formatter onOpenGuide={() => navigate("guide")} />
        ) : (
          <Guide />
        )}
      </main>
      <Footer />
    </div>
  );
}
