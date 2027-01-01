// One call to /api/admin: GET without a body, POST with one. A refusal throws AdminError with the Worker's words.

export class AdminError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function adminCall<T>(action: string, body?: object): Promise<T> {
  const res = await fetch(`/api/admin/${action}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AdminError((data as { error?: string }).error ?? `Error ${res.status}`, res.status);
  return data as T;
}
