import axios from "axios";
import * as tus from "tus-js-client";
import { createUploadUrl, refreshUploadUrl } from "@/api/recordedClasses";

// Above this size a dropped connection would cost too much, so the upload can be resumed.
const RESUMABLE_FROM_BYTES = 20 * 1024 * 1024;
// The storage accepts resumable parts of exactly this size.
const CHUNK_BYTES = 6 * 1024 * 1024;
const MAX_TOKEN_REFRESHES = 20;

/** The signed address ends in /upload/sign/<bucket>/<object path>?token=... */
export function parseStorageTarget(uploadUrl) {
  try {
    const [, rest] = new URL(uploadUrl).pathname.split("/upload/sign/");
    const [bucketName, ...parts] = decodeURIComponent(rest || "").split("/");
    const objectName = parts.join("/");
    return bucketName && objectName ? { bucketName, objectName } : null;
  } catch {
    return null;
  }
}

const isExpired = error => [400, 401, 403].includes(error?.originalResponse?.getStatus?.());

function uploadInParts({ file, kind, target, storage, onProgress, signal }) {
  return new Promise((resolve, reject) => {
    let refreshes = 0;
    let bytesAtRefresh = -1;
    let bytesDone = 0;
    const upload = new tus.Upload(file, {
      endpoint: target.resumable_upload_url,
      headers: { "x-signature": target.token },
      metadata: { ...storage, contentType: target.content_type, cacheControl: "3600" },
      chunkSize: CHUNK_BYTES,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      storeFingerprintForResuming: false,
      onProgress: (sent, total) => onProgress?.(sent / total),
      onChunkComplete: (_, accepted) => {
        bytesDone = accepted;
      },
      onSuccess: () => resolve(),
      onError: async error => {
        // A new token only helps if the last one moved the upload forward.
        if (signal?.aborted || !isExpired(error) || refreshes >= MAX_TOKEN_REFRESHES || bytesDone === bytesAtRefresh) {
          reject(new Error("The upload stopped. Please try again."));
          return;
        }
        refreshes += 1;
        bytesAtRefresh = bytesDone;
        try {
          const { token } = await refreshUploadUrl({ kind, path: target.path });
          upload.options.headers = { "x-signature": token };
          if (!signal?.aborted) upload.start();
        } catch (refreshError) {
          reject(refreshError);
        }
      }
    });
    signal?.addEventListener("abort", () => {
      upload.abort();
      reject(new DOMException("Upload cancelled", "AbortError"));
    }, { once: true });
    upload.start();
  });
}

/** Sends a file to storage and returns the path to save in the class or lesson. */
export async function uploadClassFile({ kind, file, onProgress, signal }) {
  const target = await createUploadUrl({ kind, file_name: file.name, file_size_bytes: file.size });
  signal?.throwIfAborted();
  const storage = parseStorageTarget(target.upload_url);

  if (file.size > RESUMABLE_FROM_BYTES && target.resumable_upload_url && target.token && storage) {
    await uploadInParts({ file, kind, target, storage, onProgress, signal });
    return target.path;
  }

  try {
    // Plain axios: our login token must not be sent to the storage server.
    await axios.put(target.upload_url, file, {
      headers: { "Content-Type": target.content_type },
      signal,
      onUploadProgress: ({ loaded, total }) => onProgress?.(total ? loaded / total : 0)
    });
  } catch (error) {
    if (signal?.aborted) throw new DOMException("Upload cancelled", "AbortError");
    throw new Error("The upload failed. Please try again.");
  }
  return target.path;
}

/** Length of a video file in seconds, or null when the browser cannot read it. */
export function readVideoDuration(file) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = seconds => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(seconds) && seconds > 0 ? Math.max(1, Math.round(seconds)) : null);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => finish(video.duration);
    video.onerror = () => finish(null);
    video.src = url;
  });
}
