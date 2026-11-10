import { CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';

export default function AgentTrace({ steps }) {
  return (
    <div className="bg-white text-[#25232A] p-6 rounded-2xl border border-[#E7DFD6] space-y-4 shadow-sm">
      <h3 className="text-lg font-semibold flex items-center gap-2 text-[#25232A]">
        <span className="text-[#6B2FA0]">🚀</span> Agent Execution Trace
      </h3>

      <div className="space-y-3">
        {steps.map((step, idx) => (
          <div key={idx} className="bg-[#FFFCF9] p-3.5 rounded-xl border border-[#E7DFD6] flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold capitalize text-[#6B2FA0] text-sm">
                {step.stepName.replace(/_/g, ' ')}
              </span>
              {step.status === 'completed' && <CheckCircle className="w-4 h-4 text-[#16835D]" />}
              {step.status === 'running' && <RefreshCw className="w-4 h-4 text-[#A66A13] animate-spin" />}
              {step.status === 'failed' && <AlertCircle className="w-4 h-4 text-[#C43D4B]" />}
            </div>
            
            {step.reasoning && (
              <p className="text-xs text-[#77727D] italic">
                Reasoning: "{step.reasoning}"
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}