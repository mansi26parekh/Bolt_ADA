interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  muted?: boolean;
}

const SIZES = {
  sm: { mark: "w-6 h-6 rounded-md", text: "text-sm" },
  md: { mark: "w-8 h-8 rounded-lg", text: "text-base" },
  lg: { mark: "w-10 h-10 rounded-xl", text: "text-xl" },
};

export function BrandLogo({ size = "md", muted = false }: BrandLogoProps) {
  const s = SIZES[size];
  return (
    <span className="group inline-flex items-center gap-2.5">
      <img
        src="/intellada-mark.png"
        alt=""
        aria-hidden="true"
        className={`${s.mark} shrink-0 ring-1 ring-emerald-500/20 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)] transition-shadow duration-300 group-hover:shadow-[0_0_20px_-2px_rgba(16,185,129,0.7)] ${muted ? "opacity-70" : ""}`}
      />
      <span className={`${s.text} font-semibold tracking-tight ${muted ? "text-slate-500" : "text-white"}`}>
        Intell<span className={muted ? "text-emerald-600" : "text-emerald-400"}>ADA</span>
      </span>
    </span>
  );
}
