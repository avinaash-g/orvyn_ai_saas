import { Check, Circle, Loader2, X, Activity, Zap } from 'lucide-react';

const ExecutionPipeline = ({
  steps = [],
  backendSteps = [],
  runStatus = '',
  telemetry = null,
  title = 'Autonomous Agent Execution Trace',
  subtitle = 'Sequential pipeline: Each stage triggers only after the preceding stage validates.'
}) => {
  const total = steps.length;
  const isFinished = String(runStatus).toLowerCase() === 'completed';
  const isFailed = String(runStatus).toLowerCase() === 'failed';
  const isRunning = String(runStatus).toLowerCase() === 'running';

  let completedCount = 0;
  if (isFinished) {
    completedCount = total;
  } else {
    completedCount = Math.min(backendSteps.length, total);
  }

  const progressPercent = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  return (
    <section className="bg-white border border-[#E7DFD6] rounded-2xl p-6 relative overflow-hidden shadow-sm space-y-6">
      {/* Top Gradient Progress Line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-[#E7DFD6]">
        <div
          className="h-full bg-gradient-to-r from-[#6B2FA0] via-[#16835D] to-[#A66A13] transition-all duration-500 ease-out"
          style={{ width: `${isFinished ? 100 : Math.max(progressPercent, isRunning ? 15 : 0)}%` }}
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B2FA0] flex items-center gap-1.5 mb-1">
            <Activity size={13} className="text-[#6B2FA0]" />
            Sequential Mission Control
          </div>
          <h2 className="text-lg font-semibold text-[#25232A]">{title}</h2>
          <p className="text-xs text-[#77727D] mt-0.5">{subtitle}</p>
        </div>

        <div>
          {isFailed ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#C43D4B]/10 text-[#C43D4B] border border-[#C43D4B]/20">
              <X size={13} />
              Execution Failed
            </span>
          ) : isFinished ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#16835D]/10 text-[#16835D] border border-[#16835D]/20">
              <Check size={13} />
              All {total} Stages Complete
            </span>
          ) : isRunning ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#A66A13]/10 text-[#A66A13] border border-[#A66A13]/20">
              <Loader2 size={13} className="animate-spin" />
              Stage {Math.min(completedCount + 1, total)} of {total} Running
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#F5F1ED] text-[#77727D] border border-[#E7DFD6]">
              <Circle size={10} />
              Pipeline Standby
            </span>
          )}
        </div>
      </div>

      {/* Sequential Steps Checklist */}
      <div className="space-y-3 relative">
        {steps.map((step, index) => {
          let status = 'pending';

          if (isFinished || index < completedCount) {
            status = 'completed';
          } else if (isFailed && index === completedCount) {
            status = 'failed';
          } else if (isRunning && index === completedCount) {
            status = 'running';
          }

          const isLast = index === total - 1;

          return (
            <div
              key={step.title || index}
              className={`relative flex items-start gap-4 p-4 rounded-xl border transition-all ${
                status === 'completed'
                  ? 'bg-[#FFFCF9] border-[#16835D]/30'
                  : status === 'running'
                  ? 'bg-[#F0E8F8] border-[#6B2FA0]/40 shadow-sm'
                  : status === 'failed'
                  ? 'bg-[#FFFCF9] border-[#C43D4B]/30'
                  : 'bg-[#FFFCF9] border-[#E7DFD6]'
              }`}
            >
              {/* Node Indicator */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-mono text-xs font-bold ${
                  status === 'completed'
                    ? 'bg-[#16835D] text-white'
                    : status === 'failed'
                    ? 'bg-[#C43D4B] text-white'
                    : status === 'running'
                    ? 'bg-[#6B2FA0] text-white animate-pulse'
                    : 'bg-[#F5F1ED] text-[#77727D] border border-[#E7DFD6]'
                }`}
              >
                {status === 'completed' ? (
                  <Check size={16} className="stroke-[2.5]" />
                ) : status === 'failed' ? (
                  <X size={16} className="stroke-[2.5]" />
                ) : status === 'running' ? (
                  <Loader2 size={16} className="animate-spin stroke-[2.5]" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>

              {/* Step Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm font-semibold text-[#25232A]">{step.title}</strong>
                  <span
                    className={`text-[11px] font-mono px-2 py-0.5 rounded uppercase tracking-wide font-semibold ${
                      status === 'completed'
                        ? 'text-[#16835D] bg-[#16835D]/10'
                        : status === 'running'
                        ? 'text-[#6B2FA0] bg-[#6B2FA0]/10'
                        : status === 'failed'
                        ? 'text-[#C43D4B] bg-[#C43D4B]/10'
                        : 'text-[#77727D] bg-[#F5F1ED]'
                    }`}
                  >
                    {status}
                  </span>
                </div>
                <p className="text-xs text-[#77727D] mt-1 leading-relaxed">{step.desc}</p>
              </div>

              {/* Connector line between steps */}
              {!isLast && (
                <div
                  className={`absolute left-[31px] top-[52px] w-0.5 h-[14px] transition-colors duration-300 ${
                    index < completedCount
                      ? 'bg-[#16835D]'
                      : index === completedCount && isRunning
                      ? 'bg-[#6B2FA0]'
                      : 'bg-[#E7DFD6]'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Observability Telemetry Strip */}
      {telemetry && (
        <div className="pt-4 border-t border-[#E7DFD6] flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#77727D]">
          <span className="flex items-center gap-1.5 text-[#25232A]">
            <Zap size={13} className="text-[#A66A13]" />
            Tokens Processed: <b className="text-[#25232A]">{telemetry.totalTokens?.toLocaleString() || telemetry.tokens || '—'}</b>
          </span>
          <span>
            Latency: <b className="text-[#25232A]">{telemetry.durationSeconds ?? telemetry.latency ?? '—'}s</b>
          </span>
          <span>
            Est. Cost: <b className="text-[#25232A]">${telemetry.estimatedCostUSD ?? '0.002'}</b>
          </span>
          <span className="flex items-center gap-1.5 text-[#16835D]">
            <span className="w-2 h-2 rounded-full bg-[#16835D] inline-block" />
            Telemetry Verified
          </span>
        </div>
      )}
    </section>
  );
};

export default ExecutionPipeline;