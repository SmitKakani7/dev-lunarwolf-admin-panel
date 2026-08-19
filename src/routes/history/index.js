"use client";
import React, { useEffect, useState, useMemo, Suspense } from "react";
import styles from "./history.module.scss";
import { useHistory } from "@/hooks/useHistory";
import { fetchUserCredits, fetchUserByIdFromSupabase, fetchUsersForSelect } from "@/api/supabaseUsers";
import { fetchUsersWithRoles } from "@/api/supabaseRoles";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import StyledSelect from "@/components/styledSelect";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import ChatViewModal from "./components/ChatViewModal";
import AnalysisViewModal from "./components/AnalysisViewModal";
import { Eye } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";

const TABS = [
  { key: "questions", label: "Question History" },
  // { key: "blogs", label: "Blog History" },
  { key: "analysis", label: "Analysis History" },
];

const Q_COLS = ["Sr No.", "Question", "Answer", "Credits Used", "Date", "Action"];
const B_COLS = ["Sr No.", "Title", "Content", "Credits Used", "Date", "Action"];
const A_COLS = ["Sr No.", "Symbol", "Timeframe", "Trade Call", "Entry", "Stop Loss", "Confidence", "Credits Used", "Date", "Action"];

function HistoryPageInner() {
  const {
    questionHistory, questionPagination, questionLoading, getQuestionHistory,
    blogHistory, blogPagination, blogLoading, getBlogHistory,
    analysisHistory, analysisPagination, analysisLoading, getAnalysisHistory,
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

  // Modal state
  const [viewModal, setViewModal] = useState(null); // { type: "question"|"blog"|"analysis", data: row }

  const initialLoadDone = React.useRef(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlUserId = searchParams.get("userId");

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

  useEffect(() => {
    if (!selectedUser) { clearHistory(); setUserCredits(null); return; }
    setQPage(1); setBPage(1); setAPage(1);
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

  const userOptions = useMemo(
    () => users.map((u) => ({
      value: u.id,
      label: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "Unnamed User",
      email: u.email,
    })),
    [users]
  );

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "—");
  const truncate = (str, n = 80) => str && str.length > n ? str.slice(0, n) + "…" : (str || "—");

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
    return 0;
  };

  const handleUserChange = (opt) => {
    setSelectedUser(opt);
    if (opt) {
      router.push(`/history?userId=${opt.value}`, { scroll: false });
    } else {
      router.push(`/history`, { scroll: false });
    }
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
              <div className={styles.userOptionAvatar}>{opt.label?.[0]?.toUpperCase() || "U"}</div>
              <div>
                <div className={styles.userOptionName}>{opt.label}</div>
                <div className={styles.userOptionEmail}>{opt.email}</div>
              </div>
            </div>
          )}
        />
      </div>
    ),
    [userOptions, selectedUser?.value, usersLoading]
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
      {!selectedUser ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>👤</div>
          <p>Select a user to view their history</p>
        </div>
      ) : (
        <div className={styles.content}>
          {/* Credit summary strip */}
          {userCredits && (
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

          <div className={styles.tabs}>
            {TABS.map((tab) => (
              <button
                key={tab.key}
                className={`${styles.tab} ${activeTab === tab.key ? styles.activeTab : ""}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
                <span className={styles.tabBadge}>{tabBadge(tab.key)}</span>
              </button>
            ))}
          </div>

          <div className={styles.tableArea}>
            {activeTab === "questions" && (
              <>
                <CommonTable
                  columns={Q_COLS}
                  loading={questionLoading}
                  emptyMessage="No question history"
                  emptyDescription="This user hasn't asked any questions yet."
                  rows={questionHistory.map((row, idx) => [
                    (qPage - 1) * 10 + idx + 1,
                    <span key={row.id} className={styles.questionCell}>{row.question}</span>,
                    <span key={`a-${row.id}`} className={styles.answerCell}>{truncate(row.answer)}</span>,
                    <span key={`cr-${row.id}`} className={styles.creditBadge}>{row.credits ?? 1}</span>,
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
            )}

            {activeTab === "blogs" && (
              <>
                <CommonTable
                  columns={B_COLS}
                  loading={blogLoading}
                  emptyMessage="No blog history"
                  emptyDescription="This user hasn't created any blogs yet."
                  rows={blogHistory.map((row, idx) => [
                    (bPage - 1) * 10 + idx + 1,
                    <span key={row.id} className={styles.titleCell}>{row.title}</span>,
                    <span key={`c-${row.id}`} className={styles.contentCell}>{truncate(row.content)}</span>,
                    <span key={`cr-${row.id}`} className={styles.creditBadge}>{row.credits ?? 1}</span>,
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
            )}

            {activeTab === "analysis" && (
              <>
                <CommonTable
                  columns={A_COLS}
                  loading={analysisLoading}
                  emptyMessage="No analysis history"
                  emptyDescription="This user hasn't run any analysis yet."
                  rows={analysisHistory.map((row, idx) => [
                    (aPage - 1) * 10 + idx + 1,
                    <span key={row.id} className={styles.titleCell}>{row.symbol || "—"}</span>,
                    row.timeframe || "—",
                    row.trade_call ? (
                      <span
                        key={`tc-${row.id}`}
                        className={`${styles.tradeCallBadge} ${["buy", "long"].includes(row.trade_call?.toLowerCase()) ? styles.bullish :
                          ["sell", "short"].includes(row.trade_call?.toLowerCase()) ? styles.bearish :
                            styles.neutralBadge
                          }`}
                      >
                        {row.trade_call}
                      </span>
                    ) : "—",
                    row.entry || "—",
                    row.stop_loss || "—",
                    row.confidence || "—",
                    <span key={`cr-${row.id}`} className={styles.creditBadge}>{row.credits ?? row.credits_used ?? 1}</span>,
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
            )}
          </div>
        </div>
      )}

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
