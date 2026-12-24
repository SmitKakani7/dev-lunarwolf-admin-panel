"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Activity,
  Sliders,
  Sparkles,
  Layers,
  Code,
  CheckCircle2,
  HelpCircle,
  Eye,
} from "lucide-react";
import styles from "../indicators.module.scss";
import { toast } from "sonner";

const CATEGORIES = ["Trend", "Momentum", "Volatility", "Volume"];

const COMMON_CONDITION_TEMPLATES = {
  Trend: [
    "Golden Cross (Fast > Slow)",
    "Death Cross (Fast < Slow)",
    "Price Above EMA",
    "Price Below EMA",
    "Trend Direction Flip Bullish",
    "Trend Direction Flip Bearish",
  ],
  Momentum: [
    "Crosses Above Oversold (Bullish)",
    "Crosses Below Overbought (Bearish)",
    "RSI Greater Than 50 (Uptrend)",
    "RSI Less Than 50 (Downtrend)",
    "Bullish Divergence",
    "Bearish Divergence",
    "MACD Line Crosses Above Signal",
    "MACD Line Crosses Below Signal",
  ],
  Volatility: [
    "Price Closes Below Lower Band",
    "Price Closes Above Upper Band",
    "Bollinger Band Squeeze Breakout (Bullish)",
    "Bollinger Band Squeeze Breakout (Bearish)",
    "Price Crosses Middle Line",
  ],
  Volume: [
    "Volume Greater Than 20 MA",
    "OBV Crosses Moving Average",
    "High Volume Spike (Bullish)",
    "High Volume Spike (Bearish)",
    "Volume Accumulation Signal",
  ],
};

