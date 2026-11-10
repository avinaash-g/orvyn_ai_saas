// import { NavLink, Link } from 'react-router-dom';

// import {

//   House,

//   SquarePen,

//   Hash,

//   Image,

//   Eraser,

//   Scissors,

//   FileText,

//   Users,

//   Sparkles,

//   LogOut,

//   Briefcase,

//   Code2,

//   ShieldAlert,

//   Zap,

//   Crown

// } from 'lucide-react';

// import { useUser, useClerk, Protect } from '@clerk/clerk-react';



// // Each group gets its own accent colour (full class names so Tailwind can see them).

// const TONES = {

//   primary: { text: 'text-primary', dot: 'bg-primary' },

//   mint: { text: 'text-mint', dot: 'bg-mint' },

//   amber: { text: 'text-amber', dot: 'bg-amber' },

//   rose: { text: 'text-rose', dot: 'bg-rose' }

// };



// const navigationGroups = [

//   {

//     title: "Overview",

//     tone: "primary",

//     items: [

//       { to: "/ai", label: "Dashboard", icon: House },

//       { to: "/ai/community", label: "Community", icon: Users }

//     ]

//   },

//   {

//     title: "Agents",

//     tone: "mint",

//     items: [

//       { to: "/ai/agent-workspace", label: "Agent Workspace", icon: Sparkles },

//       { to: "/ai/career-copilot", label: "Career Copilot", icon: Briefcase },

//       { to: "/ai/code-auditor", label: "Code Auditor", icon: ShieldAlert }

//     ]

//   },

//   {

//     title: "Studio",

//     tone: "amber",

//     items: [

//       { to: "/ai/write-article", label: "Write Article", icon: SquarePen },

//       { to: "/ai/blog-titles", label: "Headline Generator", icon: Hash },

//       { to: "/ai/generate-images", label: "Image Studio", icon: Image },

//       { to: "/ai/generate-code", label: "Code Generator", icon: Code2 },

//       { to: "/ai/generate-readme", label: "README Architect", icon: FileText }

//     ]

//   },

//   {

//     title: "Utilities",

//     tone: "rose",

//     items: [

//       { to: "/ai/review-resume", label: "Review Resume", icon: FileText },

//       { to: "/ai/remove-background", label: "Remove Background", icon: Eraser },

//       { to: "/ai/remove-object", label: "Remove Object", icon: Scissors }

//     ]

//   }

// ];



// export default function Sidebar({ sidebar, setSidebar }) {

//   const { user } = useUser();

//   const { signOut, openUserProfile } = useClerk();



//   return (

//     <aside

//       className={`fixed bottom-0 left-0 top-0 z-30 flex w-64 flex-col justify-between border-r border-border bg-surface shadow-sm transition-transform duration-200 ease-in-out md:translate-x-0 ${sidebar ? "translate-x-0" : "-translate-x-full"

//         }`}

//     >

//       {/* Logo */}

//       <div className="flex h-14 shrink-0 items-center border-b border-border px-5">

//         <Link to="/" className="flex items-center gap-3" aria-label="OrvynAI Home">

//           <div className="grid h-9 w-9 place-items-center rounded-xl border border-primary/25 bg-gradient-to-br from-primary-light to-white shadow-sm">

//             <Zap size={18} className="text-primary" />

//           </div>

//           <span className="text-xl font-bold tracking-tight text-heading">

//             Orvyn<span className="text-primary">AI</span>

//           </span>

//         </Link>

//       </div>







//       {/* Navigation */}

//       <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">

//         {navigationGroups.map((group) => {

//           const tone = TONES[group.tone];

//           return (

//             <div key={group.title} className="space-y-1">

//               {/* Coloured group heading */}

//               <div className="flex items-center gap-2 px-2.5 pb-1">

//                 <span className={`h-2 w-2 rounded-full ${tone.dot}`} />

