/*global chrome*/
import { useEffect, useState } from 'react';

const API_ENDPOINT = 'https://orvyn-ai-saas.onrender.com/api/ai/extension-run';

export default function ExtensionApp() {
  const [prompt, setPrompt] = useState('');
  const [activeTab, setActiveTab] = useState('audit');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!chrome?.storage?.local) return;

    chrome.storage.local.get(['activeContextPrompt'], (res) => {
      if (res.activeContextPrompt) {
        setPrompt(res.activeContextPrompt);
      }
    });

    const handleStorageChange = (changes, areaName) => {
      if (areaName === 'local' && changes.activeContextPrompt?.newValue) {
        setPrompt(changes.activeContextPrompt.newValue);
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, []);

  const handleExecute = async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) return;

    setLoading(true);
    setResult('');
    setCopied(false);

    try {
      const res = await chrome.runtime.sendMessage({
        type: 'ORVYNAI_API',
        endpoint: API_ENDPOINT,
        tool: activeTab,
        prompt: trimmedPrompt
      });

      if (!res?.ok) {
        throw new Error(res?.error || 'Execution failed');
      }

      const data = res.data;
      const content =
        typeof data === 'string'
          ? data
          : data?.content || data?.result || JSON.stringify(data, null, 2);

      setResult(content);
    } catch (err) {
      setResult(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isImageUrl =
    typeof result === 'string' &&
    (result.startsWith('http://') || result.startsWith('https://')) &&
    !result.includes('\n');

  return (
    <div className="w-full h-screen bg-slate-900 text-slate-100 p-4 flex flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h1 className="font-bold text-sm text-sky-400">✨ OrvynAI Companion</h1>
        <span className="text-xs bg-slate-800 px-2 py-0.5 rounded text-emerald-400">Online</span>
      </div>

      <div className="grid grid-cols-3 gap-2 my-3">
        {['audit', 'article', 'image'].map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setResult('');
            }}
            className={`py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
              activeTab === tab
                ? 'bg-sky-500 text-white'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={
          activeTab === 'image'
            ? 'Describe the image you want to generate...'
            : 'Paste code or highlight text on any page...'
        }
        className="w-full h-28 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none focus:outline-none focus:border-sky-500"
      />

      <button
        onClick={handleExecute}
        disabled={loading || !prompt.trim()}
        className="mt-3 w-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed py-2 rounded-lg text-xs font-bold text-white shadow-lg transition-all"
      >
        {loading ? 'Agent Executing...' : `Run ${activeTab.toUpperCase()}`}
      </button>

      <div className="flex-1 overflow-y-auto mt-3 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs leading-relaxed whitespace-pre-wrap">
        {!result && <span className="text-slate-600">Output will render here...</span>}

        {result && isImageUrl && (
          <div className="flex flex-col items-center gap-2">
            <img
              src={result}
              alt="Generated output"
              className="max-w-full rounded-lg border border-slate-800"
            />
            <a
              href={result}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:underline text-[11px]"
            >
              Open Full Image ↗
            </a>
          </div>
        )}

        {result && !isImageUrl && result}
      </div>

      {result && (
        <button
          onClick={handleCopy}
          className="mt-2 self-end bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 rounded-md px-3 py-1 text-[11px] font-semibold transition-colors"
        >
          {copied ? '✓ Copied' : '📋 Copy Output'}
        </button>
      )}
    </div>
  );
}