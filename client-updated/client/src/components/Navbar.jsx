import { useLocation } from "react-router-dom";
import { Menu, X, ChevronRight } from "lucide-react";
import { UserButton } from "@clerk/clerk-react";


const TONES = {
  primary: { text: "text-primary", dot: "bg-primary" },
  mint: { text: "text-mint", dot: "bg-mint" },
  amber: { text: "text-amber", dot: "bg-amber" },
  rose: { text: "text-rose", dot: "bg-rose" }
};

const routeMeta = {
  "/ai": { title: "Dashboard", group: "Overview", tone: "primary" },
  "/ai/community": { title: "Community", group: "Overview", tone: "primary" },
  "/ai/agent-workspace": { title: "Agent Workspace", group: "Agents", tone: "mint" },
  "/ai/career-copilot": { title: "Career Copilot", group: "Agents", tone: "mint" },
  "/ai/code-auditor": { title: "Code Auditor", group: "Agents", tone: "mint" },
  "/ai/write-article": { title: "Write Article", group: "Studio", tone: "amber" },
  "/ai/blog-titles": { title: "Headline Generator", group: "Studio", tone: "amber" },
  "/ai/generate-images": { title: "Image Studio", group: "Studio", tone: "amber" },
  "/ai/generate-code": { title: "Code Generator", group: "Studio", tone: "amber" },
  "/ai/generate-readme": { title: "README Architect", group: "Studio", tone: "amber" },
  "/ai/review-resume": { title: "Review Resume", group: "Utilities", tone: "rose" },
  "/ai/remove-background": { title: "Remove Background", group: "Utilities", tone: "rose" },
  "/ai/remove-object": { title: "Remove Object", group: "Utilities", tone: "rose" }
};

const Navbar = ({ sidebar, setSidebar }) => {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, "") || "/";
  const page = routeMeta[path] || { title: "Workspace", group: null, tone: "primary" };
  const tone = TONES[page.tone];

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setSidebar(!sidebar)}
          className="icon-btn md:hidden"
          aria-label="Toggle sidebar"
        >
          {sidebar ? <X size={18} /> : <Menu size={18} />}
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2.5">
          {page.group && (
            <>
              <span
                className={`hidden items-center gap-2 rounded-full border border-border bg-canvas px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider shadow-xs sm:inline-flex ${tone.text}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                {page.group}
              </span>
              <ChevronRight size={15} className="hidden text-muted opacity-60 sm:block" />
            </>
          )}
          <span className="truncate text-base font-bold tracking-tight text-heading">{page.title}</span>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <span className="h-6 w-px bg-border" />
        <UserButton afterSignOutUrl="/" />
      </div>
    </header>
  );
};

export default Navbar;