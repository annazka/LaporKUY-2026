export class AnalysisRequestError extends Error {
  constructor(message, code = "REQUEST_FAILED", retryAfter = 0) {
    super(message);
    this.code = code;
    this.retryAfter = retryAfter;
  }
}
export function validatePhoto(file) {
  if (!file || !file.size)
    return "Choose a nonempty JPG, PNG, or WebP image.";
  if (file.size > 4194304)
    return "Photos must be 4 MB or smaller. Choose a smaller image.";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Unsupported image format. Use JPG, PNG, or WebP.";
  return null;
}
export async function photoFingerprint(file) {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return (
    file.type +
    ":" +
    Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("")
  );
}
/**
 * @param {File} file
 * @param {{signal?:AbortSignal,onPhase?:(phase:'uploading'|'analyzing')=>void,createRequest?:()=>XMLHttpRequest}} options
 */
export function sendPhotoForAnalysis(file, options = {}) {
  const {
    signal,
    onPhase = () => {},
    createRequest = () => new XMLHttpRequest(),
  } = options;
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Cancelled", "AbortError"));
      return;
    }
    const request = createRequest();
    let settled = false;
    const cleanup = () => signal?.removeEventListener("abort", abort);
    const fail = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const abort = () => request.abort();
    request.open("POST", "/api/analyze");
    request.timeout = 60000;
    signal?.addEventListener("abort", abort, { once: true });
    request.upload.onload = () => {
      if (!settled && !signal?.aborted && request.readyState !== 4)
        onPhase("analyzing");
    };
    request.onerror = () =>
      fail(
        new AnalysisRequestError(
          "The analysis connection dropped. Your photo is still available. Check your connection and try again.",
          "CONNECTION_ERROR",
        ),
      );
    request.ontimeout = () =>
      fail(
        new AnalysisRequestError(
          "Analysis timed out. Your photo is still available. Please try again.",
          "TIMEOUT",
        ),
      );
    request.onabort = () => fail(new DOMException("Cancelled", "AbortError"));
    request.onload = () => {
      let data;
      try {
        data = JSON.parse(request.responseText);
      } catch {
        fail(
          new AnalysisRequestError(
            request.status === 413
              ? "Photos must be 4 MB or smaller. Choose a smaller image."
              : "The analysis service returned an incomplete response. Please try again.",
            "INVALID_RESPONSE",
          ),
        );
        return;
      }
      if (request.status < 200 || request.status >= 300) {
        const retryAfter = Number(
          data.retryAfter || request.getResponseHeader("Retry-After") || 0,
        );
        fail(
          new AnalysisRequestError(
            typeof data.error === "string"
              ? data.error
              : "The analysis failed. Your photo is still available. Please try again.",
            data.code || "REQUEST_FAILED",
            Number.isFinite(retryAfter)
              ? Math.min(3600, Math.max(0, retryAfter))
              : 0,
          ),
        );
        return;
      }
      if (
        typeof data.relevant !== "boolean" ||
        ![
          "category",
          "severity",
          "priority",
          "summary",
          "reason",
          "model",
        ].every((name) => typeof data[name] === "string" && data[name].trim())
      ) {
        fail(
          new AnalysisRequestError(
            "The analysis was incomplete. Your photo is still available. Please try again.",
            "INVALID_RESULT",
          ),
        );
        return;
      }
      if (settled) return;
      settled = true;
      cleanup();
      resolve(data);
    };
    onPhase("uploading");
    const form = new FormData();
    form.set("file", file);
    request.send(form);
  });
}
