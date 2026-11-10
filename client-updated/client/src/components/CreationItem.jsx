import { useState } from "react";
import MarkdownRenderer from "./MarkdownRenderer";

const CreationItem = ({ item }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div 
      onClick={() => setExpanded(!expanded)} 
      className="p-5 bg-white rounded-xl border border-[#E7DFD6] text-sm cursor-pointer hover:border-[#6B2FA0]/40 transition shadow-sm"
    >
      <div className="flex justify-between items-center gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-[#25232A] truncate">{item.prompt}</h2>
          <p className="text-xs font-mono text-[#77727D] mt-1">
            {item.type} • {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>
        <span className="bg-[#F0E8F8] border border-[#6B2FA0]/30 text-[#6B2FA0] text-xs font-mono font-bold px-3 py-1 rounded-full uppercase shrink-0">
          {item.type}
        </span>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-[#E7DFD6]">
          {item.type === 'image' ? (
            <div className="rounded-xl overflow-hidden border border-[#E7DFD6] bg-[#FFFCF9] p-2 max-w-md">
              <img src={item.content} alt="Creation output" className="w-full h-auto rounded-lg object-contain" />
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#FFFCF9] border border-[#E7DFD6] overflow-x-auto text-[#25232A]">
              <MarkdownRenderer>{item.content}</MarkdownRenderer>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CreationItem;