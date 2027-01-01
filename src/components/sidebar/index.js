"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import styles from "./sidebar.module.scss";
import classNames from "classnames";
import CoursesIcon from "@/icons/coursesIcon";
import DashboardIcon from "@/icons/dashboardIcon";
import UserIcon from "@/icons/userIcon";
import UpIcon from "@/icons/upIcon";
import UsersIcon from "@/icons/usersIcon";
import UtilityIcon from "@/icons/utilityIcon";
import CourseCategoriesIcon from "@/icons/courseCategoriesIcon";
import LogoutIcon from "@/icons/logoutIcon";
import { Settings, CreditCard, FolderOpen, Radio, Tag, ShieldCheck, Briefcase, Clock, Calendar, DollarSign, List, ListFilter, KeyRound, Link2, Share2, Receipt, Mail, Globe, Building2, MessageSquareText, Coins, Send, LayoutTemplate, WalletCards, Users, UserCog, Layers, Activity, Megaphone, Gift, Trophy, Headphones, GraduationCap, Video, Store, Inbox, Bot, ChevronDown } from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { logoutUser } from "@/store/slices/authSlice";
import { SYSTEM_PERMISSIONS } from "@/config/permissions";
import { getWithdrawals } from "@/api/tournaments";
import { extractListData } from "@/routes/lunar-arena/model";

const Logo = "/assets/logo/logo.png";

const MARKETPLACE_SUBMENUS = [
  { key: "strategies", label: "Strategies", icon: Layers, path: "/marketplace?tab=strategies" },
  { key: "categories", label: "Categories", icon: Tag, path: "/marketplace?tab=categories" },
  { key: "requests", label: "Requests", icon: Inbox, path: "/marketplace?tab=requests" },
];

const LUNAR_ARENA_SUBMENUS = [
  { key: "tournaments", label: "All tournaments", icon: List, path: "/lunar-arena" },
  { key: "withdrawals", label: "Withdrawals", icon: WalletCards, path: "/lunar-arena/withdrawals" },
];

const AFFILIATE_SUBMENUS = [
  { key: "referrals", label: "User Referrals", icon: Users, path: "/referrals?tab=referrals" },
  { key: "commissions", label: "Commissions", icon: DollarSign, path: "/referrals?tab=commissions" },
  { key: "withdrawals", label: "Withdrawal Requests", icon: WalletCards, path: "/referrals?tab=withdrawals" },
  { key: "slabs", label: "Commission Slabs", icon: Layers, path: "/referrals?tab=slabs" },
];

const EMAIL_SUBMENUS = [
  { key: "templates", label: "Email Templates", icon: LayoutTemplate, path: "/emails?tab=templates" },
  { key: "send", label: "Send Email", icon: Send, path: "/emails?tab=send" },
  { key: "credentials", label: "Email Credentials", icon: KeyRound, path: "/emails?tab=credentials" },
  { key: "logs", label: "Email Logs", icon: Clock, path: "/emails?tab=logs" },
];

const SETTINGS_SUBMENUS = [
  { key: "credits", label: "Credits Management", icon: CreditCard, permission: "credits_management" },
  // { key: "telegram", label: "Telegram Settings", icon: Send, permission: "credits_management" },
  { key: "dashboard-tabs", label: "Dashboard Tabs", icon: ListFilter, permission: "credits_management" },
  { key: "social-links", label: "Social Links", icon: Share2, permission: "credits_management" },
  { key: "website-updates", label: "Website Updates", icon: Megaphone, permission: "credits_management" },
];

const TELEGRAM_SUBMENUS = [
  { key: "community", label: "Telegram Community", icon: Send, path: "/telegram-community" },
  { key: "assistant", label: "Telegram Assistant", icon: Bot, path: "/admin/telegram-assistant", permission: "telegram" },
];

const EDUCATION_SUBMENUS = [
  { key: "classes", label: "Recorded Classes", icon: Video, path: "/recorded-classes" },
  { key: "categories", label: "Categories", icon: FolderOpen, path: "/recorded-classes/categories" },
  { key: "purchases", label: "Purchases", icon: Receipt, path: "/recorded-classes/purchases" },
];

