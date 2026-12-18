export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Must exceed the server's worst case: two sequential 60s provider attempts
// plus overhead, so the server can finish (and store) the turn before we abort.
const REQUEST_TIMEOUT_MS = 130_000;

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const callerSignal = init?.signal;
  let timedOut = false;

  const handleCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener("abort", handleCallerAbort, { once: true });
  }
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch {
    if (callerSignal?.aborted) {
      throw new ApiError("The request was cancelled.", 499);
    }
    if (timedOut) {
      throw new ApiError("The request took too long. Please try again.", 504);
    }
    throw new ApiError(
      "Could not reach the local server. Make sure the app is still running.",
      502
    );
  } finally {
    clearTimeout(timeoutId);
    callerSignal?.removeEventListener("abort", handleCallerAbort);
  }

  const data = (await response.json().catch(() => null)) as { error?: string } | T | null;
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "Something went wrong. Please try again.";
    throw new ApiError(message, response.status);
  }
  return data as T;
}
