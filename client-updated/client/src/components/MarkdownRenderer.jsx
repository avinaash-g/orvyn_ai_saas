import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Copy, Check, Terminal, ExternalLink } from 'lucide-react';
import { copyToClipboard } from '../utils/exportUtils';

const CodeBlock = ({ language, children }) => {
  const [copied, setCopied] = useState(false);
  const codeContent = String(children).replace(/\n$/, '');

  const handleCopy = async () => {
    if (await copyToClipboard(codeContent)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="my-5 rounded-xl border border-[#E7DFD6] bg-white overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F5F1ED] border-b border-[#E7DFD6]">
        <div className="flex items-center gap-2">
          <Terminal size={13} className="text-[#6B2FA0]" />
          <span className="font-mono font-semibold uppercase tracking-wider text-[11px] text-[#25232A]">
            {language || 'code'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          type="button"
          aria-label="Copy code snippet"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-white hover:bg-[#FFFCF9] text-[#25232A] border border-[#E7DFD6] transition cursor-pointer"
        >
          {copied ? (
            <>
              <Check size={12} className="text-[#16835D]" />
              <span className="text-[#16835D]">Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 font-mono text-xs sm:text-sm text-[#25232A] bg-[#FFFCF9] overflow-x-auto leading-relaxed">
        <code className={`language-${language || 'text'}`}>{codeContent}</code>
      </pre>
    </div>
  );
};

const MarkdownRenderer = ({ children, className = '' }) => {
  if (!children) return null;

  return (
    <div className={`prose prose-slate max-w-none text-[#25232A] ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          h1: ({ children }) => <h1 className="text-2xl font-bold text-[#25232A] mt-4 mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="text-xl font-semibold text-[#25232A] mt-3 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-lg font-semibold text-[#25232A] mt-3 mb-1">{children}</h3>,
          h4: ({ children }) => <h4 className="text-base font-medium text-[#25232A] mt-2 mb-1">{children}</h4>,
          p: ({ children }) => <p className="text-sm text-[#77727D] leading-relaxed my-2">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 my-2 text-[#77727D]">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-2 text-[#77727D]">{children}</ol>,
          li: ({ children }) => <li className="my-1 text-sm">{children}</li>,
          blockquote: ({ children }) => <blockquote className="border-l-4 border-[#6B2FA0] pl-4 italic my-3 text-[#77727D]">{children}</blockquote>,
          hr: () => <hr className="my-4 border-[#E7DFD6]" />,
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 border border-[#E7DFD6] rounded-xl">
              <table className="w-full text-left border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-[#F5F1ED] border-b border-[#E7DFD6]">{children}</thead>,
          tbody: ({ children }) => <tbody className="divide-y divide-[#E7DFD6]">{children}</tbody>,
          th: ({ children }) => <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#25232A]">{children}</th>,
          td: ({ children }) => <td className="px-4 py-2 text-sm text-[#77727D]">{children}</td>,
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#6B2FA0] hover:underline">
              {children}
              <ExternalLink size={11} className="inline opacity-70" />
            </a>
          ),
          code: ({ inline, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || '');
            const lang = match ? match[1] : '';

            if (inline || (!match && !String(children).includes('\n'))) {
              return <code className="bg-[#F5F1ED] px-1.5 py-0.5 rounded font-mono text-xs text-[#25232A]" {...props}>{children}</code>;
            }

            return <CodeBlock language={lang}>{children}</CodeBlock>;
          },
          pre: ({ children }) => <>{children}</>
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;