"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus } from "lucide-react";
import { toast } from "sonner";
import { deleteLesson, deleteSection, reorderLessons, reorderSections } from "@/api/recordedClasses";
import { ConfirmDialog, EmptyState } from "@/routes/lunar-arena/components";
import LessonDialog from "./LessonDialog";
import SectionDialog from "./SectionDialog";
import { Badge } from "./ui";
import { formatDuration, moveItem } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

const HIDDEN = { label: "Hidden", tone: "neutral" };
const PREVIEW = { label: "Free preview", tone: "info" };

/** Handle to drag, and buttons that do the same from the keyboard. */
function MoveControls({ label, index, count, disabled, onMove }) {
  return (
    <>
      <span className={styles.handle} title="Drag to reorder" aria-hidden="true"><GripVertical size={16} /></span>
      <button type="button" className={arena.iconButton} aria-label={"Move up: " + label} disabled={disabled || index === 0} onClick={() => onMove(index - 1)}>
        <ArrowUp size={15} aria-hidden="true" />
      </button>
      <button type="button" className={arena.iconButton} aria-label={"Move down: " + label} disabled={disabled || index === count - 1} onClick={() => onMove(index + 1)}>
        <ArrowDown size={15} aria-hidden="true" />
      </button>
    </>
  );
}

export default function Curriculum({ item, reload }) {
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  // What is being dragged: a section, or a lesson inside its own section.
  const [dragged, setDragged] = useState(null);
  const sections = item.sections || [];

  async function run(task, success) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      if (success) toast.success(success);
    } catch (failure) {
      toast.error(failure.message);
    }
    setDialog(null);
    await reload();
    setBusy(false);
  }

  function move(list, from, to, save) {
    const next = moveItem(list, from, to);
    if (next !== list) run(() => save(next.map(entry => entry.id)), "Order saved");
  }

  const moveSection = (from, to) => move(sections, from, to, ids => reorderSections(item.id, ids));
  const moveLesson = (section, from, to) => move(section.lessons, from, to, ids => reorderLessons(item.id, section.id, ids));

  /** Drag handlers for one entry. `group` keeps lessons inside their own section. */
  const dragProps = (group, index, onDrop) => ({
    draggable: !busy,
    "data-dragging": dragged?.group === group && dragged.index === index ? true : undefined,
    onDragStart: event => {
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "");
      setDragged({ group, index });
    },
    onDragEnd: () => setDragged(null),
    onDragOver: event => {
      if (dragged?.group === group) event.preventDefault();
    },
    onDrop: event => {
      if (dragged?.group !== group) return;
      event.preventDefault();
      event.stopPropagation();
      setDragged(null);
      onDrop(dragged.index, index);
    }
  });

  const close = () => setDialog(null);
  const saved = async () => {
    setDialog(null);
    await reload();
  };

  return (
    <>
      <div className={arena.actionsEnd}>
        <button type="button" className={arena.primary} onClick={() => setDialog({ type: "section" })}><Plus size={16} aria-hidden="true" /> Add section</button>
      </div>
      {sections.length === 0 && <EmptyState title="No sections yet.">Add a section first, then put lessons in it.</EmptyState>}
      {sections.map((section, sectionIndex) => {
        const lessons = section.lessons || [];
        return (
          <section key={section.id} className={styles.section} aria-label={section.title} {...dragProps("sections", sectionIndex, moveSection)}>
            <div className={styles.row}>
              <MoveControls label={section.title} index={sectionIndex} count={sections.length} disabled={busy} onMove={to => moveSection(sectionIndex, to)} />
              <h3>{section.title}</h3>
              {section.is_active === false && <Badge item={HIDDEN} />}
              <button type="button" className={arena.secondary} aria-label={"Add lesson to " + section.title} onClick={() => setDialog({ type: "lesson", section })}>
                <Plus size={15} aria-hidden="true" /> Add lesson
              </button>
              <button type="button" className={arena.secondary} aria-label={"Edit section " + section.title} onClick={() => setDialog({ type: "section", section })}>Edit</button>
              <button type="button" className={arena.danger} aria-label={"Delete section " + section.title} onClick={() => setDialog({ type: "delete", section })}>Delete</button>
            </div>
            {section.description && <p className={arena.muted}>{section.description}</p>}
            {lessons.length === 0 && <p className={arena.muted}>No lessons in this section.</p>}
            <ul>
              {lessons.map((lesson, index) => (
                <li key={lesson.id} className={styles.row + " " + styles.lesson} {...dragProps(section.id, index, (from, to) => moveLesson(section, from, to))}>
                  <MoveControls label={lesson.title} index={index} count={lessons.length} disabled={busy} onMove={to => moveLesson(section, index, to)} />
                  <strong>{lesson.title}</strong>
                  {lesson.is_free_preview && <Badge item={PREVIEW} />}
                  {lesson.is_active === false && <Badge item={HIDDEN} />}
                  <span className={arena.muted}>{formatDuration(lesson.duration_seconds)}</span>
                  <button type="button" className={arena.secondary} aria-label={"Edit lesson " + lesson.title} onClick={() => setDialog({ type: "lesson", section, lesson })}>Edit</button>
                  <button type="button" className={arena.danger} aria-label={"Delete lesson " + lesson.title} onClick={() => setDialog({ type: "delete", section, lesson })}>Delete</button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {dialog?.type === "section" && <SectionDialog classId={item.id} section={dialog.section} onClose={close} onSaved={saved} />}
      {dialog?.type === "lesson" && <LessonDialog classId={item.id} section={dialog.section} lesson={dialog.lesson} onClose={close} onSaved={saved} />}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title={"Delete " + (dialog.lesson || dialog.section).title + "?"}
          description={dialog.lesson ? "The lesson and its files leave the class. This cannot be undone." : "The section and its lessons leave the class. This cannot be undone."}
          confirmLabel={dialog.lesson ? "Delete lesson" : "Delete section"} danger disabled={busy} onClose={close}
          onConfirm={() => (dialog.lesson
            ? run(() => deleteLesson(item.id, dialog.section.id, dialog.lesson.id), "Lesson deleted")
            : run(() => deleteSection(item.id, dialog.section.id), "Section deleted"))}
        />
      )}
    </>
  );
}
