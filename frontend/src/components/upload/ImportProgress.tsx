"use client";

type Props = {
  parse: number;
  normalize: number;
  enrich: number;
};

export default function ImportProgress({ parse, normalize, enrich }: Props) {
  return (
    <div className="glass-card p-4">
      <h3 className="text-base font-semibold text-slate-200 mb-3">Import progress</h3>
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Parsing</span>
            <span>{parse}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-cyan-500/60 rounded-full transition-all" style={{ width: `${parse}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Normalization</span>
            <span>{normalize}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-emerald-500/60 rounded-full transition-all" style={{ width: `${normalize}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Price enrichment</span>
            <span>{enrich}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-violet-500/60 rounded-full transition-all" style={{ width: `${enrich}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
