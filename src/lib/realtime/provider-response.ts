/**
 * Checks for realtime provider REST responses.
 *
 * Soketi 1.6.1 writes its CORS headers before it checks the request
 * signature, so a rejected request still arrives as HTTP 200, with
 * `{ error, code: 401 }` in the body. These helpers treat such a body as the
 * error it reports. They never include the body in an error, because it can
 * echo request data.
 */

/** An error the provider reported in a response body sent with HTTP 200. */
export class ProviderBodyError extends Error {
  constructor(readonly status: number) {
    super(`Realtime provider answered with error code ${status}`);
    this.name = "ProviderBodyError";
  }
}

/** The numeric `code` of 400 or more in a JSON body, else null. */
export function errorCodeFromBody(text: string): number | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }

  const code =
    typeof body === "object" && body !== null && "code" in body
      ? body.code
      : undefined;
  return typeof code === "number" && code >= 400 ? code : null;
}

/**
 * Throw a ProviderBodyError when a response's JSON body reports an error
 * code. Anything without a readable text body passes.
 */
export async function assertNoErrorBody(response: unknown): Promise<void> {
  if (
    typeof response !== "object" ||
    response === null ||
    !("text" in response) ||
    typeof response.text !== "function"
  ) {
    return;
  }

  let text: unknown;
  try {
    text = await response.text();
  } catch {
    return;
  }

  const code = typeof text === "string" ? errorCodeFromBody(text) : null;
  if (code !== null) throw new ProviderBodyError(code);
}
