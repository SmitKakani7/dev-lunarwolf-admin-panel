"use client";

import { useState, useRef, useEffect } from "react";
import { UploadCloud, Trash2 } from "lucide-react";
import { toast } from "sonner";
import styles from "./imageupload.module.scss";

export function ImageUpload({
  name,
  id,
  value,
  initialImage = null,
  error,
  onChange,
  onFileChange,
  className = "",
}) {
  const [imagePreview, setImagePreview] = useState(value || initialImage || null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setImagePreview(value || initialImage || null);
  }, [value, initialImage]);

  const processFile = (file) => {
    if (!file) return;

    const validFormats = ["image/jpeg", "image/png", "image/webp", "image/svg+xml", "image/gif", "image/avif", "image/jpg"];
    if (!validFormats.includes(file.type) && !file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, JPEG, WEBP, SVG, GIF)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file size must be less than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result;
      setImagePreview(dataUrl);
      onChange?.(dataUrl);
      onFileChange?.(file);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    processFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onChange?.("");
    onFileChange?.(null);
  };

  return (
    <div className={`${styles.imageUpload} ${className}`}>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`${styles.dropZone} ${isDragging ? styles.dragging : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          id={id}
          name={name}
          accept="image/png, image/jpeg, image/jpg, image/webp, image/svg+xml, image/gif, image/avif"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
        {imagePreview ? (
          <div className={styles.preview}>
            <img
              src={imagePreview}
              alt="Logo preview"
              onError={() => setImagePreview(null)}
            />
            <button
              type="button"
              className={styles.removeBtn}
              onClick={(e) => {
                e.stopPropagation();
                removeImage();
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ) : (
          <div className={styles.placeholder}>
            <UploadCloud size={24} />
            <p>Click or drag & drop broker logo (PNG, JPG, WEBP, SVG)</p>
          </div>
        )}
      </div>
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
}
