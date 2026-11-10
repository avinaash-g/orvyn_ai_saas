import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  SquarePen,
  Hash,
  Image as ImageIcon,
  Eraser,
  Scissors,
  Briefcase,
  Code2,
  FileCode2,
  FileText,
  Users,
  ArrowRight,
  ChevronRight,
  ShieldAlert,
  Zap,
  Activity,
  CheckCircle2,
  Sparkles,
  Check,
  Loader2
} from 'lucide-react';
import { useUser, UserButton, SignInButton, PricingTable } from '@clerk/clerk-react';

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const NAV = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' }
];

const STATS = [
  { value: '12', label: 'Integrated AI tools' },
  { value: '5', label: 'Gated pipeline stages' },
  { value: 'Live', label: 'Run status & telemetry' }
];

const PIPELINE = [
  { label: 'Guardrail', desc: 'Boundary check', icon: ShieldAlert },
  { label: 'RAG Plan', desc: 'Vector search', icon: Sparkles },
  { label: 'Agents', desc: 'Multi-agent dispatch', icon: Activity },
  { label: 'Synthesis', desc: 'Artifact generation', icon: Code2 },
  { label: 'Verify', desc: 'Quality gate', icon: CheckCircle2 }
];

// Tone colours match the sidebar groups
const TONE = {
  primary: 'border-primary/15 bg-primary-light text-primary',
  mint: 'border-mint/20 bg-mint-light text-mint',
  amber: 'border-amber/20 bg-amber/10 text-amber',
  rose: 'border-rose/20 bg-rose/10 text-rose'
};

const TOOLS = [
  { title: 'Agent Workspace', desc: 'Multi-agent orchestration executing sequential workflows.', to: '/ai/agent-workspace', icon: Sparkles, tone: 'mint', tag: 'Agent' },
  { title: 'Career Copilot', desc: 'Semantic ATS resume analysis and vacancy matching.', to: '/ai/career-copilot', icon: Briefcase, tone: 'mint', tag: 'Agent' },
  { title: 'Code Auditor', desc: 'AST code inspection and unified git patch creation.', to: '/ai/code-auditor', icon: ShieldAlert, tone: 'mint', tag: 'Agent' },
  { title: 'Code Generator', desc: 'Generate production-ready algorithms across languages.', to: '/ai/generate-code', icon: Code2, tone: 'amber', tag: 'Studio' },
  { title: 'README Architect', desc: 'Synthesize complete GitHub documentation and badges.', to: '/ai/generate-readme', icon: FileCode2, tone: 'amber', tag: 'Studio' },
  { title: 'Article Writer', desc: 'Publication-ready long-form articles with markdown.', to: '/ai/write-article', icon: SquarePen, tone: 'amber', tag: 'Studio' },
  { title: 'Headline Generator', desc: 'High-CTR editorial titles with intent categorization.', to: '/ai/blog-titles', icon: Hash, tone: 'amber', tag: 'Studio' },
  { title: 'Image Studio', desc: 'Generate high-fidelity assets across render styles.', to: '/ai/generate-images', icon: ImageIcon, tone: 'amber', tag: 'Studio' },
  { title: 'Resume Reviewer', desc: 'ATS-scored resume critique with actionable fixes.', to: '/ai/review-resume', icon: FileText, tone: 'rose', tag: 'Utility' },
  { title: 'Background Eraser', desc: 'Automated subject isolation with transparent output.', to: '/ai/remove-background', icon: Eraser, tone: 'rose', tag: 'Utility' },
  { title: 'Object Remover', desc: 'Neural inpainting to eliminate unwanted elements.', to: '/ai/remove-object', icon: Scissors, tone: 'rose', tag: 'Utility' },
  { title: 'Community Showcase', desc: 'Browse generative art shared across the network.', to: '/ai/community', icon: Users, tone: 'primary', tag: 'Community' }
];

