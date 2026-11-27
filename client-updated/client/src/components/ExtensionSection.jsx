import { Download, Puzzle, Sparkles, Terminal, CheckCircle2 } from 'lucide-react';

export default function ExtensionSection() {
  const steps = [
    {
      step: '01',
      title: 'Download & Extract',
      desc: 'Download orvynai-extension.zip and extract it into a permanent folder on your computer.'
    },
    {
      step: '02',
      title: 'Open Extensions',
      desc: 'Open Google Chrome, Edge, or Brave and navigate to chrome://extensions.'
    },
    {
      step: '03',
      title: 'Enable Developer Mode',
      desc: 'Toggle Developer mode ON using the switch in the top-right corner.'
    },
    {
      step: '04',
      title: 'Load Unpacked',
      desc: 'Click Load unpacked, select the extracted folder, and stay signed in here to sync.'
    }
  ];

  return (
    <section id="extension" className="mx-auto max-w-6xl scroll-mt-20 border-t border-border px-5 py-20">
      <div className="rounded-3xl border border-border bg-surface p-8 shadow-sm sm:p-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-light px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
              <Puzzle className="h-3.5 w-3.5" />
              <span>Browser Companion • v1.1.0</span>
            </div>

            <h2 className="text-3xl font-extrabold tracking-tight text-heading sm:text-[36px] sm:leading-[1.15]">
              Take <span className="text-primary">OrvynAI</span> Across Every Tab
            </h2>

            <p className="text-[15px] leading-relaxed text-body">
              Highlight text or code on any webpage to audit snippets, generate GitHub READMEs, extract ATS keywords from job posts, or remove image backgrounds—automatically synced with your OrvynAI dashboard.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/orvynai-extension.zip"
                download="orvynai-extension.zip"
                className="saas-button min-h-[44px] px-6 no-underline"
              >
                <Download className="h-4 w-4" />
                <span>Download Chrome Extension (.zip)</span>
              </a>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-xs font-medium text-body">
                <Terminal className="h-3.5 w-3.5 text-primary" />
                <span>Shortcuts: Alt+O • Ctrl+Shift+O</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                <CheckCircle2 className="h-4 w-4 text-primary" /> Free & Synced with Account
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> Chrome, Edge & Brave
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-border bg-canvas p-6">
              <p className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                Quick 4-Step Installation
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {steps.map((item) => (
                  <div
                    key={item.step}
                    className="saas-card rounded-xl border border-border bg-surface p-4"
                  >
                    <span className="mb-2 inline-block rounded-md border border-primary/15 bg-primary-light px-2 py-0.5 font-mono text-[11px] font-bold text-primary">
                      Step {item.step}
                    </span>
                    <h3 className="mb-1 text-sm font-semibold text-heading">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}