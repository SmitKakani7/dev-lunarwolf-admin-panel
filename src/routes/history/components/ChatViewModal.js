"use client";
import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import styles from "./chatViewModal.module.scss";
import { X, Bot, User, Download } from "lucide-react";

// Load ApexCharts client-side only (no SSR)
const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

// ─── Response parser (mirrors webapp's parseAssistantResponse) ────────────────
function parseAssistantResponse(raw) {
    const envelope = raw?.data || raw;
    let payload = envelope?.response ?? envelope?.message ?? envelope?.answer ?? envelope;

    if (typeof payload === "string") {
        try { payload = JSON.parse(payload); } catch {
            return { shortContent: payload, fullReport: null, visualData: null };
        }
    }

    const isObj = payload && typeof payload === "object" && !Array.isArray(payload);
    if (!isObj) {
        return { shortContent: String(payload || ""), fullReport: null, visualData: null };
    }

    const shortContent = payload.short_response || payload.shortResponse || "";
    const fullReport = payload.full_report || payload.fullReport || null;
    const visualData =
        payload.visual_data || payload.visualData ||
        envelope?.visual_data || envelope?.visualData ||
        raw?.visual_data || raw?.visualData || null;

    return {
        shortContent: shortContent || fullReport || payload.response || JSON.stringify(payload),
        fullReport: fullReport || shortContent || null,
        visualData,
    };
}

// ─── Chart helpers (mirrors webapp's ReportPanel) ─────────────────────────────
const WIDGET_REGEX = /(\[WIDGET:[A-Z_]+:[A-Z0-9/]+\])/;

function normalizeSymbol(s = "") { return String(s).replace("/", "").toUpperCase(); }

function getAssetData(visualData, symbol) {
    const assets = visualData?.assets || {};
    const clean = normalizeSymbol(symbol);
    return assets[clean] || assets[symbol] || assets[symbol?.replace("/", "")];
}

const CandlestickChart = ({ data, symbol }) => {
    const ohlc = data?.ohlc_data?.ohlc_1h || [];
    if (!ohlc.length) return null;

    const series = [{
        name: "Candles",
        data: ohlc.map((d) => ({
            x: new Date(d.timestamp),
            y: [parseFloat(d.open), parseFloat(d.high), parseFloat(d.low), parseFloat(d.close)],
        })),
    }];

    const trendlines = data?.indicators?.trendlines;

    const options = {
        chart: { type: "candlestick", background: "transparent", toolbar: { show: true, tools: { download: false } } },
        title: { text: `${symbol} Price Action`, align: "left", style: { color: "#0b56db", fontSize: "14px", fontWeight: 700 } },
        xaxis: { type: "datetime", labels: { style: { colors: "#64748b" } } },
        yaxis: { tooltip: { enabled: true }, labels: { formatter: (v) => v.toFixed(4), style: { colors: "#64748b" } } },
        grid: { borderColor: "rgba(11,86,219,0.08)", strokeDashArray: 4 },
        plotOptions: {
            candlestick: { colors: { upward: "#10b981", downward: "#ef4444" }, wick: { useFillColor: true } },
        },
        annotations: trendlines ? {
            yaxis: [
                { y: trendlines.support?.intercept, borderColor: "#10b981", label: { style: { color: "#fff", background: "#10b981" }, text: "Support" } },
                { y: trendlines.resistance?.intercept, borderColor: "#ef4444", label: { style: { color: "#fff", background: "#ef4444" }, text: "Resistance" } },
            ],
        } : {},
        tooltip: { x: { format: "dd MMM HH:mm" } },
    };

    return (
        <div className={styles.chartWrap}>
            <Chart options={options} series={series} type="candlestick" height={340} />
        </div>
    );
};

const RadarChart = ({ indicators, symbol }) => {
    const data = indicators?.voting_scores || indicators?.["4H"]?.voting_scores || {};
    const norm = (v) => (v + 10) * 5;
    const series = [{ name: "Sentiment", data: [norm(data.trend_score || 0), norm(data.momentum_score || 0), norm(data.volatility_score || 0), norm(data.overall_score || 0)] }];
    const options = {
        chart: { type: "radar", toolbar: { show: false } },
        labels: ["Trend", "Momentum", "Volatility", "Overall"],
        yaxis: { show: false, min: 0, max: 100 },
        fill: { opacity: 0.45 },
        stroke: { width: 2, colors: ["#0b56db"] },
        markers: { size: 4, colors: ["#0b56db"] },
        title: { text: `Sentiment: ${symbol}`, align: "left", style: { color: "#0b56db", fontSize: "13px" } },
    };
    return (
        <div className={styles.chartWrap}>
            <Chart options={options} series={series} type="radar" height={260} />
        </div>
    );
};

