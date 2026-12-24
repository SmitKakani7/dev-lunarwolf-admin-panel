"use client";
import React, { useState } from "react";
import styles from "../emails.module.scss";
import { Search, Plus, Inbox } from "lucide-react";
import TemplateCard from "./TemplateCard";
import TemplateFormModal from "./TemplateFormModal";
import TemplatePreviewModal from "./TemplatePreviewModal";
import DeleteModal from "@/components/deleteModal";

export default function EmailTemplatesTab({
  templates = [],
  loading = false,
  saving = false,
  deleting = false,
  searchTerm = "",
  onSearchChange,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onUseTemplateInCompose
}) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [deletingTemplate, setDeletingTemplate] = useState(null);

  // Dynamic categories list from real database records
  const categories = ["all", ...new Set(templates.map((t) => t.category).filter(Boolean))];

  // Filter templates by category
  const filteredTemplates = templates.filter((t) => {
    if (selectedCategory === "all") return true;
    return t.category === selectedCategory;
  });

  const handleOpenCreate = () => {
    setEditingTemplate(null);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (template) => {
    setEditingTemplate(template);
    setFormModalOpen(true);
  };

  const handleFormSave = async (data) => {
    if (editingTemplate) {
      const res = await onUpdateTemplate(editingTemplate.id, data);
      if (res?.success) setFormModalOpen(false);
    } else {
      const res = await onCreateTemplate(data);
      if (res?.success) setFormModalOpen(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deletingTemplate) {
      const res = await onDeleteTemplate(deletingTemplate.id);
      if (res?.success) setDeletingTemplate(null);
    }
  };

  return (
    <div className={styles.templatesTabWrapper}>
      {/* Top Main Heading & Actions Bar */}
      <div className={styles.templatesHeaderBar}>
        <div className={styles.headerTitleGroup}>
          <h1 className={styles.pageMainTitle}>Email Templates</h1>
          <p className={styles.pageMainSubtitle}>
            Manage your email templates and designs.
          </p>
        </div>

        <div className={styles.headerRightActions}>
          {/* Search Bar */}
          <div className={styles.searchBoxWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          {/* Create Template Button */}
          <button
            type="button"
            className={styles.createTemplateBtn}
            onClick={handleOpenCreate}
          >
            <Plus size={16} />
            <span>Create Template</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills (when multiple categories exist in database) */}
      {categories.length > 2 && (
        <div className={styles.categoryPillsRow}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${styles.categoryPillBtn} ${selectedCategory === cat ? styles.activePill : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === "all" ? "All Templates" : cat}
              <span className={styles.pillCount}>
                {cat === "all" ? templates.length : templates.filter((t) => t.category === cat).length}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Grid of Templates */}
      {loading ? (
        <div className={styles.loadingSkeletonGrid}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className={styles.skeletonCard} />
          ))}
        </div>
      ) : filteredTemplates.length > 0 ? (
        <div className={styles.templatesGrid}>
          {filteredTemplates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onEdit={handleOpenEdit}
              onDelete={(t) => setDeletingTemplate(t)}
              onPreview={(t) => setPreviewTemplate(t)}
              onUseInCompose={onUseTemplateInCompose}
            />
          ))}
        </div>
      ) : (
        <div className={styles.emptyStateBox}>
          <div className={styles.emptyIconCircle}>
            <Inbox size={32} color="var(--primary)" />
          </div>
          <h3>No templates found</h3>
          <p>
            {searchTerm
              ? `No email templates matched "${searchTerm}". Try a different keyword.`
              : "No email templates created yet. Click below to design your first email template."}
          </p>
          <div className={styles.emptyActions}>
            <button
              type="button"
              className={styles.primaryActionBtn}
              onClick={handleOpenCreate}
            >
              <Plus size={15} />
              <span>Create Template</span>
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <TemplateFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSave={handleFormSave}
        editData={editingTemplate}
        isLoading={saving}
      />

      {/* Quick Preview Modal */}
      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
          onEdit={(t) => {
            setPreviewTemplate(null);
            handleOpenEdit(t);
          }}
          onUseInCompose={onUseTemplateInCompose}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingTemplate && (
        <DeleteModal
          title="Delete Email Template"
          description={`Are you sure you want to permanently delete "${deletingTemplate.name}"? This action cannot be undone.`}
          onClose={() => setDeletingTemplate(null)}
          onDelete={handleConfirmDelete}
          isLoading={deleting}
        />
      )}
    </div>
  );
}
