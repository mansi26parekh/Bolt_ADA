import { FolderOpen, Folder, Plus, X, Menu, UserRound, LogOut } from "lucide-react";
import type { Project } from "../lib/types";
import { BrandLogo } from "./BrandLogo";

interface SidebarProps {
  projects: Project[];
  activeProjectId: string | null;
  onSelectProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onNewScan: () => void;
  accountName: string;
  accountEmail: string;
  onProfile: () => void;
  onSignOut: () => void;
  showAccount: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "User";
  const initials = source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || "U";
}

export function Sidebar({ projects, activeProjectId, onSelectProject, onDeleteProject, onNewScan, accountName, accountEmail, onProfile, onSignOut, showAccount, mobileOpen, onMobileClose }: SidebarProps) {
  const displayName = accountName.trim() || "My Profile";
  const initials = getInitials(accountName, accountEmail);

  return (
    <>
    {mobileOpen && (
      <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={onMobileClose} />
    )}
    <aside className={`shrink-0 flex flex-col bg-slate-950 border-r border-slate-800/60 h-screen overflow-hidden transition-transform duration-200 z-50 fixed lg:sticky top-0 w-64 lg:w-56 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 h-14 border-b border-slate-800/60 shrink-0" data-tour="sidebar-logo">
        <BrandLogo size="sm" />
      </div>

      {/* New Scan button */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <button
          onClick={onNewScan}
          data-tour="new-scan-btn"
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 rounded-lg transition-all"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          New Scan
        </button>
      </div>

      {/* Projects section */}
      <div className="flex-1 overflow-y-auto px-3 pb-4" data-tour="projects-list">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-1 mb-2 mt-1">
          Projects
        </p>

        {projects.length === 0 ? (
          <p className="text-[11px] text-slate-600 px-1 leading-relaxed">
            No projects yet. Start a scan to create one.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {projects.map((project) => {
              const isActive = project.id === activeProjectId;
              return (
                <li key={project.id}>
                  <div
                    className={`group flex items-center rounded-lg transition-all ${
                      isActive
                        ? "bg-emerald-500/15 border border-emerald-500/25"
                        : "border border-transparent hover:bg-slate-800/60"
                    }`}
                  >
                    <button
                      onClick={() => onSelectProject(project)}
                      className={`flex-1 flex items-center gap-2 px-2.5 py-2 text-left min-w-0 ${
                        isActive ? "text-emerald-300" : "text-slate-400 group-hover:text-white"
                      }`}
                    >
                      {isActive ? (
                        <FolderOpen className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Folder className="w-3.5 h-3.5 shrink-0 text-slate-500 group-hover:text-slate-300" />
                      )}
                      <span className="text-sm font-medium truncate capitalize">{project.name}</span>
                    </button>

                    <button
                      onClick={(e) => { e.stopPropagation(); onDeleteProject(project); }}
                      className="shrink-0 p-1.5 mr-1 rounded-md opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      title="Delete project"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {showAccount && (
        <div className="shrink-0 border-t border-slate-800/60 p-4 text-sm text-slate-300">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">{displayName}</p>
              <p className="truncate text-xs text-slate-400">{accountEmail}</p>
            </div>
          </div>
          <div className="space-y-1">
            <button onClick={onProfile} className="w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
              <UserRound className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>My Profile</span>
            </button>
            <button onClick={onSignOut} className="w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
              <LogOut className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </aside>
    </>
  );
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="lg:hidden fixed top-3 left-3 z-30 p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shadow-lg"
      aria-label="Open menu"
    >
      <Menu className="w-5 h-5" />
    </button>
  );
}
