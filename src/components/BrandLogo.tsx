interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  muted?: boolean;
}

const SIZES = {
  sm: { mark: "w-9 h-9 rounded-lg", text: "text-lg" },
  md: { mark: "w-11 h-11 rounded-xl", text: "text-xl" },
  lg: { mark: "w-14 h-14 rounded-2xl", text: "text-3xl" },
};

export function BrandLogo({ size = "md", muted = false }: BrandLogoProps) {
  const s = SIZES[size];
  return (
    <span className="group inline-flex items-center gap-2.5">
      <img
        src="/overall-mark.png"
        alt="Overall logo image"
        aria-hidden="true"
        className={`${s.mark} shrink-0 ring-1 ring-emerald-500/20 shadow-[0_0_16px_-4px_rgba(16,185,129,0.5)] transition-shadow duration-300 group-hover:shadow-[0_0_20px_-2px_rgba(16,185,129,0.7)] ${muted ? "opacity-70" : ""}`}
      />
      <span className={`${s.text} font-semibold tracking-tight ${muted ? "text-slate-500" : "text-white"}`}>
        Overall<span className={muted ? "text-emerald-600" : "text-emerald-400"}>ADA</span>
      </span>
    </span>
  );
}
