import { useCallback, useState } from "react";
import { Dashboard, MONITOR_FOLDS } from "./Dashboard";
import { Runner } from "./Runner";
import { Fold } from "./ui";
import { useStudy } from "./use-study";

export function App() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [tab, setTab] = useState<"monitor" | "runner">("monitor");
  const [foldStates, setFoldStates] = useState<Record<string, boolean>>({});
  const setOpen = useCallback((id: string, open: boolean) => setFoldStates(current => current[id] === open ? current : { ...current, [id]: open }), []);
  const folds = { states: foldStates, setOpen };
  const study = useStudy(autoRefresh);
  const snapshot = study.snapshot?.run ? study.snapshot : null;
  const active = snapshot?.status === "started";
  const status = study.error ? "Disconnected / status unknown" : !study.snapshot ? "Connecting" : !snapshot
    ? "No runs" : active ? "Recorded as running" : snapshot.status.replaceAll("_", " ");
  function setAll(open: boolean) {
    setFoldStates(Object.fromEntries(MONITOR_FOLDS.map(id => [id, open])));
  }
  return <>
    <header className="topbar"><div className="brand"><span className="brand-mark" aria-hidden="true">N</span>
      <span>NETWORK LAB <span className="muted">/ STUDIES</span></span></div>
      <span id="mode-label" className="readonly">{study.control?.enabled ? "STATIC STUDY WORKSPACE" : "READ-ONLY OBSERVATORY"}</span></header>
    <main>
      <section className="heading"><div><p className="eyebrow">CLOUD NETWORK SIMULATOR</p><h1>Execution monitor</h1>
        <p className="intro">From generated infrastructure to measurable outcomes.</p></div>
        <div className="refresh-controls"><label className="toggle"><input id="auto-refresh" type="checkbox" checked={autoRefresh}
          onChange={event => setAutoRefresh(event.target.checked)} /> Auto-refresh / 5s</label>
          <button id="refresh" type="button" disabled={study.busy} onClick={() => void study.refresh()}>Refresh now</button></div></section>
      <nav className="tabs" aria-label="Study workspace">
        <button id="monitor-tab" type="button" aria-pressed={tab === "monitor"} onClick={() => setTab("monitor")}>Monitor</button>
        <button id="run-tab" type="button" aria-pressed={tab === "runner"} onClick={() => setTab("runner")}>Run / rerun</button>
      </nav>
      {study.controlError && <div className="notice error" role="alert">Execution controls could not be refreshed: {study.controlError}</div>}
      <div hidden={tab !== "runner"}><Runner control={study.control} selectedRun={snapshot?.run ?? null} refresh={study.refresh} /></div>
      <div id="monitor-view" hidden={tab !== "monitor"}>
        <div className="collapse-controls"><button id="expand-monitor" type="button" onClick={() => setAll(true)}>Expand all sections</button>
          <button id="collapse-monitor" type="button" onClick={() => setAll(false)}>Collapse all sections</button></div>
        <Fold id="execution-selection" title="Execution selection" className="run-controls panel" folds={folds}>
          <label className="run-picker" htmlFor="run-select">Execution<select id="run-select" value={snapshot?.run ?? ""} disabled={study.busy}
            onChange={event => void study.selectRun(event.target.value)}>
            {!study.runs.length && <option value="">{study.snapshot ? "No executions" : "Loading executions..."}</option>}
            {study.runs.map(run => <option key={run.run} value={run.run}>{run.run} / {run.error ? `unreadable: ${run.error}` : `${run.completed}/${run.total} ${run.status}`}</option>)}</select></label>
          <label htmlFor="target-filter">Cloud / IaC target<select id="target-filter" value={snapshot?.target ?? ""} disabled={study.busy || !snapshot}
            onChange={event => void study.selectTarget(event.target.value)}>
            {snapshot?.targets.map(target => <option key={target}>{target}</option>)}</select></label>
          {!!snapshot?.variants && snapshot.variants.length > 1 && <label htmlFor="variant-filter">Prompt variant<select id="variant-filter"
            value={snapshot.variant ?? "original"} disabled={study.busy} onChange={event => void study.selectVariant(event.target.value)}>
            {snapshot.variants.map(variant => <option key={variant}>{variant}</option>)}</select></label>}
          <div><span id="run-status" className={`badge ${study.error ? "bad" : active ? "running" : snapshot?.status === "completed" ? "good" : "neutral"}`}>{status}</span>
            <p id="updated" className="micro" role="status" aria-live="polite">{snapshot
              ? `Artifact updated ${new Date(snapshot.updatedAt).toLocaleTimeString()}; refreshed ${new Date(snapshot.observedAt).toLocaleTimeString()}`
              : "Reading saved artifacts..."}</p></div>
        </Fold>
        {study.error && <div id="error" className="notice error" role="alert">{study.error}</div>}
        {study.snapshot?.run === null && <div id="empty" className="notice">No executions found. Run a controlled study to see its saved progress here.</div>}
        {snapshot && <Dashboard key={snapshot.run} snapshot={snapshot} folds={folds} />}
      </div>
    </main>
  </>;
}
