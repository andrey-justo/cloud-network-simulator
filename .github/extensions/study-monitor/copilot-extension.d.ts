// Minimal authoring surface used here; the Copilot host supplies the SDK at runtime.
declare module "@github/copilot-sdk/extension" {
  interface CanvasContext {
    instanceId: string;
    input?: unknown;
  }
  interface Canvas {
    readonly declaration: Omit<CanvasDefinition, "open" | "onClose" | "actions"> & {
      actions?: Omit<NonNullable<CanvasDefinition["actions"]>[number], "handler">[];
    };
    readonly open: CanvasDefinition["open"];
    readonly onClose?: CanvasDefinition["onClose"];
  }
  interface CanvasDefinition {
    id: string;
    displayName: string;
    description: string;
    inputSchema?: Record<string, unknown>;
    actions?: {
      name: string;
      description?: string;
      inputSchema?: Record<string, unknown>;
      handler: (context: CanvasContext) => unknown | Promise<unknown>;
    }[];
    open: (context: CanvasContext) => Promise<{ url: string; title?: string; status?: string }>;
    onClose?: (context: CanvasContext) => void | Promise<void>;
  }
  export class CanvasError extends Error {
    constructor(code: string, message: string);
  }
  export function createCanvas(definition: CanvasDefinition): Canvas;
  export function joinSession(options: { canvases: Canvas[] }): Promise<{
    log(message: string, options: { level: "error" }): Promise<void>;
  }>;
}
