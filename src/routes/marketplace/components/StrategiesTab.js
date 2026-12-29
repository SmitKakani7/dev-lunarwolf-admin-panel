"use client";
import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import PagePagination from "@/components/pagePagination";
import DeleteModal from "@/components/deleteModal";
import NoDataFound from "@/components/noDataFound";
import {
  getAdminCategories,
  getAdminStrategies,
  updateAdminStrategyStatus,
  deleteAdminStrategy,
} from "@/api/marketplace";
import {
  computeFinalPrice,
  formatPrice,
  extractPaginatedData,
} from "@/utils/marketplaceHelpers";
import StrategyWizardModal from "./StrategyWizardModal";
import styles from "../marketplace.module.scss";

const ITEMS_PER_PAGE = 9;

export default function StrategiesTab() {
  const [strategies, setStrategies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showWizard, setShowWizard] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await getAdminCategories({ page: 1, limit: 100 });
      const data = extractPaginatedData(res);
      setCategories(data.items);
    } catch {
      // Non-blocking for strategy grid load
    }
  }, []);

  const loadStrategies = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: ITEMS_PER_PAGE };
      if (debouncedSearch) params.search = debouncedSearch;
      if (categoryFilter !== "ALL") params.category_id = categoryFilter;
      if (statusFilter === "active") params.is_active = true;
      if (statusFilter === "inactive") params.is_active = false;

      const res = await getAdminStrategies(params);
      const data = extractPaginatedData(res);
      setStrategies(data.items);
      setTotal(data.total);
    } catch (err) {
      if (err?.status === 403) {
        toast.error("Access denied: You don't have marketplace permission.");
      } else {
        toast.error(err?.message || "Failed to load strategies.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, categoryFilter, statusFilter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadStrategies();
  }, [loadStrategies]);

  const handleToggleActive = async (strategy) => {
    if (!strategy?.id || togglingId) return;
    const nextActive = !(strategy.is_active !== false);
    setTogglingId(strategy.id);
    try {
      await updateAdminStrategyStatus(strategy.id, nextActive);
      setStrategies((prev) =>
        prev.map((item) =>
          item.id === strategy.id ? { ...item, is_active: nextActive } : item
        )
      );
      toast.success(
        nextActive
          ? "Strategy activated and visible in Marketplace."
          : "Strategy deactivated and hidden from Marketplace."
      );
    } catch (err) {
      toast.error(err?.message || "Failed to update strategy status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await deleteAdminStrategy(deleteTarget.id);
      toast.success(res?.message || "Strategy deleted successfully.");
      setDeleteTarget(null);
      await loadStrategies();
    } catch (err) {
      toast.error(err?.message || "Failed to delete strategy.");
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  return (
    <div className={styles.contentWrap}>
      {/* Filter Card */}
      <div className={styles.filterCard}>
        <div className={styles.filterRow}>
          <div className={`${styles.filterGroup} ${styles.filterGrow}`}>
            <label htmlFor="mp-strat-search">Search Strategies</label>
            <div className={styles.searchWrap}>
              <Search size={15} />
              <input
                id="mp-strat-search"
                type="text"
                className={styles.input}
                placeholder="Search by strategy name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="mp-strat-cat">Category</label>
            <select
              id="mp-strat-cat"
              className={styles.select}
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="mp-strat-status">Status</label>
            <select
              id="mp-strat-status"
              className={styles.select}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className={styles.filterActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => {
                loadCategories();
                loadStrategies();
              }}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => {
                loadCategories();
                setEditTarget(null);
                setShowWizard(true);
              }}
            >
              <Plus size={15} /> Add Strategy
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className={styles.strategiesGrid}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={styles.skeletonCard}>
              <div className={styles.skeletonMedia} />
              <div className={styles.skeletonLines}>
                <div className={styles.skeletonBar} style={{ width: "65%" }} />
                <div className={styles.skeletonBar} style={{ width: "90%", height: 11 }} />
                <div className={styles.skeletonBar} style={{ width: "45%", height: 28, marginTop: 8 }} />
              </div>
            </div>
          ))}
        </div>
      ) : strategies.length === 0 ? (
        <div className={styles.emptyGridBox}>
          <NoDataFound
            message="No strategies found"
            description="Create your first marketplace strategy or adjust your filters."
          />
        </div>
      ) : (
        <div className={styles.strategiesGrid}>
          {strategies.map((strategy) => {
            const plans = Array.isArray(strategy.plans) ? strategy.plans : [];
            const isActive = strategy.is_active !== false;
            const categoryName = strategy.category?.name || "Uncategorized";
            const videoCount = Array.isArray(strategy.tutorial_video_links)
              ? strategy.tutorial_video_links.filter((v) => v?.url).length
              : 0;

            return (
              <div
                key={strategy.id}
                className={`${styles.strategyCard} ${
                  !isActive ? styles.strategyCardInactive : ""
                }`}
              >
                {/* Media */}
                <div className={styles.cardMedia}>
                  {strategy.image_url ? (
                    <img
                      src={strategy.image_url}
                      alt={strategy.strategy_name}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className={styles.mediaPlaceholder}>
                      <ImageIcon size={28} />
                      <span>No cover image</span>
                    </div>
                  )}

                  <div className={styles.badgeRowTop}>
                    <span className={styles.categoryBadge}>{categoryName}</span>
                    {strategy.execution_type && (
                      <span className={styles.execBadge}>
                        {strategy.execution_type}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className={styles.cardBody}>
                  <h3 className={styles.cardTitle}>{strategy.strategy_name}</h3>
                  {strategy.short_description && (
                    <p className={styles.cardDesc}>{strategy.short_description}</p>
                  )}

                  <div className={styles.cardMetaRow}>
                    {strategy.meta_no_required && (
                      <span className={styles.metaTag}>Meta # Required</span>
                    )}
                    {videoCount > 0 && (
                      <span className={styles.metaTag} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Video size={11} /> {videoCount} {videoCount === 1 ? "Video" : "Videos"}
                      </span>
                    )}
                  </div>

                  {/* Plan Price Pills */}
                  {plans.length > 0 ? (
                    <div className={styles.planPillsGrid}>
                      {plans.slice(0, 4).map((plan, pIdx) => {
                        const mrp = Number(plan.mrp ?? plan.price ?? 0);
                        const discount = Number(plan.discount_percent ?? 0);
                        const finalVal =
                          plan.final_price !== undefined && plan.final_price !== null
                            ? Number(plan.final_price)
                            : computeFinalPrice(mrp, discount);

                        return (
                          <div key={plan.id || pIdx} className={styles.planPill}>
                            <div className={styles.planPillTop}>
                              <span>{plan.plan_name}</span>
                              <span className={styles.planPillPrice}>
                                {formatPrice(finalVal)}
                              </span>
                            </div>
                            <div className={styles.planPillMeta}>
                              <span className={discount > 0 ? styles.strikePrice : undefined}>
                                {formatPrice(mrp)}
                              </span>
                              {discount > 0 && (
                                <span className={styles.discountTag}>-{discount}%</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={styles.emptyPlansHint}>No plans configured</div>
                  )}
                </div>

                {/* Footer */}
                <div className={styles.cardFooter}>
                  <div className={styles.toggleWrap}>
                    <label
                      className={styles.switchLabel}
                      title={isActive ? "Active (visible to users)" : "Inactive (hidden)"}
                    >
                      <input
                        type="checkbox"
                        checked={isActive}
                        disabled={togglingId === strategy.id}
                        onChange={() => handleToggleActive(strategy)}
                      />
                      <span className={styles.slider} />
                    </label>
                    <span>{isActive ? "Active" : "Inactive"}</span>
                  </div>

                  <div className={styles.actionsRow}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title="Edit Strategy"
                      onClick={() => {
                        loadCategories();
                        setEditTarget(strategy);
                        setShowWizard(true);
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                      title="Delete Strategy"
                      onClick={() => setDeleteTarget(strategy)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > 0 && (
        <PagePagination
          currentPage={page}
          totalPages={totalPages}
          itemsPerPage={ITEMS_PER_PAGE}
          totalItems={total}
          onPageChange={setPage}
          disabled={loading}
        />
      )}

      {/* 2-Step Wizard Modal */}
      {showWizard && (
        <StrategyWizardModal
          editTarget={editTarget}
          categories={categories}
          onClose={() => {
            setShowWizard(false);
            setEditTarget(null);
          }}
          onSaved={async () => {
            setShowWizard(false);
            setEditTarget(null);
            await loadStrategies();
          }}
        />
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Strategy"
          description={
            <p style={{ margin: 0 }}>
              Are you sure you want to delete{" "}
              <strong>&ldquo;{deleteTarget.strategy_name}&rdquo;</strong>? This will remove it from the marketplace listing.
            </p>
          }
          isLoading={deleting}
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
          onDelete={handleDeleteConfirm}
        />
      )}
    </div>
  );
}
