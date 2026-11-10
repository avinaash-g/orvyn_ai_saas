// import { useEffect, useState } from "react";
// import { useLocation } from "react-router-dom";
// import { Sun, Moon, ChevronRight } from "lucide-react";
// import { UserButton } from '@clerk/clerk-react';

// const routeTitles = {
//   "/ai": "Dashboard",
//   "/ai/community": "Community Showcase",
//   "/ai/agent-workspace": "Agent Workspace",
//   "/ai/career-copilot": "Career Copilot",
//   "/ai/code-auditor": "Code Auditor",
//   "/ai/write-article": "Article Writer",
//   "/ai/blog-titles": "Headline Generator",
//   "/ai/generate-images": "Image Studio",
//   "/ai/generate-code": "Code Generator",
//   "/ai/generate-readme": "README Architect",
//   "/ai/review-resume": "Resume Review",
//   "/ai/remove-background": "Background Eraser",
//   "/ai/remove-object": "Object Remover"
// };

// const Navbar = () => {
//   const location = useLocation();
//   const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

//   const currentTitle = routeTitles[location.pathname] || "Workspace";

//   useEffect(() => {
//     if (theme === 'dark') {
//       document.documentElement.classList.add('dark');
//       document.documentElement.classList.remove('light');
//     } else {
//       document.documentElement.classList.add('light');
//       document.documentElement.classList.remove('dark');
//     }
//     localStorage.setItem('theme', theme);
//   }, [theme]);

//   const toggleTheme = () => {
//     setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
//   };

//   return (
//     <header className="sticky top-0 z-20 w-full h-14 bg-white/90 backdrop-blur-md border-b border-[#E7DFD6] flex items-center justify-between px-6 transition-colors">
//       <div className="flex items-center gap-2 text-xs font-mono text-[#77727D]">
//         <span className="font-semibold text-[#25232A]">OrvynAI</span>
//         <ChevronRight size={13} className="opacity-40" />
//         <span className="text-[#25232A] font-sans font-medium text-xs sm:text-sm">{currentTitle}</span>
//       </div>

//       <div className="flex items-center gap-3">
//         <button
//           onClick={toggleTheme}
//           type="button"
//           aria-label="Toggle color theme"
//           className="p-1.5 rounded-lg border border-[#E7DFD6] bg-[#FFFCF9] hover:bg-[#F5F1ED] text-[#77727D] hover:text-[#25232A] transition cursor-pointer"
//         >
//           {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
//         </button>

//         <div className="flex items-center pl-2 border-l border-[#E7DFD6]">
//           <UserButton afterSignOutUrl="/" />
//         </div>
//       </div>
//     </header>
//   );
// };

// export default Navbar;

import { useLocation } from "react-router-dom";
import { Menu, X, ChevronRight } from "lucide-react";
import { UserButton } from "@clerk/clerk-react";

// Same accent colours as the sidebar group headings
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