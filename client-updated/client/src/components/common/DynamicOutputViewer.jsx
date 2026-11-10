import MarkdownRenderer from '../MarkdownRenderer';
import { Copy, Terminal } from 'lucide-react';
import { copyToClipboard } from '../../utils/exportUtils';

export const DynamicOutputViewer = ({ type = 'markdown', content, language = 'text' }) => {
  if (!content) return null;

  if (type === 'code') {
    return (
      <div className="my-4 rounded-xl border border-[#E7DFD6] bg-white overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#F5F1ED] border-b border-[#E7DFD6]">
          <div className="flex items-center gap-2">
            <Terminal size={13} className="text-[#6B2FA0]" />
            <span className="font-mono font-semibold uppercase text-xs text-[#25232A]">{language} Solution</span>
          </div>
          <button
            onClick={() => copyToClipboard(content)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-white hover:bg-[#FFFCF9] text-[#25232A] border border-[#E7DFD6] transition cursor-pointer"
          >
            <Copy size={12} /> Copy
          </button>
        </div>
        <pre className="p-5 font-mono text-xs sm:text-sm text-[#25232A] overflow-x-auto whitespace-pre leading-relaxed bg-[#FFFCF9]">
          <code>{content}</code>
        </pre>
      </div>
    );
  }

  return <MarkdownRenderer>{content}</MarkdownRenderer>;
};

export default DynamicOutputViewer;