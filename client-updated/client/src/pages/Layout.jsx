// import { Outlet, useLocation } from "react-router-dom";
// import { useState, useEffect } from "react";
// import { Menu, X, ChevronRight } from "lucide-react";
// import Sidebar from "../components/Sidebar";
// import { SignIn, useUser, useAuth, UserButton } from "@clerk/clerk-react";
// import { setupAxiosInterceptors } from "../api/client";

// const PAGE_TITLES = {
//   "/ai": "Dashboard",
//   "/ai/community": "Community Showcase",
//   "/ai/write-article": "Article Writer",
//   "/ai/blog-titles": "Headline Generator",
//   "/ai/generate-images": "Image Studio",
//   "/ai/remove-background": "Background Eraser",
//   "/ai/remove-object": "Object Remover",
//   "/ai/review-resume": "Resume Review",
//   "/ai/agent-workspace": "Agent Workspace",
//   "/ai/career-copilot": "Career Copilot",
//   "/ai/generate-code": "Code Generator",
//   "/ai/generate-readme": "README Architect",
//   "/ai/code-auditor": "Code Auditor"
// };

// export default function Layout() {
//   const location = useLocation();
//   const [sidebar, setSidebar] = useState(false);
//   const { user, isLoaded } = useUser();
//   const { getToken, isSignedIn } = useAuth();

//   const pageTitle = PAGE_TITLES[location.pathname] || "Workspace";

//   useEffect(() => {
//     if (isSignedIn && getToken) {
//       setupAxiosInterceptors(getToken);
//     }
//   }, [isSignedIn, getToken]);

//   // The design system is light-only; make sure no stale dark class lingers.
//   useEffect(() => {
//     document.documentElement.classList.remove('dark', 'light');
//     localStorage.removeItem('theme');
//   }, []);

//   if (!isLoaded) {
//     return (
//       <div className="flex h-screen items-center justify-center bg-canvas">
//         <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
//       </div>
//     );
//   }

//   return user ? (
//     <div className="flex h-screen overflow-hidden bg-canvas text-heading">
//       <Sidebar sidebar={sidebar} setSidebar={setSidebar} />

//       <div className="flex min-w-0 flex-1 flex-col md:ml-64">
//         <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-5">
//           <div className="flex items-center gap-2">
//             <button
//               onClick={() => setSidebar(!sidebar)}
//               className="icon-btn md:hidden"
//               aria-label="Toggle sidebar"
//             >
//               {sidebar ? <X size={18} /> : <Menu size={18} />}
//             </button>

//             <nav className="flex items-center gap-2 text-[15px]">
//               <span className="hidden font-bold text-heading sm:inline">OrvynAI</span>
//               <ChevronRight size={16} className="hidden text-muted opacity-60 sm:inline" />
//               <span className="font-semibold text-heading">{pageTitle}</span>
//             </nav>
//           </div>

//           <UserButton afterSignOutUrl="/" />
//         </header>

//         <main className="flex-1 overflow-y-auto">
//           <Outlet />
//         </main>
//       </div>
//     </div>
//   ) : (
//     <div className="flex h-screen items-center justify-center bg-canvas">
//       <SignIn />
//     </div>
//   );
// }


import { Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { SignIn, useUser, useAuth } from "@clerk/clerk-react";
import { setupAxiosInterceptors } from "../api/client";

export default function Layout() {
  const [sidebar, setSidebar] = useState(false);
  const { user, isLoaded } = useUser();
  const { getToken, isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn && getToken) {
      setupAxiosInterceptors(getToken);
    }
  }, [isSignedIn, getToken]);

  // The design system is light-only; make sure no stale dark class lingers.
  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light');
    localStorage.removeItem('theme');
  }, []);

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return user ? (
    <div className="flex h-screen overflow-hidden bg-canvas text-heading">
      <Sidebar sidebar={sidebar} setSidebar={setSidebar} />

      <div className="flex min-w-0 flex-1 flex-col md:ml-64">
        <Navbar sidebar={sidebar} setSidebar={setSidebar} />

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  ) : (
    <div className="flex h-screen items-center justify-center bg-canvas">
      <SignIn />
    </div>
  );
}