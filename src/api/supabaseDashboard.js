import { supabase } from "@/lib/supabaseClient";
import axiosInstance from "@/lib/axiosInstance";
import { POPULAR_COUNTRIES } from "@/constants/countryCodes";

/**
 * Normalizes backend response from /api/v1/dashboard/admin into frontend structure.
 */
export function normalizeAdminDashboardResponse(rawResponse) {
  const payload = rawResponse?.data?.data || rawResponse?.data || rawResponse || {};
  const metrics = payload.metrics || payload.stats || payload;

  const totalUsers = metrics.totalUsers ?? metrics.total_users ?? 0;
  const activeUsers = metrics.activeUsers ?? metrics.active_users ?? 0;
  const pendingApprovals = metrics.pendingApprovals ?? metrics.pending_approvals ?? 0;
  const totalAvailableCredits = metrics.totalAvailableCredits ?? metrics.total_available_credits ?? metrics.available_credits ?? 0;
  const totalAllocatedCredits = metrics.totalAllocatedCredits ?? metrics.total_allocated_credits ?? metrics.allocated_credits ?? 0;
  const totalQuestions = metrics.totalQuestions ?? metrics.total_questions_asked ?? metrics.total_questions ?? 0;
  const totalBlogs = metrics.totalBlogs ?? metrics.total_blogs_read ?? metrics.total_blogs ?? 0;
  const regSource = payload.registration_source || {};
  const directRegistrations = metrics.directRegistrations ?? metrics.direct_registrations ?? regSource.direct ?? 0;
  const referralRegistrations = metrics.referralRegistrations ?? metrics.referral_registrations ?? regSource.referral ?? 0;
  const utilizedCreditsUsers = metrics.utilizedCreditsUsers ?? metrics.utilized_credited_users ?? metrics.utilized_credits_users_count ?? metrics.utilized_credits_users ?? 0;
  const exhaustedCreditsUsers = metrics.exhaustedCreditsUsers ?? metrics.exhausted_credits_users ?? metrics.exhausted_credits_users_count ?? metrics.exhaustedCreditsUsersCount ?? metrics.exhausted_users ?? 0;
  const zeroCreditUsers = metrics.zeroCreditUsers ?? metrics.zero_credit_users ?? metrics.zero_credits_count ?? metrics.zero_credit_count ?? metrics.zero_credits_users ?? exhaustedCreditsUsers ?? 0;
  const neweraPopupCreditUsers = metrics.neweraPopupCreditUsers ?? metrics.newera_popup_credit_users ?? metrics.neweraPopupCreditIncreases ?? metrics.newera_popup_credit_increases ?? metrics.newera_popup_used ?? metrics.newera_popup_credits ?? 0;
  const unutilizedCreditedUsers =
    metrics.unutilizedCreditUsers ??
    metrics.unutilizedCreditedUsers ??
    metrics.unutilized_credited_users ??
    metrics.unutilized_credits_users ??
    metrics.unutilized_credits_users_count ??
    metrics.unused_credited_users ??
    metrics.unused_credits_users ??
    0;
  const depositCreditUsers =
    metrics.depositCreditUsers ??
    metrics.deposit_credit_users ??
    metrics.deposit_credited_users ??
    metrics.deposit_users ??
    0;
  const lotsFetchedCreditUsers =
    metrics.lotsFetchedCreditUsers ??
    metrics.lots_fetched_credit_users ??
    metrics.lots_fetched_credited_users ??
    metrics.lots_fetched_users ??
    metrics.lots_credit_users ??
    0;

  // Recent Users
  const rawRecent = payload.recentUsers || payload.recent_users || payload.recent_signups || payload.recent_registrations || [];
  const recentUsers = rawRecent.map((u) => {
    let nameParts = (u.full_name || u.name || "").trim().split(" ");
    return {
      id: u.id,
      first_name: u.first_name || nameParts[0] || "User",
      last_name: u.last_name || nameParts.slice(1).join(" ") || "",
      email: u.email || "",
      phone_number: u.phone_number || u.mobile || u.phone || "",
      approval_status: u.approval_status || u.status || "approved",
      created_at: u.created_at || new Date().toISOString(),
      roles: typeof u.roles === "object" ? u.roles : { name: u.role_name || u.role || "User" }
    };
  });

  // Registration Trend
  const rawTrend = payload.user_registration_trend || payload.registrationTrend || payload.registration_trends || payload.registration_trend || [];
  const registrationTrend = rawTrend.map((item) => {
    const rawDate = item.date || item.day || item.month || "";
    let formattedDate = rawDate;
    if (rawDate && !isNaN(Date.parse(rawDate)) && rawDate.length > 7) {
      formattedDate = new Date(rawDate).toLocaleDateString("en-GB", {
        month: "short",
        day: "numeric",
      });
    }
    return {
      date: formattedDate || rawDate || "N/A",
      "New Users": item["New Users"] ?? item.count ?? item.users ?? item.value ?? item.total ?? 0
    };
  });

  // Approval Breakdown
  let approvalBreakdown = [];
  const rawApproval = payload.approvalBreakdown || payload.approval_breakdown;
  if (Array.isArray(rawApproval)) {
    approvalBreakdown = rawApproval;
  } else if (rawApproval && typeof rawApproval === "object") {
    approvalBreakdown = [
      { name: "Approved", value: rawApproval.approved || 0, color: "#16a34a" },
      { name: "Pending", value: rawApproval.pending || 0, color: "#eab308" },
      { name: "Rejected", value: rawApproval.rejected || 0, color: "#dc2626" },
    ].filter((i) => i.value > 0);
  }

  if (approvalBreakdown.length === 0) {
    approvalBreakdown = [
      { name: "Approved", value: totalUsers, color: "#16a34a" },
      { name: "Pending", value: pendingApprovals, color: "#eab308" }
    ].filter((i) => i.value > 0);
  }

  // Role Breakdown
  let roleBreakdown = [];
  const rawRole = payload.roleBreakdown || payload.role_breakdown;
  const roleColors = ["#1D4ED8", "#266bffff", "#81b1ffff", "#64748B", "#94A3B8", "#475569"];

  if (Array.isArray(rawRole)) {
    roleBreakdown = rawRole;
  } else if (rawRole && typeof rawRole === "object") {
    roleBreakdown = Object.entries(rawRole).map(([name, value], idx) => ({
      name,
      value,
      color: roleColors[idx % roleColors.length]
    })).filter((i) => i.value > 0);
  }

  // Source Breakdown
  const rawSource = payload.source_breakdown || payload.sourceBreakdown;
  let sourceBreakdown = [];
  if (Array.isArray(rawSource)) {
    const sourceColors = ["#18C98B", "#129A6A", "#20DF9A", "#059669", "#10b981", "#34d399", "#6ee7b7"];
    sourceBreakdown = rawSource.map((item, idx) => ({
      name: item.source || item.name || "Unknown",
      value: item.count ?? item.value ?? 0,
      color: sourceColors[idx % sourceColors.length]
    })).filter((i) => i.value > 0);
  }

  return {
    stats: {
      totalUsers,
      activeUsers,
      pendingApprovals,
      totalAvailableCredits,
      totalAllocatedCredits,
      totalQuestions,
      totalBlogs,
      directRegistrations,
      referralRegistrations,
      utilizedCreditsUsers,
      unutilizedCreditedUsers,
      exhaustedCreditsUsers,
      zeroCreditUsers,
      zero_credit_users: zeroCreditUsers,
      neweraPopupCreditUsers,
      neweraPopupCreditIncreases: neweraPopupCreditUsers,
      depositCreditUsers,
      deposit_credit_users: depositCreditUsers,
      lotsFetchedCreditUsers,
      lots_fetched_credit_users: lotsFetchedCreditUsers,
    },
    recentUsers,
    registrationTrend,
    approvalBreakdown,
    roleBreakdown,
    sourceBreakdown,
  };
}

