"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import { UPLOAD_KINDS } from "@/services/recordedClasses/uploadRules";
import { checkFile, createUpload, readVideoDuration } from "@/services/recordedClasses/uploadService";
import { CheckIcon, UploadIcon } from "../shared/icons";
import { ProgressBar, ActionButton } from "../shared/ui";
import { formatFileSize } from "../utils/format";
import styles from "../styles/admin.module.scss";

/**
 * Upload one file straight to storage: check, progress, cancel, retry.
 *
 * @param {(result: { path: string, previewUrl: string, durationSeconds: number|null, fileName: string }) => void} props.onUploaded
 * @param {(isBusy: boolean) => void} props.onBusyChange Lets the form block saving while uploading.
 */
export default function FileUpload({
  kind,
  label,
  currentUrl,
  hasFile,
  error,
  isRequired = false,
  onUploaded,
  onRemove,
  onBusyChange,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const uploadRef = useRef(null);
  const mountedRef = useRef(true);
  const onBusyRef = useRef(onBusyChange);
  const [state, setState] = useState({ status: "idle", percent: 0, message: "", file: null });
  const [previewUrl, setPreviewUrl] = useState("");
  onBusyRef.current = onBusyChange;

  const rule = UPLOAD_KINDS[kind];
  const isUploading = state.status === "uploading";
  const isImage = kind === "thumbnail";

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      uploadRef.current?.cancel();
    };
  }, []);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  useEffect(() => {
    if (!isUploading) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    onBusyRef.current?.(true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      onBusyRef.current?.(false);
    };
  }, [isUploading]);

  const run = async (file, action) => {
    const upload = uploadRef.current;
    setState((prev) => ({
      status: "uploading",
      percent: action === "retry" ? prev.percent : 0,
      message: "",
      file,
    }));
    try {
      const [{ path }, durationSeconds] = await Promise.all([
        upload[action](),
        rule.isVideo ? readVideoDuration(file) : null,
      ]);
      if (!mountedRef.current || uploadRef.current !== upload) return;
      const objectUrl = isImage || kind === "preview-video" ? URL.createObjectURL(file) : "";
      setPreviewUrl(objectUrl);
      setState({ status: "done", percent: 100, message: "", file });
      onUploaded({ path, previewUrl: objectUrl, durationSeconds, fileName: file.name });
    } catch (failure) {
      if (!mountedRef.current || uploadRef.current !== upload) return;
      if (failure.code === "CANCELLED") setState({ status: "idle", percent: 0, message: "", file: null });
      else setState((prev) => ({ ...prev, status: "failed", message: failure.message }));
    }
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    // Allow choosing the same file again.
    event.target.value = "";
    if (!file) return;
    const problem = checkFile(kind, file);
    if (problem) {
      uploadRef.current = null;
      setState({ status: "invalid", percent: 0, message: problem, file: null });
      return;
    }
    uploadRef.current = createUpload({
      kind,
      file,
      onProgress: (percent) => {
        if (mountedRef.current) setState((prev) => ({ ...prev, percent }));
      },
    });
    run(file, "start");
  };

  const remove = () => {
    setPreviewUrl("");
    setState({ status: "idle", percent: 0, message: "", file: null });
    onRemove();
  };

  const shownUrl = hasFile || state.status === "done" ? previewUrl || currentUrl : "";
  const message = state.message || error;

  return (
    <div className={styles.upload}>
      <label className={styles.uploadLabel} htmlFor={inputId}>
        {label}
        {isRequired && <span aria-hidden="true"> *</span>}
      </label>
      {shownUrl &&
        (isImage ? (
          <img src={shownUrl} alt={label} className={styles.uploadPreview} />
        ) : (
          kind === "preview-video" && (
            <video
              src={shownUrl}
              controls
              preload="metadata"
              className={styles.uploadPreview}
              aria-label={label}
            />
          )
        ))}

      {isUploading || state.status === "failed" ? (
        <div className={styles.uploadStatus}>
          <span className={styles.uploadName}>
            {state.file?.name} <small>{formatFileSize(state.file?.size)}</small>
          </span>
          <div className={styles.uploadProgress}>
            <ProgressBar value={state.percent} label="Upload progress" />
            <span>{state.percent}%</span>
          </div>
          <div className={styles.uploadButtons}>
            {state.status === "failed" && (
              <ActionButton size="small" onClick={() => run(state.file, "retry")}>
                Retry
              </ActionButton>
            )}
            <ActionButton
              size="small"
              variant="secondary"
              onClick={() => {
                uploadRef.current?.cancel();
                setState({ status: "idle", percent: 0, message: "", file: null });
              }}
            >
              Cancel
            </ActionButton>
          </div>
        </div>
      ) : (
        <div className={styles.uploadButtons}>
          <ActionButton variant="secondary" size="small" onClick={() => inputRef.current?.click()}>
            <UploadIcon size={14} />
            {hasFile ? "Replace file" : "Choose file"}
          </ActionButton>
          {hasFile && onRemove && (
            <ActionButton variant="ghost" size="small" onClick={remove}>
              Remove
            </ActionButton>
          )}
          {hasFile && !shownUrl && (
            <span className={styles.uploadDone}>
              <CheckIcon size={14} />
              {state.file?.name || "File uploaded"}
            </span>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className={styles.fileInput}
        tabIndex={-1}
        accept={rule.extensions.map((extension) => `.${extension}`).join(",")}
        onChange={handleFile}
        disabled={isUploading}
      />
      <p className={message ? styles.uploadError : styles.uploadHint} role={message ? "alert" : undefined}>
        {message || `${rule.extensions.join(", ")} up to ${rule.maxLabel}`}
      </p>
    </div>
  );
}
