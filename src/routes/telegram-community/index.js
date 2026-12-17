"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import DeleteModal from "@/components/deleteModal";
import PagePagination from "@/components/pagePagination";
import {
  fetchAllCommunities,
  createCommunity,
  updateCommunity,
  deleteCommunity,
} from "@/api/communities";
import TelegramCommunitiesGrid from "./components/TelegramCommunitiesGrid";
import TelegramCommunityModal from "./components/TelegramCommunityModal";
import TelegramCommunityViewModal from "./components/TelegramCommunityViewModal";
import styles from "./telegramCommunity.module.scss";

export default function TelegramCommunityPage() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const limit = 6;

  const [showFormModal, setShowFormModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCommunities = useCallback(async () => {
    try {
      setLoading(true);
      const list = await fetchAllCommunities();
      setCommunities(list);
    } catch (err) {
      toast.error(err?.message || "Failed to load communities.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCommunities();
  }, [loadCommunities]);

  const platforms = useMemo(() => {
    const map = new Map();
    communities.forEach((c) => {
      const p = String(c.platform || "").trim();
      if (p && !map.has(p.toLowerCase())) {
        map.set(p.toLowerCase(), p);
      }
    });
    return Array.from(map.values());
  }, [communities]);

  const filteredCommunities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return communities.filter((item) => {
      const matchesSearch =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.platform?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.link?.toLowerCase().includes(q);

      const matchesPlatform =
        platformFilter === "All" ||
        String(item.platform || "").trim().toLowerCase() === platformFilter.toLowerCase();

      const isActive = item.is_active !== false;
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "active" && isActive) ||
        (statusFilter === "inactive" && !isActive);

      return matchesSearch && matchesPlatform && matchesStatus;
    });
  }, [communities, searchTerm, platformFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCommunities.length / limit));
  const safePage = Math.min(page, totalPages);

  const paginatedCommunities = useMemo(() => {
    const start = (safePage - 1) * limit;
    return filteredCommunities.slice(start, start + limit);
  }, [filteredCommunities, safePage, limit]);

  const handleOpenCreateModal = () => {
    setEditTarget(null);
    setShowFormModal(true);
  };

  const handleOpenEditModal = (community) => {
    setEditTarget(community);
    setShowFormModal(true);
  };

  const handleSaveCommunity = async (payload) => {
    if (editTarget) {
      if (!payload || Object.keys(payload).length === 0) {
        toast.info("No changes to save.");
        setShowFormModal(false);
        setEditTarget(null);
        return;
      }
      try {
        setSaving(true);
        const res = await updateCommunity(editTarget.id, payload);
        if (res?.data) {
          setCommunities((prev) =>
            prev.map((item) => (item.id === editTarget.id ? res.data : item))
          );
        } else {
          await loadCommunities();
        }
        toast.success(res?.message || "Community updated successfully");
        setShowFormModal(false);
        setEditTarget(null);
      } catch (err) {
        toast.error(err?.message || "Failed to update community.");
      } finally {
        setSaving(false);
      }
      return;
    }

    try {
      setSaving(true);
      const res = await createCommunity(payload);
      if (res?.data) {
        setCommunities((prev) => [...prev, res.data]);
      } else {
        await loadCommunities();
      }
      toast.success(res?.message || "Community added successfully");
      setShowFormModal(false);
      setEditTarget(null);
    } catch (err) {
      toast.error(err?.message || "Failed to add community.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCommunity = async () => {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      const res = await deleteCommunity(deleteTarget.id);
      setCommunities((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success(res?.message || "Community deleted successfully");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.message || "Failed to delete community.");
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleActive = async (community) => {
    if (!community?.id || togglingId) return;
    const nextActive = !(community.is_active !== false);
    try {
      setTogglingId(community.id);
      const res = await updateCommunity(community.id, { is_active: nextActive });
      if (res?.data) {
        setCommunities((prev) =>
          prev.map((item) => (item.id === community.id ? res.data : item))
        );
      } else {
        setCommunities((prev) =>
          prev.map((item) =>
            item.id === community.id ? { ...item, is_active: nextActive } : item
          )
        );
      }
      toast.success(nextActive ? "Community shown on landing page." : "Community hidden from landing page.");
    } catch (err) {
      toast.error(err?.message || "Failed to update status.");
    } finally {
      setTogglingId(null);
    }
  };

  const hasActiveFilters = Boolean(
    searchTerm.trim() || platformFilter !== "All" || statusFilter !== "All"
  );

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Our Communities</h1>
          <p className={styles.pageSubtitle}>
            Manage community cards (Telegram, Discord, etc.), features, invite links, and landing page visibility
          </p>
        </div>
        <button type="button" className={styles.btnPrimary} onClick={handleOpenCreateModal}>
          <Plus size={16} /> Add Community
        </button>
      </div>

      <div className={styles.contentWrap}>
        {/* Filter Card */}
        <div className={styles.filterCard}>
          <div className={styles.filterRow}>
            <div className={styles.filterGroup}>
              <label>SEARCH COMMUNITY</label>
              <input
                type="text"
                className={styles.input}
                placeholder="Search title, platform, description..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                style={{ width: 250 }}
              />
            </div>

            <div className={styles.filterGroup}>
              <label>PLATFORM</label>
              <select
                className={styles.select}
                value={platformFilter}
                onChange={(e) => {
                  setPlatformFilter(e.target.value);
                  setPage(1);
                }}
                style={{ width: 160 }}
              >
                <option value="All">All Platforms</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterGroup}>
              <label>STATUS</label>
              <select
                className={styles.select}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                style={{ width: 140 }}
              >
                <option value="All">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Hidden Only</option>
              </select>
            </div>

            <div className={styles.mlAuto}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={loadCommunities}
                disabled={loading}
              >
                <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Cards Grid */}
        <TelegramCommunitiesGrid
          loading={loading}
          communities={paginatedCommunities}
          togglingId={togglingId}
          onView={setViewTarget}
          onEdit={handleOpenEditModal}
          onDelete={setDeleteTarget}
          onOpenCreate={handleOpenCreateModal}
          onToggleActive={handleToggleActive}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Pagination Footer */}
        <PagePagination
          currentPage={safePage}
          totalPages={totalPages}
          itemsPerPage={limit}
          totalItems={filteredCommunities.length}
          onPageChange={setPage}
        />
      </div>

      {/* Add / Edit Modal */}
      {showFormModal && (
        <TelegramCommunityModal
          editTarget={editTarget}
          saving={saving}
          onClose={() => {
            setShowFormModal(false);
            setEditTarget(null);
          }}
          onSubmit={handleSaveCommunity}
        />
      )}

      {/* View Details Modal */}
      {viewTarget && (
        <TelegramCommunityViewModal
          community={viewTarget}
          onClose={() => setViewTarget(null)}
          onEdit={handleOpenEditModal}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Community"
          description={`Are you sure you want to delete "${deleteTarget.title || deleteTarget.platform}"? This action cannot be undone.`}
          isLoading={deleting}
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
          onDelete={handleDeleteCommunity}
        />
      )}
    </div>
  );
}
