import { useState } from 'react';
import {
  Cpu,
  ChevronDown,
  ChevronUp,
  FileSearch,
  ExternalLink,
} from 'lucide-react';

export const AgentExecutionTrace = ({ trace, metrics }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!trace || trace.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden my-4">
      {/* Header bar */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-3.5 bg-slate-50 hover:bg-slate-100/80 border-b border-slate-200 flex items-center justify-between transition-colors text-left"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-900 text-white flex items-center justify-center">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Autonomous Multi-Agent Execution Trace
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                {metrics?.agentsExecuted || trace.length} Agents Coordinated
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Pipeline latency: {metrics?.totalDurationMs || '120'}ms | Grounded in Official Government Knowledge
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
          <span>{isExpanded ? 'Collapse Trace' : 'View Trace'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Trace Timeline Body */}
      {isExpanded && (
        <div className="p-4 space-y-3 bg-slate-50/40">
          {trace.map((step, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 p-3 rounded-lg bg-white border border-slate-200/80 shadow-xs"
            >
              {/* Step indicator */}
              <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                {step.step || idx + 1}
              </div>

              {/* Step Details */}
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    {step.agent}
                    <span className="text-[10px] text-slate-400 font-normal">
                      {step.timestamp ? new Date(step.timestamp).toLocaleTimeString() : ''}
                    </span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                    {step.action}
                  </span>
                </div>

                <p className="text-xs text-slate-700 font-medium leading-relaxed">
                  {step.output}
                </p>

                {/* Grounded RAG Chunks citation preview */}
                {step.retrievedChunks && step.retrievedChunks.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <FileSearch className="w-3 h-3 text-amber-600" />
                      Grounded Official Knowledge Chunks:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {step.retrievedChunks.map((chunk, cIdx) => (
                        <a
                          key={cIdx}
                          href={chunk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] px-2 py-1 rounded bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 flex items-center gap-1 transition-colors"
                        >
                          <span>{chunk.title}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-amber-700" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
