import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage, post } from "./api";
import type { Control, SavedRun, SnapshotResponse } from "./types";

export function useStudy(autoRefresh: boolean) {
  const [snapshot, setSnapshot] = useState<SnapshotResponse | null>(null);
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [control, setControl] = useState<Control | null>(null);
  const [error, setError] = useState("");
  const [controlError, setControlError] = useState("");
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const busyRef = useRef(false);
  const target = useRef("");
  const variant = useRef("");
  const failures = useRef(0);
  const followedJob = useRef<string | null>(null);
  const currentRequest = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (busyRef.current || !mounted.current) return;
    busyRef.current = true;
    setBusy(true);
    const request = new AbortController();
    currentRequest.current = request;
    try {
      const stateUrl = () => {
        const query = new URLSearchParams();
        if (target.current) query.set("target", target.current);
        if (variant.current) query.set("variant", variant.current);
        return `/api/state${query.size ? `?${query}` : ""}`;
      };
      const [nextRuns, firstSnapshot, nextControl] = await Promise.all([
        api<SavedRun[]>("/api/runs", { signal: request.signal }),
        api<SnapshotResponse>(stateUrl(), { signal: request.signal }),
        api<Control>("/api/control", { signal: request.signal }).then(value => {
          if (!request.signal.aborted) { setControl(value); setControlError(""); }
          return value;
        }, failure => {
          if (!request.signal.aborted) setControlError(errorMessage(failure));
          return null;
        }),
      ]);
      if (request.signal.aborted) return;
      let nextSnapshot = firstSnapshot;
      const job = nextControl?.enabled ? nextControl.job : null;
      if (job?.run && followedJob.current !== job.id) {
        await post("/api/select", { run: job.run }, request.signal);
        target.current = "";
        variant.current = "";
        nextSnapshot = await api<SnapshotResponse>("/api/state", { signal: request.signal });
        followedJob.current = job.id;
      }
      if (request.signal.aborted) return;
      setRuns(nextRuns);
      setSnapshot(nextSnapshot);
      target.current = nextSnapshot.run === null ? "" : nextSnapshot.target;
      variant.current = nextSnapshot.run === null ? "" : nextSnapshot.variant ?? "original";
      setError("");
      failures.current = 0;
    } catch (failure) {
      if (!request.signal.aborted) {
        failures.current++;
        setError(`${errorMessage(failure)} Previous snapshot retained if available; it may be stale. Retry ${failures.current}; automatic refresh will try again.`);
      }
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => { mounted.current = false; currentRequest.current?.abort(); };
  }, [refresh]);
  useEffect(() => {
    const interval = setInterval(() => { if (autoRefresh) void refresh(); }, 5000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", onVisible); };
  }, [autoRefresh, refresh]);
  async function selectRun(run: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await post("/api/select", { run });
      target.current = "";
      variant.current = "";
    } catch (failure) {
      setError(errorMessage(failure));
      return;
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
    await refresh();
  }
  async function selectTarget(value: string) {
    if (busyRef.current) return;
    target.current = value;
    await refresh();
  }
  async function selectVariant(value: string) {
    if (busyRef.current) return;
    variant.current = value;
    await refresh();
  }
  return { snapshot, runs, control, error, controlError, busy, refresh, selectRun, selectTarget, selectVariant };
}
