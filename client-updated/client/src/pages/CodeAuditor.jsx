import { useState } from 'react';
import {
  ShieldAlert, Bot, Download, Copy,
  Loader2, Code2, Terminal, Check,
} from 'lucide-react';
import ExecutionPipeline from '../components/ExecutionPipeline';
import MarkdownRenderer from '../components/MarkdownRenderer';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { downloadTextFile, copyToClipboard } from '../utils/exportUtils';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const CodeAuditor = () => {
  const [codeSnippet, setCodeSnippet] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [focus, setFocus] = useState('security');
  const [loading, setLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [backendSteps, setBackendSteps] = useState([]);
  const [runStatus, setRunStatus] = useState('');
  const [result, setResult] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [copied, setCopied] = useState(false);

  const { getToken } = useAuth();

  const executionSteps = [
    { title: '1. Surface Check & AST', desc: 'Parses Abstract Syntax Tree and computes cyclomatic complexity.' },
    { title: '2. Security Vector RAG', desc: 'Queries OWASP vector rules and CWE vulnerability definitions.' },
    { title: '3. Advisory Intel', desc: 'Cross-checks dependencies with real-time CVE advisories.' },
    { title: '4. Vulnerability Scoring', desc: 'Compiles severity matrix, exploit vectors and risk assessment.' },
    { title: '5. Unified Patch Synthesis', desc: 'Generates refactored secure implementation and git unified diff.' }
  ];

  const pollAuditStatus = (runId) => {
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

          const reportStep = data.steps?.find((s) => s.step_name === 'security_report');
          const patchStep = data.steps?.find((s) => s.step_name === 'patch_synthesis');
          const telemetryStep = data.steps?.find((s) => s.step_name === 'observability_telemetry');

          let compiledOutput = reportStep?.output?.auditReport || '';
          if (patchStep?.output?.patchDeliverable) {
            compiledOutput += `\n\n---\n\n## 🛠️ Unified Security Patch & Refactored Implementation\n${patchStep.output.patchDeliverable}`;
          }

          if (compiledOutput) {
            setResult(compiledOutput);
          }

          if (data.run.status === 'completed') {
            clearInterval(interval);
            setRunStatus('completed');
            setLoading(false);
            if (telemetryStep?.output) setTelemetry(telemetryStep.output);
            toast.success('Security audit and patch generated!');
          } else if (data.run.status === 'failed') {
            clearInterval(interval);
            setRunStatus('failed');
            setLoading(false);
            toast.error(data.run.error || 'Audit execution failed');
          }
        }
      } catch {
        consecutiveErrors++;
        if (consecutiveErrors >= 6) {
          clearInterval(interval);
          setLoading(false);
          toast.error('Connection lost to auditor runner.');
        }
      }
    }, 2000);
  };

  const handleRunAudit = async (e) => {
    e.preventDefault();
    if (!codeSnippet.trim()) return toast.error('Please paste code to audit.');

    try {
      setLoading(true);
      setHasStarted(true);
      setResult(null);
      setTelemetry(null);
      setBackendSteps([]);
      setRunStatus('running');

      const token = await getToken({ skipCache: true });
      const { data } = await axios.post(
        '/api/agent/audit/run',
        { codeSnippet, language, focus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success && data.runId) {
        pollAuditStatus(data.runId);
      } else {
        setLoading(false);
        toast.error(data.message || 'Failed to start audit agent.');
      }
    } catch (err) {
      setLoading(false);
      toast.error(err.response?.data?.message || err.message);
    }
  };

  const handleCopy = async () => {
    if (result && (await copyToClipboard(result))) {
      setCopied(true);
      toast.success('Audit report copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon is-rose"><ShieldAlert size={18} /></div>
          <div>
            <h1 className="page-title">Codebase Auditor & Patch Agent</h1>
            <p className="page-desc">
              Autonomous AST inspection, OWASP vulnerability scoring, memory hazard auditing, and unified git diff patching.
            </p>
          </div>
        </header>

        {/* Source input */}
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title"><Code2 size={15} /> Source Code Input</h2>
            <div className="flex items-center gap-2">
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="saas-input !min-h-[32px] !w-auto font-mono !text-xs">
                <option value="javascript">JavaScript / Node.js</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="sql">SQL / Postgres</option>
                <option value="go">Go / Golang</option>
                <option value="rust">Rust</option>
              </select>

              <select value={focus} onChange={(e) => setFocus(e.target.value)} className="saas-input !min-h-[32px] !w-auto font-mono !text-xs">
                <option value="security">OWASP Top 10 & Security</option>
                <option value="performance">Performance & Concurrency</option>
                <option value="clean_architecture">Clean Architecture & Hardening</option>
              </select>
            </div>
          </div>

          <div className="panel-body form-stack">
            <textarea
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              rows={12}
              placeholder="// Paste code snippet, endpoints, database queries, or auth middleware here..."
              className="code-input min-h-[260px]"
            />

            <div className="flex justify-end">
              <button onClick={handleRunAudit} disabled={loading} className="saas-button is-rose">
                {loading ? <Loader2 size={15} className="spin" /> : <Bot size={15} />}
                {loading ? 'Auditing…' : 'Run security audit'}
              </button>
            </div>
          </div>
        </section>

        {hasStarted && (
          <ExecutionPipeline
            steps={executionSteps}
            backendSteps={backendSteps}
            runStatus={runStatus}
            telemetry={telemetry}
            title="Security Audit Pipeline"
            subtitle="Sequential stages: AST inspection passes to vector OWASP grounding, then CVE scan before patch synthesis."
          />
        )}

        {/* Results */}
        {result && (
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title"><Terminal size={15} className="!text-rose" /> Security Audit Report & Unified Patch</h2>
              <div className="flex gap-2">
                <button onClick={handleCopy} className="saas-button-secondary saas-button-sm">
                  {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                  {copied ? 'Copied' : 'Copy report'}
                </button>
                <button
                  onClick={() => downloadTextFile('vortexai-audit-patch.diff', result)}
                  className="saas-button is-rose saas-button-sm"
                >
                  <Download size={13} /> Export patch diff
                </button>
              </div>
            </div>

            <div className="panel-body">
              <div className="reader">
                <MarkdownRenderer>{result}</MarkdownRenderer>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default CodeAuditor;