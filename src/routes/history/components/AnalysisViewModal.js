"use client";
import React, { useEffect, useRef } from "react";
import styles from "./analysisViewModal.module.scss";
import { X, TrendingUp, TrendingDown, Minus } from "lucide-react";

function formatValue(val) {
    if (!val || String(val).toLowerCase() === "null" || String(val).toLowerCase() === "n/a" || String(val).toLowerCase() === "nan") return null;
    return val;
}

function formatTradeCall(tradeCall) {
    if (!tradeCall) return "—";
    return String(tradeCall)
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .split(" ")
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ");
}

export default function AnalysisViewModal({ data, onClose }) {
    const overlayRef = useRef(null);

    useEffect(() => {
        const handler = (e) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [onClose]);

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = ""; };
    }, []);

    const formatDate = (d) =>
        d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";

    const tc = (data?.trade_call || "").toLowerCase();
    const isBuy = tc.includes("buy") || tc === "long";
    const isSell = tc.includes("sell") || tc === "short";
    const isNoTrade = tc === "no_trade";

    const tradeCallClass = isBuy ? styles.bullish : isSell ? styles.bearish : styles.neutral;

    const confidence = parseInt(data?.confidence, 10) || 0;
    const circumference = 2 * Math.PI * 34;
    const ringOffset = circumference * (1 - confidence / 100);

    const confidenceClass =
        confidence >= 70 ? styles.confidenceHigh : confidence >= 40 ? styles.confidenceMid : styles.confidenceLow;

    // Targets: can be array or object
    const targetsRaw = data?.targets || data?.Targets;
    const targetEntries = Array.isArray(targetsRaw)
        ? targetsRaw.map((v, i) => [`t${i + 1}`, v])
        : targetsRaw && typeof targetsRaw === "object"
            ? Object.entries(targetsRaw)
            : [];

    const entryBase = data?.entry ? data.entry.split("(")[0].trim() : null;
    const entryNote = data?.entry?.includes("(") ? data.entry.match(/\(([^)]+)\)/)?.[1] : null;

    const supportPrice = data?.Support_price || data?.support_price;
    const resistancePrice = data?.Resistance_price || data?.resistance_price;
    const riskReward = data?.risk_reward;

    return (
        <div
            className={styles.overlay}
            ref={overlayRef}
            onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
        >
            <div className={styles.modal}>
                {/* Header */}
                <div className={styles.header}>
                    <div className={styles.headerLeft}>
                        <div className={styles.avatar}>
                            <TrendingUp size={18} />
                        </div>
                        <div className={styles.headerInfo}>
                            <h3>
                                {data?.symbol || "—"}
                                {data?.timeframe && <span className={styles.timeframeBadge}>{data.timeframe}</span>}
                                {data?.Trade && <span className={styles.tradeTypeBadge}>{String(data.Trade).toUpperCase()}</span>}
                            </h3>
                            {data?.created_at && <span>{formatDate(data.created_at)}</span>}
                        </div>
                    </div>
                    <div className={styles.headerRight}>
                        {data?.trade_call && (
                            <span className={`${styles.tradeCallBadge} ${tradeCallClass}`}>
                                {isBuy && <TrendingUp size={14} />}
                                {isSell && <TrendingDown size={14} />}
                                {!isBuy && !isSell && <Minus size={14} />}
                                {formatTradeCall(data.trade_call)}
                            </span>
                        )}
                        <button className={styles.closeBtn} onClick={onClose} aria-label="Close"><X size={18} /></button>
                    </div>
                </div>

                {/* Body */}
                <div className={styles.body}>
                    {/* Confidence ring + signal */}
                    <div className={styles.signalRow}>
                        <div className={styles.signalPillWrap}>
                            <div className={`${styles.signalPill} ${isBuy ? styles.signalBuy : isSell ? styles.signalSell : styles.signalNeutral}`}>
                                {isBuy && <TrendingUp size={20} />}
                                {isSell && <TrendingDown size={20} />}
                                {!isBuy && !isSell && <Minus size={20} />}
                                <span>{formatTradeCall(data?.trade_call)}</span>
                            </div>
                        </div>
                        <div className={styles.confidenceWrap}>
                            <div className={`${styles.confidenceRing} ${confidenceClass}`}>
                                <svg viewBox="0 0 80 80" aria-hidden="true">
                                    <circle cx="40" cy="40" r="34" fill="none" stroke="#e5e7eb" strokeWidth="7" />
                                    <circle
                                        cx="40" cy="40" r="34"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="7"
                                        strokeDasharray={circumference}
                                        strokeDashoffset={ringOffset}
                                        strokeLinecap="round"
                                        style={{ transform: "rotate(-90deg)", transformOrigin: "center", transition: "stroke-dashoffset 0.8s" }}
                                    />
                                </svg>
                                <span>{confidence}%</span>
                            </div>
                            <span className={`${styles.confidenceLabel} ${confidenceClass}`}>Confidence</span>
                        </div>
                    </div>

                    {/* Entry / Stop Loss */}
                    {!isNoTrade && (
                        <>
                            <div className={styles.detailGrid}>
                                {formatValue(entryBase) && (
                                    <div className={styles.detailBox}>
                                        <span>Entry Price</span>
                                        <strong>{formatValue(entryBase)}</strong>
                                    </div>
                                )}
                                {formatValue(data?.stop_loss) && (
                                    <div className={styles.detailBox}>
                                        <span>Stop Loss</span>
                                        <strong className={styles.lossText}>{formatValue(data.stop_loss)}</strong>
                                    </div>
                                )}
                                {formatValue(data?.current_price) && (
                                    <div className={styles.detailBox}>
                                        <span>Current Price</span>
                                        <strong>{formatValue(data.current_price)}</strong>
                                    </div>
                                )}
                            </div>

                            {/* Targets + Support/Resistance */}
                            {(targetEntries.length > 0 || formatValue(supportPrice) || formatValue(resistancePrice)) && (
                                <div className={styles.targetsGrid}>
                                    {targetEntries.length > 0 && (
                                        <div className={styles.targetsBox}>
                                            <span className={styles.targetsLabel}>TARGETS</span>
                                            <div className={styles.targetsList}>
                                                {targetEntries.map(([key, value], i) => {
                                                    const fv = formatValue(typeof value === "object" ? (value?.price || JSON.stringify(value)) : value);
                                                    return fv ? (
                                                        <div key={key} className={styles.targetRow}>
                                                            <span>Target {i + 1}</span>
                                                            <strong className={styles.profitText}>{fv}</strong>
                                                        </div>
                                                    ) : null;
                                                })}
                                            </div>
                                        </div>
                                    )}
                                    {(formatValue(supportPrice) || formatValue(resistancePrice)) && (
                                        <div className={styles.srColumn}>
                                            {formatValue(supportPrice) && (
                                                <div className={styles.detailBox}>
                                                    <span>Support</span>
                                                    <strong>{formatValue(typeof supportPrice === "string" ? supportPrice.split("-")[0].trim() : supportPrice)}</strong>
                                                </div>
                                            )}
                                            {formatValue(resistancePrice) && (
                                                <div className={styles.detailBox}>
                                                    <span>Resistance</span>
                                                    <strong>{formatValue(resistancePrice)}</strong>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {/* Risk/Reward */}
                    {riskReward && riskReward !== "N/A" && (
                        <div className={styles.riskReward}>
                            <span>Risk/Reward</span>
                            <strong>{riskReward}</strong>
                        </div>
                    )}

                    {/* Rationale */}
                    {data?.rationale && (
                        <div className={styles.rationaleSection}>
                            <h4>Analysis</h4>
                            <p>{data.rationale}</p>
                        </div>
                    )}

                    {/* Entry note */}
                    {entryNote && <p className={styles.entryNote}>{entryNote}</p>}
                </div>
            </div>
        </div>
    );
}
