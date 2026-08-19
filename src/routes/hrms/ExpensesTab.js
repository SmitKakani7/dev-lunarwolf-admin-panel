"use client";
import React, { useState, useEffect, useMemo } from "react";
import { useExpenses } from "@/hooks/useExpenses";
import DirhamIcon from "@/icons/dirhamIcon";
import DeleteModal from "@/components/deleteModal";
import { ImageUpload } from "@/components/image-upload";
import Input from "@/components/input";
import Textarea from "@/components/textarea";
import PagePagination from "@/components/pagePagination";
import { Plus, Edit, Trash2, Image, X, Calendar, Filter, Eye, RefreshCw } from "lucide-react";
import styles from "./hrms.module.scss";

const EXPENSE_CATEGORIES = [
  {
    label: "Cost of Goods Sold",
    options: ["Job Costing", "Labor", "Materials", "Subcontractor"]
  },
  {
    label: "Expense",
    options: [
      "Advertising And Marketing",
      "Automobile Expense",
      "Bad Debt",
      "Bank Fees and Charges",
      "Computer Expense",
      "Contract Assets",
      "Credit Card Charges",
      "Depreciation And Amortisation",
      "Depreciation Expense",
      "Fuel/Mileage Expenses",
      "IT and Internet Expenses",
      "Janitorial Expense",
      "Lodging",
      "Meals and Entertainment",
      "Merchandise",
      "Office Supplies",
      "Other Expenses",
      "Parking",
      "Postage",
      "Printing and Stationery",
      "Purchase Discounts",
      "Raw Materials And Consumables",
      "Rent Expense",
      "Repairs and Maintenance",
      "Salaries and Employee Wages",
      "Telephone Expense",
      "Transportation Expense",
      "Travel Expense"
    ]
  }
];

