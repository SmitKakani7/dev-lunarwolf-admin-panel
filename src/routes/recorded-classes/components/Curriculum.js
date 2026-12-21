"use client";
import React, { useState } from "react";
import ConfirmModal from "../shared/ConfirmModal";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { useReorder } from "../hooks/useReorder";
import { PlusIcon, VideoIcon } from "../shared/icons";
import { ActionButton, StateMessage } from "../shared/ui";
import { useAdminClass } from "./ClassShell";
import CurriculumSection from "./CurriculumSection";
import LessonModal from "./LessonModal";
import PublishPanel from "./PublishPanel";
import SectionModal from "./SectionModal";
import styles from "../styles/admin.module.scss";

export default function Curriculum() {
  const { cls, refresh, reload, setCls } = useAdminClass();
  const [dialog, setDialog] = useState(null);
  const [isReordering, setIsReordering] = useState(false);
  const sections = cls.sections || [];

  const saveOrder = async (nextSections, request) => {
    setCls((prev) => ({ ...prev, sections: nextSections }));
    setIsReordering(true);
    try {
      await request();
    } catch (failure) {
      toast.error(failure.message);
      // The order on screen may be wrong now, so load the real one.
      await reload();
    } finally {
      setIsReordering(false);
    }
  };

  const reorderSections = (next) =>
    saveOrder(next, () =>
      adminClassesApi.reorderSections(
        cls.id,
        next.map((section) => section.id),
      ),
    );
  const reorderLessons = (section, next) =>
    saveOrder(
      sections.map((item) => (item.id === section.id ? { ...item, lessons: next } : item)),
      () =>
        adminClassesApi.reorderLessons(
          cls.id,
          section.id,
          next.map((lesson) => lesson.id),
        ),
    );
  const sectionReorder = useReorder(sections, reorderSections, isReordering);

  const closeAndRefresh = () => {
    setDialog(null);
    refresh();
  };

  const confirmDelete = async () => {
    const { section, lesson } = dialog;
    setDialog((prev) => ({ ...prev, isBusy: true, error: "" }));
    try {
      if (lesson) await adminClassesApi.deleteLesson(cls.id, section.id, lesson.id);
      else await adminClassesApi.deleteSection(cls.id, section.id);
      toast.success(lesson ? "Lesson deleted" : "Section deleted");
      closeAndRefresh();
    } catch (failure) {
      const hint = failure.code === "LAST_LESSON" ? ` ${"Archive the class first."}` : "";
      setDialog((prev) => ({ ...prev, isBusy: false, error: `${failure.message}${hint}` }));
    }
  };

  const deleting = dialog?.type === "delete" ? dialog : null;

  return (
    <div className={styles.curriculumLayout}>
      <div className={styles.sections}>
        {sections.length === 0 && (
          <StateMessage
            icon={<VideoIcon size={24} />}
            title="No sections yet"
            text="A section is a chapter that groups lessons. Add one, then add video lessons to it."
          />
        )}
        {sections.map((section, index) => (
          <CurriculumSection
            key={section.id}
            section={section}
            index={index}
            count={sections.length}
            sectionReorder={sectionReorder}
            isBusy={isReordering}
            onReorderLessons={reorderLessons}
            open={setDialog}
          />
        ))}
        <ActionButton
          variant={sections.length ? "secondary" : "primary"}
          onClick={() => setDialog({ type: "section" })}
        >
          <PlusIcon size={16} />
          Add section
        </ActionButton>
      </div>
      <PublishPanel />

      {dialog?.type === "section" && (
        <SectionModal
          classId={cls.id}
          section={dialog.section}
          onClose={() => setDialog(null)}
          onSaved={closeAndRefresh}
        />
      )}
      {dialog?.type === "lesson" && (
        <LessonModal
          classId={cls.id}
          sectionId={dialog.section.id}
          lesson={dialog.lesson}
          onClose={() => setDialog(null)}
          onSaved={closeAndRefresh}
        />
      )}
      <ConfirmModal
        isOpen={Boolean(deleting)}
        onClose={() => setDialog(null)}
        onConfirm={confirmDelete}
        isLoading={Boolean(deleting?.isBusy)}
        title={deleting?.lesson ? "Delete lesson?" : "Delete section?"}
        description={
          deleting?.lesson
            ? "This cannot be undone."
            : "This also deletes the lessons in it. It cannot be undone."
        }
        itemLabel={deleting?.lesson?.title || deleting?.section?.title}
        errorMessage={deleting?.error}
        confirmText="Delete"
        loadingText="Working…"
        cancelText="Cancel"
      />
    </div>
  );
}