const GaugeChart = ({ value, title }) => {
    const options = {
        chart: { type: "radialBar", sparkline: { enabled: true } },
        plotOptions: {
            radialBar: {
                startAngle: -110, endAngle: 110,
                hollow: { size: "65%", background: "#f8fafc" },
                track: { background: "#e2e8f0", strokeWidth: "100%" },
                dataLabels: {
                    name: { show: true, color: "#0b56db", offsetY: -10, fontSize: "12px", fontWeight: 600 },
                    value: { show: true, fontSize: "20px", fontWeight: 700, color: "#121212", offsetY: 0, formatter: (v) => v.toFixed(1) },
                },
            },
        },
        fill: { type: "gradient", gradient: { gradientToColors: ["#0b56db"], stops: [0, 100] } },
        stroke: { lineCap: "round" },
        labels: [title],
    };
    return (
        <div className={styles.gaugeWrap}>
            <Chart options={options} series={[value]} type="radialBar" height={200} />
        </div>
    );
};

function renderWidget(type, symbol, visualData, key) {
    const assetData = getAssetData(visualData, symbol);
    if (!assetData) return <div key={key} className={styles.widgetMissing}>Visual data for {symbol} unavailable.</div>;
    switch (type) {
        case "CANDLESTICK": return <CandlestickChart key={key} data={assetData} symbol={symbol} />;
        case "SENTIMENT_RADAR": return <RadarChart key={key} indicators={assetData.indicators} symbol={symbol} />;
        case "RSI_GAUGE": return <GaugeChart key={key} value={assetData.indicators?.momentum_indicators?.RSI?.value || assetData.indicators?.["1H"]?.momentum_indicators?.RSI?.value || 50} title={`${symbol} RSI`} />;
        case "ADX_GAUGE": return <GaugeChart key={key} value={assetData.indicators?.trend_indicators?.ADX?.value || assetData.indicators?.["1H"]?.trend_indicators?.ADX?.value || 25} title={`${symbol} Trend`} />;
        default: return null;
    }
}

