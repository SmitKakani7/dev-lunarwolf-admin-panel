"use client";
import React, { useEffect, useState, useMemo, Suspense } from "react";
import styles from "./history.module.scss";
import { useHistory } from "@/hooks/useHistory";
import { fetchUserCredits, fetchUserByIdFromSupabase, fetchUsersForSelect } from "@/api/supabaseUsers";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import StyledSelect from "@/components/styledSelect";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import ChatViewModal from "./components/ChatViewModal";
import AnalysisViewModal from "./components/AnalysisViewModal";
import CreditViewModal from "./components/CreditViewModal";
import { Eye, ExternalLink } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";

const TABS = [
  { key: "questions", label: "Question History" },
  // { key: "blogs", label: "Blog History" },
  { key: "analysis", label: "Analysis History" },
  { key: "credits", label: "Credit History" },
];

const Q_COLS = ["Sr No.", "Question", "Answer", "Credits Used", "Date", "Action"];
const B_COLS = ["Sr No.", "Title", "Content", "Credits Used", "Date", "Action"];
const A_COLS = ["Sr No.", "Symbol", "Timeframe", "Trade Call", "Entry", "Stop Loss", "Confidence", "Credits Used", "Date", "Action"];
const C_COLS = ["Sr No.", "Credited User", "Given By (Admin)", "Amount", "Type", "Description", "Date", "Action"];