const clerkAppearance = {
  variables: {
    colorPrimary: '#6B2FA0',
    colorText: '#25232A',
    colorBackground: '#FFFFFF',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    borderRadius: '0.75rem'
  }
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

// Fades/slides its children in the first time they scroll into view.
function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 no-underline" aria-label="OrvynAI home">
      <span className="grid h-9 w-9 place-items-center rounded-xl border border-primary/25 bg-gradient-to-br from-primary-light to-white shadow-sm">
        <Zap size={18} className="text-primary" />
      </span>
      <span
        style={{ fontFamily: "'Sora', var(--font-sans)" }}
        className="text-[22px] font-extrabold leading-none tracking-[-0.05em] text-heading"
      >
        Orvyn<span className="text-primary">AI</span>
      </span>
    </Link>
  );
}

function SectionHeading({ eyebrow, title, sub }) {
  return (
    <Reveal className="mx-auto mb-10 max-w-2xl text-center">
      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">{eyebrow}</span>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-heading sm:text-[32px]">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{sub}</p>
    </Reveal>
  );
}

// Decorative product mock-up for the hero (reuses the real pipeline styles)
function ProductPreview() {
  const steps = [
    { t: 'Safety & Guardrails', d: 'Input validated, content checks passed', s: 'completed' },
    { t: 'Planner & Vector RAG', d: 'Knowledge base retrieved, plan built', s: 'completed' },
    { t: 'Market Intelligence', d: 'Live trends and competitors gathered', s: 'completed' },
    { t: 'Multi-Agent Hub', d: 'Strategist, SEO and Social agents running', s: 'running' },
    { t: 'Creative Studio', d: 'Visual assets and final deliverables', s: 'pending' }
  ];

  return (
    <div className="relative mx-auto w-full max-w-3xl text-left" aria-hidden="true">
      <div className="absolute -inset-x-8 -bottom-10 -top-6 -z-10 rounded-[2rem] bg-primary/15 blur-3xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
        <div className="flex items-center gap-1.5 border-b border-border-subtle bg-canvas px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-mint/70" />
          <span className="ml-3 text-[11px] font-medium text-muted">Agent Workspace</span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <div className="saas-input flex items-center text-xs text-muted">
              Enterprise agentic orchestration platform with vector memory
            </div>
            <span className="saas-button saas-button-sm shrink-0">
              <Sparkles size={13} /> Run Agent
            </span>
          </div>

          <div className="execution-list">
            {steps.map((s, i) => (
              <div key={s.t} className={`execution-step is-${s.s}`}>
                <div className="execution-index-node">
                  {s.s === 'completed' ? <Check size={13} /> : s.s === 'running' ? <Loader2 size={13} className="spin" /> : i + 1}
                </div>
                <div className="execution-copy">
                  <div className="execution-title-row">
                    <strong>{s.t}</strong>
                    <span className={`step-status-pill ${s.s}`}>{s.s}</span>
                  </div>
                  <p>{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Home() {
  const { isSignedIn } = useUser();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-heading">
      
      <header
        className={`sticky top-0 z-40 w-full border-b transition-all duration-300 ${
          scrolled ? 'border-border bg-surface/80 shadow-xs backdrop-blur-xl' : 'border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-body no-underline transition hover:bg-surface-2 hover:text-heading"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isSignedIn ? (
              <>
                <button onClick={() => navigate('/ai')} className="saas-button saas-button-sm">
                  Console <ArrowRight size={13} />
                </button>
                <UserButton afterSignOutUrl="/" />
              </>
            ) : (
              <>
                <SignInButton mode="modal">
                  <button className="saas-button-secondary saas-button-sm">Sign in</button>
                </SignInButton>
                <button onClick={() => navigate('/ai')} className="saas-button saas-button-sm">
                  Get started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      
      <section className="relative overflow-hidden">
        <div className="hero-glow absolute inset-0" />
        <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgba(231,223,214,0.55)_1px,transparent_1px),linear-gradient(to_bottom,rgba(231,223,214,0.55)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)] [-webkit-mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />

        <div className="relative mx-auto max-w-4xl px-5 pb-6 pt-14 text-center sm:pt-20">
          <Reveal>
            <div className="saas-badge">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" />
              Autonomous multi-agent architecture
            </div>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mt-5 text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] text-heading sm:text-[60px]">
              Orchestrate <span className="text-primary">autonomous AI workflows</span> with precision
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-body sm:text-base">
              Coordinate multi-step agents, audit codebases against security heuristics, analyze resumes, and
              synthesize production assets from one interface.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button onClick={() => navigate('/ai')} className="saas-button min-h-[44px] px-6">
                Launch platform <ArrowRight size={14} />
              </button>
              <a href="#how-it-works" className="saas-button-secondary min-h-[44px] px-6 no-underline">
                See how it works
              </a>
            </div>
            <p className="mt-3 text-xs text-muted">Start free, upgrade when you need more.</p>
          </Reveal>

          <Reveal delay={320} className="mt-14">
            <ProductPreview />
          </Reveal>
        </div>
      </section>

      
      <section className="mx-auto max-w-4xl px-5 pb-20 pt-16">
        <Reveal>
          <div className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            {STATS.map((s) => (
              <div key={s.label} className="px-3 py-5 text-center sm:py-6">
                <div className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">{s.value}</div>
                <div className="mt-1 text-[11px] text-muted sm:text-xs">{s.label}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-20">
        <SectionHeading
          eyebrow="How it works"
          title="Five gated stages, one reliable run"
          sub="Every request moves through the same pipeline, so each agent builds on verified work from the one before it."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {PIPELINE.map((p, idx) => {
            const Icon = p.icon;
            return (
              <Reveal key={p.label} delay={idx * 80} className="h-full">
                <div className="saas-card flex h-full flex-col items-center gap-1.5 p-5 text-center">
                  <div className="grid h-10 w-10 place-items-center rounded-xl border border-primary/15 bg-primary-light text-primary">
                    <Icon size={17} />
                  </div>
                  <div className="mt-2 text-[13px] font-semibold text-heading">
                    <span className="mr-1 font-mono text-muted">{idx + 1}.</span>
                    {p.label}
                  </div>
                  <div className="text-xs text-muted">{p.desc}</div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 border-t border-border px-5 py-20">
        <SectionHeading
          eyebrow="Features"
          title="Everything you need in one workspace"
          sub="Agents for complex workflows, studios for content and code, and utilities for quick wins."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t, i) => {
            const Icon = t.icon;
            return (
              <Reveal key={t.title} delay={(i % 3) * 80} className="h-full">
                <Link
                  to={t.to}
                  className="saas-card group flex h-full flex-col gap-4 p-5 no-underline hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className={`grid h-10 w-10 place-items-center rounded-xl border ${TONE[t.tone]}`}>
                      <Icon size={18} />
                    </span>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">{t.tag}</span>
                  </div>
                  <div>
                    <h3 className="flex items-center justify-between text-sm font-semibold text-heading">
                      {t.title}
                      <ChevronRight size={15} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-primary" />
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t.desc}</p>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      
      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 border-t border-border px-5 py-20">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans that scale with you"
          sub="Start on the free plan and upgrade to Premium whenever you need more power."
        />

        <Reveal className="mx-auto max-w-4xl">
          <PricingTable appearance={clerkAppearance} newSubscriptionRedirectUrl="/ai" />
        </Reveal>
      </section>

      
      <section className="px-5 pb-20">
        <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-active px-6 py-14 text-center shadow-lg">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Put a team of agents to work
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/80">
            Run your first campaign, audit or resume review in minutes.
          </p>
          <button
            onClick={() => navigate('/ai')}
            className="relative mt-7 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-primary shadow-md transition hover:bg-primary-light"
          >
            Launch platform <ArrowRight size={15} />
          </button>
        </Reveal>
      </section>

      
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row">
          <Logo />
          <nav className="flex items-center gap-5 text-xs text-muted">
            {NAV.map((l) => (
              <a key={l.href} href={l.href} className="no-underline hover:text-heading">
                {l.label}
              </a>
            ))}
          </nav>
          <p className="text-xs text-muted">&copy; {new Date().getFullYear()} OrvynAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}