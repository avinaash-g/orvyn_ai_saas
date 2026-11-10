import { useState } from 'react';
import {
  SquarePen, Sparkles, Copy, Download, Loader2, Check,
  FileText, Target, Clock, BookOpen
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { copyToClipboard, downloadTextFile } from '../utils/exportUtils';
import MarkdownRenderer from '../components/MarkdownRenderer';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const LENGTH_OPTIONS = [
  { label: 'Executive Summary', value: 600 },
  { label: 'Standard Deep Dive', value: 1200 },
  { label: 'Comprehensive Blueprint', value: 2000 }
];

const TONES = ['Executive & Analytical', 'Educational & Technical', 'Conversational & Engaging', 'Thought Leadership & Visionary'];

const WriteArticle = () => {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('');
  const [angle, setAngle] = useState('');
  const [tone, setTone] = useState('Executive & Analytical');
  const [length, setLength] = useState(1200);
  const [loading, setLoading] = useState(false);
  const [article, setArticle] = useState('');
  const [copied, setCopied] = useState(false);
  const { getToken } = useAuth();

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return toast.error('Add an article topic first');

    const prompt = [
      `Write a polished, high-authority ${tone.toLowerCase()} publication on the topic: ${topic.trim()}.`,
      audience.trim() ? `Target audience: ${audience.trim()}.` : 'Target audience: technology leaders, engineers, and decision makers.',
      angle.trim() ? `Primary thesis and critical points to address: ${angle.trim()}.` : 'Address architectural considerations, tradeoffs, and concrete implementation examples.',
      `Approximate word count: ${length} words.`,
      'Output formatted, pristine GitHub-flavored Markdown. Include an engaging title, executive summary, hierarchical H2 and H3 sections, structured tables or code snippets where applicable, and strategic conclusions.',
      'Maintain rigorous intellectual depth, avoiding repetitive fluff or superficial generalities.'
    ].join(' ');

    try {
      setLoading(true);
      setArticle('');
      setCopied(false);
      const token = await getToken({ skipCache: true });
      const { data } = await axios.post(
        '/api/ai/generate-article',
        { prompt, length },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.success) {
        setArticle(data.content || '');
        toast.success('Article drafted successfully!');
      } else {
        toast.error(data.message || 'Failed to generate article');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (article && (await copyToClipboard(article))) {
      setCopied(true);
      toast.success('Markdown copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const wordCount = article ? article.trim().split(/\s+/).length : 0;
  const readTime = Math.max(1, Math.round(wordCount / 220));

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon"><SquarePen size={18} /></div>
          <div>
            <h1 className="page-title">Long-Form Article Writer</h1>
            <p className="page-desc">
              Produce publication-grade long-form articles, industry briefs, and technical essays with full prompt conditioning.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Brief */}
          <form onSubmit={handleGenerate} className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title"><Target size={15} /> Editorial Parameters</h2>
                <p className="panel-sub">Thesis, audience profile, and voice.</p>
              </div>
            </div>

            <div className="panel-body form-stack">
              <div className="field">
                <label className="field-label">Article topic *</label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  rows={3}
                  placeholder="e.g. The architecture of multi-agent systems in enterprise production"
                  className="saas-input resize-none"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label">Target audience</label>
                <input
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g. Principal Software Architects, VP of Engineering"
                  className="saas-input"
                />
              </div>

              <div className="field">
                <label className="field-label">Core thesis & key angles</label>
                <textarea
                  value={angle}
                  onChange={(e) => setAngle(e.target.value)}
                  rows={3}
                  placeholder="Key arguments, benchmarks, and implementation blueprints…"
                  className="saas-input resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="field">
                  <label className="field-label">Tone & voice</label>
                  <select value={tone} onChange={(e) => setTone(e.target.value)} className="saas-input">
                    {TONES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label">Target length</label>
                  <select value={length} onChange={(e) => setLength(Number(e.target.value))} className="saas-input">
                    {LENGTH_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label} (~{item.value}w)</option>
                    ))}
                  </select>
                </div>
              </div>

              <button disabled={loading} className="saas-button w-full">
                {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {loading ? 'Synthesizing…' : 'Generate article'}
              </button>
            </div>
          </form>

          {/* Document */}
          <section className="panel flex min-h-[520px] flex-col">
            <div className="panel-head">
              <h2 className="panel-title"><FileText size={15} /> Rendered Document</h2>
              {article && (
                <div className="flex items-center gap-2">
                  <button onClick={handleCopy} className="saas-button-secondary saas-button-sm">
                    {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    onClick={() => downloadTextFile('vortexai-article', article, 'md')}
                    className="saas-button saas-button-sm"
                  >
                    <Download size={13} /> Export markdown
                  </button>
                </div>
              )}
            </div>

            <div className="panel-body flex-1 lg:px-6">
              {article ? (
                <MarkdownRenderer>{article}</MarkdownRenderer>
              ) : (
                <div className="empty-state h-full">
                  <div className="empty-icon"><FileText size={18} /></div>
                  <h3 className="empty-title">Your formatted publication will render here</h3>
                  <p className="empty-desc">Fill in the editorial brief to generate markdown with structured headings, analysis, and insights.</p>
                </div>
              )}
            </div>

            {article && (
              <div className="panel-foot">
                <span className="flex items-center gap-1.5"><BookOpen size={12} /> {wordCount.toLocaleString()} words</span>
                <span className="flex items-center gap-1.5"><Clock size={12} /> ~{readTime} min read</span>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default WriteArticle;