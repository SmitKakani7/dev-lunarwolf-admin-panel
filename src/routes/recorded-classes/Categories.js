"use client";

import { useState } from "react";
import { FolderOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import { createCategory, deleteCategory, getCategories, updateCategory } from "@/api/recordedClasses";
import { useLoad } from "@/hooks/useLoad";
import { BackLink, ConfirmDialog, DataTable, Field, PageHeading } from "@/routes/lunar-arena/components";
import { Badge, LoadError, Loading } from "./ui";
import { classesPath } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";

const ACTIVE = { label: "Active", tone: "success" };
const HIDDEN = { label: "Inactive", tone: "neutral" };

function CategoryDialog({ category, onClose, onSaved }) {
  const [name, setName] = useState(category?.name || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      if (category) await updateCategory(category.id, { name: name.trim() });
      else await createCategory({ name: name.trim() });
      toast.success(category ? "Category renamed" : "Category added");
      onSaved();
    } catch (failure) {
      setError(failure.code === "DUPLICATE_RECORD" ? "This category already exists." : failure.fields.name || failure.message);
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog title={category ? "Rename category" : "Add category"} description="Students see this name in the class catalog."
      onClose={onClose} onConfirm={save} confirmLabel={saving ? "Saving…" : "Save"} disabled={saving || !name.trim()}>
      <Field name="category-name" label="Name" error={error}>
        <input id="category-name" value={name} onChange={event => setName(event.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}

export default function Categories() {
  const { data, error, reload } = useLoad("categories", getCategories);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function setActive(category, isActive) {
    setBusy(true);
    try {
      await updateCategory(category.id, { is_active: isActive });
      toast.success(isActive ? "Category activated" : "Category deactivated");
      setDeleting(null);
      await reload();
    } catch (failure) {
      toast.error(failure.message);
    }
    setBusy(false);
  }

  async function remove() {
    if (deleting.inUse) {
      setActive(deleting.category, false);
      return;
    }
    setBusy(true);
    try {
      await deleteCategory(deleting.category.id);
      toast.success("Category deleted");
      setDeleting(null);
      await reload();
    } catch (failure) {
      if (failure.code === "CATEGORY_IN_USE") setDeleting({ ...deleting, inUse: true });
      else toast.error(failure.message);
    }
    setBusy(false);
  }

  const columns = [
    { key: "name", label: "Name" },
    { key: "is_active", label: "Status", nowrap: true, render: item => <Badge item={item.is_active === false ? HIDDEN : ACTIVE} /> },
    { key: "actions", label: "Actions", align: "right", nowrap: true, render: item => (
      <div className={arena.actionsEnd}>
        <button type="button" className={arena.secondary} aria-label={"Rename " + item.name} onClick={() => setEditing({ category: item })}>Rename</button>
        <button type="button" className={arena.secondary} disabled={busy}
          aria-label={(item.is_active === false ? "Activate " : "Deactivate ") + item.name}
          onClick={() => setActive(item, item.is_active === false)}>{item.is_active === false ? "Activate" : "Deactivate"}</button>
        <button type="button" className={arena.danger} aria-label={"Delete " + item.name} onClick={() => setDeleting({ category: item })}>Delete</button>
      </div>
    ) }
  ];

  return (
    <>
      <BackLink href={classesPath}>All classes</BackLink>
      <PageHeading icon={FolderOpen} title="Class categories" subtitle="Inactive categories are hidden from students."
        actions={<button type="button" className={arena.primary} data-arena-focus onClick={() => setEditing({})}><Plus size={17} aria-hidden="true" /> Add category</button>} />
      <section className={arena.tablePanel} aria-label="Category list">
        {!data && (error ? <LoadError error={error} onRetry={reload} /> : <Loading label="Loading categories" />)}
        {data && <DataTable columns={columns} rows={data} label="Categories" empty="No categories yet." />}
      </section>
      {editing && <CategoryDialog category={editing.category} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {deleting && (
        <ConfirmDialog
          title={deleting.inUse ? "This category is in use" : "Delete " + deleting.category.name + "?"}
          description={deleting.inUse ? "A class uses it, so it cannot be deleted. You can deactivate it, which hides it from students." : "This cannot be undone."}
          onClose={() => setDeleting(null)} onConfirm={remove} disabled={busy} danger={!deleting.inUse}
          confirmLabel={deleting.inUse ? "Deactivate" : "Delete category"}
        />
      )}
    </>
  );
}
