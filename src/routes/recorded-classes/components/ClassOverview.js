"use client";
import React from "react";
import { ROUTES } from "../constants";
import { ClassPrice, ClassThumbnail } from "../shared/ClassMedia";
import { ActionButton } from "../shared/ui";
import { formatLessonCount, formatLevel } from "../utils/format";
import { useAdminClass } from "./ClassShell";
import PublishPanel from "./PublishPanel";
import adminStyles from "../styles/admin.module.scss";
import styles from "../styles/classForm.module.scss";

export default function ClassOverview() {
  const { cls } = useAdminClass();
  const lessonCount = (cls.sections || []).reduce((sum, { lessons }) => sum + (lessons?.length || 0), 0);
  const days = cls.access_duration_days;
  const facts = [
    ["Price", <ClassPrice key="price" cls={cls} />],
    ["Access", days ? `${days} ${days === 1 ? "day" : "days"}` : "Lifetime"],
    ["Category", cls.recorded_class_categories?.name],
    ["Level", formatLevel(cls.level)],
    ["Instructor", cls.instructor_name],
    ["Language", cls.language && cls.language[0].toUpperCase() + cls.language.slice(1)],
    ["Featured", cls.is_featured ? "Yes" : "No"],
    ["Tags", cls.tags?.join(", ")],
  ].filter(([, value]) => value);

  return (
    <div className={adminStyles.curriculumLayout}>
      <div className={adminStyles.sections}>
        <section className={adminStyles.panel}>
          <div className={styles.summary}>
            <span className={styles.summaryCover}>
              <ClassThumbnail url={cls.thumbnail_url} alt="Cover image" />
            </span>
            <div>
              <p className={styles.summaryLead}>{cls.short_description}</p>
              <p className={styles.summaryText}>{cls.description}</p>
            </div>
          </div>
          <dl className={styles.facts}>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={adminStyles.panel}>
          <div className={adminStyles.sectionHeader}>
            <span className={adminStyles.itemText}>
              <h2>Lessons</h2>
              <small>
                {lessonCount ? formatLessonCount(lessonCount) : "Add the videos students will watch."}
              </small>
            </span>
            <ActionButton variant="secondary" href={ROUTES.classTab(cls.id, "curriculum")}>
              {lessonCount ? "Manage lessons" : "Add lessons"}
            </ActionButton>
          </div>
        </section>
      </div>
      <PublishPanel />
    </div>
  );
}
