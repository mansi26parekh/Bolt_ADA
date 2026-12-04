export interface Scan {
  id: string;
  url: string;
  status: "pending" | "running" | "completed" | "failed";
  total_pages: number;
  pages_scanned: number;
  max_depth: number;
  score: number | null;
  total_violations: number;
  total_passes: number;
  created_at: string;
  completed_at: string | null;
  scan_mode?: ScanMode;
  region?: Region | null;
}

export type ScanMode = "standard" | "regional";
export type Region = "usa" | "uk" | "eu" | "canada";
export interface ScanOptions {
  mode: ScanMode;
  region: Region | null;
}

export type AdvancedStatus = "pass" | "finding" | "potential_risk" | "manual_review";
export type AdvancedCheck = "duplicate_ids" | "heading_structure" | "landmarks" | "table_headers" | "positive_tabindex" | "color_contrast";

export interface AdvancedFinding {
  id: string;
  scan_id: string;
  page_id: string;
  region: Region;
  framework: string;
  reference: string;
  check_id: AdvancedCheck;
  status: AdvancedStatus;
  title: string;
  message: string;
  wcag: string;
  element: string | null;
  selector: string | null;
  created_at: string;
}

export type SupplementaryCheck = "missing_alt_text" | "broken_aria_reference";
export type SupplementaryStatus = "pass" | "finding";

export interface SupplementaryFinding {
  id: string;
  scan_id: string;
  page_id: string;
  check_id: SupplementaryCheck;
  status: SupplementaryStatus;
  title: string;
  message: string;
  wcag: string;
  element: string | null;
  selector: string | null;
  created_at: string;
}

export interface ScanPage {
  id: string;
  scan_id: string;
  url: string;
  depth: number;
  status: "pending" | "running" | "completed" | "failed";
  score: number | null;
  violation_count: number;
  pass_count: number;
  title: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface ScanResult {
  id: string;
  page_id: string;
  scan_id: string;
  impact: "critical" | "serious" | "moderate" | "minor" | string;
  category: string;
  rule_id: string;
  title: string;
  description: string;
  help_url: string | null;
  element: string | null;
  selector: string | null;
  created_at: string;
}

export interface ScanData {
  scan: Scan;
  pages: ScanPage[];
  results: ScanResult[];
  advanced?: AdvancedFinding[];
  supplementary?: SupplementaryFinding[];
}

export type View = "landing" | "scanning" | "results";

export interface Project {
  id: string;
  name: string;
  domain: string;
  url: string;
  last_scan_id: string | null;
  created_at: string;
}

export type Recurrence = "monthly" | "every_3_months" | "once";

export interface ScheduledScan {
  id: string;
  project_id: string;
  email: string;
  recurrence: Recurrence;
  next_scan_at: string;
  last_scan_id: string | null;
  status: "active" | "cancelled";
  created_at: string;
  updated_at: string;
}
