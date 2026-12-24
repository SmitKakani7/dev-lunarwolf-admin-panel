"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import styles from "./emails.module.scss";
import EmailTemplatesTab from "./components/EmailTemplatesTab";
import SendEmailTab from "./components/SendEmailTab";
import EmailCredentialsTab from "./components/EmailCredentialsTab";
import EmailLogsTab from "./components/EmailLogsTab";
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

  // Tab state: 'templates' | 'send' | 'credentials' | 'logs'
  const tabParam = searchParams?.get("tab");
  const activeTab = tabParam || "templates";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplateForCompose, setSelectedTemplateForCompose] = useState(null);

  // Hook for templates, credentials, logs, and backend dispatch
  const {
    // Templates
    templates,
    total,
    loading,
    loadingTemplates,
    getTemplates,
    addTemplate,
    editTemplate,
    removeTemplate,

    // Credentials
    credentials,
    loadingCredentials,
    testingCredential,
    settingDefault,
    getCredentials,
    addCredential,
    editCredential,
    removeCredential,
    testCredential,
    markCredentialAsDefault,

    // Logs
    logs,
    totalLogs,
    loadingLogs,
    getLogs,

    // Actions
    saving,
    deleting,
    sending,
    sendEmail
  } = useEmailTemplates();

  // Initial fetch for templates & credentials
  useEffect(() => {
    getTemplates({ search: searchTerm });
    getCredentials();
  }, [searchTerm, getTemplates, getCredentials]);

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
          loading={loadingTemplates ?? loading}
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
          credentials={credentials}
          selectedTemplateFromGrid={selectedTemplateForCompose}
          onSendEmail={sendEmail}
          isSending={sending}
        />
      )}

      {/* Tab 3: Email Credentials (Microsoft 365 Management) */}
      {activeTab === "credentials" && (
        <EmailCredentialsTab
          credentials={credentials}
          loading={loadingCredentials}
          saving={saving}
          deleting={deleting}
          testingCredential={testingCredential}
          settingDefault={settingDefault}
          onFetchCredentials={getCredentials}
          onCreateCredential={addCredential}
          onUpdateCredential={editCredential}
          onDeleteCredential={removeCredential}
          onTestCredential={testCredential}
          onSetDefaultCredential={markCredentialAsDefault}
        />
      )}

      {/* Tab 4: Email Audit & Delivery Logs */}
      {activeTab === "logs" && (
        <EmailLogsTab
          logs={logs}
          totalLogs={totalLogs}
          loading={loadingLogs}
          onFetchLogs={getLogs}
        />
      )}
    </div>
  );
}
