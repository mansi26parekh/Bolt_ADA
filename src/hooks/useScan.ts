import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "../lib/supabase";
import { ACCOUNTS_ENABLED } from "../lib/features";
import type { ScanData, ScanOptions, View } from "../lib/types";

const STANDARD: ScanOptions = { mode: "standard", region: null };

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ada-scan`;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export function useScan() {
  const [view, setView] = useState<View>("landing");
  const [scanData, setScanData] = useState<ScanData | null>(null);
  const [scanId, setScanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRescanning, setIsRescanning] = useState(false);
  const [previousScanData, setPreviousScanData] = useState<ScanData | null>(null);

  // Remember the parameters of the most recent scan so a re-scan can reuse them.
  const lastScanParams = useRef<{ url: string; maxDepth: number; projectId: string; options: ScanOptions } | null>(null);

  const startScan = useCallback(async (url: string, maxDepth: number, projectId: string, options: ScanOptions = STANDARD) => {
    setError(null);
    setScanData(null);
    lastScanParams.current = { url, maxDepth, projectId, options };

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session && ACCOUNTS_ENABLED) throw new Error("Sign in before scanning.");
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": ANON_KEY,
          "Authorization": `Bearer ${sessionData.session?.access_token ?? ANON_KEY}`,
        },
        body: JSON.stringify(options.mode === "regional" ? { url, maxDepth, projectId, mode: "regional", region: options.region } : { url, maxDepth, projectId }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to start scan");
      }

      const { scanId: id } = await response.json();
      setScanId(id);
      setView("scanning");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to start scan");
    }
  }, []);

  const fetchScanData = useCallback(async (id: string) => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session && ACCOUNTS_ENABLED) return;
      const response = await fetch(`${API_URL}/${id}`, {
        headers: {
          "Content-Type": "application/json",
          "apikey": ANON_KEY,
          "Authorization": `Bearer ${sessionData.session?.access_token ?? ANON_KEY}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch scan data");

      const data: ScanData = await response.json();
      setScanData(data);

      if (data.scan.status === "completed" || data.scan.status === "failed") {
        setView("results");
        setIsRescanning(false);
      }
    } catch {
      // Silently retry on next poll
    }
  }, []);

  // Poll for scan updates
  useEffect(() => {
    if (!scanId || view !== "scanning") return;

    fetchScanData(scanId);
    const interval = setInterval(() => {
      fetchScanData(scanId);
    }, 2000);

    return () => clearInterval(interval);
  }, [scanId, view, fetchScanData]);

  // Run a re-scan using the previous scan's URL and depth, preserving the
  // current report for comparison/history while the new scan runs.
  const rescan = useCallback(async () => {
    const params = lastScanParams.current;
    if (!params || isRescanning) return;
    const scan = scanData?.scan;
    const options: ScanOptions = scan?.scan_mode === "regional" && scan.region
      ? { mode: "regional", region: scan.region }
      : scan ? STANDARD : params.options;
    setPreviousScanData(scanData);
    setIsRescanning(true);
    await startScan(params.url, params.maxDepth, params.projectId, options);
  }, [startScan, scanData, isRescanning]);

  const goToResults = useCallback((id: string) => {
    setScanId(id);
    fetchScanData(id);
  }, [fetchScanData]);

  const resetScan = useCallback(() => {
    setView("landing");
    setScanData(null);
    setScanId(null);
    setError(null);
    setIsRescanning(false);
    setPreviousScanData(null);
  }, []);

  return {
    view,
    scanData,
    scanId,
    error,
    isRescanning,
    previousScanData,
    startScan,
    rescan,
    goToResults,
    resetScan,
    setView,
  };
}
