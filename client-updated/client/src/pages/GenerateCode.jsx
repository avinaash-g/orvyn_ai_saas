import { useState, useMemo } from 'react';
import { Code2, Sparkles, Copy, Download, Loader2, Check } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { copyToClipboard, downloadTextFile } from '../utils/exportUtils';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const LANGUAGES = [
  'JavaScript', 'TypeScript', 'React (JSX/TSX)', 'Python', 'Java',
  'C++', 'C#', 'Go', 'Rust', 'SQL', 'HTML/CSS', 'PHP', 'Shell/Bash'
];

// Lightweight syntax colorizer (tuned for the dark code window)
const highlightSyntax = (line) => {
  if (/^\s*(\/\/|#|\/\*|\*)/.test(line)) {
    return <span className="italic text-[#8B8592]">{line}</span>;
  }

  const tokenRegex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:public|private|protected|class|interface|extends|implements|static|final|void|int|double|float|char|boolean|byte|short|long|return|if|else|for|while|do|switch|case|break|continue|new|this|super|import|package|try|catch|finally|throw|throws|const|let|var|function|async|await|def|from|as|elif|None|True|False|select|from|where|insert|into|update|delete|fn|pub|mut|struct|impl|type)\b|\b\d+\b|[{}()[\];,.<>=!&|+\-*/%])/g;

  const parts = [];
  let lastIdx = 0;
  let match;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }

    const token = match[0];

    if (/^["'`]/.test(token)) {
      parts.push(<span key={match.index} className="text-[#5FD3A6]">{token}</span>);
    } else if (/^\d+$/.test(token)) {
      parts.push(<span key={match.index} className="text-[#E5B25D]">{token}</span>);
    } else if (/^[{}()[\];,.]/.test(token)) {
      parts.push(<span key={match.index} className="text-[#A9A3B0]">{token}</span>);
    } else if (/^[=><!&|+\-*/%]/.test(token)) {
      parts.push(<span key={match.index} className="text-[#F08A96]">{token}</span>);
    } else {
      parts.push(<span key={match.index} className="font-semibold text-[#C9A7F0]">{token}</span>);
    }

    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }

  return parts;
};

const GenerateCode = () => {
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('TypeScript');
  const [loading, setLoading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [copied, setCopied] = useState(false);

  const { getToken } = useAuth();

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return toast.error('Please enter a coding prompt');

    try {
      setLoading(true);
      setGeneratedCode('');
      setCopied(false);

      const token = await getToken({ skipCache: true });

      const { data } = await axios.post(
        '/api/ai/generate-code',
        { prompt, language },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        const sanitized = (data.content || '')
          .replace(/^```[\w-]*\r?\n/, '')
          .replace(/\r?\n```\s*$/, '')
          .trim();

        setGeneratedCode(sanitized);
        toast.success('Code generated successfully!');
      } else {
        toast.error(data.message || 'Failed to generate code');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (generatedCode && (await copyToClipboard(generatedCode))) {
      setCopied(true);
      toast.success('Code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getFileExtension = (lang) => {
    const extMap = {
      'JavaScript': 'js', 'TypeScript': 'ts', 'React (JSX/TSX)': 'tsx',
      'Python': 'py', 'Java': 'java', 'C++': 'cpp', 'C#': 'cs',
      'Go': 'go', 'Rust': 'rs', 'SQL': 'sql', 'HTML/CSS': 'html',
      'PHP': 'php', 'Shell/Bash': 'sh'
    };
    return extMap[lang] || 'txt';
  };

  const codeLines = useMemo(() => {
    if (!generatedCode) return [];
    return generatedCode.split('\n');
  }, [generatedCode]);

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon"><Code2 size={18} /></div>
          <div>
            <h1 className="page-title">AI Code Generator</h1>
            <p className="page-desc">
              Generate production-grade algorithms, frontend components, and backend utilities across modern languages.
            </p>
          </div>
        </header>

        {/* Prompt bar */}
        <form onSubmit={handleGenerate} className="panel panel-body flex flex-col gap-2 md:flex-row">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "Concurrent LRU cache with TTL eviction in TypeScript"'
            className="saas-input flex-1"
            required
          />
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="saas-input font-mono md:w-44">
            {LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
          </select>
          <button disabled={loading} className="saas-button whitespace-nowrap">
            {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
            {loading ? 'Synthesizing…' : 'Generate code'}
          </button>
        </form>

        {/* Output */}
        {generatedCode && (
          <section className="panel">
            <div className="panel-head">
              <div className="flex items-center gap-2">
                <span className="saas-badge is-brand font-mono">{language}</span>
                <span className="text-xs text-muted">Production implementation</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleCopy} className="saas-button-secondary saas-button-sm">
                  {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={() => downloadTextFile('vortexai-solution', generatedCode, getFileExtension(language))}
                  className="saas-button saas-button-sm"
                >
                  <Download size={13} /> .{getFileExtension(language)}
                </button>
              </div>
            </div>

            <div className="panel-body">
              <div className="code-window">
                <div className="code-window-bar">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#C43D4B]/80" />
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#A66A13]/80" />
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#16835D]/80" />
                    <span className="ml-2">solution.{getFileExtension(language)}</span>
                  </div>
                  <span>{codeLines.length} lines</span>
                </div>

                <div className="max-h-[560px] overflow-auto p-4 font-mono text-[12.5px] leading-relaxed">
                  <pre className="m-0 table w-full whitespace-pre p-0">
                    <code>
                      {codeLines.map((line, idx) => (
                        <div key={idx} className="table-row hover:bg-white/5">
                          <span className="table-cell w-10 select-none pr-5 text-right text-xs text-[#6F6A77]">
                            {idx + 1}
                          </span>
                          <span className="table-cell whitespace-pre text-[#F8F2E9]">
                            {highlightSyntax(line)}
                          </span>
                        </div>
                      ))}
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default GenerateCode;