"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { uploadClassFile } from "@/services/recordedClassUpload";
import { EmptyState, Field } from "@/routes/lunar-arena/components";
import { checkFile, describeRule, getAccept } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

export function Badge({ item }) {
  if (!item) return "—";
  return <span className={arena.badge} data-tone={item.tone}><span aria-hidden="true" />{item.label}</span>;
}

export function Loading({ label }) {
  return (
    <div className={arena.skeleton} role="status" aria-label={label}>
      <div className={arena.skeletonCard}><span /><span /><span /></div>
    </div>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <EmptyState
      title={error.message}
      action={<button type="button" className={arena.secondary} onClick={onRetry}>Try again</button>}
    />
  );
}

export function Checkbox({ name, label, checked, onChange, help }) {
  return (
    <label className={styles.checkbox}>
      <input type="checkbox" name={name} checked={checked} onChange={event => onChange(event.target.checked)} />
      <span>{label}{help && <small>{help}</small>}</span>
    </label>
  );
}

/** Uploads as soon as a file is chosen. `onBusy` lets the form wait for it. */
export function FileField({ name, label, kind, value, error, onChange, onBusy, onFile, wide }) {
  const [upload, setUpload] = useState(null);
  const [problem, setProblem] = useState("");
  const controller = useRef(null);
  const input = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const invalid = checkFile(kind, file);
    setProblem(invalid);
    if (invalid) return;

    const current = new AbortController();
    controller.current = current;
    setUpload({ name: file.name, progress: 0 });
    onBusy?.(true);
    onFile?.(file);
    try {
      const path = await uploadClassFile({
        kind,
        file,
        signal: current.signal,
        onProgress: progress => setUpload({ name: file.name, progress })
      });
      onChange(path, file);
    } catch (failure) {
      if (failure.name !== "AbortError") setProblem(failure.message);
    } finally {
      setUpload(null);
      onBusy?.(false);
    }
  }

  const fileName = value ? value.split("/").pop() : "";
  const percent = Math.round((upload?.progress || 0) * 100);

  return (
    <Field name={name} label={label} help={describeRule(kind)} error={problem || error} wide={wide}>
      <input ref={input} id={name} type="file" accept={getAccept(kind)} className={styles.fileInput} onChange={choose} disabled={Boolean(upload)} />
      <div className={styles.file} data-invalid={problem || error ? true : undefined}>
        <span className={styles.fileName}>{upload ? upload.name : fileName || "No file"}</span>
        {upload ? (
          <>
            <progress max="100" value={percent} aria-label={"Uploading " + upload.name} />
            <span>{percent}%</span>
            <button type="button" className={arena.secondary} onClick={() => controller.current?.abort()}>Cancel upload</button>
          </>
        ) : (
          <>
            <button type="button" className={arena.secondary} onClick={() => input.current?.click()}>
              <Upload size={15} aria-hidden="true" /> {fileName ? "Replace" : "Choose file"}
            </button>
            {fileName && (
              <button type="button" className={arena.iconButton} aria-label={"Remove " + label.toLowerCase()} onClick={() => onChange("", null)}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </div>
    </Field>
  );
}
