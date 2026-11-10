import { useState } from 'react';
import {
  FileCode2,
  Sparkles,
  Copy,
  Download,
  Loader2,
  Check,
  Eye,
  Code
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { copyToClipboard, downloadTextFile } from '../utils/exportUtils';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const LICENSES = ['MIT', 'Apache-2.0', 'GPL-3.0', 'BSD-3-Clause', 'Unlicense'];

const GenerateReadme = () => {
  const [formData, setFormData] = useState({
    projectName: '',
    description: '',
    techStack: '',
    features: '',
    installationSteps: '',
    license: 'MIT'
  });
  const [loading, setLoading] = useState(false);
  const [generatedReadme, setGeneratedReadme] = useState('');
  const [viewMode, setViewMode] = useState('preview'); // 'preview' or 'raw'
  const [copied, setCopied] = useState(false);

  const { getToken } = useAuth();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!formData.projectName.trim() || !formData.description.trim() || !formData.techStack.trim()) {
      return toast.error('Please fill in the project name, description, and tech stack.');
    }

    try {
      setLoading(true);
      setGeneratedReadme('');
      setCopied(false);

      const token = await getToken({ skipCache: true });

      const { data } = await axios.post(
        '/api/ai/generate-readme',
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        setGeneratedReadme(data.content);
        toast.success('README.md generated successfully!');
      } else {
        toast.error(data.message || 'Failed to generate README');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (generatedReadme && (await copyToClipboard(generatedReadme))) {
      setCopied(true);
      toast.success('README copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon"><FileCode2 size={18} /></div>
          <div>
            <h1 className="page-title">GitHub README Architect</h1>
            <p className="page-desc">
              Synthesize production-grade documentation, feature tables, architecture specs, badges, and quickstart guides.
            </p>
          </div>
        </header>

        {/* Form */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title"><Sparkles size={15} /> Repository Specifications</h2>
              <p className="panel-sub">Provide project details to generate a structured README.md.</p>
            </div>
          </div>

          <form onSubmit={handleGenerate} className="panel-body grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <div className="field">
              <label className="field-label">Project name *</label>
              <input
                type="text"
                name="projectName"
                value={formData.projectName}
                onChange={handleChange}
                placeholder="e.g. VortexAI Platform"
                className="saas-input"
                required
              />
            </div>

            <div className="field">
              <label className="field-label">License</label>
              <select name="license" value={formData.license} onChange={handleChange} className="saas-input font-mono">
                {LICENSES.map((lic) => <option key={lic} value={lic}>{lic} License</option>)}
              </select>
            </div>

            <div className="field md:col-span-2">
              <label className="field-label">Project description *</label>
              <textarea
                name="description"
                rows={2}
                value={formData.description}
                onChange={handleChange}
                placeholder="e.g. Enterprise autonomous AI multi-agent platform for content generation, security auditing, and code synthesis."
                className="saas-input resize-none"
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Tech stack & dependencies *</label>
              <input
                type="text"
                name="techStack"
                value={formData.techStack}
                onChange={handleChange}
                placeholder="e.g. React, Tailwind CSS, Express, PostgreSQL"
                className="saas-input"
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Key features (optional)</label>
              <input
                type="text"
                name="features"
                value={formData.features}
                onChange={handleChange}
                placeholder="e.g. Multi-agent orchestration, OWASP code audit"
                className="saas-input"
              />
            </div>

            <div className="field md:col-span-2">
              <label className="field-label">Installation & run commands (optional)</label>
              <input
                type="text"
                name="installationSteps"
                value={formData.installationSteps}
                onChange={handleChange}
                placeholder="e.g. npm install && npm run dev"
                className="saas-input font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <button disabled={loading} className="saas-button w-full">
                {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {loading ? 'Architecting documentation…' : 'Generate README.md'}
              </button>
            </div>
          </form>
        </section>

        {/* Output */}
        {generatedReadme && (
          <section className="panel">
            <div className="panel-head">
              <div className="saas-tabs" role="tablist">
                <button
                  role="tab"
                  aria-selected={viewMode === 'preview'}
                  onClick={() => setViewMode('preview')}
                  className="saas-tab flex items-center gap-1.5 !py-1 !text-xs"
                >
                  <Eye size={13} /> Preview
                </button>
                <button
                  role="tab"
                  aria-selected={viewMode === 'raw'}
                  onClick={() => setViewMode('raw')}
                  className="saas-tab flex items-center gap-1.5 !py-1 !text-xs"
                >
                  <Code size={13} /> Raw markdown
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button onClick={handleCopy} className="saas-button-secondary saas-button-sm">
                  {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                  {copied ? 'Copied' : 'Copy source'}
                </button>
                <button
                  onClick={() => downloadTextFile('README', generatedReadme, 'md')}
                  className="saas-button saas-button-sm"
                >
                  <Download size={13} /> README.md
                </button>
              </div>
            </div>

            <div className="panel-body">
              {viewMode === 'preview' ? (
                <div className="reader max-h-[680px] min-h-[320px]">
                  <MarkdownRenderer>{generatedReadme}</MarkdownRenderer>
                </div>
              ) : (
                <textarea readOnly value={generatedReadme} rows={20} className="code-input resize-none" />
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default GenerateReadme;