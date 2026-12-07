export const ARMS = ["one_shot", "tool_feedback"] as const;
export type Arm = typeof ARMS[number];
export type Conditions = Record<Arm, ConditionStats>;
export interface ConditionStats {
  evaluated: number;
  accepted: number;
  acceptanceUnknown: number;
  compilationPassed: number;
  compilationUnknown: number;
  visiblePassed: number;
  generationFailures: number;
  operationalErrors: number;
  meanAttempts: number | null;
  meanElapsedSeconds: number | null;
}
export interface ConditionGroup {
  completed: number;
  total: number;
  conditions: Conditions;
}
export interface ModelGroup extends ConditionGroup { model: string }
export interface ScenarioGroup {
  scenario: string;
  completed: number;
  total: number;
  feedback: ConditionStats;
  models: ModelGroup[];
}
export interface Workflow {
  trialIndex: number;
  scenario: string;
  model: string;
  repetition: number;
  variant?: string;
  arm: Arm;
  accepted: boolean | null;
  explanation: string;
  operationalError: boolean;
  generationFailed: boolean;
  compilation: string;
}
export interface TokenUsage {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  knownRequests: number | null;
  unknownRequests: number | null;
}
export interface Snapshot {
  run: string;
  target: string;
  targets: string[];
  variant?: string;
  variants?: string[];
  status: string;
  assessmentMode: string;
  securityCheckIds: string[];
  checkovEnabled: boolean | null;
  cloudEnabled: boolean;
  completed: number;
  total: number;
  executionCompleted: number;
  executionTotal: number;
  createdAt: string;
  completedAt: string | null;
  observedAt: string;
  updatedAt: string;
  generationRequests: number | null;
  maximumGenerationRequests: number | null;
  activeJob: { scenario: string; model: string; repetition: number; variant?: string; retryTrialIndex: number | null } | null;
  conditions: Conditions;
  models: ModelGroup[];
  scenarios: ScenarioGroup[];
  trials: Workflow[];
  warnings: string[];
  summaryAvailable: boolean;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    knownRequests: number;
    unknownRequests: number | null;
    costUsd: number | null;
    byModel: (TokenUsage & { model: string; requests: number | null; generationSeconds: number | null })[];
    byModelCondition: (TokenUsage & { model: string; arm: Arm; workflows: number; meanElapsedSeconds: number | null })[];
  };
}
export type SnapshotResponse = Snapshot | { run: null; status: "empty"; message: string };
export interface SavedRun {
  run: string;
  status: string;
  completed?: number;
  total?: number;
  error?: string;
}
export interface Settings {
  models: string[];
  targets: string[];
  scenarios: string[];
  repetitions: number;
  max_iterations: number;
  random_seed: number;
  robustness_variants?: number;
  max_tokens: number;
}
export type Operation = "new" | "resume" | "full-rerun";
export interface RunParameters extends Partial<Settings> {
  operation: Operation;
  config?: string;
  source_run?: string;
  login: boolean;
}
export interface EnabledControl {
  enabled: true;
  configs: (Settings & { config: string })[];
  defaultConfig?: string;
  parameters?: Partial<RunParameters>;
  warnings?: string[];
  job: { id: string; status: string; run: string | null; message: string | null } | null;
}
export type Control = EnabledControl | { enabled: false };
export interface ModelOptions {
  models: string[];
  provider: "copilot";
  generation_requests: 0;
}
export interface Preview {
  plan_id: string;
  completed: number;
  total: number;
  maximum_new_generation_requests: number;
  workflows: number;
  targets: string[];
  note: string;
  execution_blockers: string[];
  skipped_variants: { intent: string; target: string; reason: string }[];
  scenario_count?: number;
  implementation_count?: number;
  scenario_target_matrix?: { scenario_id: string; target: string; cloud: string; method: string }[];
}
export interface DetailSelection { run: string; trial: string; arm: Arm }
export interface WorkflowDetail {
  scenario: string;
  model: string;
  repetition: number;
  variant?: string;
  arm: Arm;
  accepted: boolean | null;
  summary: string;
  attempts: number;
  attemptLimit: number | null;
  gates: { name: string; status: string; description: string }[];
  checks: { id: string; title: string; status: string; explanation: string; evidence: string[] }[];
  stopping: string;
  sharedInitial: string;
  policyFailures: string[];
  warnings: string[];
  artifacts: [string, string][];
}
