"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import styles from "./emails.module.scss";
import EmailTemplatesTab from "./components/EmailTemplatesTab";
import SendEmailTab from "./components/SendEmailTab";
import { useEmailTemplates } from "@/hooks/useEmailTemplates";

export default function EmailsPage() {
  return (
    <Suspense fallback={<div className={styles.emailsPageContainer}>Loading Email Management...</div>}>
      <EmailsPageInner />
    </Suspense>
  );
}

function EmailsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab state: 'templates' | 'send' (controlled by sidebar or URL)
  const tabParam = searchParams?.get("tab");
  const activeTab = tabParam === "send" ? "send" : "templates";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplateForCompose, setSelectedTemplateForCompose] = useState(null);

  // Hook for templates CRUD connected to Supabase
  const {
    templates,
    total,
    loading,
    saving,
    deleting,
    sending,
    getTemplates,
    addTemplate,
    editTemplate,
    removeTemplate,
    sendEmail
  } = useEmailTemplates();

  // Initial fetch and search
  useEffect(() => {
    getTemplates({ search: searchTerm });
  }, [searchTerm, getTemplates]);

  const handleUseTemplateInCompose = (template) => {
    setSelectedTemplateForCompose(template);
    router.push("/emails?tab=send", { scroll: false });
  };

  return (
    <div className={styles.emailsPageContainer}>
      {/* Tab 1: Email Templates Grid & Management */}
      {activeTab === "templates" && (
        <EmailTemplatesTab
          templates={templates}
          loading={loading}
          saving={saving}
          deleting={deleting}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onCreateTemplate={addTemplate}
          onUpdateTemplate={editTemplate}
          onDeleteTemplate={removeTemplate}
          onUseTemplateInCompose={handleUseTemplateInCompose}
        />
      )}

      {/* Tab 2: Send / Compose Email */}
      {activeTab === "send" && (
        <SendEmailTab
          templates={templates}
          selectedTemplateFromGrid={selectedTemplateForCompose}
          onSendEmail={sendEmail}
          isSending={sending}
        />
      )}
    </div>
  );
}
