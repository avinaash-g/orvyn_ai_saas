import { useState } from 'react';
import { Hash, Sparkles, Copy, Loader2, Check, ListOrdered, Users, Wand2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { copyToClipboard } from '../utils/exportUtils';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const TONES = ['Professional & Authoritative', 'Technical & Precise', 'Bold & Provocative', 'Educational & Clear'];

const BlogTitles = () => {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('');
  const [keywords, setKeywords] = useState('');
  const [tone, setTone] = useState('Professional & Authoritative');
  const [count, setCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [titles, setTitles] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const { getToken } = useAuth();

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return toast.error('Add a topic or niche first');

    const prompt = [
      `Generate ${count} distinct, high-CTR, authoritative publication and article titles for: ${topic.trim()}.`,
      audience.trim() ? `Target Audience: ${audience.trim()}.` : 'Target Audience: technology professionals, innovators, and modern founders.',
      keywords.trim() ? `Primary keywords to include naturally: ${keywords.trim()}.` : '',
      `Tone & Editorial Voice: ${tone}.`,
      'Rules: Return exactly one title per line. Do NOT include numbers, hyphens, bullets, quotes, or markdown explanations.',
      'Ensure diverse title formats: question-led, data-driven, strategic framework, contrary opinion, and how-to guides.'
    ].filter(Boolean).join(' ');

    try {
      setLoading(true);
      setTitles([]);
      const token = await getToken({ skipCache: true });
      const { data } = await axios.post(
        '/api/ai/generate-blog-title',
        { prompt },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.success) {
        const list = String(data.content || '').split('\n')
          .map(t => t.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').replace(/^["']|["']$/g, '').trim())
          .filter(Boolean)
          .slice(0, count);
        setTitles(list);
        toast.success(`Generated ${list.length} headline candidates!`);
      } else {
        toast.error(data.message || 'Failed to generate titles');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const copyTitle = async (text, index) => {
    if (await copyToClipboard(text)) {
      setCopiedIndex(index);
      toast.success('Title copied to clipboard!');
      setTimeout(() => setCopiedIndex(null), 1600);
    }
  };

  const handleCopyAll = async () => {
    if (!titles.length) return;
    if (await copyToClipboard(titles.join('\n'))) {
      setCopiedAll(true);
      toast.success('All headlines copied!');
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon"><Hash size={18} /></div>
          <div>
            <h1 className="page-title">Viral Headline Generator</h1>
            <p className="page-desc">
              Synthesize high-converting article titles and hooks optimized for reader interest and search intent.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Form */}
          <form onSubmit={handleGenerate} className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title"><Wand2 size={15} /> Generation Brief</h2>
                <p className="panel-sub">Niche, keywords, and editorial tone.</p>
              </div>
            </div>

            <div className="panel-body form-stack">
              <div className="field">
                <label className="field-label">Topic or concept *</label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  rows={3}
                  placeholder="e.g. Autonomous AI coding agents replacing traditional dev workflows"
                  className="saas-input resize-none"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label">Audience</label>
                <div className="input-icon">
                  <Users size={14} />
                  <input
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="e.g. Staff Engineers, Tech Founders"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="field">
                <label className="field-label">SEO keywords</label>
                <input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g. agentic, orchestration, developer tools"
                  className="saas-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="field">
                  <label className="field-label">Tone</label>
                  <select value={tone} onChange={(e) => setTone(e.target.value)} className="saas-input">
                    {TONES.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Count</label>
                  <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="saas-input font-mono">
                    {[5, 8, 10, 15].map((x) => <option key={x} value={x}>{x} titles</option>)}
                  </select>
                </div>
              </div>

              <button disabled={loading} className="saas-button w-full">
                {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {loading ? 'Synthesizing…' : 'Generate title set'}
              </button>
            </div>
          </form>

          {/* Results */}
          <section className="panel flex min-h-[460px] flex-col">
            <div className="panel-head">
              <div>
                <h2 className="panel-title"><ListOrdered size={15} /> Headline Candidates</h2>
                <p className="panel-sub">Click a row’s copy button to grab a single title.</p>
              </div>
              {titles.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="saas-badge font-mono">{titles.length} results</span>
                  <button onClick={handleCopyAll} className="saas-button-secondary saas-button-sm">
                    {copiedAll ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                    {copiedAll ? 'Copied' : 'Copy all'}
                  </button>
                </div>
              )}
            </div>

            <div className="panel-body flex-1">
              {titles.length ? (
                <div className="flex flex-col gap-2">
                  {titles.map((title, idx) => (
                    <article key={`${title}-${idx}`} className="list-row">
                      <span className="w-6 select-none font-mono text-[11px] text-muted">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className="flex-1 text-[13px] font-semibold leading-relaxed text-heading">{title}</p>
                      <button onClick={() => copyTitle(title, idx)} className="icon-btn" title="Copy headline">
                        {copiedIndex === idx ? <Check size={14} className="text-mint" /> : <Copy size={14} />}
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state h-full">
                  <div className="empty-icon"><ListOrdered size={18} /></div>
                  <h3 className="empty-title">Title candidates will appear here</h3>
                  <p className="empty-desc">Add your topic and audience to generate high-performing headlines.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default BlogTitles;