const CRM_SUBMENUS = [
  { key: "dashboard", label: "Dashboard", icon: DashboardIcon, path: "/crm?tab=dashboard", permission: "crm_dashboard" },
  { key: "leads", label: "Leads", icon: ListFilter, path: "/crm?tab=leads", permission: "crm_leads" },
  { key: "report", label: "Reports", icon: FolderOpen, path: "/crm/report", permission: "crm_reports" },
];

const HRMS_SUBMENUS = [
  { key: "dashboard", label: "Dashboard", icon: DashboardIcon, permission: "hrms_dashboard" },
  { key: "attendance", label: "Attendance", icon: Clock, permission: "hrms_attendance" },
  { key: "leaves", label: "Leave Management", icon: Calendar, permission: "hrms_leaves" },
  { key: "salary", label: "Salary", icon: DollarSign, permission: "hrms_salary" },
  { key: "config", label: "Employee Config", icon: Settings, permission: "hrms_config" },
  { key: "calendar", label: "Organization Calendar", icon: Calendar, permission: "hrms_config" },
];

const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: DashboardIcon },
  { path: "/user", label: "User", icon: UsersIcon },
  { path: "/system-users", label: "System Users", icon: UserCog },
  { path: "/subscription-plans", label: "Subscription Plans", icon: CreditCard },
  { path: "/deposits", label: "Crypto Deposits", icon: Coins },
  { path: "/indicators", label: "Bot Indicators", icon: Activity },
  { path: "/marketplace", label: "EA Marketplace", icon: Store },
  { path: "/lunar-arena", label: "Lunar Arena", icon: Trophy },
  { path: "/referrals", label: "Affiliate & Referrals", icon: CoursesIcon },
  { path: "/admin/referral-plan-addons", label: "Referral Plan Addons", icon: Gift },
  { path: "/brokers", label: "Brokers", icon: Building2 },
  { path: "/broker-credits", label: "Broker Credits Request", icon: ShieldCheck },
  { path: "/telegram-community", label: "Telegram", icon: Send },
  { path: "/recorded-classes", label: "Education", icon: GraduationCap },
  { path: "/history", label: "History", icon: CourseCategoriesIcon },
  // { path: "/crm", label: "CRM", icon: UtilityIcon },
  // { path: "/hrms", label: "HRMS", icon: Briefcase },
  // { path: "/expenses", label: "Expenses", icon: Receipt },
  { path: "/emails", label: "Email Marketing", icon: Mail },
  { path: "/contact-inquiries", label: "Contact Inquiries", icon: MessageSquareText },
  // { path: "/white-label-inquiries", label: "White Label Inquiries", icon: Layers },
  { path: "/customer-support", label: "Customer Support", icon: Headphones },
  { path: "/settings", label: "Settings", icon: Settings },
];

const SUPPORT_PERMISSIONS = [
  "support_tickets",
  "assign_ticket",
  "assigned_support_tickets",
  "all_support_tickets",
];

const ROUTE_PERMISSIONS = {
  "/broker-credits": "brokers",
  "/system-users": "user",
};
SYSTEM_PERMISSIONS.forEach((parent) => {
  if (parent.path) {
    ROUTE_PERMISSIONS[parent.path.toLowerCase().trim()] = parent.name.toLowerCase().trim();
  }
});

export default function Sidebar() {
  return (
    <Suspense fallback={<div className={styles.sidebar} />}>
      <SidebarInner />
    </Suspense>
  );
}

