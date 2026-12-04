import { useMemo, useState } from "react";
import { CheckCircle2, ShieldAlert, ChevronDown, Puzzle, Info } from "lucide-react";
import type { SupplementaryCheck, SupplementaryFinding, SupplementaryStatus, ScanData } from "../lib/types";

const CHECK_ORDER: { id: SupplementaryCheck; title: string }[] = [
  { id: "missing_alt_text", title: "Missing Alt Text" },
  { id: "broken_aria_reference", title: "Broken ARIA References" },
];

const STATUS: Record<SupplementaryStatus, { label: string; icon: typeof CheckCircle2; text: string; chip: string }> = {
  finding: { label: "Finding", icon: ShieldAlert, text: "text-rose-400", chip: "bg-rose-500/10 border-rose-500/30 text-rose-300" },
  pass: { label: "Pass", icon: CheckCircle2, text: "text-emerald-400", chip: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" },
};

export function SupplementaryFindingsPanel({ scanData }: { scanData: ScanData }) {
  const [open, setOpen] = useState<SupplementaryCheck | null>(null);
  const [filter, setFilter] = useState<SupplementaryStatus | "all">("all");
  const findings = useMemo(() => scanData.supplementary ?? [], [scanData.supplementary]);
  const pageById = useMemo(() => new Map(scanData.pages.map((p) => [p.id, p])), [scanData.pages]);

  const counts = useMemo(() => {
    const c: Record<SupplementaryStatus, number> = { finding: 0, pass: 0 };
    for (const f of findings) c[f.status]++;
    return c;
  }, [findings]);

  const byCheck = useMemo(() => {
    const map = new Map<SupplementaryCheck, SupplementaryFinding[]>();
    for (const f of findings) {
      if (filter !== "all" && f.status !== filter) continue;
      const list = map.get(f.check_id);
      if (list) list.push(f); else map.set(f.check_id, [f]);
    }
    return map;
  }, [findings, filter]);

  return (
    <section className="space-y-4" aria-labelledby="supplementary-heading">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Puzzle className="w-5 h-5 text-sky-400" />
              <h2 id="supplementary-heading" className="text-lg font-semibold text-white">Supplementary Findings</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">Separate from the standard WAVE results above. Does not affect the score or counts.</p>
          </div>
        </div>
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          Extra coverage beyond the standard scan: images without alt text, and ARIA references pointing to ids that do not exist on the rendered page.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {(["finding", "pass"] as SupplementaryStatus[]).map((s) => {
            const cfg = STATUS[s];
            const active = filter === s;
            return (
              <button
                key={s}
                onClick={() => setFilter((prev) => (prev === s ? "all" : s))}
                aria-pressed={active}
                className={`rounded-xl border p-3 text-left transition-all ${active ? cfg.chip : "bg-slate-900/60 border-slate-800 hover:border-slate-700"}`}
              >
                <cfg.icon className={`w-4 h-4 ${cfg.text}`} />
                <p className={`mt-1.5 text-xl font-bold ${cfg.text}`}>{counts[s]}</p>
                <p className="text-xs text-slate-400">{cfg.label}</p>
              </button>
            );
          })}
        </div>
      </div>

      {findings.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-5 text-sm text-slate-400">
          No supplementary results were recorded for this scan.
        </div>
      ) : (
        <div className="space-y-2">
          {CHECK_ORDER.map((check) => {
            const items = byCheck.get(check.id) ?? [];
            const all = findings.filter((f) => f.check_id === check.id);
            const worst = all.some((f) => f.status === "finding") ? "finding" : "pass";
            const cfg = STATUS[worst];
            const isOpen = open === check.id;
            return (
              <div key={check.id} className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : check.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-800/40 transition-colors"
                >
                  <cfg.icon className={`w-4 h-4 shrink-0 ${cfg.text}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">{check.title}</p>
                    {all[0] && <p className="text-xs text-slate-500 truncate">WCAG {all[0].wcag}</p>}
                  </div>
                  <span className={`hidden sm:inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.chip}`}>{cfg.label}</span>
                  <span className="text-xs text-slate-400 shrink-0">{items.length}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-800/60 divide-y divide-slate-800/60">
                    {items.length === 0 && <p className="px-4 py-4 text-xs text-slate-500">No results match this filter.</p>}
                    {items.map((f) => {
                      const s = STATUS[f.status];
                      const page = pageById.get(f.page_id);
                      return (
                        <div key={f.id} className="px-4 py-3.5 space-y-2 bg-slate-800/20">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${s.chip}`}>
                              <s.icon className="w-3 h-3" />{s.label}
                            </span>
                            {page && <span className="text-xs text-slate-400 truncate max-w-full" title={page.url}>{page.title || page.url}</span>}
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed">{f.message}</p>
                          {f.selector && <p className="text-xs text-slate-500 font-mono break-all">{f.selector}</p>}
                          {f.element && (
                            <pre className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all"><code>{f.element}</code></pre>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