//                 <span className={`font-mono text-xs font-semibold uppercase tracking-wider ${tone.text}`}>

//                   {group.title}

//                 </span>

//                 <span className="h-px flex-1 bg-border-subtle" />

//               </div>



//               {group.items.map(({ to, label, icon: Icon }) => (

//                 <NavLink

//                   key={to}

//                   to={to}

//                   end={to === "/ai"}

//                   onClick={() => setSidebar(false)}

//                   className={({ isActive }) =>

//                     `group relative flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13px] transition-all duration-150 ${isActive

//                       ? "border border-primary/20 bg-primary-light font-semibold text-primary shadow-sm"

//                       : "border border-transparent font-medium text-body hover:bg-surface-hover hover:text-heading"

//                     }`

//                   }

//                 >

//                   {({ isActive }) => (

//                     <>

//                       {isActive && (

//                         <span className="absolute -left-[13px] top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />

//                       )}

//                       <span

//                         className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-all duration-150 ${isActive

//                             ? "bg-primary text-white shadow-[0_2px_6px_-1px_rgba(107,47,160,0.45)]"

//                             : "text-body group-hover:bg-surface-2 group-hover:text-heading"

//                           }`}

//                       >

//                         <Icon size={15} />

//                       </span>

//                       <span className="truncate">{label}</span>

//                     </>

//                   )}

//                 </NavLink>

//               ))}

//             </div>

//           );

//         })}

//       </nav>



//       <div className="shrink-0 border-b border-border p-3">

//         <div className="flex items-center gap-2 rounded-xl border border-border bg-canvas p-2">

//           <button

//             type="button"

//             onClick={openUserProfile}

//             className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"

//           >

//             <img

//               src={user?.imageUrl}

//               className="h-9 w-9 shrink-0 rounded-full border border-border object-cover ring-2 ring-primary-light"

//               alt="user avatar"

//             />

//             <div className="min-w-0">

//               <p className="truncate text-[13px] font-semibold leading-tight text-heading">

//                 {user?.firstName || user?.fullName || "Account"}

//               </p>

//               <Protect

//                 plan="premium"

//                 fallback={

//                   <span className="mt-1 inline-flex items-center rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">

//                     Free

//                   </span>

//                 }

//               >

//                 <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-light px-2 py-0.5 text-[10px] font-semibold text-primary">

//                   <Crown size={10} /> Premium

//                 </span>

//               </Protect>

//             </div>

//           </button>

//           <button onClick={signOut} title="Sign out" className="icon-btn hover:!text-rose">

//             <LogOut size={15} />

//           </button>

//         </div>

//       </div>

//     </aside>

//   );

// }



import { NavLink, Link } from 'react-router-dom';
import {
  House,
  SquarePen,
  Hash,
  Image,
  Eraser,
  Scissors,
  FileText,
  Users,
  Sparkles,
  LogOut,
  Briefcase,
  Code2,
  ShieldAlert,
  Zap,
  Crown
} from 'lucide-react';
import { useUser, useClerk, Protect } from '@clerk/clerk-react';

// Each group gets its own accent colour (full class names so Tailwind can see them).
const TONES = {
  primary: { text: 'text-primary', dot: 'bg-primary' },
  mint: { text: 'text-mint', dot: 'bg-mint' },
  amber: { text: 'text-amber', dot: 'bg-amber' },
  rose: { text: 'text-rose', dot: 'bg-rose' }
};

