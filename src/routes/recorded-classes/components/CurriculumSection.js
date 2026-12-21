"use client";
import React from "react";
import classNames from "classnames";
import { useReorder } from "../hooks/useReorder";
import { PlusIcon } from "../shared/icons";
import { Badge, ActionButton } from "../shared/ui";
import { formatDuration, formatLessonCount } from "../utils/format";
import ReorderControls from "./ReorderControls";
import styles from "../styles/admin.module.scss";

function LessonItem({ lesson, index, count, reorder, isBusy, onEdit, onDelete }) {
  return (
    <li
      className={classNames(styles.lessonItem, reorder.overIndex === index && styles.dropTarget)}
      {...reorder.getItemProps(index)}
    >
      <ReorderControls
        reorder={reorder}
        index={index}
        count={count}
        name={lesson.title}
        isDisabled={isBusy}
      />
      <span className={styles.itemText}>
        <strong>{lesson.title}</strong>
        <small>
          {formatDuration(lesson.duration_seconds)}
          {lesson.resources?.length > 0 && ` · ${`Downloads: ${lesson.resources.length}`}`}
        </small>
      </span>
      {lesson.is_free_preview && <Badge tone="info">Free preview</Badge>}
      {lesson.is_active === false && <Badge>Inactive</Badge>}
      <span className={styles.rowActions}>
        <ActionButton size="small" variant="secondary" onClick={onEdit}>
          Edit
        </ActionButton>
        <ActionButton size="small" variant="danger" onClick={onDelete}>
          Delete
        </ActionButton>
      </span>
    </li>
  );
}

/** One section with its lessons. `open` shows the matching dialog in the curriculum screen. */
export default function CurriculumSection({
  section,
  index,
  count,
  sectionReorder,
  isBusy,
  onReorderLessons,
  open,
}) {
  const lessons = section.lessons || [];
  const lessonReorder = useReorder(lessons, (next) => onReorderLessons(section, next), isBusy);

  return (
    <section
      className={classNames(
        styles.panel,
        styles.sectionCard,
        sectionReorder.overIndex === index && styles.dropTarget,
      )}
      {...sectionReorder.getItemProps(index)}
    >
      <div className={styles.sectionHeader}>
        <ReorderControls
          reorder={sectionReorder}
          index={index}
          count={count}
          name={section.title}
          isDisabled={isBusy}
        />
        <span className={styles.itemText}>
          <h2>{section.title}</h2>
          <small>{formatLessonCount(lessons.length)}</small>
        </span>
        {section.is_active === false && <Badge>Inactive</Badge>}
        <span className={styles.rowActions}>
          <ActionButton size="small" variant="secondary" onClick={() => open({ type: "section", section })}>
            Edit
          </ActionButton>
          <ActionButton size="small" variant="danger" onClick={() => open({ type: "delete", section })}>
            Delete
          </ActionButton>
        </span>
      </div>
      {section.description && <p className={styles.sectionDescription}>{section.description}</p>}
      {lessons.length > 0 ? (
        <ul className={styles.lessonList}>
          {lessons.map((lesson, lessonIndex) => (
            <LessonItem
              key={lesson.id}
              lesson={lesson}
              index={lessonIndex}
              count={lessons.length}
              reorder={lessonReorder}
              isBusy={isBusy}
              onEdit={() => open({ type: "lesson", section, lesson })}
              onDelete={() => open({ type: "delete", section, lesson })}
            />
          ))}
        </ul>
      ) : (
        <p className={styles.inlineNote}>No lessons in this section yet.</p>
      )}
      <ActionButton size="small" variant="secondary" onClick={() => open({ type: "lesson", section })}>
        <PlusIcon size={14} />
        Add lesson
      </ActionButton>
    </section>
  );
}