function HistoryPageInner() {
  const {
    questionHistory, questionPagination, questionLoading, getQuestionHistory,
    blogHistory, blogPagination, blogLoading, getBlogHistory,
    analysisHistory, analysisPagination, analysisLoading, getAnalysisHistory,
    creditHistory, creditPagination, creditLoading, getCreditHistory,
    clearHistory,
  } = useHistory();

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [userCredits, setUserCredits] = useState(null);
  const [activeTab, setActiveTab] = useState("questions");
  const [qPage, setQPage] = useState(1);
  const [bPage, setBPage] = useState(1);
  const [aPage, setAPage] = useState(1);
  const [cPage, setCPage] = useState(1);
  const [creditUserFilter, setCreditUserFilter] = useState({ value: "all", label: "All Users" });
  const [creditTypeFilter, setCreditTypeFilter] = useState({ value: "all", label: "All Types" });

  // Modal states
  const [viewModal, setViewModal] = useState(null); // { type: "question"|"blog"|"analysis"|"credit", data: row }

  const initialLoadDone = React.useRef(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlUserId = searchParams.get("userId");
  const urlTab = searchParams.get("tab");

  // Sync tab from URL if present
  useEffect(() => {
    if (urlTab && TABS.some((t) => t.key === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  // Debounce user search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(userSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // Fetch all users for select dropdown with debounced search
  useEffect(() => {
    let active = true;
    const loadUsers = async () => {
      setUsersLoading(true);
      try {
        const data = await fetchUsersForSelect(debouncedSearch || "");
        if (active) {
          setUsers(data);
          if (!urlUserId && !initialLoadDone.current && data?.length > 0) {
            initialLoadDone.current = true;
            const first = data[0];
            const nameLabel = `${first.first_name || ""} ${first.last_name || ""}`.trim() || first.email;
            setSelectedUser({ value: first.id, label: nameLabel, email: first.email });
          }
        }
      } catch { /* silent */ } finally {
        if (active) setUsersLoading(false);
      }
    };

    loadUsers();
    return () => {
      active = false;
    };
  }, [debouncedSearch, urlUserId]);

  // Load specific user from URL parameter if present
  useEffect(() => {
    if (!urlUserId) return;
    let active = true;
    const loadSpecificUser = async () => {
      try {
        const userObj = await fetchUserByIdFromSupabase(urlUserId);
        if (active && userObj) {
          setSelectedUser({
            value: userObj.id,
            label: `${userObj.first_name || ""} ${userObj.last_name || ""}`.trim() || userObj.email,
            email: userObj.email,
          });
          initialLoadDone.current = true;
        }
      } catch (err) {
        console.error("Error loading specific user history:", err);
      }
    };
    loadSpecificUser();
    return () => {
      active = false;
    };
  }, [urlUserId]);

  // Fetch user history when user changes
  useEffect(() => {
    if (!selectedUser) {
      clearHistory();
      setUserCredits(null);
      return;
    }
    setQPage(1);
    setBPage(1);
    setAPage(1);
    getQuestionHistory(selectedUser.value, { page: 1, limit: 10 });
    getBlogHistory(selectedUser.value, { page: 1, limit: 10 });
    getAnalysisHistory(selectedUser.value, { page: 1, limit: 10 });
    fetchUserCredits(selectedUser.value).then(setUserCredits).catch(() => setUserCredits(null));
  }, [selectedUser, getQuestionHistory, getBlogHistory, getAnalysisHistory, clearHistory]);

  useEffect(() => {
    if (selectedUser) getQuestionHistory(selectedUser.value, { page: qPage, limit: 10 });
  }, [qPage]); // eslint-disable-line

  useEffect(() => {
    if (selectedUser) getBlogHistory(selectedUser.value, { page: bPage, limit: 10 });
  }, [bPage]); // eslint-disable-line

  useEffect(() => {
    if (selectedUser) getAnalysisHistory(selectedUser.value, { page: aPage, limit: 10 });
  }, [aPage]); // eslint-disable-line

  // Credit history loads for all users by default or by filter
  useEffect(() => {
    const targetUserId = creditUserFilter?.value === "all" ? null : creditUserFilter?.value;
    getCreditHistory(targetUserId, {
      page: cPage,
      limit: 10,
      type: creditTypeFilter?.value || "all",
    });
  }, [cPage, creditUserFilter, creditTypeFilter, getCreditHistory]);

  const userOptions = useMemo(
    () =>
      users.map((u) => ({
        value: u.id,
        label: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "Unnamed User",
        email: u.email,
      })),
    [users]
  );

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "—");
  const formatDateTime = (d) =>
    d
      ? new Date(d).toLocaleString("en-GB", {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "—";

  const truncate = (str, n = 80) => (str && str.length > n ? str.slice(0, n) + "…" : str || "—");

  const ViewBtn = ({ type, row }) => (
    <button
      className={styles.viewBtn}
      onClick={() => setViewModal({ type, data: row })}
      title="View details"
    >
      <Eye size={14} />
      View
    </button>
  );

  const tabBadge = (key) => {
    if (key === "questions") return questionPagination.total;
    if (key === "blogs") return blogPagination.total;
    if (key === "analysis") return analysisPagination.total;
    if (key === "credits") return creditPagination.total;
    return 0;
  };

  const handleUserChange = (opt) => {
    setSelectedUser(opt);
    const query = new URLSearchParams();
    if (opt) query.set("userId", opt.value);
    if (activeTab && activeTab !== "questions") query.set("tab", activeTab);
    const qs = query.toString();
    router.push(qs ? `/history?${qs}` : "/history", { scroll: false });
  };

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    const query = new URLSearchParams();
    if (selectedUser) query.set("userId", selectedUser.value);
    if (tabKey !== "questions") query.set("tab", tabKey);
    const qs = query.toString();
    router.push(qs ? `/history?${qs}` : "/history", { scroll: false });
  };

  const customFilterOption = (option, rawInput) => {
    if (!rawInput) return true;
    const input = rawInput.toLowerCase().trim();
    if (!input) return true;

    const label = (option.data?.label || "").toLowerCase();
    const email = (option.data?.email || "").toLowerCase();
    const fullSearchable = `${label} ${email}`;

    const terms = input.split(/\s+/).filter(Boolean);
    return terms.every((t) => fullSearchable.includes(t));
  };

  // Dynamic header content (User selector)
  useHeaderContent(
    () => (
      <div style={{ minWidth: 260, maxWidth: 360, width: "100%" }}>
        <StyledSelect
          options={userOptions}
          value={selectedUser}
          onChange={handleUserChange}
          onInputChange={(v, actionMeta) => {
            if (actionMeta.action === "input-change") {
              setUserSearch(v);
            }
          }}
          isLoading={usersLoading}
          placeholder="Search and select a user..."
          isClearable
          filterOption={customFilterOption}
          formatOptionLabel={(opt) => (
            <div className={styles.userOption}>
              <div className={styles.userOptionAvatar}>
                {opt.label?.[0]?.toUpperCase() || "U"}
              </div>
              <div>
                <div className={styles.userOptionName}>{opt.label}</div>
                <div className={styles.userOptionEmail}>{opt.email}</div>
              </div>
            </div>
          )}
        />
      </div>
    ),
    [userOptions, selectedUser, usersLoading]
  );

  const creditsUsed = useMemo(() => {
    const fromTable = (userCredits?.total_credits ?? 0) - (userCredits?.available_credits ?? 0);
    const qCredits = (questionHistory || []).reduce((sum, item) => sum + (Number(item.credits) || 0), 0);
    const bCredits = (blogHistory || []).reduce((sum, item) => sum + (Number(item.credits) || 0), 0);
    const aCredits = (analysisHistory || []).reduce((sum, item) => sum + (Number(item.credits) || 0), 0);
    const fromHistory = qCredits + bCredits + aCredits;

    return Math.max(fromTable, fromHistory);
  }, [userCredits, questionHistory, blogHistory, analysisHistory]);

  const availableCredits = useMemo(() => {
    if (!userCredits) return 0;
    const total = userCredits.total_credits ?? 0;
    const rawAvailable = userCredits.available_credits ?? 0;
    return Math.min(rawAvailable, Math.max(0, total - creditsUsed));
  }, [userCredits, creditsUsed]);

  return (
    <div className={styles.historyPage}>
      <div className={styles.content}>
        {/* Credit summary strip */}
        {activeTab !== "credits" && selectedUser && userCredits && (
          <div className={styles.creditStrip}>
            <div className={styles.creditItem}>
              <span className={styles.creditLabel}>Available Credits</span>
              <span className={styles.creditValue}>{availableCredits}</span>
            </div>
            <div className={styles.creditDivider} />
            <div className={styles.creditItem}>
              <span className={styles.creditLabel}>Total Credits</span>
              <span className={styles.creditValue}>{userCredits.total_credits ?? 0}</span>
            </div>
            <div className={styles.creditDivider} />
            <div className={styles.creditItem}>
              <span className={styles.creditLabel}>Credits Used</span>
              <span className={`${styles.creditValue} ${styles.creditUsed}`}>
                {creditsUsed}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className={styles.tabs} role="tablist" aria-label="History sections">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`${styles.tab} ${activeTab === tab.key ? styles.activeTab : ""}`}
              onClick={() => handleTabChange(tab.key)}
            >
              <span>{tab.label}</span>
              <span className={styles.tabBadge}>{tabBadge(tab.key)}</span>
            </button>
          ))}
        </div>

        {/* Tab Content & Tables Area */}
        <div className={styles.tableArea}>
          {/* ── 1. Questions History ── */}
          {activeTab === "questions" && (
            !selectedUser ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>👤</div>
                <p>Select a user from the header dropdown to view their question history</p>
              </div>
            ) : (
              <>
                <CommonTable
                  columns={Q_COLS}
                  loading={questionLoading}
                  emptyMessage="No question history"
                  emptyDescription="This user hasn't asked any questions yet."
                  rows={questionHistory.map((row, idx) => [
                    (qPage - 1) * 10 + idx + 1,
                    <span key={row.id} className={styles.questionCell}>
                      {row.question}
                    </span>,
                    <span key={`a-${row.id}`} className={styles.answerCell}>
                      {truncate(row.answer)}
                    </span>,
                    <span key={`cr-${row.id}`} className={styles.creditBadge}>
                      {row.credits ?? 1}
                    </span>,
                    formatDate(row.created_at),
                    <ViewBtn key={`v-${row.id}`} type="question" row={row} />,
                  ])}
                />
                <div className={styles.paginationWrapper}>
                  {!questionLoading && questionPagination.total > 10 && (
                    <PagePagination
                      currentPage={qPage}
                      totalPages={questionPagination.total_pages}
                      itemsPerPage={10}
                      totalItems={questionPagination.total}
                      onPageChange={setQPage}
                    />
                  )}
                </div>
              </>
            )
          )}

          {/* ── 2. Blog History ── */}
          {activeTab === "blogs" && (
            !selectedUser ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>👤</div>
                <p>Select a user to view their blog history</p>
              </div>
            ) : (
              <>
                <CommonTable
                  columns={B_COLS}
                  loading={blogLoading}
                  emptyMessage="No blog history"
                  emptyDescription="This user hasn't created any blogs yet."
                  rows={blogHistory.map((row, idx) => [
                    (bPage - 1) * 10 + idx + 1,
                    <span key={row.id} className={styles.titleCell}>
                      {row.title}
                    </span>,
                    <span key={`c-${row.id}`} className={styles.contentCell}>
                      {truncate(row.content)}
                    </span>,
                    <span key={`cr-${row.id}`} className={styles.creditBadge}>
                      {row.credits ?? 1}
                    </span>,
                    formatDate(row.created_at),
                    <ViewBtn key={`v-${row.id}`} type="blog" row={row} />,
                  ])}
                />
                <div className={styles.paginationWrapper}>
                  {!blogLoading && blogPagination.total > 10 && (
                    <PagePagination
                      currentPage={bPage}
                      totalPages={blogPagination.total_pages}
                      itemsPerPage={10}
                      totalItems={blogPagination.total}
                      onPageChange={setBPage}
                    />
                  )}
                </div>
              </>
            )
          )}

          {/* ── 3. Analysis History ── */}
          {activeTab === "analysis" && (
            !selectedUser ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>👤</div>
                <p>Select a user from the header dropdown to view their analysis history</p>
              </div>
            ) : (
              <>
                <CommonTable
                  columns={A_COLS}
                  loading={analysisLoading}
                  emptyMessage="No analysis history"
                  emptyDescription="This user hasn't run any analysis yet."
                  rows={analysisHistory.map((row, idx) => [
                    (aPage - 1) * 10 + idx + 1,
                    <span key={row.id} className={styles.titleCell}>
                      {row.symbol || "—"}
                    </span>,
                    row.timeframe || "—",
                    row.trade_call ? (
                      <span
                        key={`tc-${row.id}`}
                        className={`${styles.tradeCallBadge} ${
                          ["buy", "long"].includes(row.trade_call?.toLowerCase())
                            ? styles.bullish
                            : ["sell", "short"].includes(row.trade_call?.toLowerCase())
                            ? styles.bearish
                            : styles.neutralBadge
                        }`}
                      >
                        {row.trade_call}
                      </span>
                    ) : (
                      "—"
                    ),
                    row.entry || "—",
                    row.stop_loss || "—",
                    row.confidence || "—",
                    <span
                      key={`cr-${row.id}`}
                      className={styles.creditBadge}
                    >
                      {row.credits ?? row.credits_used ?? 1}
                    </span>,
                    formatDate(row.created_at),
                    <ViewBtn key={`v-${row.id}`} type="analysis" row={row} />,
                  ])}
                />
                <div className={styles.paginationWrapper}>
                  {!analysisLoading && analysisPagination.total > 10 && (
                    <PagePagination
                      currentPage={aPage}
                      totalPages={analysisPagination.total_pages}
                      itemsPerPage={10}
                      totalItems={analysisPagination.total}
                      onPageChange={setAPage}
                    />
                  )}
                </div>
              </>
            )
          )}

          {/* ── 4. Credit History ── */}
          {activeTab === "credits" && (
            <>
              {/* Filter Strip */}
              <div className={styles.creditFilterBar}>
                <div className={styles.filterGroup}>
                  <label className={styles.filterLabel}>Filter by User</label>
                  <div className={styles.filterSelectUser}>
                    <StyledSelect
                      size="small"
                      options={[
                        { value: "all", label: "All Users", email: "View all user allocations" },
                        ...userOptions,
                      ]}
                      value={creditUserFilter}
                      onChange={(opt) => {
                        setCreditUserFilter(opt || { value: "all", label: "All Users" });
                        setCPage(1);
                      }}
                      placeholder="Select user..."
                      isClearable={false}
                      filterOption={customFilterOption}
                    />
                  </div>
                </div>

                <div className={styles.filterGroup}>
                  <label className={styles.filterLabel}>Type</label>
                  <div className={styles.filterSelectType}>
                    <StyledSelect
                      size="small"
                      options={[
                        { value: "all", label: "All Types" },
                        { value: "add", label: "Credits Added" },
                        { value: "deduct", label: "Credits Deducted" },
                      ]}
                      value={creditTypeFilter}
                      onChange={(opt) => {
                        setCreditTypeFilter(opt || { value: "all", label: "All Types" });
                        setCPage(1);
                      }}
                      placeholder="All Types"
                      isClearable={false}
                    />
                  </div>
                </div>

                {(creditUserFilter?.value !== "all" || creditTypeFilter?.value !== "all") && (
                  <button
                    type="button"
                    className={styles.clearFilterBtn}
                    onClick={() => {
                      setCreditUserFilter({ value: "all", label: "All Users" });
                      setCreditTypeFilter({ value: "all", label: "All Types" });
                      setCPage(1);
                    }}
                  >
                    Reset
                  </button>
                )}

                <div className={styles.filterStats}>
                  <span>Total Records</span>
                  <strong>{creditPagination.total}</strong>
                </div>
              </div>

              <CommonTable
                columns={C_COLS}
                loading={creditLoading}
                emptyMessage="No credit transactions found"
                emptyDescription={
                  creditUserFilter?.value !== "all"
                    ? `No credit transactions found for ${creditUserFilter.label}.`
                    : "No credit history records have been recorded yet."
                }
                rows={creditHistory
                  .filter((row) => Boolean(row.added_by))
                  .map((row, idx) => {
                    const receiver = row.user || row.users;
                    const receiverName = receiver
                      ? `${receiver.first_name || ""} ${receiver.last_name || ""}`.trim() || receiver.email
                      : "User";
                    const receiverEmail = receiver?.email;

                    const adminUser = row.added_by_user;
                    const adminName = adminUser
                      ? `${adminUser.first_name || ""} ${adminUser.last_name || ""}`.trim() || adminUser.email
                      : "Admin";
                    const adminEmail = adminUser?.email;

                    const isDeduct =
                      ["deduct", "debit", "used", "minus", "sub"].includes(
                        (row.transaction_type || "").toLowerCase()
                      ) || Number(row.amount) < 0;

                  return [
                    (cPage - 1) * 10 + idx + 1,
                    <div key={`u-${row.id}`} className={styles.userCell}>
                      <div className={styles.userAvatar}>
                        {(receiverName?.[0] || "U").toUpperCase()}
                      </div>
                      <div className={styles.userInfo}>
                        <span className={styles.userName}>{receiverName}</span>
                        {receiverEmail && <span className={styles.userEmail}>{receiverEmail}</span>}
                      </div>
                    </div>,
                    <div key={`a-${row.id}`} className={styles.adminCell}>
                      {adminUser ? (
                        <>
                          <div className={styles.adminAvatar}>
                            {(adminName?.[0] || "A").toUpperCase()}
                          </div>
                          <div className={styles.adminInfo}>
                            <span className={styles.adminName}>{adminName}</span>
                            {adminEmail && <span className={styles.adminEmail}>{adminEmail}</span>}
                          </div>
                        </>
                      ) : (
                        <span className={styles.systemBadge}>⚡ System</span>
                      )}
                    </div>,
                    <span
                      key={`amt-${row.id}`}
                      className={isDeduct ? styles.amountDeduct : styles.amountAdd}
                    >
                      {isDeduct ? "-" : "+"}
                      {Math.abs(Number(row.amount))} Credits
                    </span>,
                    <span
                      key={`type-${row.id}`}
                      className={`${styles.transactionBadge} ${
                        isDeduct ? styles.badgeDeduct : styles.badgeAdd
                      }`}
                    >
                      {row.transaction_type || "Add"}
                    </span>,
                    <span
                      key={`desc-${row.id}`}
                      className={styles.descriptionCell}
                      title={row.description || ""}
                    >
                      {truncate(row.description, 50)}
                    </span>,
                    formatDateTime(row.created_at),
                    <ViewBtn
                      key={`v-${row.id}`}
                      type="credit"
                      row={{
                        ...row,
                        receiverName,
                        receiverEmail,
                        adminName,
                        adminEmail,
                      }}
                    />,
                  ];
                })}
              />
              <div className={styles.paginationWrapper}>
                {!creditLoading && creditPagination.total > 10 && (
                  <PagePagination
                    currentPage={cPage}
                    totalPages={creditPagination.total_pages}
                    itemsPerPage={10}
                    totalItems={creditPagination.total}
                    onPageChange={setCPage}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── View Modals ── */}
      {viewModal && (viewModal.type === "question" || viewModal.type === "blog") && (
        <ChatViewModal
          type={viewModal.type}
          data={viewModal.data}
          onClose={() => setViewModal(null)}
        />
      )}

      {viewModal && viewModal.type === "analysis" && (
        <AnalysisViewModal
          data={viewModal.data}
          onClose={() => setViewModal(null)}
        />
      )}

      {viewModal && viewModal.type === "credit" && (
        <CreditViewModal
          data={viewModal.data}
          onClose={() => setViewModal(null)}
        />
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className={styles.historyPage} />}>
      <HistoryPageInner />
    </Suspense>
  );
}
