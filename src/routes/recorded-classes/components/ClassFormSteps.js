"use client";
import React, { useState } from "react";
import { LEVELS } from "../constants";
import { Field, SelectInput, TextArea, TextInput, Toggle } from "../shared/fields";
import { PlusIcon } from "../shared/icons";
import { ActionButton } from "../shared/ui";
import { formatLevel, formatPrice } from "../utils/format";
import FileUpload from "./FileUpload";
import adminStyles from "../styles/admin.module.scss";
import styles from "../styles/classForm.module.scss";

const parseTags = (text) => [
  ...new Set(
    text
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  ),
];

export function BasicsStep({ form, errors, set, categories, onAddCategory }) {
  const [tagsText, setTagsText] = useState(() => form.tags.join(", "));
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const categoryOptions = (categories.data || [])
    .filter(({ id, is_active: isActive }) => isActive || id === form.category_id)
    .map(({ id, name }) => ({ value: id, label: name }));
  const hasNoCategory = categories.data && !categoryOptions.length;

  return (
    <>
      <Field label="Class title" error={errors.title} isRequired>
        <TextInput
          value={form.title}
          onChange={set("title")}
          maxLength={120}
          placeholder="Forex for beginners"
        />
      </Field>
      <Field
        label="Short description"
        error={errors.short_description}
        hint="One line, shown on the class card."
        isRequired
      >
        <TextInput value={form.short_description} onChange={set("short_description")} maxLength={250} />
      </Field>
      <Field
        label="Full description"
        error={errors.description}
        hint="What students will learn. At least 30 characters."
        isRequired
      >
        <TextArea value={form.description} onChange={set("description")} rows={5} maxLength={10000} />
      </Field>
      <div className={adminStyles.fieldRow}>
        <div className={styles.categoryField}>
          <Field
            label="Category"
            error={errors.category_id || categories.error?.message}
            hint={hasNoCategory ? "Add your first category to continue." : undefined}
            isRequired
          >
            <SelectInput
              value={form.category_id}
              onChange={set("category_id")}
              options={categoryOptions}
              disabled={!categories.data}
              placeholder={categories.loading ? "Loading…" : "Choose"}
            />
          </Field>
          {categories.error ? (
            <ActionButton size="small" variant="ghost" onClick={() => categories.reload()}>
              Try again
            </ActionButton>
          ) : (
            <ActionButton size="small" variant="ghost" onClick={onAddCategory}>
              <PlusIcon size={14} />
              New category
            </ActionButton>
          )}
        </div>
        <Field label="Level" error={errors.level} isRequired>
          <SelectInput
            value={form.level}
            onChange={set("level")}
            options={LEVELS.map((level) => ({ value: level, label: formatLevel(level) }))}
            placeholder="Choose"
          />
        </Field>
      </div>
      <div className={adminStyles.fieldRow}>
        <Field label="Instructor name" error={errors.instructor_name} isRequired>
          <TextInput value={form.instructor_name} onChange={set("instructor_name")} maxLength={80} />
        </Field>
        <Field label="Language" error={errors.language} isRequired>
          <TextInput value={form.language} onChange={set("language")} maxLength={40} placeholder="English" />
        </Field>
      </div>
      <details
        className={styles.more}
        open={isMoreOpen || Boolean(errors.slug || errors.tags)}
        onToggle={(event) => setIsMoreOpen(event.currentTarget.open)}
      >
        <summary>More options: tags and class link</summary>
        <div className={styles.moreBody}>
          <Field label="Tags" error={errors.tags} hint="Separate tags with commas. Up to 10.">
            <TextInput
              value={tagsText}
              onChange={(text) => {
                setTagsText(text);
                set("tags")(parseTags(text));
              }}
              placeholder="forex, basics"
            />
          </Field>
          <Field
            label="Link name"
            error={errors.slug}
            hint="The last part of the class link. Leave empty to make it from the title."
          >
            <TextInput
              value={form.slug}
              onChange={set("slug")}
              maxLength={140}
              placeholder="forex-for-beginners"
            />
          </Field>
        </div>
      </details>
    </>
  );
}

export function MediaStep({ cls, form, initialForm, errors, set, setBusy }) {
  return (
    <>
      <p className={styles.stepIntro}>
        A class needs a cover image before it can be published. You can also add it later.
      </p>
      <div className={adminStyles.fieldRow}>
        <FileUpload
          kind="thumbnail"
          label="Cover image"
          currentUrl={cls?.thumbnail_url}
          hasFile={Boolean(
            form.thumbnail_path ||
            (cls?.thumbnail_url && form.thumbnail_path === initialForm.thumbnail_path),
          )}
          error={errors.thumbnail_path}
          onUploaded={({ path }) => set("thumbnail_path")(path)}
          onBusyChange={setBusy("thumbnail")}
        />
        <FileUpload
          kind="preview-video"
          label="Trailer video (optional)"
          currentUrl={cls?.preview_video_url}
          hasFile={Boolean(form.preview_video_path)}
          error={errors.preview_video_path}
          onUploaded={({ path }) => set("preview_video_path")(path)}
          onRemove={() => set("preview_video_path")("")}
          onBusyChange={setBusy("preview")}
        />
      </div>
    </>
  );
}

function PricePreview({ form }) {
  const finalPrice = String(form.discount_price).trim() !== "" ? form.discount_price : form.price;
  if (String(finalPrice).trim() === "" || Number.isNaN(Number(finalPrice))) return null;
  return <p className={adminStyles.pricePreview}>{`Students pay ${formatPrice(finalPrice)} USD`}</p>;
}

export function PriceStep({ form, errors, set }) {
  return (
    <>
      <Toggle
        label="Free class"
        hint="Students can join without paying."
        checked={form.is_free}
        onChange={set("is_free")}
      />
      {!form.is_free && (
        <>
          <div className={adminStyles.fieldRow}>
            <Field label="Price (USD)" error={errors.price} isRequired>
              <TextInput value={form.price} onChange={set("price")} inputMode="decimal" placeholder="49" />
            </Field>
            <Field label="Discount price (USD, optional)" error={errors.discount_price}>
              <TextInput value={form.discount_price} onChange={set("discount_price")} inputMode="decimal" />
            </Field>
          </div>
          <PricePreview form={form} />
        </>
      )}
      <Toggle
        label="Lifetime access"
        hint="Turn off to end access after a number of days."
        checked={form.is_lifetime}
        onChange={set("is_lifetime")}
      />
      {!form.is_lifetime && (
        <Field label="Days of access" error={errors.access_duration_days} isRequired>
          <TextInput
            value={form.access_duration_days}
            onChange={set("access_duration_days")}
            inputMode="numeric"
            placeholder="365"
          />
        </Field>
      )}
      <Toggle
        label="Featured"
        hint="Shown at the top of the catalog."
        checked={form.is_featured}
        onChange={set("is_featured")}
      />
    </>
  );
}