/**
 * Fetches dashboard summary statistics, registration trends, and recent signups.
 */
export async function fetchDashboardData(roleId = null, region = null) {
  // 1. Attempt to call Backend API /api/v1/dashboard/admin
  try {
    const params = {};
    if (roleId) params.role_id = roleId;
    if (region) params.region = region;
    const res = await axiosInstance.get("/admin/dashboard", { params });
    if (res?.data) {
      console.log("Dashboard loaded from Backend API /admin/dashboard with region:", region, res.data);
      return normalizeAdminDashboardResponse(res.data);
    }
  } catch (apiErr) {
    console.warn("Backend API /admin/dashboard fetch failed or not active, falling back to direct database query:", apiErr?.message || apiErr);
  }


  // First fetch the ID of the role named 'user'
  let userRoleId = null;
  try {
    const { data: userRoleData } = await supabase
      .from("roles")
      .select("id")
      .ilike("name", "user")
      .maybeSingle();
    if (userRoleData) userRoleId = userRoleData.id;
  } catch (e) {
    console.error("Error fetching user role id for dashboard:", e);
  }

  const targetRoleId = userRoleId || roleId;

  // Look up country dial code if region is a known country name
  const matchedCountry = POPULAR_COUNTRIES.find(
    (c) =>
      c.name.toLowerCase() === (region || "").toLowerCase() ||
      c.dialCode.toLowerCase() === (region || "").toLowerCase() ||
      (region && c.name.toLowerCase().includes(region.toLowerCase()))
  );
  const countryDigits = matchedCountry
    ? matchedCountry.dialCode.replace(/\D/g, "")
    : region ? region.replace(/\D/g, "") : "";

  // Support matching either the region column directly OR phone_number pattern as fallback
  let regionFilterPattern = null;
  if (region) {
    const cleanRegion = region.replace(" / Canada", "").trim();
    if (countryDigits) {
      regionFilterPattern = `region.ilike.%${cleanRegion}%,phone_number.like.+${countryDigits}%,phone_number.like.${countryDigits}%`;
    } else {
      regionFilterPattern = `region.ilike.%${cleanRegion}%`;
    }
  }

  // 1. Fetch total users (approved only)
  let totalUsersQuery = supabase
    .from("users")
    .select("id", { count: "exact", head: true })
    .eq("approval_status", "approved");
  if (targetRoleId) {
    totalUsersQuery = totalUsersQuery.eq("role_id", targetRoleId);
  }
  if (regionFilterPattern) {
    totalUsersQuery = totalUsersQuery.or(regionFilterPattern);
  }
  const { count: totalUsers, error: err1 } = await totalUsersQuery;
  if (err1) throw err1;

  // 2. Fetch active users (approved only)
  let activeUsersQuery = supabase
    .from("users")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true)
    .eq("approval_status", "approved");
  if (targetRoleId) {
    activeUsersQuery = activeUsersQuery.eq("role_id", targetRoleId);
  }
  if (regionFilterPattern) {
    activeUsersQuery = activeUsersQuery.or(regionFilterPattern);
  }
  const { count: activeUsers, error: err2 } = await activeUsersQuery;
  if (err2) throw err2;

  // 3. Fetch pending approvals
  let pendingApprovalsQuery = supabase
    .from("users")
    .select("id", { count: "exact", head: true })
    .eq("approval_status", "pending");
  if (targetRoleId) {
    pendingApprovalsQuery = pendingApprovalsQuery.eq("role_id", targetRoleId);
  }
  if (regionFilterPattern) {
    pendingApprovalsQuery = pendingApprovalsQuery.or(regionFilterPattern);
  }
  const { count: pendingApprovals, error: err3 } = await pendingApprovalsQuery;
  if (err3) throw err3;

  // 4. Fetch total credits in circulation (from approved users)
  let approvedUserIdsQuery = supabase
    .from("users")
    .select("id")
    .eq("approval_status", "approved");
  if (targetRoleId) {
    approvedUserIdsQuery = approvedUserIdsQuery.eq("role_id", targetRoleId);
  }
  if (regionFilterPattern) {
    approvedUserIdsQuery = approvedUserIdsQuery.or(regionFilterPattern);
  }
  const { data: approvedUserIds, error: errApproved } = await approvedUserIdsQuery;
  if (errApproved) throw errApproved;

  const approvedIds = (approvedUserIds || []).map((u) => u.id);

  const { data: creditData, error: err4 } = await supabase
    .from("user_credit_management")
    .select("available_credits, total_credits, user_id");
  if (err4) throw err4;

  // Filter credits to only approved users
  const approvedSet = new Set((approvedUserIds || []).map((u) => u.id));
  const filteredCreditData = (creditData || []).filter((row) => approvedSet.has(row.user_id));

  const totalAvailableCredits = filteredCreditData.reduce((sum, row) => sum + (row.available_credits || 0), 0) || 0;
  const totalAllocatedCredits = filteredCreditData.reduce((sum, row) => sum + (row.total_credits || 0), 0) || 0;
  const utilizedCreditsUsers = filteredCreditData.filter((row) => (row.total_credits || 0) > (row.available_credits || 0)).length;
  const unutilizedCreditedUsers = filteredCreditData.filter(
    (row) => (row.total_credits || 0) > 0 && (row.available_credits || 0) === (row.total_credits || 0)
  ).length;
  // 1. Exhausted Credit Users (available_credits <= 0)
  const exhaustedCreditsUsers = filteredCreditData.filter((row) => (row.available_credits || 0) <= 0).length;

  // 2. Newera Popup Used for Credit Increase (from credit_history)
  const { data: neweraHistory } = await supabase
    .from("credit_history")
    .select("user_id, amount")
    .eq("transaction_type", "add")
    .or("description.ilike.%Newera%,description.ilike.%popup%,description.ilike.%Automatic credits awarded%");

  const filteredNeweraHistory = (neweraHistory || []).filter((row) => approvedSet.has(row.user_id));
  const neweraPopupCreditIncreases = filteredNeweraHistory.length;
  const neweraPopupCreditUsers = new Set(filteredNeweraHistory.map((r) => r.user_id)).size || neweraPopupCreditIncreases;
  const neweraPopupTotalCredits = filteredNeweraHistory.reduce((sum, row) => sum + (row.amount || 0), 0);

  // 3. Deposit Credit Users (from credit_history)
  const { data: depositHistory } = await supabase
    .from("credit_history")
    .select("user_id")
    .eq("transaction_type", "add")
    .ilike("description", "%deposit%");

  const filteredDepositHistory = (depositHistory || []).filter((row) => approvedSet.has(row.user_id));
  const depositCreditUsers = new Set(filteredDepositHistory.map((r) => r.user_id)).size;

  // 4. Lots Fetched Credit Users (from credit_history)
  const { data: lotsHistory } = await supabase
    .from("credit_history")
    .select("user_id")
    .eq("transaction_type", "add")
    .or("description.ilike.%lot%,description.ilike.%lots%");

  const filteredLotsHistory = (lotsHistory || []).filter((row) => approvedSet.has(row.user_id));
  const lotsFetchedCreditUsers = new Set(filteredLotsHistory.map((r) => r.user_id)).size;

  // 5. Fetch total questions
  let qQuery = supabase
    .from("user_question_history")
    .select("id", { count: "exact", head: true });
  if (targetRoleId) {
    const { data: roleUsers } = await supabase.from("users").select("id").eq("role_id", targetRoleId);
    const userIds = (roleUsers || []).map(u => u.id);
    if (userIds.length > 0) {
      qQuery = qQuery.in("user_id", userIds);
    } else {
      qQuery = null;
    }
  }
  const { count: totalQuestions, error: err5 } = qQuery ? await qQuery : { count: 0, error: null };
  const finalQuestions = err5 ? 0 : (totalQuestions || 0);

  // 6. Fetch total blogs read/viewed
  let bQuery = supabase
    .from("user_blog_history")
    .select("id", { count: "exact", head: true });
  if (targetRoleId) {
    const { data: roleUsers } = await supabase.from("users").select("id").eq("role_id", targetRoleId);
    const userIds = (roleUsers || []).map(u => u.id);
    if (userIds.length > 0) {
      bQuery = bQuery.in("user_id", userIds);
    } else {
      bQuery = null;
    }
  }
  const { count: totalBlogs, error: err6 } = bQuery ? await bQuery : { count: 0, error: null };
  const finalBlogs = err6 ? 0 : (totalBlogs || 0);

  // 7. Fetch recent users (approved only, last 3)
  let recentQuery = supabase
    .from("users")
    .select("id, first_name, last_name, email, phone_number, approval_status, created_at, roles!users_role_id_fkey(name)")
    .eq("approval_status", "approved");
  if (targetRoleId) {
    recentQuery = recentQuery.eq("role_id", targetRoleId);
  }
  if (regionFilterPattern) {
    recentQuery = recentQuery.or(regionFilterPattern);
  }
  const { data: recentUsers, error: err7 } = await recentQuery
    .order("created_at", { ascending: false })
    .limit(3);
  if (err7) throw err7;

  // 8. Fetch users with created_at to calculate 7-day registration trends (only approved) and approval breakdown
  let allUsersQuery = supabase
    .from("users")
    .select("created_at, approval_status, role_id, referred_by_id");
  if (targetRoleId) {
    allUsersQuery = allUsersQuery.eq("role_id", targetRoleId);
  }
  if (regionFilterPattern) {
    allUsersQuery = allUsersQuery.or(regionFilterPattern);
  }
  const { data: allUsers, error: errTrend } = await allUsersQuery;
  if (errTrend) throw errTrend;

  // Generate 7-day trend list (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split("T")[0];
  }).reverse();

  const trendMap = {};
  last7Days.forEach((date) => {
    trendMap[date] = 0;
  });

  allUsers?.forEach((u) => {
    if (u.approval_status === "approved" && u.created_at) {
      const date = u.created_at.split("T")[0];
      if (trendMap[date] !== undefined) {
        trendMap[date]++;
      }
    }
  });

  const registrationTrend = last7Days.map((date) => {
    const formattedDate = new Date(date).toLocaleDateString("en-GB", {
      month: "short",
      day: "numeric",
    });
    return {
      date: formattedDate,
      "New Users": trendMap[date] || 0,
    };
  });

  // Generate approval status breakdown for Donut Chart
  const statusMap = { approved: 0, pending: 0, rejected: 0 };
  allUsers?.forEach((u) => {
    const status = u.approval_status || "pending";
    if (statusMap[status] !== undefined) {
      statusMap[status]++;
    }
  });

  const approvalBreakdown = [
    { name: "Approved", value: statusMap.approved, color: "#16a34a" },
    { name: "Pending", value: statusMap.pending, color: "#eab308" },
    { name: "Rejected", value: statusMap.rejected, color: "#dc2626" },
  ].filter((item) => item.value > 0); // only show populated categories

  // If breakdown is empty, add a default fallback for visual layout
  if (approvalBreakdown.length === 0) {
    approvalBreakdown.push({ name: "No Users", value: 1, color: "#cbd5e1" });
  }

  // 9. Fetch global users with roles for Role Distribution
  let globalUsersQuery = supabase
    .from("users")
    .select("role_id, roles!users_role_id_fkey(name)");
  if (targetRoleId) {
    globalUsersQuery = globalUsersQuery.eq("role_id", targetRoleId);
  }
  const { data: globalUsers, error: errGlobal } = await globalUsersQuery;

  const roleMap = {};
  if (!errGlobal && globalUsers) {
    globalUsers.forEach((u) => {
      const roleName = u.roles?.name || "No Role";
      roleMap[roleName] = (roleMap[roleName] || 0) + 1;
    });
  }

  const roleColors = [
    "#1D4ED8",
    "#266bffff",
    "#81b1ffff",
    "#64748B",
    "#94A3B8",
    "#475569",
    "#0F172A",
  ];
  const roleBreakdown = Object.entries(roleMap).map(([name, value], idx) => ({
    name,
    value,
    color: roleColors[idx % roleColors.length]
  })).filter(item => item.value > 0);

  if (roleBreakdown.length === 0) {
    roleBreakdown.push({ name: "No Users", value: 1, color: "#cbd5e1" });
  }

  let directRegistrations = 0;
  let referralRegistrations = 0;
  allUsers?.forEach((u) => {
    if (u.approval_status === "approved") {
      if (u.referred_by_id) {
        referralRegistrations++;
      } else {
        directRegistrations++;
      }
    }
  });

  return {
    stats: {
      totalUsers: totalUsers || 0,
      activeUsers: activeUsers || 0,
      pendingApprovals: pendingApprovals || 0,
      totalAvailableCredits,
      totalAllocatedCredits,
      totalQuestions: finalQuestions,
      totalBlogs: finalBlogs,
      directRegistrations,
      referralRegistrations,
      utilizedCreditsUsers,
      exhaustedCreditsUsers,
      zeroCreditUsers: exhaustedCreditsUsers,
      zero_credit_users: exhaustedCreditsUsers,
      neweraPopupCreditIncreases,
      neweraPopupCreditUsers: neweraPopupCreditUsers ?? neweraPopupCreditIncreases,
      neweraPopupTotalCredits,
      depositCreditUsers,
      deposit_credit_users: depositCreditUsers,
      lotsFetchedCreditUsers,
      lots_fetched_credit_users: lotsFetchedCreditUsers,
    },
    recentUsers: recentUsers || [],
    registrationTrend,
    approvalBreakdown,
    roleBreakdown,
  };
}
