import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, ShieldAlert, ChevronDown, Scale, Info, ExternalLink } from "lucide-react";
import type { AdvancedCheck, AdvancedFinding, AdvancedStatus, ScanData } from "../lib/types";
import { REGIONS } from "../lib/regions";

const CHECK_ORDER: { id: AdvancedCheck; title: string }[] = [
  { id: "duplicate_ids", title: "Duplicate IDs" },
  { id: "heading_structure", title: "Heading Structure" },
  { id: "landmarks", title: "Landmarks" },
  { id: "table_headers", title: "Table Headers" },
  { id: "positive_tabindex", title: "Positive tabindex / Focus Order" },
];

type VisibleAdvancedStatus = Exclude<AdvancedStatus, "manual_review">;
type VisibleFinding = AdvancedFinding & { status: VisibleAdvancedStatus };

const STATUS: Record<VisibleAdvancedStatus, { label: string; icon: typeof CheckCircle2; text: string; chip: string }> = {
  finding: { label: "Finding", icon: ShieldAlert, text: "text-rose-400", chip: "bg-rose-500/10 border-rose-500/30 text-rose-300" },
  potential_risk: { label: "Potential Risk", icon: AlertTriangle, text: "text-amber-400", chip: "bg-amber-500/10 border-amber-500/30 text-amber-300" },
  pass: { label: "Pass", icon: CheckCircle2, text: "text-emerald-400", chip: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" },
};
const STATUS_ORDER: VisibleAdvancedStatus[] = ["finding", "potential_risk", "pass"];

function isVisibleFinding(finding: AdvancedFinding): finding is VisibleFinding {
  return finding.status !== "manual_review";
}

export function AdvancedFindingsPanel({ scanData }: { scanData: ScanData }) {
  const [open, setOpen] = useState<AdvancedCheck | null>(null);
  const [filter, setFilter] = useState<VisibleAdvancedStatus | "all">("all");
  const findings = useMemo(() => (scanData.advanced ?? []).filter(isVisibleFinding), [scanData.advanced]);
  const region = REGIONS.find((r) => r.id === scanData.scan.region);
  const pageById = useMemo(() => new Map(scanData.pages.map((p) => [p.id, p])), [scanData.pages]);

  const counts = useMemo(() => {
    const c: Record<VisibleAdvancedStatus, number> = { finding: 0, potential_risk: 0, pass: 0 };
    for (const f of findings) c[f.status]++;
    return c;
  }, [findings]);

  const byCheck = useMemo(() => {
    const map = new Map<AdvancedCheck, VisibleFinding[]>();
    for (const f of findings) {
      if (filter !== "all" && f.status !== filter) continue;
      const list = map.get(f.check_id);
      if (list) list.push(f); else map.set(f.check_id, [f]);
    }
    for (const list of map.values()) list.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
    return map;
  }, [findings, filter]);

  return (
    <section className="space-y-4" aria-labelledby="advanced-heading">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-400" />
              <h2 id="advanced-heading" className="text-lg font-semibold text-white">Advanced Accessibility</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">Separate from the standard WAVE results above. Does not affect the score or counts.</p>
          </div>
          {region && (
            <span className="self-start sm:self-center inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              Regional Compliance &middot; {region.label}
            </span>
          )}
        </div>
        {region && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-sm">
            <p className="font-medium text-white">{region.framework}</p>
            <p className="text-xs text-slate-400 mt-1">Reference: {region.reference}</p>
          </div>
        )}
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          These are automated technical indicators mapped to the framework above. They are not legal determinations of compliance or non-compliance.
        </p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STATUS_ORDER.map((s) => {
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
          No Advanced Accessibility results were recorded for this scan.
        </div>
      ) : (
        <div className="space-y-2">
          {CHECK_ORDER.map((check) => {
            const items = byCheck.get(check.id) ?? [];
            const all = findings.filter((f) => f.check_id === check.id);
            const worst = STATUS_ORDER.find((s) => all.some((f) => f.status === s)) ?? "pass";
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
                            {page && (
                              <a
                                href={page.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-w-0 max-w-full items-center gap-1 text-xs text-sky-300 hover:text-sky-200 hover:underline"
                                title={`Open ${page.url}`}
                              >
                                <span className="truncate">{page.title || page.url}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            )}
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed">{f.message}</p>
                          {f.selector && <p className="text-xs text-slate-500 font-mono break-all">Target: {f.selector}</p>}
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
