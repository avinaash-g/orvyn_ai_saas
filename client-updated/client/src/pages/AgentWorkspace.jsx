import { useState, useRef } from 'react';
import {
  Sparkles, Bot, Image as ImageIcon, Download, Copy, Layout,
  FileCode, Printer, Loader2, ExternalLink, Check,
} from 'lucide-react';
import ExecutionPipeline from '../components/ExecutionPipeline';
import MarkdownRenderer from '../components/MarkdownRenderer';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import {
  downloadTextFile,
  downloadJSONFile,
  downloadImageFile,
  copyToClipboard,
  printOrExportPDF
} from '../utils/exportUtils';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const AgentWorkspace = () => {
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [backendSteps, setBackendSteps] = useState([]);
  const [runStatus, setRunStatus] = useState('');
  const [result, setResult] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [copied, setCopied] = useState(false);
  const scrollAnchorRef = useRef(null);

  const { getToken } = useAuth();

  const executionSteps = [
    { title: '1. Safety & Guardrails', desc: 'Validates input bounds and checks content safety compliance.' },
    { title: '2. Planner & Vector RAG', desc: 'Retrieves contextual knowledge base embeddings and builds plan.' },
    { title: '3. Market Intelligence', desc: 'Fetches live web trends, competitor intelligence & benchmarks.' },
    { title: '4. Multi-Agent Hub', desc: 'Lead Strategist, SEO Architect & Social Distribution agents execute.' },
    { title: '5. Creative Studio', desc: 'Synthesizes 4 themed visual assets and final campaign deliverables.' }
  ];

  const pollAgentStatus = (runId) => {
    let consecutiveErrors = 0;

    const interval = setInterval(async () => {
      try {
        const token = await getToken({ skipCache: true });

        const { data } = await axios.get(`/api/agent/content/status/${runId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        consecutiveErrors = 0;

        if (data.success && data.run) {
          setBackendSteps(data.steps || []);
          setRunStatus(data.run.status || '');

          const seoStep = data.steps?.find((s) => s.step_name === 'seo_subagent');
          const writerStep = [...(data.steps || [])].reverse().find((s) => s.step_name.includes('writer'));
          const socialStep = data.steps?.find((s) => s.step_name === 'social_subagent');
          const designerStep = data.steps?.find((s) => s.step_name === 'designer');
          const telemetryStep = data.steps?.find((s) => s.step_name === 'observability_telemetry');

          let compiledArticle = writerStep?.output?.articleText || '';
          if (seoStep?.output?.seoContent) {
            compiledArticle += `\n\n---\n\n## 🔍 SEO Strategy & Search Intent (SEO Sub-Agent)\n${seoStep.output.seoContent}`;
          }
          if (socialStep?.output?.socialDeliverables) {
            compiledArticle += `\n\n---\n\n## 🚀 Multi-Channel Social Distribution (Social Sub-Agent)\n${socialStep.output.socialDeliverables}`;
          }

          const rawVisuals = designerStep?.output?.visuals || [];
          const normalizedVisuals = rawVisuals.map((v, i) => {
            if (typeof v === 'string') {
              const defaultStyles = ['Realistic', '3D Render', 'Cinematic', 'Anime'];
              return { url: v, style: defaultStyles[i] || 'Creative' };
            }
            return v;
          });

          if (compiledArticle) {
            setResult({
              topic,
              article: compiledArticle,
              visuals: normalizedVisuals
            });
          }

          if (data.run.status === 'completed') {
            clearInterval(interval);
            setRunStatus('completed');
            setLoading(false);

            if (telemetryStep?.output) {
              setTelemetry(telemetryStep.output);
            }

            toast.success('Campaign deliverables synthesized successfully!');
          } else if (data.run.status === 'failed') {
            clearInterval(interval);
            setRunStatus('failed');
            setLoading(false);
            toast.error(data.run.error || 'Agent execution failed');
          }
        }
      } catch {
        consecutiveErrors++;
        if (consecutiveErrors >= 6) {
          clearInterval(interval);
          setLoading(false);
          toast.error('Connection lost to agent runner.');
        }
      }
    }, 2000);
  };

  const handleRunAgent = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return toast.error('Please enter a campaign topic');

    try {
      setLoading(true);
      setHasStarted(true);
      setResult(null);
      setTelemetry(null);
      setBackendSteps([]);
      setRunStatus('running');

      const token = await getToken({ skipCache: true });

      const { data } = await axios.post(
        '/api/agent/content/run-content',
        { topic },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success && data.runId) {
        pollAgentStatus(data.runId);
      } else {
        setLoading(false);
        toast.error(data.message || 'Failed to start agent');
      }
    } catch (error) {
      setLoading(false);
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const handleCopy = async () => {
    if (result?.article && (await copyToClipboard(result.article))) {
      setCopied(true);
      toast.success('Campaign deliverable copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="saas-page flex h-full flex-col overflow-hidden">
      <div className="page-scroll flex-1">
        <div className="page-wrap">
          {/* Header */}
          <header className="page-header">
            <div className="page-icon"><Sparkles size={18} /></div>
            <div>
              <h1 className="page-title">Autonomous Agent Workspace</h1>
              <p className="page-desc">
                Coordinated multi-agent pipeline executing research, strategy, SEO, copywriting, and visual generation sequentially.
              </p>
            </div>
          </header>

          {!hasStarted && (
            <div className="panel">
              <div className="empty-state">
                <div className="empty-icon"><Bot size={18} /></div>
                <h3 className="empty-title">Describe a campaign to get started</h3>
                <p className="empty-desc">Enter a topic in the bar below and the agents will plan, research, write and design your deliverables.</p>
              </div>
            </div>
          )}

          {hasStarted && (
            <ExecutionPipeline
              steps={executionSteps}
              backendSteps={backendSteps}
              runStatus={runStatus}
              telemetry={telemetry}
              title="Multi-Agent Execution Pipeline"
              subtitle="Sequential stage progression: Stage 1 validates first, then passes artifacts to subsequent agents."
            />
          )}

          {hasStarted && (
            <>
              {/* Visual deliverables */}
              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title"><ImageIcon size={15} /> Themed Visual Assets</h2>
                  <span className="saas-badge font-mono">{result?.visuals?.length || 0} / 4 synthesized</span>
                </div>

                <div className="panel-body">
                  {result?.visuals && result.visuals.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {result.visuals.map((item, idx) => (
                        <div key={idx} className="group overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
                          <div className="relative h-40 w-full overflow-hidden bg-surface-2">
                            <img
                              src={item.url}
                              alt={item.style}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="flex items-center justify-between border-t border-border-subtle px-3 py-2">
                            <span className="text-xs font-semibold text-heading">{item.style}</span>
                            <div className="flex items-center gap-1">
                              <a href={item.url} target="_blank" rel="noreferrer" className="icon-btn" title="View high-res">
                                <ExternalLink size={14} />
                              </a>
                              <button
                                onClick={() => downloadImageFile(item.url, `vortexai-${item.style.toLowerCase()}`)}
                                className="icon-btn"
                                title="Download asset"
                              >
                                <Download size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state !py-10">
                      <div className="empty-icon"><ImageIcon size={18} /></div>
                      <p className="empty-desc">The designer agent will synthesize themed assets in Stage 5.</p>
                    </div>
                  )}
                </div>
              </section>

              {/* Strategy document */}
              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title"><Layout size={15} /> Campaign Strategy & Document</h2>

                  {result && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={handleCopy} className="saas-button-secondary saas-button-sm">
                        {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        onClick={() => downloadTextFile('vortexai-campaign-deliverables', result.article)}
                        className="saas-button saas-button-sm"
                      >
                        <Download size={13} /> Markdown
                      </button>
                      <button
                        onClick={() => downloadJSONFile('vortexai-campaign-package', result)}
                        className="saas-button-secondary saas-button-sm"
                      >
                        <FileCode size={13} /> JSON
                      </button>
                      <button onClick={printOrExportPDF} className="saas-button-secondary saas-button-sm">
                        <Printer size={13} /> Print
                      </button>
                    </div>
                  )}
                </div>

                <div className="panel-body">
                  <div className="reader min-h-[320px]">
                    {result?.article ? (
                      <MarkdownRenderer>{result.article}</MarkdownRenderer>
                    ) : (
                      <div className="empty-state">
                        <Loader2 className="spin text-primary" size={22} />
                        <p className="empty-desc">Pipeline running: compiling multi-agent deliverables…</p>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}

          <div ref={scrollAnchorRef} />
        </div>
      </div>

      {/* Persistent bottom execution bar */}
      <div className="command-bar">
        <form onSubmit={handleRunAgent} className="mx-auto flex max-w-[1180px] items-center gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Campaign or venture topic, e.g. Enterprise agentic orchestration platform with vector memory"
            className="saas-input flex-1"
            required
          />
          <button type="submit" disabled={loading} className="saas-button shrink-0">
            {loading ? <Loader2 size={15} className="spin" /> : <Bot size={15} />}
            {loading ? 'Executing…' : 'Run Agent'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AgentWorkspace;