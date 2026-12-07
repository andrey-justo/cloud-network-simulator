import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "./api";
import { CONDITION_LABELS as labels } from "./comparison";
import type { DetailSelection, WorkflowDetail as Detail } from "./types";
import { Badge } from "./ui";

export function WorkflowDetail({ selection, onClose }: { selection: DetailSelection; onClose: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const element = useRef<HTMLDivElement>(null);
  const { run, trial, arm } = selection;
  useEffect(() => {
    const request = new AbortController();
    setDetail(null);
    setError("");
    element.current?.scrollIntoView?.({ block: "start" });
    api<Detail>(`/api/detail?${new URLSearchParams({ run, trial, arm })}`, { signal: request.signal })
      .then(value => { if (!request.signal.aborted) setDetail(value); },
        failure => { if (!request.signal.aborted) setError(errorMessage(failure)); });
    return () => request.abort();
  }, [run, trial, arm]);
  return <div ref={element}>
    <div className="section-heading"><p className="eyebrow">RECORDED OUTCOME EXPLANATION</p><button id="close-detail" onClick={onClose}>Close details</button></div>
    <h3 id="detail-title">{detail ? `${detail.scenario} / ${detail.model} / repetition ${detail.repetition} / ${detail.variant ?? "original"} / ${labels[detail.arm]}` : "Loading recorded workflow evidence"}</h3>
    <p id="detail-summary" className="notice" role="status" aria-live="polite">{error ? `Outcome details could not be loaded: ${error}` : detail
      ? `${detail.accepted === null ? "Unassessed" : detail.accepted ? "Accepted" : "Not accepted"}: ${detail.summary}`
      : "Reading saved results. No model calls or evaluation changes."}</p>
    {detail && <>
      <p className="micro">{detail.attempts} generation attempt(s); condition budget {detail.attemptLimit ?? "unknown"}. This explanation interprets saved evidence; it does not rescore the experiment.</p>
      <h3>Separate acceptance gates</h3><div id="detail-gates">{detail.gates.map(gate => <div key={gate.name} className="gate-line">
        <strong>{gate.name}</strong><Badge status={gate.status} /><p className="micro">{gate.description}</p></div>)}</div>
      <h3>Why generation or refinement stopped</h3><p>{detail.stopping}</p><p className="micro">{detail.sharedInitial}</p>
      {!!detail.policyFailures.length && <div id="detail-policies"><h3>Compiler/provider diagnostics</h3>
        {detail.policyFailures.map((failure, index) => <pre key={index} className="validator-diagnostic">{failure}</pre>)}</div>}
      {!!detail.warnings.length && <div id="detail-warnings" className="notice">{detail.warnings.map(message => <p key={message}>{message}</p>)}</div>}
      <nav id="detail-artifacts" aria-label="Download workflow evidence">{detail.artifacts.map(([file, label]) =>
        <a key={file} href={`/api/detail/artifact?${new URLSearchParams({ run, trial, arm, file })}`} download>{label}</a>)}</nav>
    </>}
  </div>;
}