// Renders the full_report string — splits on [WIDGET:TYPE:SYMBOL] markers
function RenderReport({ fullReport, visualData }) {
    if (!fullReport) return null;
    const parts = fullReport.split(WIDGET_REGEX);
    return (
        <>
            {parts.map((part, i) => {
                const m = part.match(/\[WIDGET:([A-Z_]+):([A-Z0-9/]+)\]/);
                if (m) return renderWidget(m[1], m[2], visualData, i);
                if (!part.trim()) return null;
                return (
                    <div key={i} className={styles.markdownBlock}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                            {part}
                        </ReactMarkdown>
                    </div>
                );
            })}
        </>
    );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────
/**
 * ChatViewModal
 * type  – "question" | "blog"
 * data  – history row object
 * onClose – close fn
 */
export default function ChatViewModal({ type, data, onClose }) {
    const overlayRef = useRef(null);
    const chatEndRef = useRef(null);
    const reportRef = useRef(null);

    useEffect(() => {
        const handler = (e) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, [onClose]);

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = ""; };
    }, []);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    const formatDate = (d) =>
        d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";

    const isQuestion = type === "question";

    // --- Parse the stored data ---
    // Question: data.response (JSON str) > data.answer (plain str)
    // Blog:     data.response (JSON str) > data.content (plain str)
    const rawStored = data?.response || (isQuestion ? data?.answer : data?.content) || "";
    let resolvedResponse = rawStored;
    if (typeof rawStored === "string") {
        try { resolvedResponse = JSON.parse(rawStored); } catch { resolvedResponse = rawStored; }
    }

    const parsed = parseAssistantResponse(resolvedResponse);
    const userText = isQuestion ? (data?.question || "") : (data?.title || data?.input_data || "");
    const aiContent = parsed.shortContent;
    const fullReport = parsed.fullReport;
    const visualData = parsed.visualData;
    const pair = data?.pair || "";
    const imageUrl = data?.image_url || null;
    const hasReport = !!fullReport;

    const handleDownload = async () => {
        const element = reportRef.current;
        if (!element) return;

        try {
            const html2pdf = (await import("html2pdf.js")).default;

            // Add exporting class to style the DOM specifically for PDF layout
            element.classList.add(styles.pdfExporting);

            // Give a short delay to let layout settle
            await new Promise((resolve) => setTimeout(resolve, 300));

            const opt = {
                margin: 15,
                filename: "market-analysis-report.pdf",
                image: { type: "jpeg", quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: "#ffffff",
                    logging: false,
                    windowWidth: 800,
                    width: 800
                },
                jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
                pagebreak: {
                    mode: ["avoid-all", "css", "legacy"],
                    before: [],
                    after: [],
                    avoid: [
                        `.${styles.chartWrap}`,
                        `.${styles.gaugeWrap}`,
                        `.${styles.markdownBlock}`,
                        "h1",
                        "h2",
                        "h3",
                        "h4",
                        "h5",
                        "h6",
                        "p",
                        "li",
                        "ul",
                        "ol",
                        "blockquote",
                        "img",
                        "canvas",
                        "svg",
                        "table",
                        "tr",
                        "pre"
                    ]
                }
            };

            await html2pdf().set(opt).from(element).save();
        } catch (err) {
            console.error("PDF download error:", err);
            // Fallback: download as markdown file
            if (fullReport) {
                const blob = new Blob([fullReport], { type: "text/markdown" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "market-analysis-report.md";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }
        } finally {
            element.classList.remove(styles.pdfExporting);
        }
    };

    return (
        <div
            className={styles.overlay}
            ref={overlayRef}
            onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
        >
            <div className={`${styles.modal} ${hasReport ? styles.modalWide : ""}`}>

                {/* Header */}
                <div className={styles.header}>
                    <div className={styles.headerLeft}>
                        <div className={styles.avatar}><Bot size={18} /></div>
                        <div className={styles.headerInfo}>
                            <h3>{isQuestion ? "AI Chat Copilot" : "Blog Generator"}</h3>
                            {data?.created_at && <span>{formatDate(data.created_at)}</span>}
                        </div>
                    </div>
                    <div className={styles.headerRight}>
                        {pair && <span className={styles.pairBadge}>{pair}</span>}
                        {data?.credits != null && (
                            <span className={styles.creditBadge}>{data.credits} credit{data.credits !== 1 ? "s" : ""}</span>
                        )}
                        {hasReport && (
                            <button className={styles.downloadBtn} onClick={handleDownload} title="Download report">
                                <Download size={14} />
                                Download
                            </button>
                        )}
                        <button className={styles.closeBtn} onClick={onClose} aria-label="Close"><X size={18} /></button>
                    </div>
                </div>

                {/* Body — split if report exists */}
                <div className={`${styles.body} ${hasReport ? styles.bodySplit : ""}`}>

                    {/* Chat column */}
                    <div className={styles.chatCol}>
                        {/* Uploaded image if present */}
                        {imageUrl && (
                            <div className={styles.imageRow}>
                                <img src={imageUrl} alt="Uploaded chart" className={styles.uploadedImage} />
                            </div>
                        )}

                        {/* User bubble */}
                        {userText && (
                            <div className={`${styles.messageRow} ${styles.userRow}`}>
                                <div className={styles.userMessage}>{userText}</div>
                                <div className={`${styles.avatarIcon} ${styles.userIcon}`}><User size={13} /></div>
                            </div>
                        )}

                        {/* AI bubble */}
                        {aiContent && (
                            <div className={`${styles.messageRow} ${styles.assistantRow}`}>
                                <div className={`${styles.avatarIcon} ${styles.botIcon}`}><Bot size={13} /></div>
                                <div className={styles.assistantMessage}>
                                    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                        {aiContent}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        )}

                        <div ref={chatEndRef} />
                    </div>

                    {/* Report panel column (only when hasReport) */}
                    {hasReport && (
                        <div className={styles.reportCol} ref={reportRef}>
                            <div className={styles.reportHeader}>
                                <span>Analysis Center</span>
                            </div>
                            <div className={styles.reportBody}>
                                <RenderReport fullReport={fullReport} visualData={visualData} />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
