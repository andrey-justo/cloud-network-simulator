type CanvasDefinition = Parameters<typeof import("@github/copilot-sdk/extension").createCanvas>[0];
type Canvas = ReturnType<typeof import("@github/copilot-sdk/extension").createCanvas>;

export const registeredCanvases: CanvasDefinition[] = [];
export const errors: string[] = [];
const definitions = new Map<Canvas, CanvasDefinition>();

export class CanvasError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function createCanvas(definition: CanvasDefinition): Canvas {
  const { open, onClose, actions, ...declaration } = definition;
  const canvas = {
    declaration: { ...declaration, actions: actions?.map(({ handler, ...action }) => action) },
    open,
    onClose,
  };
  definitions.set(canvas, definition);
  return canvas;
}

export async function joinSession({ canvases }: { canvases: Canvas[] }) {
  for (const canvas of canvases) {
    const definition = definitions.get(canvas);
    if (!definition) throw new Error("Canvas was not registered with createCanvas.");
    registeredCanvases.push(definition);
  }
  return { log: async (message: string) => { errors.push(message); } };
}