export default function ExpensesTab({ canManage }) {
  const {
    expenses,
    loading,
    saving,
    deleting,
    fetchExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
  } = useExpenses();

  // Pagination & Data Slicing States
  const [expensePage, setExpensePage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [categoryFilter, setCategoryFilter] = useState("");
  const [category, setCategory] = useState("");

  const filteredExpenses = useMemo(() => {
    let list = Array.isArray(expenses) ? expenses : [];
    if (category) {
      list = list.filter((e) => e.work_name === category);
    }
    return list;
  }, [expenses, category]);

  const paginatedExpenses = useMemo(() => {
    const start = (expensePage - 1) * ITEMS_PER_PAGE;
    return filteredExpenses.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredExpenses, expensePage]);

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [currency, setCurrency] = useState("");
  const [exactDate, setExactDate] = useState("");

  // Modal States
  const [showFormModal, setShowFormModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null); // expense object or null
  const [deleteTarget, setDeleteTarget] = useState(null); // expense object or null
  const [previewImage, setPreviewImage] = useState(null); // image URL or null

  // Form Field States
  const [formDate, setFormDate] = useState("");
  const [formWorkName, setFormWorkName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formCurrency, setFormCurrency] = useState("AED");
  const [formPaymentType, setFormPaymentType] = useState("Cash");
  const [formFile, setFormFile] = useState(null);

  // Load initially
  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // Apply filters
  const handleApplyFilters = () => {
    const filters = {};
    if (startDate) filters.start_date = startDate;
    if (endDate) filters.end_date = endDate;
    if (paymentType) filters.payment_type = paymentType;
    if (currency) filters.currency = currency;
    if (exactDate) filters.date = exactDate;
    fetchExpenses(filters);
    setCategory(categoryFilter);
    setExpensePage(1);
  };

  // Reset filters
  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setPaymentType("");
    setCurrency("");
    setExactDate("");
    setCategoryFilter("");
    setCategory("");
    fetchExpenses();
    setExpensePage(1);
  };

  // Open Form Modal (Add / Edit)
  const openFormModal = (item = null) => {
    if (item) {
      setEditTarget(item);
      setFormDate(item.date || "");
      setFormWorkName(item.work_name || "");
      setFormDescription(item.description || "");
      setFormAmount(item.amount || "");
      setFormCurrency(item.currency || "AED");
      setFormPaymentType(item.payment_type || "Cash");
      setFormFile("keep");
    } else {
      setEditTarget(null);
      // default date to today
      const today = new Date().toISOString().split("T")[0];
      setFormDate(today);
      setFormWorkName("");
      setFormDescription("");
      setFormAmount("");
      setFormCurrency("AED");
      setFormPaymentType("Cash");
      setFormFile(null);
    }
    setShowFormModal(true);
  };

  // Submit Form (Create or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formDate || !formWorkName || !formAmount || !formCurrency || !formPaymentType) return;

    const formData = new FormData();
    formData.append("date", formDate);
    formData.append("work_name", formWorkName);
    formData.append("description", formDescription.trim() || formWorkName);
    formData.append("amount", parseFloat(formAmount));
    formData.append("currency", formCurrency);
    formData.append("payment_type", formPaymentType);

    if (formFile && formFile !== "keep") {
      formData.append("bill_image", formFile);
    } else if (formFile === "keep" && editTarget && editTarget.bill_image_url) {
      try {
        const imgUrl = getImageUrl(editTarget.bill_image_url);
        const headers = {
          "ngrok-skip-browser-warning": "69420",
        };
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(imgUrl, { headers });
        if (res.ok) {
          const blob = await res.blob();
          const filename = editTarget.bill_image_url.split("/").pop() || "bill_image.png";
          const file = new File([blob], filename, { type: blob.type || "image/png" });
          formData.append("bill_image", file);
        }
      } catch (err) {
        console.error("Failed to append existing bill image:", err);
      }
    }

    let success = false;
    if (editTarget) {
      success = await updateExpense(editTarget.id, formData);
    } else {
      success = await createExpense(formData);
    }

    if (success) {
      setShowFormModal(false);
      handleApplyFilters();
    }
  };

  // Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const success = await deleteExpense(deleteTarget.id);
    if (success) {
      setDeleteTarget(null);
      if (expenses.length === (expensePage - 1) * ITEMS_PER_PAGE + 1 && expensePage > 1) {
        setExpensePage((p) => Math.max(1, p - 1));
      }
      handleApplyFilters();
    }
  };

  // Compute stats metrics
  const stats = useMemo(() => {
    let aed = 0;
    let inr = 0;
    let usd = 0;
    expenses.forEach((e) => {
      const amt = parseFloat(e.amount) || 0;
      if (e.currency === "AED") aed += amt;
      else if (e.currency === "INR") inr += amt;
      else if (e.currency === "USD") usd += amt;
    });
    return { aed, inr, usd, count: expenses.length };
  }, [expenses]);

  // Construct absolute image URL helper
  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace("/api/v1", "");
    return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  return (
    <div className={styles.dashSection}>
      {/* Metrics Header */}
      <div className={styles.metrics}>
        <div className={styles.salItem} style={{ background: "#fff", border: "1px solid rgba(18, 18, 18, 0.1)" }}>
          <span>Total Expenses Count</span>
          <strong>{stats.count} items</strong>
        </div>
        <div className={styles.salItem} style={{ background: "#fff", border: "1px solid rgba(18, 18, 18, 0.1)" }}>
          <span>Total AED Expenses</span>
          <strong><DirhamIcon size={14} />{stats.aed.toLocaleString()}</strong>
        </div>
        <div className={styles.salItem} style={{ background: "#fff", border: "1px solid rgba(18, 18, 18, 0.1)" }}>
          <span>Total INR Expenses</span>
          <strong>INR {stats.inr.toLocaleString()}</strong>
        </div>
        <div className={styles.salItem} style={{ background: "#fff", border: "1px solid rgba(18, 18, 18, 0.1)" }}>
          <span>Total USD Expenses</span>
          <strong>USD {stats.usd.toLocaleString()}</strong>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className={styles.filterCard}>
        <div className={styles.filterRow}>
          <div className={styles.filterGroup}>
            <label>Exact Date</label>
            <input type="date" className={styles.input} style={{ height: 36, padding: "5px 8px" }} value={exactDate} onChange={(e) => setExactDate(e.target.value)} />
          </div>
          <div className={styles.filterGroup}>
            <label>Start Date</label>
            <input type="date" className={styles.input} style={{ height: 36, padding: "5px 8px" }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className={styles.filterGroup}>
            <label>End Date</label>
            <input type="date" className={styles.input} style={{ height: 36, padding: "5px 8px" }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className={styles.filterGroup}>
            <label>Payment Type</label>
            <select className={styles.sel} value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
              <option value="">All</option>
              <option value="Cash">Cash</option>
              <option value="Online">Online</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </select>
          </div>
          <div className={styles.filterGroup}>
            <label>Currency</label>
            <select className={styles.sel} value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="">All</option>
              <option value="AED">AED</option>
              <option value="INR">INR</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div className={styles.filterGroup}>
            <label>Category</label>
            <select className={styles.sel} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All</option>
              {EXPENSE_CATEGORIES.map((cat, idx) => (
                <optgroup key={idx} label={cat.label}>
                  {cat.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className={styles.filterActions}>
            <button className={`${styles.btn} ${styles.primary}`} onClick={handleApplyFilters}>Apply</button>
            <button className={`${styles.btn} ${styles.ghost}`} onClick={handleResetFilters}>Reset</button>
          </div>
          <div className={styles.mlAuto}>
            <button className={`${styles.btn} ${styles.primary}`} onClick={() => openFormModal(null)}>
              <Plus size={14} /> Add Expense
            </button>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className={styles.attTable}>
        {loading ? (
          <table className={styles.salarySkeleton}>
            <thead>
              <tr>
                <th>Sr.</th>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Payment Type</th>
                <th>Amount</th>
                <th>Receipt</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(5)].map((_, i) => (
                <tr key={i}>
                  {[...Array(8)].map((__, j) => (
                    <td key={j}>
                      <div className={`${styles.skBase} ${styles.skLine}`} style={{ height: 14, width: j === 0 ? 20 : 100 }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : expenses.length === 0 ? (
          <div className={styles.hint} style={{ textAlign: "center", padding: "40px 16px" }}>
            No expense records found.
          </div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Payment Type</th>
                  <th>Amount</th>
                  <th>Receipt</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedExpenses.map((e, index) => {
                  const imgUrl = getImageUrl(e.bill_image_url);
                  return (
                    <tr key={e.id}>
                      <td>{(expensePage - 1) * ITEMS_PER_PAGE + index + 1}</td>
                      <td>{e.date}</td>
                      <td style={{ fontWeight: 600 }}>{e.work_name || "—"}</td>
                      <td><span className={styles.trunc} title={e.description}>{e.description}</span></td>
                      <td>
                        <span className={styles.badge} style={{ background: "#f1f5f9", color: "#334155" }}>
                          {e.payment_type || "Cash"}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {e.currency === "AED" ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                            <DirhamIcon size={12} />
                            {Number(e.amount || 0).toLocaleString()}
                          </span>
                        ) : (
                          `${e.currency} ${Number(e.amount || 0).toLocaleString()}`
                        )}
                      </td>
                      <td>
                        {imgUrl ? (
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                            onClick={() => setPreviewImage(imgUrl)}
                            title="View Receipt"
                          >
                            <Eye size={12} /> View
                          </button>
                        ) : (
                          <span className={styles.muted}>No Image</span>
                        )}
                      </td>
                      <td>
                        <div className={styles.actionBtns}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                            onClick={() => openFormModal(e)}
                          >
                            <Edit size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.danger} ${styles.sm}`}
                            onClick={() => setDeleteTarget(e)}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {expenses.length > ITEMS_PER_PAGE && (
              <div className={styles.paginationWrapper}>
                <PagePagination
                  currentPage={expensePage}
                  totalPages={Math.ceil(expenses.length / ITEMS_PER_PAGE)}
                  itemsPerPage={ITEMS_PER_PAGE}
                  totalItems={expenses.length}
                  onPageChange={setExpensePage}
                />
              </div>
            )}
          </>
        )}
      </div>       {/* Add / Edit Overlay Modal */}
      {showFormModal && (
        <div className={styles.overlay} onClick={() => setShowFormModal(false)}>
          <div className={styles.modal} style={{ maxWidth: 680, width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>{editTarget ? "Edit Expense" : "Add Expense"}</h3>
              <button className={styles.modalClose} onClick={() => setShowFormModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className={styles.modalFormGrid}>
              <Input
                type="date"
                label="Date *"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
              <div className={styles.formGroup}>
                <label className={styles.fieldLabelCommon}>Payment Type *</label>
                <select className={styles.selectFormCommon} value={formPaymentType} onChange={(e) => setFormPaymentType(e.target.value)}>
                  <option value="Cash">Cash</option>
                  <option value="Online">Online</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div className={styles.formGroup} style={{ gridColumn: "span 2" }}>
                <label className={styles.fieldLabelCommon}>Category (Work Name) *</label>
                <select 
                  className={styles.selectFormCommon} 
                  required 
                  value={formWorkName} 
                  onChange={(e) => setFormWorkName(e.target.value)}
                >
                  <option value="">Select Category...</option>
                  {EXPENSE_CATEGORIES.map((cat, idx) => (
                    <optgroup key={idx} label={cat.label}>
                      {cat.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <Input
                type="number"
                label="Amount *"
                required
                min="0.01"
                step="any"
                placeholder="0.00"
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
              />
              <div className={styles.formGroup}>
                <label className={styles.fieldLabelCommon}>Currency *</label>
                <select className={styles.selectFormCommon} value={formCurrency} onChange={(e) => setFormCurrency(e.target.value)}>
                  <option value="AED">AED</option>
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <Textarea
                label={
                  <>
                    Description <span style={{ fontWeight: 400, textTransform: "none", color: "#94a3b8" }}>(optional)</span>
                  </>
                }
                placeholder="Expense description..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                rows={4}
              />
              <div className={styles.formGroup}>
                <label className={styles.fieldLabelCommon}>Receipt Bill Image (optional)</label>
                <ImageUpload
                  key={editTarget?.id || "new"}
                  initialImage={editTarget?.bill_image_url ? getImageUrl(editTarget.bill_image_url) : null}
                  onChange={(file) => setFormFile(file)}
                />
              </div>
              <div className={styles.modalFoot} style={{ gridColumn: "span 2", marginTop: 10 }}>
                <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={() => setShowFormModal(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={saving}>
                  {saving ? <RefreshCw size={13} className="animate-spin" /> : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Receipt Image Preview Modal */}
      {previewImage && (
        <div className={styles.overlay} onClick={() => setPreviewImage(null)} style={{ background: "rgba(0,0,0,0.85)" }}>
          <div
            className={styles.modal}
            style={{ maxWidth: 650, background: "transparent", boxShadow: "none", textAlign: "center", position: "relative" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.modalClose}
              style={{ position: "absolute", top: -40, right: 0, background: "#fff", border: "none" }}
              onClick={() => setPreviewImage(null)}
            >
              <X size={16} />
            </button>
            <img src={previewImage} alt="Receipt Preview" style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain", border: "1px solid #fff" }} />
          </div>
        </div>
      )}

      {/* Unified Project Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Expense"
          description={
            <p>
              Are you sure you want to delete this expense of <strong>{deleteTarget.currency} {parseFloat(deleteTarget.amount).toLocaleString()}</strong>? This action cannot be undone.
            </p>
          }
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteConfirm}
          isLoading={deleting}
        />
      )}
    </div>
  );
}
