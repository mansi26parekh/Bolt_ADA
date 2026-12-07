import { useState, useRef, useEffect, useMemo } from "react";
import {
  Shield,
  Globe,
  ArrowRight,
  CheckCircle2,
  Search,
  Zap,
  BarChart3,
  History,
  ChevronRight,
  AlertCircle,
  Layers,
  RefreshCw,
  Share2,
  FolderKanban,
  ChevronDown,
  Scale,
} from "lucide-react";
import type { Project, Region, ScanMode, ScanOptions } from "../lib/types";
import { REGIONS } from "../lib/regions";
import { BrandLogo } from "./BrandLogo";

interface LandingPageProps {
  onStartScan: (url: string, maxDepth: number, options: ScanOptions) => void;
  error: string | null;
  initialUrl?: string;
  projects?: Project[];
  onSelectProject?: (project: Project) => void;
  onAccount?: () => void;
  signedIn: boolean;
}

export function LandingPage({
  onStartScan,
  error,
  initialUrl = "",
  projects = [],
  onSelectProject,
  onAccount,
  signedIn,
}: LandingPageProps) {
  const [url, setUrl] = useState(initialUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<ScanMode>("standard");
  const [region, setRegion] = useState<Region | null>(null);
  const selectedRegion = REGIONS.find((r) => r.id === region);
  const [retestChoice, setRetestChoice] = useState<"yes" | "no" | "">("");
  const [showAllProjects, setShowAllProjects] = useState(false);

  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialUrl) setUrl(initialUrl);
  }, [initialUrl]);

  const validateUrl = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return "Please enter a website URL to scan.";
    let candidate = trimmed;
    if (!/^https?:\/\//i.test(candidate)) candidate = "https://" + candidate;
    try {
      const parsed = new URL(candidate);
      if (!parsed.hostname || !parsed.hostname.includes(".")) {
        return "Please enter a valid website URL (e.g. example.com).";
      }
      return null;
    } catch {
      return "Please enter a valid website URL (e.g. example.com).";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateUrl(url);
    if (err) {
      setUrlError(err);
      urlInputRef.current?.focus();
      return;
    }
    setUrlError(null);
    if (scanMode === "regional" && !region) {
      setUrlError("Select a region (USA, UK, EU or Canada) for Regional Compliance.");
      return;
    }
    let finalUrl = url.trim();
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = "https://" + finalUrl;
    }
    onStartScan(finalUrl, 3, scanMode === "regional" ? { mode: "regional", region } : { mode: "standard", region: null });
  };

  const handleRetestChange = (choice: "yes" | "no") => {
    setRetestChoice(choice);
    setShowAllProjects(false);
    if (choice === "no") urlInputRef.current?.focus();
  };

  const sortedProjects = useMemo(
    () => [...projects].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [projects],
  );
  const recentProjects = sortedProjects.slice(0, 5);
  const displayedProjects = showAllProjects ? sortedProjects : recentProjects;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/40 via-slate-950 to-teal-950/30" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-teal-500/5 rounded-full blur-3xl" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-10 sm:pb-16">
          {/* Nav */}
          <nav className="flex items-center justify-between mb-10 sm:mb-20">
            <div className="flex items-center gap-2.5" data-tour="landing-brand">
              <BrandLogo size="lg" />
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-400">
              <a href="#features" className="hidden sm:block hover:text-white transition-colors">Features</a>
              <a href="#how-it-works" className="hidden sm:block hover:text-white transition-colors">How It Works</a>
              {onAccount && <button onClick={onAccount} className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-500">{signedIn ? "My Profile" : "Sign Up"}</button>}
            </div>
          </nav>

          {/* Hero Content */}
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-xs font-medium mb-6">
              <Zap className="w-3.5 h-3.5" />
              Multi-page site scanning
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-4 sm:mb-5">
              Find accessibility<br />
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                issues before your users do
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-xl mx-auto">
              Scan your entire website for ADA and WCAG compliance violations.
              Crawl multiple pages, get detailed reports, and fix issues that matter.
            </p>
          </div>

          {/* Scan Form */}
          <div className="max-w-2xl mx-auto">
            <form onSubmit={handleSubmit} className="relative">
              <div
                className={`bg-slate-900/80 backdrop-blur-sm border rounded-2xl p-2 shadow-2xl shadow-black/20 transition-all duration-300 ${
                  retestChoice === "no" ? "border-emerald-500/60 ring-2 ring-emerald-500/20" : "border-slate-800"
                }`}
              >
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex-1 flex items-center gap-3 px-4" data-tour="scan-url-input">
                    <Globe className="w-5 h-5 text-slate-500 shrink-0" />
                    <input
                      ref={urlInputRef}
                      type="text"
                      value={url}
                      onChange={(e) => { setUrl(e.target.value); if (urlError) setUrlError(null); }}
                      placeholder="Enter your website URL..."
                      className="flex-1 bg-transparent text-white placeholder-slate-500 py-3.5 text-base outline-none"
                      autoFocus
                    />
                  </div>
                  <div className="relative shrink-0">
                    <label htmlFor="scan-mode" className="sr-only">Scan mode</label>
                    <select
                      id="scan-mode"
                      value={scanMode}
                      onChange={(e) => { setScanMode(e.target.value as ScanMode); if (urlError) setUrlError(null); }}
                      className="w-full sm:w-auto appearance-none bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 text-sm font-medium rounded-xl pl-4 pr-9 py-3 outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20 transition-colors cursor-pointer"
                    >
                      <option value="standard" className="bg-slate-900">Standard Scan</option>
                      <option value="regional" className="bg-slate-900">Regional Compliance</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>
                  <button
                    type="submit"
                    data-tour="scan-submit-btn"
                    className="shrink-0 bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30"
                  >
                    Scan Site
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                {scanMode === "regional" && (
                  <div className="mt-2 border-t border-slate-800 px-3 pt-3 pb-2 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <label htmlFor="scan-region" className="text-xs font-medium text-slate-400">Country or framework</label>
                      <div className="relative sm:w-64">
                        <select
                          id="scan-region"
                          value={region ?? ""}
                          onChange={(e) => { setRegion((e.target.value || null) as Region | null); if (urlError) setUrlError(null); }}
                          className="w-full appearance-none bg-slate-800/80 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg pl-3 pr-8 py-2 outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
                        >
                          <option value="" className="bg-slate-900">Select a country or framework</option>
                          {REGIONS.map((r) => <option key={r.id} value={r.id} className="bg-slate-900">{r.label}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-start gap-2 text-left text-xs leading-relaxed">
                      <Scale className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" />
                      {selectedRegion ? (
                        <p className="text-slate-300">
                          <span className="font-semibold text-white">{selectedRegion.framework}</span>
                          <span className="text-slate-400"> &middot; Reference: {selectedRegion.reference}</span>
                        </p>
                      ) : (
                        <p className="text-slate-400">Choose a region to see the applicable framework. Runs the standard scan plus Advanced Accessibility checks.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {(urlError || error) && (
                <div className="mt-3 px-4 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {urlError || error}
                </div>
              )}
            </form>

            {/* Re-test Radio */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 sm:gap-6" data-tour="retest-section">
              <span className="text-sm text-slate-400">Do you want to re-test?</span>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="retest"
                  value="yes"
                  checked={retestChoice === "yes"}
                  onChange={() => handleRetestChange("yes")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
                <span className={`text-sm transition-colors ${retestChoice === "yes" ? "text-emerald-400 font-medium" : "text-slate-400 group-hover:text-slate-200"}`}>
                  Yes
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name="retest"
                  value="no"
                  checked={retestChoice === "no"}
                  onChange={() => handleRetestChange("no")}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
                <span className={`text-sm transition-colors ${retestChoice === "no" ? "text-emerald-400 font-medium" : "text-slate-400 group-hover:text-slate-200"}`}>
                  No
                </span>
              </label>
            </div>

            {/* Recent Projects Card (shown when "Yes" is selected) */}
            {retestChoice === "yes" && recentProjects.length > 0 && (
              <div className="mt-5 bg-slate-800 border border-slate-600 rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-600">
                  <History className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">
                    {showAllProjects ? "All Scanned Projects" : "Recent Scanned Projects"}
                  </h3>
                  <span className="text-xs text-slate-300 ml-auto">{displayedProjects.length} project{displayedProjects.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {displayedProjects.map((project) => (
                    <button
                      key={project.id}
                      onClick={() => onSelectProject?.(project)}
                      className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-700/60 transition-colors text-left group border-b border-slate-600/50 last:border-b-0"
                    >
                      <div className="w-8 h-8 bg-slate-700 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-emerald-500/20 transition-colors">
                        <Globe className="w-4 h-4 text-slate-300 group-hover:text-emerald-400 transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{project.name}</p>
                        <p className="text-xs text-slate-400 truncate">{project.url}</p>
                      </div>
                      {project.last_scan_id && (
                        <span className="text-xs text-emerald-400 font-medium shrink-0">Scanned</span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-200 transition-colors shrink-0" />
                    </button>
                  ))}
                </div>
                {!showAllProjects && projects.length > 5 && (
                  <button
                    onClick={() => setShowAllProjects(true)}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-slate-700/40 hover:bg-slate-700/80 text-emerald-400 text-sm font-medium transition-colors border-t border-slate-600"
                  >
                    View All
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {showAllProjects && (
                  <button
                    onClick={() => setShowAllProjects(false)}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-slate-700/40 hover:bg-slate-700/80 text-slate-300 text-sm font-medium transition-colors border-t border-slate-600"
                  >
                    Show Less
                  </button>
                )}
              </div>
            )}

            {retestChoice === "yes" && recentProjects.length === 0 && (
              <div className="mt-5 bg-slate-800 border border-slate-600 rounded-xl px-5 py-8 text-center animate-in fade-in duration-200">
                <History className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No previous scans yet. Enter a URL above to start your first scan.</p>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Features Section */}
      <section id="features" data-tour="features-section" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight mb-3">Comprehensive scanning</h2>
          <p className="text-slate-400">Go beyond single-page checks. Scan your entire site.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Search,
              title: "Multi-Page Crawling",
              description: "Automatically discovers and scans linked pages within your site, not just the URL you enter.",
            },
            {
              icon: Layers,
              title: "All Pages & Affected Pages",
              description: "View complete scan coverage and quickly focus on the pages that contain accessibility issues.",
            },
            {
              icon: RefreshCw,
              title: "Re-Scan & Track Improvements",
              description: "Re-scan your website after fixes to verify improvements, track remaining issues, and measure accessibility progress.",
            },
            {
              icon: Share2,
              title: "Shareable Reports",
              description: "Share accessibility results through a public read-only report link, making it easy for clients and stakeholders to review results without needing access to the tool.",
            },
            {
              icon: FolderKanban,
              title: "Project-Based Organization",
              description: "Keep websites and scan history organized by project, making it easier to manage multiple client websites and track their accessibility journey.",
            },
            {
              icon: BarChart3,
              title: "Issue Inspection & Detailed Reports",
              description: "Get per-page scores, categorized violations by WCAG criteria, and specific element selectors.",
            },
            {
              icon: Shield,
              title: "WCAG 2.1 Coverage",
              description: "Checks for 15+ accessibility rules covering images, forms, headings, ARIA, and more.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors group"
            >
              <div className="w-10 h-10 bg-emerald-500/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-emerald-500/15 transition-colors">
                <feature.icon className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-6 sm:p-8">
          <div className="max-w-2xl mb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-400 mb-2">Regional guidance</p>
            <h3 className="text-2xl font-bold tracking-tight text-white mb-2">Understand the framework behind your scan</h3>
            <p className="text-sm text-slate-400 leading-relaxed">Regional Compliance combines standard accessibility checks with technical indicators mapped to the selected country's accessibility laws and guidance.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {REGIONS.map((r) => (
              <article key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-5">
                <h4 className="text-base font-semibold text-white mb-2">{r.label}: {r.framework}</h4>
                <p className="text-xs text-slate-400 leading-relaxed mb-3">{r.meaning}</p>
                <p className="text-[11px] text-slate-500 leading-relaxed"><span className="font-semibold text-slate-300">Reference:</span> {r.reference}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" data-tour="how-it-works" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20 border-t border-slate-800/50">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight mb-3">How it works</h2>
          <p className="text-slate-400">Three steps to an accessible website.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            { step: "1", title: "Enter your URL", description: "Paste your website address and configure crawl depth and page limits." },
            { step: "2", title: "We scan your site", description: "Our crawler discovers pages and runs accessibility checks on each one." },
            { step: "3", title: "Review and fix", description: "Get a detailed report with violations categorized by impact and WCAG criteria." },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-emerald-400 font-bold">{item.step}</span>
              </div>
              <h3 className="font-semibold text-white mb-2">{item.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Checks List */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20 border-t border-slate-800/50">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold tracking-tight mb-3">What we check</h2>
          <p className="text-slate-400">Covering the most impactful WCAG success criteria.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl mx-auto">
          {[
            "Image missing alt text",
      "linked image missing alt text",
            "Document language",
            "Empty links",
            "Page titles",
            "Missing Form labels",
            "Button labels",
      "Multiple form labels",
      "Broken ARIA References",
            "Main landmarks",
          ].map((check) => (
            <div key={check} className="flex items-center gap-2.5 text-sm text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              {check}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/50 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between text-xs text-slate-600">
          <BrandLogo size="sm" muted />
          <span>Built for a more accessible web</span>
        </div>
      </footer>
    </div>
  );
}
