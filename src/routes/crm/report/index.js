"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "./report.module.scss";
import { fetchProjectReport } from "@/api/crmReport";
import { fetchLookupItems } from "@/api/supabaseLookups";
import MetricCard from "@/components/metricCard";
import DirhamIcon from "@/icons/dirhamIcon";
import CommonTable from "@/components/commonTable";
import TableSkeleton from "@/components/tableSkeleton";
import PhoneCallLink from "@/components/PhoneCallLink";
import {
    BarChart2, Users, Target, TrendingUp, CheckCircle,
    XCircle, Calendar, Activity, Filter, X as ClearIcon,
    Award, Zap,
} from "lucide-react";

function fmt(d) { return d ? new Date(d).toLocaleDateString("en-GB") : "—"; }
function pct(v) { return `${Number(v || 0).toFixed(1)}%`; }

function StatusPill({ status }) {
    const map = {
        NEW: styles.sNew, CONTACTED: styles.sContacted,
        MEETING_SCHEDULED: styles.sMeeting, DEMO_DONE: styles.sDemo,
        IN_CLOSING: styles.sClosing, WON: styles.sWon, LOST: styles.sLost,
        REVISIT_LATER: styles.sRevisit,
    };
    return <span className={`${styles.pill} ${map[status] || styles.sNew}`}>{status?.replace(/_/g, " ")}</span>;
}

function SectionCard({ title, icon: Icon, children }) {
    return (
        <div className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
                {Icon && <Icon size={16} />}
                <span>{title}</span>
            </div>
            {children}
        </div>
    );
}

