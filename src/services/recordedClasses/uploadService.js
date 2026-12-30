/**
 * Browser → Supabase Storage uploads for Recorded Classes.
 * Small files use one PUT. Videos over 50 MB use a resumable (TUS) upload.
 */
import { RESUMABLE_FROM_BYTES, TUS_CHUNK_BYTES, UPLOAD_KINDS } from "./uploadRules";
import { adminClassesApi } from "./adminApi";
import { RecordedClassError } from "./client";

const UPLOAD_FAILED_MESSAGE = "The upload did not finish. Check your connection and retry.";

const uploadError = (code = "UPLOAD_FAILED", { message, status } = {}) =>
  new RecordedClassError(message || UPLOAD_FAILED_MESSAGE, { code, status });

/** Storage answers with plain text (resumable) or JSON (single PUT). Returns '' when there is no readable reason. */
function readStorageMessage(body) {
  const text = String(body || "").trim();
  try {
    const parsed = JSON.parse(text);
    const message = parsed?.message || parsed?.error;
    return typeof message === "string" ? message : "";
  } catch {
    // A proxy error page is not a message for the user.
    return text.startsWith("<") ? "" : text.slice(0, 300);
  }
}

const storageError = (status, body) =>
  uploadError("UPLOAD_FAILED", { status, message: readStorageMessage(body) });

/** @returns {string} An error message, or '' when the file is allowed. */
export function checkFile(kind, file) {
  const rule = UPLOAD_KINDS[kind];
  const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  if (!rule.extensions.includes(extension)) {
    return `This file type is not allowed. Use ${rule.extensions.join(", ")}.`;
  }
  if (file.size === 0) return "This file is empty.";
  if (file.size > rule.maxBytes) {
    return `This file is too big. The limit is ${rule.maxLabel}.`;
  }
  if (file.name.length > 255) return "The file name is too long (255 characters at most).";
  return "";
}

/** Read a video's length in whole seconds, or null when the browser cannot tell. */
export function readVideoDuration(source) {
  return new Promise((resolve) => {
    const isFile = typeof source !== "string";
    const url = isFile ? URL.createObjectURL(source) : source;
    const video = document.createElement("video");
    const finish = (value) => {
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
      if (isFile) URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 20000);
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () =>
      finish(
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.max(1, Math.round(video.duration))
          : null,
      );
    video.onerror = () => finish(null);
    video.src = url;
  });
}

/**
 * Create an upload that can be started, cancelled and retried.
 * A retried resumable upload continues from the last stored chunk.
 */
export function createUpload({ kind, file, onProgress }) {
  let link = null;
  let tusUpload = null;
  let xhr = null;
  let cancelled = false;
  let rejectCurrent = null;

  const report = (sent, total) => onProgress?.(total ? Math.min(100, Math.floor((sent / total) * 100)) : 0);

  const runPut = () =>
    new Promise((resolve, reject) => {
      rejectCurrent = reject;
      xhr = new XMLHttpRequest();
      xhr.open("PUT", link.upload_url);
      xhr.setRequestHeader("Content-Type", link.content_type);
      xhr.upload.onprogress = (event) => event.lengthComputable && report(event.loaded, event.total);
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(storageError(xhr.status, xhr.responseText));
      xhr.onerror = () => reject(uploadError());
      xhr.send(file);
    });

  const runResumable = async () => {
    const { Upload } = await import("tus-js-client");
    if (cancelled) return undefined;

    return new Promise((resolve, reject) => {
      rejectCurrent = reject;
      let sentBytes = 0;
      let sentAtLastRefresh = -1;

      const handleError = async (error) => {
        if (cancelled) return;
        const status = error?.originalResponse?.getStatus?.();
        // The one-time token expires on very long uploads: renew it and carry on.
        if ((status === 401 || status === 403) && sentBytes !== sentAtLastRefresh) {
          sentAtLastRefresh = sentBytes;
          try {
            const { data } = await adminClassesApi.refreshUploadUrl(kind, link.path);
            if (cancelled) return;
            link = { ...link, token: data.token, upload_url: data.upload_url };
            tusUpload.options.headers = { ...tusUpload.options.headers, "x-signature": data.token };
            tusUpload.start();
            return;
          } catch (refreshError) {
            reject(refreshError);
            return;
          }
        }
        reject(storageError(status, error?.originalResponse?.getBody?.()));
      };

      const callbacks = {
        onProgress: (sent, total) => {
          sentBytes = sent;
          report(sent, total);
        },
        onSuccess: () => resolve(),
        onError: handleError,
      };

      if (tusUpload) {
        Object.assign(tusUpload.options, callbacks);
      } else {
        tusUpload = new Upload(file, {
          endpoint: link.resumable_upload_url,
          headers: { "x-signature": link.token, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "" },
          metadata: { bucketName: link.bucket, objectName: link.path, contentType: link.content_type },
          chunkSize: TUS_CHUNK_BYTES,
          uploadDataDuringCreation: true,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          // Every upload gets a new one-time path, so old fingerprints are never reusable.
          storeFingerprintForResuming: false,
          ...callbacks,
        });
      }
      tusUpload.start();
    });
  };

  const run = async () => {
    cancelled = false;
    const isResumable = UPLOAD_KINDS[kind].isVideo && file.size > RESUMABLE_FROM_BYTES;

    // A PUT link works once, so a retry needs a new one. A resumable upload keeps its own.
    if (!link || !isResumable) {
      const { data } = await adminClassesApi.createUploadUrl({
        kind,
        file_name: file.name,
        file_size_bytes: file.size,
      });
      link = data;
    }
    if (cancelled) throw uploadError("CANCELLED");

    await (isResumable ? runResumable() : runPut());
    if (cancelled) throw uploadError("CANCELLED");
    report(1, 1);
    return { path: link.path };
  };

  return {
    start: run,
    retry: run,
    cancel: () => {
      cancelled = true;
      xhr?.abort();
      tusUpload?.abort().catch(() => {});
      rejectCurrent?.(uploadError("CANCELLED"));
    },
  };
}
