export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function api<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(endpoint, { cache: "no-store", ...options });
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(typeof data === "object" && data !== null && "message" in data
      && typeof data.message === "string" ? data.message : `Request failed (${response.status}).`);
  }
  // The local server validates the saved evidence and owns these response schemas.
  return data as T;
}

export function post<T>(endpoint: string, input: unknown, signal?: AbortSignal): Promise<T> {
  return api<T>(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
}
