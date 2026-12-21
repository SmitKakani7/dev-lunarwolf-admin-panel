"use client";
import React, { useState } from "react";
import { formatPrice, getFinalPrice } from "../utils/format";
import { VideoIcon } from "./icons";
import styles from "../styles/admin.module.scss";

export function ClassThumbnail({ url, alt }) {
  const [failedUrl, setFailedUrl] = useState(null);
  if (!url || failedUrl === url) {
    return (
      <span className={styles.thumbFallback}>
        <VideoIcon size={20} />
      </span>
    );
  }
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailedUrl(url)} />;
}

export function ClassPrice({ cls }) {
  if (cls.is_free) return <span className={styles.price}>Free</span>;
  const hasDiscount = cls.discount_price !== null && cls.discount_price !== undefined;
  return (
    <span className={styles.price}>
      {formatPrice(getFinalPrice(cls))}
      {hasDiscount && (
        <>
          {" "}
          <s aria-label={`Price before discount: ${formatPrice(cls.price)}`}>{formatPrice(cls.price)}</s>
        </>
      )}
    </span>
  );
}
