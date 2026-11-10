/*global chrome*/
import  { useEffect, useState } from 'react';

export default function ExtensionApp() {
  const [prompt, setPrompt] = useState('');
  const [activeTab, setActiveTab] = useState('audit'); // 'audit' | 'article' | 'image'
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');

  useEffect(() => {
    
    chrome.storage?.local?.get(['activeContextPrompt'], (res) => {
      if (res.activeContextPrompt) {
        setPrompt(res.activeContextPrompt);
      }
    });
  }, []);

  const handleExecute = async () => {
    setLoading(true);
    try {
      const endpoint = activeTab === 'audit' 
        ? 'http://localhost:3000/api/ai/generate-code' 
        : 'http://localhost:3000/api/ai/generate-article';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      setResult(data.content || JSON.stringify(data));
    } catch (err) {
      setResult(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-screen bg-slate-900 text-slate-100 p-4 flex flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h1 className="font-bold text-sm text-sky-400">✨ QuickAI Agent Companion</h1>
        <span className="text-xs bg-slate-800 px-2 py-0.5 rounded text-emerald-400">Online</span>
      </div>

      <div className="grid grid-cols-3 gap-2 my-3">
        {['audit', 'article', 'image'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
              activeTab === tab ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Paste code or highlight text on any page..."
        className="w-full h-28 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none focus:outline-none focus:border-sky-500"
      />

      <button
        onClick={handleExecute}
        disabled={loading}
        className="mt-3 w-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:brightness-110 py-2 rounded-lg text-xs font-bold text-white shadow-lg transition-all"
      >
        {loading ? 'Agent Executing...' : `Run ${activeTab.toUpperCase()}`}
      </button>

      <div className="flex-1 overflow-y-auto mt-3 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs leading-relaxed">
        {result || <span className="text-slate-600">Output will render here...</span>}
      </div>
    </div>
  );
}