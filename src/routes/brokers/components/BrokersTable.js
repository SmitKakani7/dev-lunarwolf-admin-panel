"use client";
import React from "react";
import {
  Edit,
  Trash2,
  ExternalLink,
  Building2,
  Server,
  Shield,
  Link as LinkIcon,
  Loader2,
  Eye,
} from "lucide-react";
import styles from "../brokers.module.scss";

const isValidImgSrc = (src) => {
  if (!src || typeof src !== "string") return false;
  const clean = src.trim().toLowerCase();
  return clean.startsWith("http://") || clean.startsWith("https://") || clean.startsWith("data:image/") || clean.startsWith("/");
};

function BrokerCardLogo({ logo, name }) {
  const [imgErr, setImgErr] = React.useState(false);

  if (isValidImgSrc(logo) && !imgErr) {
    return (
      <img
        src={logo}
        alt={name}
        onError={() => setImgErr(true)}
      />
    );
  }

  return <Building2 size={24} style={{ color: "#94a3b8" }} />;
}

export default function BrokersTable({
  loading,
  brokers,
  canManageBrokers,
  onEdit,
  onDelete,
  onPreview,
  onOpenCreate,
  searchTerm,
  onToggleActive,
  togglingId,
}) {
  if (loading) {
    return (
      <div className={styles.emptyState}>
        <Loader2 size={24} className={styles.spin} />
        <p>Loading brokers data...</p>
      </div>
    );
  }

  if (brokers.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Building2 size={32} style={{ color: "#94a3b8" }} />
        <p style={{ marginTop: 8 }}>
          {searchTerm
            ? "No brokers found matching your search."
            : "No brokers found. Add your first broker to get started."}
        </p>
        {!searchTerm && canManageBrokers && (
          <button
            type="button"
            className={styles.btnPrimary}
            style={{ marginTop: 12 }}
            onClick={onOpenCreate}
          >
            Add Broker
          </button>
        )}
      </div>
    );
  }

  const renderHighlightIcon = (type) => {
    switch (type) {
      case "server":
        return <Server size={14} style={{ color: "#0b56db" }} />;
      case "shield":
        return <Shield size={14} style={{ color: "#16a34a" }} />;
      default:
        return <LinkIcon size={14} style={{ color: "#6366f1" }} />;
    }
  };

  return (
    <div className={styles.cardsGrid}>
      {brokers.map((broker) => {
        const hasFeatures = Array.isArray(broker.features) && broker.features.length > 0;
        const hasHighlights = Array.isArray(broker.highlights) && broker.highlights.length > 0;
        const isActive = broker.is_active !== false;

        return (
          <div
            key={broker.id}
            className={`${styles.brokerCard} ${!isActive ? styles.inactiveCard : ""}`}
          >
            <div>
              {/* Card Header (English Only) */}
              <div className={styles.cardHeader}>
                <div className={styles.logoWrapper}>
                  <BrokerCardLogo logo={broker.logo} name={broker.name || broker.id} />
                </div>

                <div className={styles.titleArea}>
                  <h3 className={styles.brokerName}>{broker.name || broker.id}</h3>
                  {broker.subtitle && <p className={styles.brokerSubtitle}>{broker.subtitle}</p>}
                </div>

                {/* Status Toggle Switch */}
                <div className={styles.cardStatusWrap}>
                  <label
                    className={styles.switchLabel}
                    title={isActive ? "Broker is Active (Click to Deactivate)" : "Broker is Inactive (Click to Activate)"}
                  >
                    <input
                      type="checkbox"
                      checked={isActive}
                      disabled={togglingId === broker.id || !canManageBrokers}
                      onChange={() => onToggleActive && onToggleActive(broker.id, isActive)}
                    />
                    <span className={styles.slider} />
                  </label>
                  <span className={`${styles.statusBadge} ${isActive ? styles.active : styles.inactive}`}>
                    {togglingId === broker.id ? "..." : isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              {/* Description (English Only) */}
              {broker.description && <p className={styles.cardDescription}>{broker.description}</p>}

              {/* Key Features Section (English Only) */}
              {hasFeatures && (
                <div className={styles.sectionBlock}>
                  <h4>KEY FEATURES</h4>
                  <ul className={styles.featuresList}>
                    {broker.features.map((feat, idx) => (
                      <li key={idx}>{feat}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Highlights Section (English Only) */}
              {hasHighlights && (
                <div className={styles.sectionBlock}>
                  <h4>HIGHLIGHTS</h4>
                  <div className={styles.highlightsGrid}>
                    {broker.highlights.map((hl, idx) => (
                      <div key={hl.id || idx} className={styles.highlightItem}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                          {renderHighlightIcon(hl.type)}
                          <span className={styles.hlTitle}>{hl.title || "Highlight"}</span>
                        </div>
                        {hl.sub && <span className={styles.hlSub}>{hl.sub}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Card Footer */}
            <div className={styles.cardFooter}>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                {broker.category || "Brokers"} • ID: <code style={{ background: "#f1f5f9", padding: "1px 4px" }}>{broker.id}</code>
              </div>

              <div className={styles.actionBtns}>
                {broker.website_url && (
                  <a
                    href={broker.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.btnIcon}
                    title="Visit Broker Website"
                  >
                    <ExternalLink size={14} />
                  </a>
                )}

                {/* Eye Icon Preview Button */}
                <button
                  type="button"
                  className={styles.btnIcon}
                  onClick={() => onPreview(broker)}
                  title="Preview Multilingual Web View"
                >
                  <Eye size={14} />
                </button>

                {canManageBrokers && (
                  <>
                    <button
                      type="button"
                      className={styles.btnIcon}
                      onClick={() => onEdit(broker)}
                      title="Edit Broker"
                    >
                      <Edit size={14} />
                    </button>

                    <button
                      type="button"
                      className={`${styles.btnIcon} ${styles.danger}`}
                      onClick={() => onDelete(broker)}
                      title="Delete Broker"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