function SidebarInner() {
  const [user, setUser] = useState({});
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const modalRef = useRef(null);
  const dropdownRef = useRef(null);

  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;



  // Read permissions synchronously from localStorage as fallback so we never
  // flash the wrong nav on first render / page refresh
  const permissions = reduxPermissions ?? (() => {
    if (typeof window === "undefined") return null;
    try { return JSON.parse(localStorage.getItem("permissions") || "null"); } catch { return null; }
  })();

  // Don't render nav until we know the user's permissions
  const permissionsReady = permissions !== null;

  const reduxUser = authState?.user;
  const userRole = (reduxUser?.roles?.name || authState?.allRoles?.[reduxUser?.role_id] || "").toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";
  const isHrmsManager = permissionsReady && (
    hasNoRestrictions ||
    permissions.includes("manage_attendance") ||
    permissions.includes("manage_leaves") ||
    permissions.includes("manage_salary")
  );

  const visibleNavItems = permissionsReady
    ? NAV_ITEMS.filter(({ path }) => {
      if (hasNoRestrictions) return true;
      if (path === "/customer-support") {
        return SUPPORT_PERMISSIONS.some((p) => permissions.includes(p));
      }
      const requiredPerm = ROUTE_PERMISSIONS[path.toLowerCase().trim()];
      if (!requiredPerm) return true; // public path
      return (
        permissions.includes(requiredPerm) ||
        (path === "/broker-credits" && permissions.includes("broker_credits")) ||
        (path.includes("referral-plan-addons") && (permissions.includes("setting") || permissions.includes("settings")))
      );
    })
    : []; // render nothing until permissions are known

  const activeTab = searchParams.get("tab") || (pathname.startsWith("/settings") ? "credits" : pathname.startsWith("/hrms") ? "dashboard" : pathname.startsWith("/emails") ? "templates" : "");
  const isSettingsActive = pathname.startsWith("/settings");
  const isHrmsActive = pathname.startsWith("/hrms");
  const isCrmActive = pathname.startsWith("/crm");
  const isEmailActive = pathname.startsWith("/emails") || pathname.startsWith("/email-templates") || pathname.startsWith("/send-email");
  const emailActiveKey = searchParams.get("tab") || (pathname.startsWith("/send-email") ? "send" : "templates");
  const isEducationActive = pathname.startsWith("/recorded-classes");
  const educationActiveKey =
    ["categories", "purchases"].find((key) => pathname.startsWith(`/recorded-classes/${key}`)) || "classes";
  const isReferralsActive = pathname.startsWith("/referrals") || pathname.startsWith("/affiliate");
  const referralsActiveKey = searchParams.get("tab") || "referrals";
  const isLunarArenaActive = pathname.startsWith("/lunar-arena");
  const lunarArenaActiveKey = pathname.startsWith("/lunar-arena/withdrawals") ? "withdrawals" : "tournaments";
  const isMarketplaceActive = pathname.startsWith("/marketplace");
  const marketplaceActiveKey = searchParams.get("tab") || "strategies";
  const isTelegramActive =
    pathname.startsWith("/telegram-community") || pathname.startsWith("/admin/telegram-assistant");
  const telegramActiveKey = pathname.startsWith("/admin/telegram-assistant") ? "assistant" : "community";
  const dropdownOpenMap = {
    "/marketplace": isMarketplaceActive,
    "/lunar-arena": isLunarArenaActive,
    "/referrals": isReferralsActive,
    "/telegram-community": isTelegramActive,
    "/recorded-classes": isEducationActive,
    "/crm": isCrmActive,
    "/emails": isEmailActive,
    "/settings": isSettingsActive,
    "/hrms": isHrmsActive,
  };
  const [pendingWithdrawals, setPendingWithdrawals] = useState(0);

  // Sync pending withdrawal badge for the Lunar Arena sidebar group (SETTINGS permission)
  const canAccessWithdrawals =
    permissionsReady &&
    (hasNoRestrictions || permissions.includes("setting") || permissions.includes("settings"));

  useEffect(() => {
    if (!canAccessWithdrawals) {
      setPendingWithdrawals(0);
      return undefined;
    }

    let active = true;
    const fetchPendingCount = async () => {
      try {
        const data = await getWithdrawals({ status_filter: "PENDING", page: 1, limit: 1 });
        if (!active) return;
        const { total } = extractListData(data);
        setPendingWithdrawals(Math.max(0, Number(total) || 0));
      } catch {
        // Leave existing count intact if backend is temporarily unreachable
      }
    };

    if (!isLunarArenaActive) {
      fetchPendingCount();
    }

    const handleUpdate = (event) => {
      if (typeof event?.detail?.pendingWithdrawals === "number") {
        setPendingWithdrawals(Math.max(0, event.detail.pendingWithdrawals));
      } else {
        fetchPendingCount();
      }
    };
    window.addEventListener("lunar_arena:updated", handleUpdate);
    return () => {
      active = false;
      window.removeEventListener("lunar_arena:updated", handleUpdate);
    };
  }, [canAccessWithdrawals, isLunarArenaActive]);

  // active key for CRM: tab param or "report" if on /crm/report
  const crmActiveKey = pathname.startsWith("/crm/report") ? "report" : (searchParams.get("tab") || "dashboard");

  // Lock body scroll when modal open
  useEffect(() => {
    document.body.style.overflow = showLogoutModal ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [showLogoutModal]);

  // Close modal on outside click
  useEffect(() => {
    const handler = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        setShowLogoutModal(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Load user from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser({
          name: parsed.first_name && parsed.last_name
            ? `${parsed.first_name} ${parsed.last_name}`
            : parsed.name || parsed.email || "User",
          role: parsed.role?.name || parsed.role || "",
        });
      }
    } catch { }
  }, []);

  const isActive = (path) => {
    if (path === "/") return pathname === path;
    if (path === "/telegram-community") return isTelegramActive;
    return pathname.startsWith(path);
  };

  const handleSignOut = () => {
    setShowLogoutModal(false);
    setIsDropdownOpen(false);
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      localStorage.removeItem("permissions");
      localStorage.removeItem("allRoles");
      document.cookie.split(";").forEach((c) => {
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
      });
    }
    dispatch(logoutUser());
    window.location.href = "/";
  };

  return (
    <>
      <aside className={styles.sidebar}>
        {/* Logo */}
        <div className={styles.asideLogo} onClick={() => window.location.reload()}>
          <div className={styles.logo}>
            <img src={Logo} alt="Lunar Wolf" width={588} height={148} />
          </div>
        </div>

        {/* Nav */}
        <div className={styles.aside}>
          <div className={styles.asideBody}>
            {!permissionsReady ? null : visibleNavItems.map(({ path, label, icon: Icon }) => {
              const hasDropdown = path in dropdownOpenMap;
              const isDropdownExpanded = Boolean(dropdownOpenMap[path]);
              return (
              <div key={path}>
                <div
                  className={classNames(styles.menu, { [styles.active]: isActive(path) })}
                  data-active={isActive(path) ? "true" : undefined}
                  aria-current={isActive(path) ? "page" : undefined}
                  aria-expanded={hasDropdown ? isDropdownExpanded : undefined}
                  onClick={() => router.push(path === "/settings" ? `/settings?tab=credits` : path === "/hrms" ? `/hrms?tab=dashboard` : path === "/crm" ? `/crm?tab=dashboard` : path === "/emails" ? `/emails?tab=templates` : path === "/referrals" ? `/referrals?tab=referrals` : path === "/marketplace" ? `/marketplace?tab=strategies` : path)}
                >
                  <div className={styles.iconWrap}>
                    <Icon size={18} />
                  </div>
                  <span className={styles.menuLabel}>{label}</span>
                  {hasDropdown && (
                    <ChevronDown
                      size={15}
                      className={classNames(styles.menuChevron, {
                        [styles.menuChevronOpen]: isDropdownExpanded,
                      })}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Marketplace submenus */}
                {path === "/marketplace" && isMarketplaceActive && (
                  <div className={styles.subMenu}>
                    {MARKETPLACE_SUBMENUS.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = marketplaceActiveKey === sub.key;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: isSubActive,
                          })}
                          data-active={isSubActive ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Lunar Arena submenus */}
                {path === "/lunar-arena" && isLunarArenaActive && (
                  <div className={styles.subMenu}>
                    {LUNAR_ARENA_SUBMENUS.filter((sub) =>
                      sub.key === "withdrawals" ? canAccessWithdrawals : true
                    ).map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = lunarArenaActiveKey === sub.key;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: isSubActive,
                          })}
                          data-active={isSubActive ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                          {sub.key === "withdrawals" && pendingWithdrawals > 0 && (
                            <span
                              className={styles.subMenuBadge}
                              aria-label={`${pendingWithdrawals} pending`}
                            >
                              {pendingWithdrawals}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Affiliate & Referrals submenus */}
                {path === "/referrals" && isReferralsActive && (
                  <div className={styles.subMenu}>
                    {AFFILIATE_SUBMENUS.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = referralsActiveKey === sub.key;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: isSubActive,
                          })}
                          data-active={isSubActive ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Email Marketing submenus */}
                {path === "/emails" && isEmailActive && (
                  <div className={styles.subMenu}>
                    {EMAIL_SUBMENUS.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = emailActiveKey === sub.key;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: isSubActive,
                          })}
                          data-active={isSubActive ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Telegram submenus */}
                {path === "/telegram-community" && isTelegramActive && (
                  <div className={styles.subMenu}>
                    {TELEGRAM_SUBMENUS.filter((sub) => {
                      if (hasNoRestrictions) return true;
                      if (!sub.permission) return true;
                      return permissions && permissions.includes(sub.permission);
                    }).map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = telegramActiveKey === sub.key;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: isSubActive,
                          })}
                          data-active={isSubActive ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Education submenus */}
                {path === "/recorded-classes" && isEducationActive && (
                  <div className={styles.subMenu}>
                    {EDUCATION_SUBMENUS.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = educationActiveKey === sub.key;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: isSubActive,
                          })}
                          data-active={isSubActive ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* CRM submenus */}
                {path === "/crm" && isCrmActive && (
                  <div className={styles.subMenu}>
                    {CRM_SUBMENUS.filter((sub) => {
                      if (hasNoRestrictions) return true;
                      if (!sub.permission) return true;
                      return permissions && permissions.includes(sub.permission);
                    }).map((sub) => {
                      const SubIcon = sub.icon;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: crmActiveKey === sub.key,
                          })}
                          data-active={crmActiveKey === sub.key ? "true" : undefined}
                          onClick={() => router.push(sub.path)}
                        >
                          <div className={styles.iconWrap}><SubIcon size={18} /></div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Settings submenus */}
                {path === "/settings" && isSettingsActive && (
                  <div className={styles.subMenu}>
                    {SETTINGS_SUBMENUS.filter((sub) => {
                      if (hasNoRestrictions) return true;
                      if (!sub.permission) return true;
                      return permissions && permissions.includes(sub.permission);
                    }).map((sub) => {
                      const SubIcon = sub.icon;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: activeTab === sub.key,
                          })}
                          data-active={activeTab === sub.key ? "true" : undefined}
                          onClick={() => router.push(`/settings?tab=${sub.key}`)}
                        >
                          <div className={styles.iconWrap}>
                            <SubIcon size={18} />
                          </div>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* HRMS submenus */}
                {path === "/hrms" && isHrmsActive && (
                  <div className={styles.subMenu}>
                    {HRMS_SUBMENUS.filter((sub) => {
                      if (hasNoRestrictions) return true;
                      if (!sub.permission) return true;
                      return permissions && permissions.includes(sub.permission);
                    }).map((sub) => {
                      const SubIcon = sub.icon;
                      const label = (sub.key === "attendance" || sub.key === "leaves") && !isHrmsManager
                        ? `My ${sub.label}`
                        : sub.label;
                      return (
                        <div
                          key={sub.key}
                          className={classNames(styles.subMenuItem, {
                            [styles.subMenuItemActive]: activeTab === sub.key,
                          })}
                          data-active={activeTab === sub.key ? "true" : undefined}
                          onClick={() => router.push(`/hrms?tab=${sub.key}`)}
                        >
                          <div className={styles.iconWrap}>
                            <SubIcon size={18} />
                          </div>
                          <span>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              );
            })}
          </div>

          {/* Footer — profile */}
          <div className={styles.asideFooter} ref={dropdownRef}>
            {isDropdownOpen && (
              <div className={styles.profileDropdown}>
                <div
                  className={styles.dropdownItem}
                  onClick={(e) => { e.stopPropagation(); setIsDropdownOpen(false); setShowLogoutModal(true); }}
                >
                  <LogoutIcon className={styles.dropdownIcon} />
                  <span>Logout</span>
                </div>
              </div>
            )}
            <div
              className={styles.profileBox}
              onClick={() => setIsDropdownOpen((v) => !v)}
            >
              <div className={styles.profile}>
                <UserIcon />
              </div>
              <div className={styles.textgrid}>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{user.name || "Admin"}</span>
                  {user.role && <span className={styles.userRole}>{user.role}</span>}
                </div>
                <UpIcon className={classNames({ [styles.rotate]: isDropdownOpen })} />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent} ref={modalRef}>
            <h3>Log out?</h3>
            <p>Are you sure you want to log out?</p>
            <div className={styles.modalActions}>
              <button className={styles.cancelButton} onClick={() => setShowLogoutModal(false)}>
                Cancel
              </button>
              <button className={styles.logoutButton} onClick={handleSignOut}>
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