export default function CrmReportPage() {
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState("");
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Load project list on mount
    useEffect(() => {
        fetchLookupItems("projects")
            .then((data) => {
                setProjects(data || []);
                if (data?.length > 0) {
                    setSelectedProject(data[0].value);
                }
            })
            .catch(() => { });
    }, []);

    // Fetch report whenever project changes
    useEffect(() => {
        if (!selectedProject) return;
        setLoading(true);
        setError(null);
        fetchProjectReport(selectedProject)
            .then((res) => setReport(res?.data || res))
            .catch((e) => setError(e.message))
            .finally(() => setLoading(false));
    }, [selectedProject]);

    const overall = report?.overall_summary;
    const projectReport = useMemo(() => report?.project_reports?.[0] || null, [report]);

    return (
        <div className={styles.page}>
            {/* Project selector */}
            <div className={styles.topBar}>
                <div className={styles.projectPicker}>
                    <label>Project</label>
                    <select
                        className={styles.sel}
                        value={selectedProject}
                        onChange={(e) => setSelectedProject(e.target.value)}
                    >
                        <option value="">All Projects</option>
                        {projects.map((p) => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {loading && (
                <div className={styles.skeletonWrap}>
                    <div className={styles.skMetrics}>
                        {[...Array(6)].map((_, i) => <div key={i} className={styles.skCard} />)}
                    </div>
                    <TableSkeleton rows={4} columns={5} />
                </div>
            )}

            {error && <div className={styles.errorMsg}>{error}</div>}

            {!loading && !error && overall && (
                <>
                    {/* Overall summary metrics */}
                    <SectionCard title="Overall Summary" icon={BarChart2}>
                        <div className={styles.metricsGrid}>
                            <MetricCard title="Total Leads" value={overall.total_leads} type="primary" icon={Users} />
                            <MetricCard title="Active Leads" value={overall.active_leads} type="info" icon={Target} />
                            <MetricCard title="Won" value={overall.total_won} type="success" icon={CheckCircle} />
                            <MetricCard title="Lost" value={overall.total_lost} type="warning" icon={XCircle} />
                            <MetricCard title="Total Meetings" value={overall.total_meetings} type="secondary" icon={Calendar} />
                            <MetricCard title="Activities" value={overall.total_activities} type="total" icon={Activity} />
                            <MetricCard title="Total Revenue" value={<><DirhamIcon size={24} />{Number(overall.total_revenue || 0).toLocaleString()}</>} type="won" icon={Zap} />
                        </div>
                    </SectionCard>

                    {/* Best & Top */}
                    {(overall.best_performing_project?.project || overall.top_revenue_project?.project) && (
                        <div className={styles.highlightRow}>
                            {overall.best_performing_project?.project && (
                                <div className={styles.highlightCard}>
                                    <Award size={20} className={styles.highlightIcon} />
                                    <div>
                                        <div className={styles.highlightLabel}>Best Performing</div>
                                        <div className={styles.highlightValue}>{overall.best_performing_project.project}</div>
                                        <div className={styles.highlightSub}>{pct(overall.best_performing_project.conversion_rate)} conversion</div>
                                    </div>
                                </div>
                            )}
                            {overall.top_revenue_project?.project && (
                                <div className={styles.highlightCard}>
                                    <TrendingUp size={20} className={styles.highlightIcon} />
                                    <div>
                                        <div className={styles.highlightLabel}>Top Revenue</div>
                                        <div className={styles.highlightValue}>{overall.top_revenue_project.project}</div>
                                        <div className={styles.highlightSub}><DirhamIcon size={16} />{Number(overall.top_revenue_project.revenue || 0).toLocaleString()}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Project-level detail */}
                    {projectReport && (
                        <>
                            <SectionCard title={`${projectReport.project} — Leads by Status`} icon={Target}>
                                <div className={styles.statusGrid}>
                                    {Object.entries(projectReport.leads_by_status || {}).map(([k, v]) => (
                                        <div key={k} className={styles.statusItem}>
                                            <StatusPill status={k} />
                                            <span className={styles.statusCount}>{v}</span>
                                        </div>
                                    ))}
                                </div>
                            </SectionCard>

                            <div className={styles.fourCol}>
                                <SectionCard title="Leads by Source" icon={Filter}>
                                    <div className={styles.sourceList}>
                                        {Object.entries(projectReport.leads_by_source || {}).map(([k, v]) => (
                                            <div key={k} className={styles.sourceRow}>
                                                <span className={styles.sourceName}>{k}</span>
                                                <div className={styles.sourceBar}>
                                                    <div
                                                        className={styles.sourceBarFill}
                                                        style={{ width: `${Math.min(100, (v / (projectReport.total_leads || 1)) * 100)}%` }}
                                                    />
                                                </div>
                                                <span className={styles.sourceCount}>{v}</span>
                                            </div>
                                        ))}
                                    </div>
                                </SectionCard>

                                <SectionCard title="Lead Age" icon={Calendar}>
                                    <div className={styles.ageGrid}>
                                        {[
                                            ["Today", projectReport.lead_age?.today],
                                            ["This Week", projectReport.lead_age?.this_week],
                                            ["This Month", projectReport.lead_age?.this_month],
                                            ["Older", projectReport.lead_age?.older],
                                        ].map(([label, val]) => (
                                            <div key={label} className={styles.ageItem}>
                                                <span className={styles.ageLabel}>{label}</span>
                                                <span className={styles.ageValue}>{val ?? 0}</span>
                                            </div>
                                        ))}
                                    </div>
                                </SectionCard>
                           
                                <SectionCard title="Activities Breakdown" icon={Activity}>
                                    <div className={styles.activityList}>
                                        {Object.entries(projectReport.activities_by_type || {}).map(([k, v]) => (
                                            <div key={k} className={styles.activityRow}>
                                                <span className={styles.activityName}>{k.replace(/_/g, " ")}</span>
                                                <span className={styles.activityBadge}>{v}</span>
                                            </div>
                                        ))}
                                    </div>
                                </SectionCard>

                                <SectionCard title="Follow-ups" icon={CheckCircle}>
                                    <div className={styles.ageGrid}>
                                        {[
                                            ["Total", projectReport.total_follow_ups],
                                            ["Pending", projectReport.pending_follow_ups],
                                            ["Completed", projectReport.completed_follow_ups],
                                        ].map(([label, val]) => (
                                            <div key={label} className={styles.ageItem}>
                                                <span className={styles.ageLabel}>{label}</span>
                                                <span className={styles.ageValue}>{val ?? 0}</span>
                                            </div>
                                        ))}
                                    </div>
                                </SectionCard>
                            </div>

                            {/* Sales rep performance */}
                            {projectReport.sales_rep_performance?.length > 0 && (
                                <SectionCard title="Sales Rep Performance" icon={Award}>
                                    <CommonTable
                                        columns={["Name", "Total Leads", "Won", "Lost", "Active", "Revenue"]}
                                        rows={projectReport.sales_rep_performance.map((r) => [
                                            r.name,
                                            r.total_leads,
                                            <span key="w" style={{ color: "#16a34a", fontWeight: 700 }}>{r.won}</span>,
                                            <span key="l" style={{ color: "#dc2626", fontWeight: 700 }}>{r.lost}</span>,
                                            r.active,
                                            <><DirhamIcon size={14} />{Number(r.revenue || 0).toLocaleString()}</>,
                                        ])}
                                        emptyMessage="No reps"
                                    />
                                </SectionCard>
                            )}

                            {/* Recent leads */}
                            {projectReport.recent_leads?.length > 0 && (
                                <SectionCard title="Recent Leads" icon={Users}>
                                    <CommonTable
                                        columns={["Name", "Email", "Phone", "Source", "Status", "Assigned To", "Date"]}
                                        rows={projectReport.recent_leads.map((r) => [
                                            r.name,
                                            r.email,
                                            <PhoneCallLink key={`p-${r.id}`} phoneNumber={r.phone_number} mask={true} />,
                                            r.source,
                                            <StatusPill key={r.id} status={r.status} />,
                                            r.assigned_to_name || "—",
                                            fmt(r.created_at),
                                        ])}
                                        emptyMessage="No recent leads"
                                    />
                                </SectionCard>
                            )}
                        </>
                    )}
                </>
            )}

            {!loading && !error && !report && (
                <div className={styles.empty}>Select a project to view its report.</div>
            )}
        </div>
    );
}
