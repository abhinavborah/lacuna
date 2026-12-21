"use client";

const KEY = "noletter-access-code";

/** `data` is the JSON body of the failed answer, or null. */
export class ApiError extends Error {
  constructor(message: string, readonly data: unknown) {
    super(message);
  }
}

/** fetch for this app's own routes. Adds the access code and asks for it once when the server wants it. */
export async function api(path: string, body?: unknown): Promise<Response> {
  const send = () =>
    fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-access-code": sessionStorage.getItem(KEY) ?? "" },
      body: JSON.stringify(body ?? {}),
    });
  let res = await send();
  if (res.status === 401) {
    const code = await askForCode();
    if (code) {
      sessionStorage.setItem(KEY, code);
      res = await send();
      if (res.status === 401) sessionStorage.removeItem(KEY);
    }
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(data?.error ?? `The request failed (${res.status})`, data);
  }
  return res;
}

export const ACCESS_EVENT = "noletter:access";
/** The dialog in the app shell listens for this event and answers with the code, or null. */
const askForCode = () =>
  new Promise<string | null>((resolve) => window.dispatchEvent(new CustomEvent(ACCESS_EVENT, { detail: resolve })));
