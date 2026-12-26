"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Video } from "lucide-react";
import { toast } from "sonner";
import { deleteClass, getClass, updateClassStatus } from "@/api/recordedClasses";
import { useLoad } from "@/hooks/useLoad";
import { BackLink, ConfirmDialog, Filters, PageHeading } from "@/routes/lunar-arena/components";
import Analytics from "./Analytics";
import { ClassForm } from "./ClassForm";
import Curriculum from "./Curriculum";
import Students from "./Students";
import { Badge, LoadError, Loading } from "./ui";
import { STATUSES, classesPath, formatPrice, toMessages } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

const TABS = [
  { value: "details", label: "Details" },
  { value: "curriculum", label: "Lessons" },
  { value: "students", label: "Students" },
  { value: "analytics", label: "Analytics" }
];

const ACTIONS = {
  published: { button: "Publish", done: "Class published", text: "Students will see this class in the catalog." },
  archived: { button: "Archive", done: "Class archived", text: "It leaves the catalog and nobody can buy it any more." },
  draft: { button: "Back to draft", done: "Class moved back to draft", text: "It leaves the catalog until you publish it again." }
};

export default function ClassDetail({ id }) {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const tab = TABS.some(({ value }) => value === requested) ? requested : "details";
  const { data: item, error, reload } = useLoad(id, () => getClass(id));
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saves, setSaves] = useState(0);
  const [refused, setRefused] = useState([]);

  if (!item) {
    return (
      <>
        <BackLink href={classesPath}>All classes</BackLink>
        {error ? <LoadError error={error} onRetry={reload} /> : <Loading label="Loading class" />}
      </>
    );
  }

  const known = toMessages(item.publish_problems);
  const problems = known.length ? known : refused;

  async function changeStatus(status) {
    setBusy(true);
    try {
      await updateClassStatus(id, status);
      toast.success(ACTIONS[status].done);
      setRefused([]);
    } catch (failure) {
      setRefused(failure.problems);
      toast.error(failure.message);
    }
    setDialog(null);
    setBusy(false);
    await reload();
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteClass(id);
      toast.success("Class deleted");
      router.push(classesPath);
    } catch (failure) {
      if (failure.code === "CLASS_HAS_STUDENTS" && item.status !== "archived") setDialog("hasStudents");
      else {
        setDialog(null);
        toast.error(failure.message);
      }
      setBusy(false);
    }
  }

  const confirmation = {
    delete: { title: "Delete " + item.title + "?", description: "This cannot be undone.", confirmLabel: "Delete class", danger: true, onConfirm: remove },
    hasStudents: {
      title: "Students still have access", description: "This class cannot be deleted. You can archive it instead, which takes it out of the catalog.",
      confirmLabel: "Archive", onConfirm: () => changeStatus("archived")
    }
  }[dialog] || (ACTIONS[dialog] && {
    title: ACTIONS[dialog].button + ": " + item.title, description: ACTIONS[dialog].text,
    confirmLabel: ACTIONS[dialog].button, onConfirm: () => changeStatus(dialog)
  });

  return (
    <>
      <BackLink href={classesPath}>All classes</BackLink>
      <PageHeading
        icon={Video}
        title={item.title}
        actions={(
          <>
            {Object.keys(ACTIONS).filter(status => status !== item.status).map(status => (
              <button key={status} type="button" className={status === "published" ? arena.primary : arena.secondary} disabled={busy}
                onClick={() => setDialog(status)}>{ACTIONS[status].button}</button>
            ))}
            <button type="button" className={arena.danger} disabled={busy} onClick={() => setDialog("delete")}>Delete</button>
          </>
        )}
      >
        <Badge item={STATUSES[item.status]} /><span>{formatPrice(item)}</span>
      </PageHeading>
      {item.status !== "published" && problems.length > 0 && (
        <div className={arena.notice + " " + styles.problems} role="status">
          <AlertTriangle size={17} aria-hidden="true" />
          <div>Before you can publish:<ul>{problems.map(problem => <li key={problem}>{problem}</li>)}</ul></div>
        </div>
      )}
      <div className={arena.toolbar} data-arena-focus tabIndex={-1}>
        <Filters label="Class pages" items={TABS} value={tab} onChange={value => router.replace("?tab=" + value, { scroll: false })} />
      </div>
      {tab === "details" && <ClassForm key={saves} item={item} onSaved={async () => { await reload(); setSaves(count => count + 1); }} />}
      {tab === "curriculum" && <Curriculum item={item} reload={reload} />}
      {tab === "students" && <Students classId={id} />}
      {tab === "analytics" && <Analytics classId={id} />}
      {confirmation && <ConfirmDialog {...confirmation} disabled={busy} onClose={() => { if (!busy) setDialog(null); }} />}
    </>
  );
}