const navigationGroups = [
  {
    title: "Overview",
    tone: "primary",
    items: [
      { to: "/ai", label: "Dashboard", icon: House },
      { to: "/ai/community", label: "Community", icon: Users }
    ]
  },
  {
    title: "Agents",
    tone: "mint",
    items: [
      { to: "/ai/agent-workspace", label: "Agent Workspace", icon: Sparkles },
      { to: "/ai/career-copilot", label: "Career Copilot", icon: Briefcase },
      { to: "/ai/code-auditor", label: "Code Auditor", icon: ShieldAlert }
    ]
  },
  {
    title: "Studio",
    tone: "amber",
    items: [
      { to: "/ai/write-article", label: "Write Article", icon: SquarePen },
      { to: "/ai/blog-titles", label: "Headline Generator", icon: Hash },
      { to: "/ai/generate-images", label: "Image Studio", icon: Image },
      { to: "/ai/generate-code", label: "Code Generator", icon: Code2 },
      { to: "/ai/generate-readme", label: "README Architect", icon: FileText }
    ]
  },
  {
    title: "Utilities",
    tone: "rose",
    items: [
      { to: "/ai/review-resume", label: "Review Resume", icon: FileText },
      { to: "/ai/remove-background", label: "Remove Background", icon: Eraser },
      { to: "/ai/remove-object", label: "Remove Object", icon: Scissors }
    ]
  }
];

export default function Sidebar({ sidebar, setSidebar }) {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();

  return (
    <aside
      className={`fixed bottom-0 left-0 top-0 z-30 flex w-64 flex-col justify-between border-r border-border bg-surface shadow-sm transition-transform duration-200 ease-in-out md:translate-x-0 ${
        sidebar ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center border-b border-border pl-6 pr-5">
        <Link to="/" className="flex items-center gap-3 no-underline" aria-label="OrvynAI Home">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-primary/25 bg-gradient-to-br from-primary-light to-white shadow-sm">
            <Zap size={18} className="text-primary" />
          </div>
          <span
            style={{ fontFamily: "'Sora', var(--font-sans)" }}
            className="text-[22px] font-extrabold leading-none tracking-[-0.05em] text-heading"
          >
            Orvyn<span className="text-primary">AI</span>
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {navigationGroups.map((group) => {
          const tone = TONES[group.tone];
          return (
            <div key={group.title} className="space-y-1">
              {/* Coloured group heading */}
              <div className="flex items-center gap-2 px-2.5 pb-1">
                <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
                <span className={`font-mono text-xs font-semibold uppercase tracking-wider ${tone.text}`}>
                  {group.title}
                </span>
                <span className="h-px flex-1 bg-border-subtle" />
              </div>

              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/ai"}
                  onClick={() => setSidebar(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13px] transition-all duration-150 ${
                      isActive
                        ? "border border-primary/20 bg-primary-light font-semibold text-primary shadow-sm"
                        : "border border-transparent font-medium text-body hover:bg-surface-hover hover:text-heading"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute -left-[17px] top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />
                      )}
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-all duration-150 ${
                          isActive
                            ? "bg-primary text-white shadow-[0_2px_6px_-1px_rgba(107,47,160,0.45)]"
                            : "text-body group-hover:bg-surface-2 group-hover:text-heading"
                        }`}
                      >
                        <Icon size={15} />
                      </span>
                      <span className="truncate">{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      {/* Account: big avatar, name, plan, sign out */}
      <div className="shrink-0 border-t border-border bg-surface p-4">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-gradient-to-b from-surface to-canvas p-2.5 shadow-sm">
          <button
            type="button"
            onClick={openUserProfile}
            title="Manage account"
            className="relative shrink-0 cursor-pointer"
          >
            <img
              src={user?.imageUrl}
              alt="user avatar"
              className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-sm ring-2 ring-primary-light"
            />
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-mint" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold leading-tight text-heading">
              {user?.firstName || user?.fullName || "Account"}
            </p>
            <Protect
              plan="premium"
              fallback={
                <span className="mt-1 inline-flex items-center rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted">
                  Free
                </span>
              }
            >
              <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-light px-2 py-0.5 text-[10px] font-semibold text-primary">
                <Crown size={10} /> Premium
              </span>
            </Protect>
          </div>

          <button onClick={signOut} title="Sign out" className="icon-btn hover:!text-rose">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}