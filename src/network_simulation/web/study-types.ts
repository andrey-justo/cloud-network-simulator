export interface ScheduledTrial {
  scenario_id: string;
  model: string;
  repetition: number;
  target?: string;
  variant_id?: string;
}

export interface Usage {
  input_tokens: number;
  output_tokens: number;
}

export interface ConditionResult {
  accepted: boolean | null;
  requirement_assessment: { status: string };
  visible_checks_passed: boolean;
  generation_failed: boolean;
  operational_error: boolean;
  attempts: number;
  elapsed_seconds: number;
  cost_usd: number | null;
  candidates: string[];
  usage?: Usage | null;
  usage_accounting?: {
    known_requests: number;
    unknown_requests: number;
    input_tokens: number | null;
    output_tokens: number | null;
  };
}

export interface CompletedTrial extends ScheduledTrial {
  conditions: Record<"one_shot" | "tool_feedback", ConditionResult>;
}

export interface StudyManifest {
  schema_version: number;
  mode: string;
  workflow_protocol: string;
  conditions: string[];
  status: string;
  output_directory: string;
  created_at_utc: string;
  completed_at_utc?: string;
  provider: string;
  runner_pid?: number;
  models: string[];
  schedule: ScheduledTrial[];
  trials: CompletedTrial[];
  cloud: { enabled: boolean };
  study: { assessment_mode: string; max_iterations: number };
  operational_retries?: { trial_index: number; status: string }[];
  resume_history?: unknown[];
  unknown_interrupted_requests?: number;
  target_security_checks?: Record<string, string[]>;
  validation?: { run_checkov?: boolean };
  maximum_generation_requests?: number;
  maximum_physical_model_calls?: number;
  summary?: Record<string, unknown>;
  scenarios?: Record<string, unknown>;
  scenario_layout?: string;
}

export interface ModelCall {
  model: string;
  status: string;
  usage: Usage | null;
  generation_seconds?: number;
  cost_usd?: number | null;
}

export interface CompilationResult {
  status: string;
  stderr?: string;
  error?: string;
  diagnostics?: unknown[];
}

export interface ValidationReport {
  bicep?: CompilationResult;
  terraform?: CompilationResult;
}
