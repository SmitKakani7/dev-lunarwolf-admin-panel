/** Upload limits set by the backend. */
const MB = 1024 * 1024;

export const UPLOAD_KINDS = {
  thumbnail: {
    extensions: ["jpg", "jpeg", "png", "webp"],
    maxBytes: 5 * MB,
    maxLabel: "5 MB",
    isVideo: false,
  },
  "preview-video": {
    extensions: ["mp4", "webm", "mov"],
    maxBytes: 200 * MB,
    maxLabel: "200 MB",
    isVideo: true,
  },
  "lesson-video": {
    extensions: ["mp4", "webm", "mov"],
    maxBytes: 2048 * MB,
    maxLabel: "2 GB",
    isVideo: true,
  },
  resource: {
    extensions: ["pdf", "zip", "png", "xlsx"],
    maxBytes: 50 * MB,
    maxLabel: "50 MB",
    isVideo: false,
  },
};
export const RESUMABLE_FROM_BYTES = 50 * MB;
export const TUS_CHUNK_BYTES = 6 * MB;