export default function IndicatorDrawer({
  editTarget,
  existingIndicators = [],
  saving,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(editTarget);
  const [activeTab, setActiveTab] = useState("basic"); // 'basic' | 'conditions' | 'parameters'

  // Tab 1: Basic Info
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Trend");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  // Tab 2: Conditions
  const [conditions, setConditions] = useState([]);
  const [newConditionText, setNewConditionText] = useState("");

  // Tab 3: Dynamic Parameters Schema & Default Payload
  const [paramFields, setParamFields] = useState([]);
  const [showJsonRaw, setShowJsonRaw] = useState(false);

  // Initialize form state
  useEffect(() => {
    if (editTarget) {
      setId(editTarget.id || "");
      setName(editTarget.name || "");
      setCategory(editTarget.category || "Trend");
      setDescription(editTarget.description || "");
      setIsActive(editTarget.is_active !== undefined ? editTarget.is_active : true);
      setSortOrder(editTarget.sort_order || 1);

      // Conditions
      setConditions(
        Array.isArray(editTarget.conditions) ? [...editTarget.conditions] : []
      );

      // Schema fields
      const fields = editTarget.parameters_schema?.fields || [];
      const defaultPayload = editTarget.default_payload || {};
      setParamFields(
        fields.map((f) => ({
          key: f.key || "",
          label: f.label || "",
          type: f.type || "number",
          default:
            defaultPayload[f.key] !== undefined
              ? defaultPayload[f.key]
              : f.default !== undefined
              ? f.default
              : 0,
          min: f.min !== undefined ? f.min : 1,
          max: f.max !== undefined ? f.max : 500,
          step: f.step !== undefined ? f.step : 1,
          options: f.options || [],
        }))
      );
    } else {
      // Default initial state for new indicator
      const nextSort = existingIndicators.length + 1;
      setId("");
      setName("");
      setCategory("Trend");
      setDescription("");
      setIsActive(true);
      setSortOrder(nextSort);
      setConditions(["Golden Cross (Fast > Slow)", "Death Cross (Fast < Slow)"]);
      setParamFields([
        {
          key: "fastPeriod",
          label: "Fast Period",
          type: "number",
          default: 9,
          min: 1,
          max: 500,
          step: 1,
        },
        {
          key: "slowPeriod",
          label: "Slow Period",
          type: "number",
          default: 21,
          min: 2,
          max: 1000,
          step: 1,
        },
      ]);
    }
  }, [editTarget, existingIndicators]);

  // Auto-generate slug from name in Create Mode if user hasn't typed a custom slug
  const handleGenerateSlug = () => {
    if (!name.trim()) {
      toast.error("Please enter Indicator Name first to generate slug");
      return;
    }
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    setId(slug);
  };

  // Condition Handlers
  const handleAddCondition = () => {
    if (!newConditionText.trim()) return;
    const text = newConditionText.trim();
    if (conditions.includes(text)) {
      toast.error("Condition signal already exists");
      return;
    }
    setConditions((prev) => [...prev, text]);
    setNewConditionText("");
  };

  const handleRemoveCondition = (index) => {
    setConditions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateCondition = (index, value) => {
    setConditions((prev) => {
      const copy = [...prev];
      copy[index] = value;
      return copy;
    });
  };

  const handleMoveCondition = (index, direction) => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= conditions.length) return;
    setConditions((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleAddTemplateCondition = (tmpl) => {
    if (conditions.includes(tmpl)) {
      toast.info("Condition signal is already added");
      return;
    }
    setConditions((prev) => [...prev, tmpl]);
    toast.success(`Added signal: "${tmpl}"`);
  };

  // Parameter Fields Handlers
  const handleAddParamField = () => {
    const newKey = `param${paramFields.length + 1}`;
    setParamFields((prev) => [
      ...prev,
      {
        key: newKey,
        label: `Parameter ${paramFields.length + 1}`,
        type: "number",
        default: 14,
        min: 1,
        max: 500,
        step: 1,
      },
    ]);
  };

  const handleRemoveParamField = (index) => {
    setParamFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateParamField = (index, fieldKey, val) => {
    setParamFields((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [fieldKey]: val };
      return copy;
    });
  };

  // Derived JSON Schemas & Default Payload
  const derivedSchema = useMemo(() => {
    return {
      fields: paramFields.map((f) => {
        const item = {
          key: f.key.trim(),
          label: f.label.trim(),
          type: f.type || "number",
          default: f.type === "number" ? Number(f.default) : f.default,
        };
        if (f.type === "number") {
          if (f.min !== undefined && f.min !== "") item.min = Number(f.min);
          if (f.max !== undefined && f.max !== "") item.max = Number(f.max);
          if (f.step !== undefined && f.step !== "") item.step = Number(f.step);
        }
        if (f.options && Array.isArray(f.options) && f.options.length > 0) {
          item.options = f.options;
        }
        return item;
      }),
    };
  }, [paramFields]);

  const derivedDefaultPayload = useMemo(() => {
    const payload = {};
    paramFields.forEach((f) => {
      if (f.key && f.key.trim()) {
        payload[f.key.trim()] = f.type === "number" ? Number(f.default) : f.default;
      }
    });
    return payload;
  }, [paramFields]);

  // Form submission
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setActiveTab("basic");
      toast.error("Indicator Name is required");
      return;
    }

    if (conditions.length === 0) {
      setActiveTab("conditions");
      toast.error("Please provide at least one condition signal");
      return;
    }

    // Validate parameter keys uniqueness and format
    const keys = paramFields.map((p) => p.key.trim());
    const duplicateKey = keys.find((item, idx) => keys.indexOf(item) !== idx);
    if (duplicateKey) {
      setActiveTab("parameters");
      toast.error(`Duplicate parameter key "${duplicateKey}". Each key must be unique.`);
      return;
    }

    const finalId =
      id?.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_") ||
      name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") ||
      `indicator_${Date.now()}`;

    const payload = {
      id: finalId,
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      conditions: conditions.filter(Boolean),
      parameters_schema: derivedSchema,
      default_payload: derivedDefaultPayload,
      is_active: Boolean(isActive),
      sort_order: Number(sortOrder) || 1,
    };

    onSubmit(payload);
  };

  return (
    <div className={styles.drawerOverlay} onClick={onClose}>
      <div className={styles.drawerContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.drawerHeader}>
          <div className={styles.drawerTitleWrap}>
            <div className={styles.drawerIconBox}>
              <Activity size={20} />
            </div>
            <div>
              <h3>{isEditing ? `Edit Indicator: ${editTarget.name}` : "Create New Indicator"}</h3>
              <p>Configure indicator metadata, condition signals, and dynamic parameter fields.</p>
            </div>
          </div>
          <button className={styles.closeDrawerBtn} onClick={onClose} title="Close drawer">
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className={styles.drawerTabs}>
          <button
            type="button"
            className={`${styles.drawerTabBtn} ${activeTab === "basic" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("basic")}
          >
            <Sparkles size={15} />
            <span>1. Basic Info</span>
          </button>
          <button
            type="button"
            className={`${styles.drawerTabBtn} ${activeTab === "conditions" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("conditions")}
          >
            <Layers size={15} />
            <span>2. Condition Signals</span>
            <span className={styles.tabCountBadge}>{conditions.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.drawerTabBtn} ${activeTab === "parameters" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("parameters")}
          >
            <Sliders size={15} />
            <span>3. Dynamic Parameters Schema</span>
            <span className={styles.tabCountBadge}>{paramFields.length}</span>
          </button>
        </div>

        {/* Drawer Body */}
        <div className={styles.drawerBody}>
          {/* TAB 1: BASIC INFO */}
          {activeTab === "basic" && (
            <div className={styles.formSection}>
              <div className={styles.formGroup}>
                <label>
                  <span>
                    Indicator Name <span className={styles.req}>*</span>
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. EMA Crossover"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <span className={styles.inputHelp}>Display name shown in user dropdowns.</span>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.formGroup}>
                  <label>
                    <span>
                      Category <span className={styles.req}>*</span>
                    </span>
                  </label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <span className={styles.inputHelp}>Categorization group for filtering.</span>
                </div>

                <div className={styles.formGroup}>
                  <label>
                    <span>Sort Order Index</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                  />
                  <span className={styles.inputHelp}>Order of appearance in builder list.</span>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>
                  <span>Description Helper Text</span>
                </label>
                <textarea
                  placeholder="e.g. Exponential Moving Average crossover — trend direction signals"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <span className={styles.inputHelp}>
                  Helper guidance displayed to users below indicator dropdown in bot builder.
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "#141418",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "1px solid #24242a",
                }}
              >
                <div>
                  <strong style={{ display: "block", fontSize: "13px", color: "#f8fafc" }}>
                    Active Status
                  </strong>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                    When disabled, this indicator is hidden from end-users in the Custom Bot Builder.
                  </span>
                </div>
                <label className={styles.switchLabel}>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span className={styles.slider} />
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: CONDITION SIGNALS */}
          {activeTab === "conditions" && (
            <div className={styles.formSection}>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 700,
                    marginBottom: 4,
                    color: "#f8fafc",
                  }}
                >
                  Configured Trigger Conditions ({conditions.length})
                </label>
                <p style={{ margin: "0 0 12px 0", fontSize: "12px", color: "#94a3b8" }}>
                  Define the trade signals and entry/exit condition choices available for this
                  indicator.
                </p>
              </div>

              {/* Conditions List */}
              <div className={styles.conditionsList}>
                {conditions.map((cond, idx) => (
                  <div key={idx} className={styles.conditionCard}>
                    <span className={styles.condIndex}>#{idx + 1}</span>
                    <input
                      type="text"
                      className={styles.condInput}
                      value={cond}
                      onChange={(e) => handleUpdateCondition(idx, e.target.value)}
                    />
                    <div className={styles.condActions}>
                      <button
                        type="button"
                        onClick={() => handleMoveCondition(idx, "up")}
                        disabled={idx === 0}
                        title="Move Up"
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveCondition(idx, "down")}
                        disabled={idx === conditions.length - 1}
                        title="Move Down"
                      >
                        <ChevronDown size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        onClick={() => handleRemoveCondition(idx)}
                        title="Delete Condition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Condition input */}
              <div className={styles.addConditionBar}>
                <input
                  type="text"
                  placeholder="Enter new signal condition (e.g. 'Golden Cross (Fast > Slow)')..."
                  value={newConditionText}
                  onChange={(e) => setNewConditionText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCondition();
                    }
                  }}
                />
                <button type="button" onClick={handleAddCondition}>
                  <Plus size={16} /> Add Signal
                </button>
              </div>

              {/* Quick Preset Templates */}
              {COMMON_CONDITION_TEMPLATES[category] && (
                <div className={styles.conditionTemplates}>
                  <h6>Quick Pick Preset Signals for {category}</h6>
                  <div className={styles.templateChips}>
                    {COMMON_CONDITION_TEMPLATES[category].map((tmpl, idx) => (
                      <span
                        key={idx}
                        className={styles.templateChip}
                        onClick={() => handleAddTemplateCondition(tmpl)}
                      >
                        + {tmpl}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DYNAMIC PARAMETERS SCHEMA */}
          {activeTab === "parameters" && (
            <div className={styles.parametersBuilder}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <strong style={{ display: "block", fontSize: "13px", color: "#f8fafc" }}>
                    Dynamic Parameter Field Definitions
                  </strong>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                    These fields will automatically render as interactive input controls in the user
                    app.
                  </span>
                </div>
                <button
                  type="button"
                  style={{
                    background: "transparent",
                    border: "1px solid #27272a",
                    color: "#94a3b8",
                    padding: "4px 10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                  onClick={() => setShowJsonRaw((v) => !v)}
                >
                  <Code size={13} /> {showJsonRaw ? "Hide Raw JSON" : "View Raw JSON"}
                </button>
              </div>

              {/* Parameter Cards List */}
              {paramFields.map((param, index) => (
                <div key={index} className={styles.paramCard}>
                  <div className={styles.paramCardHeader}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className={styles.paramBadge}>#{index + 1}</span>
                      <strong style={{ fontSize: "13px", color: "#ffffff" }}>
                        {param.label || param.key || `Field ${index + 1}`}
                      </strong>
                    </div>
                    <button
                      type="button"
                      className={styles.removeParamBtn}
                      onClick={() => handleRemoveParamField(index)}
                      title="Remove Parameter Field"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className={styles.paramGrid}>
                    <div className={styles.formGroup}>
                      <label>Field Key (code)</label>
                      <input
                        type="text"
                        placeholder="e.g. fastPeriod"
                        value={param.key}
                        onChange={(e) =>
                          handleUpdateParamField(
                            index,
                            "key",
                            e.target.value.replace(/[^a-zA-Z0-9_]/g, "")
                          )
                        }
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label>Field Label</label>
                      <input
                        type="text"
                        placeholder="e.g. Fast Period"
                        value={param.label}
                        onChange={(e) =>
                          handleUpdateParamField(index, "label", e.target.value)
                        }
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label>Type</label>
                      <select
                        value={param.type}
                        onChange={(e) =>
                          handleUpdateParamField(index, "type", e.target.value)
                        }
                      >
                        <option value="number">Number</option>
                        <option value="select">Select Dropdown</option>
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label>Default Value</label>
                      <input
                        type={param.type === "number" ? "number" : "text"}
                        value={param.default}
                        step={param.step || "1"}
                        onChange={(e) =>
                          handleUpdateParamField(
                            index,
                            "default",
                            param.type === "number" ? Number(e.target.value) : e.target.value
                          )
                        }
                      />
                    </div>

                    {param.type === "number" && (
                      <>
                        <div className={styles.formGroup}>
                          <label>Min</label>
                          <input
                            type="number"
                            value={param.min}
                            onChange={(e) =>
                              handleUpdateParamField(index, "min", Number(e.target.value))
                            }
                          />
                        </div>

                        <div className={styles.formGroup}>
                          <label>Max</label>
                          <input
                            type="number"
                            value={param.max}
                            onChange={(e) =>
                              handleUpdateParamField(index, "max", Number(e.target.value))
                            }
                          />
                        </div>

                        <div className={styles.formGroup}>
                          <label>Step</label>
                          <input
                            type="number"
                            step="any"
                            value={param.step}
                            onChange={(e) =>
                              handleUpdateParamField(index, "step", Number(e.target.value))
                            }
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                className={styles.addParamBtn}
                onClick={handleAddParamField}
              >
                <Plus size={16} /> + Add Parameter Field
              </button>

              {/* Raw JSON View (Collapsible) */}
              {showJsonRaw && (
                <div className={styles.jsonViewerBox}>
                  <strong>parameters_schema:</strong>
                  <pre>{JSON.stringify(derivedSchema, null, 2)}</pre>
                  <div style={{ marginTop: 8 }}>
                    <strong>default_payload:</strong>
                    <pre>{JSON.stringify(derivedDefaultPayload, null, 2)}</pre>
                  </div>
                </div>
              )}

              {/* Live Interactive Simulator */}
              {paramFields.length > 0 && (
                <div className={styles.simulatorBox}>
                  <div className={styles.simulatorHeader}>
                    <h5>
                      <Eye size={14} /> Live Custom Bot Builder Preview
                    </h5>
                    <span>Simulated user inputs</span>
                  </div>
                  <div className={styles.simulatorGrid}>
                    {paramFields.map((f, idx) => (
                      <div key={idx} className={styles.simulatedField}>
                        <label>{f.label || f.key || `Field ${idx + 1}`}</label>
                        {f.type === "select" ? (
                          <select defaultValue={f.default}>
                            <option value={f.default}>{f.default}</option>
                          </select>
                        ) : (
                          <input
                            type="number"
                            defaultValue={f.default}
                            min={f.min}
                            max={f.max}
                            step={f.step}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className={styles.drawerFooter}>
          <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.saveBtn}
            onClick={handleSubmit}
            disabled={saving}
          >
            <CheckCircle2 size={16} />
            {saving
              ? isEditing
                ? "Updating Indicator..."
                : "Creating Indicator..."
              : isEditing
              ? "Save Changes"
              : "Create Indicator"}
          </button>
        </div>
      </div>
    </div>
  );
}
