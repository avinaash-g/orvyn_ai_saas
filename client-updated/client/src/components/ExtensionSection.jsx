import { Download, Puzzle, Sparkles, Terminal, CheckCircle2 } from "lucide-react";

export default function ExtensionSection() {
  const steps = [
    {
      step: "01",
      title: "Download & Extract",
      desc: "Download orvynai-extension.zip and extract it into a permanent folder on your computer."
    },
    {
      step: "02",
      title: "Open Extensions",
      desc: "Open Google Chrome, Edge, or Brave and navigate to chrome://extensions."
    },
    {
      step: "03",
      title: "Enable Developer Mode",
      desc: "Toggle Developer mode ON using the switch in the top-right corner."
    },
    {
      step: "04",
      title: "Load Unpacked",
      desc: "Click Load unpacked, select the extracted folder, and stay signed in here to sync."
    }
  ];

  return (
    <section id="extension" className="py-20 px-4 sm:px-8 lg:px-16 bg-slate-50/70 border-t border-slate-200/70">
      <div className="max-w-6xl mx-auto">
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xl shadow-slate-200/40 p-8 sm:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/70 text-indigo-700 text-xs font-semibold tracking-wide uppercase">
                <Puzzle className="w-3.5 h-3.5" />
                <span>Browser Companion • v1.1.0</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
                Take OrvynAI Across Every Tab
              </h2>

              <p className="text-slate-600 text-base leading-relaxed">
                Highlight text or code on any webpage to audit snippets, generate GitHub READMEs, extract ATS keywords from job posts, or remove image backgrounds—automatically synced with your OrvynAI dashboard.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="/orvynai-extension.zip"
                  download="orvynai-extension.zip"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Chrome Extension (.zip)</span>
                </a>

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 px-3 py-2 rounded-lg bg-slate-100">
                  <Terminal className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Shortcuts: Alt+O • Ctrl+Shift+O</span>
                </span>
              </div>

              <div className="flex items-center gap-4 pt-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Free & Synced with Account
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-600" /> Chrome, Edge & Brave
                </span>
              </div>
            </div>

            {/* Right Column: 4-Step Load Unpacked Guide */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-4">
                  Quick 4-Step Installation
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {steps.map((item) => (
                    <div
                      key={item.step}
                      className="rounded-xl bg-white border border-slate-200/70 p-4 shadow-xs"
                    >
                      <span className="inline-block text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md mb-2">
                        Step {item.step}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 mb-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}