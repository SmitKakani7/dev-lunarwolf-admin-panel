"use client";
import Header from "@/components/header";
import Sidebar from "@/components/sidebar";
import actionStyles from "@/components/button/actions.module.scss";
import { useRouter, usePathname } from "next/navigation";
import React, { useEffect, useState, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { setPermissions } from "@/store/slices/authSlice";
import { fetchUserPermissions } from "@/api/supabaseRoles";
import { HeaderProvider } from "@/components/header/HeaderContext";
import { hrmsApi } from "@/api/hrms";
import { LogIn, X } from "lucide-react";
import { toast } from "sonner";
import { SYSTEM_PERMISSIONS } from "@/config/permissions";
import { supabase } from "@/lib/supabaseClient";

// Derive route permission rules from the centralized config
const ROUTE_PERMISSIONS = {
  "/system-users": "user",
};
SYSTEM_PERMISSIONS.forEach((parent) => {
  if (parent.path) {
    ROUTE_PERMISSIONS[parent.path.toLowerCase().trim()] = parent.name.toLowerCase().trim();
  }
});

const CLOCK_IN_SHOWN_KEY = "clockin_prompt_date";

function ClockInPrompt({ onDismiss, onSuccess }) {
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const handleClockIn = async () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by this browser.");
      return;
    }

    setLoading(true);
    const toastId = toast.loading("Verifying your location...");

    try {
      // 1. Fetch office locations from Supabase
      const { data: offices, error: officeErr } = await supabase
        .from("hrms_office_location")
        .select("*");

      if (officeErr) throw officeErr;

      // 2. Helper to compute distance (Haversine formula)
      function calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3; // Earth radius in meters
        const phi1 = (lat1 * Math.PI) / 180;
        const phi2 = (lat2 * Math.PI) / 180;
        const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
        const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

        const a =
          Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
          Math.cos(phi1) * Math.cos(phi2) *
          Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // Distance in meters
      }

      // 3. Get user position
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const userLat = position.coords.latitude;
          const userLon = position.coords.longitude;

          toast.dismiss(toastId);

          if (offices.length === 0) {
            const distance = calculateDistance(userLat, userLon, 25.2048, 55.2708);
            if (distance <= 20) {
              try {
                await hrmsApi.clockIn(note.trim() || undefined);
                toast.success("Clocked in successfully");
                if (onSuccess) onSuccess();
                else onDismiss();
              } catch (err) {
                toast.error(err.message || "Failed to clock in");
              } finally {
                setLoading(false);
              }
            } else {
              toast.error("Access Denied: You are not within the office location.");
              setLoading(false);
            }
            return;
          }

          let inRange = false;
          for (const office of offices) {
            const lat = parseFloat(office.latitude);
            const lon = parseFloat(office.longitude);
            const rad = office.radius ? parseFloat(office.radius) : 20;
            const distance = calculateDistance(userLat, userLon, lat, lon);
            if (distance <= rad) {
              inRange = true;
              break;
            }
          }

          if (inRange) {
            try {
              await hrmsApi.clockIn(note.trim() || undefined);
              toast.success("Clocked in successfully");
              if (onSuccess) onSuccess();
              else onDismiss();
            } catch (err) {
              toast.error(err.message || "Failed to clock in");
            } finally {
              setLoading(false);
            }
          } else {
            toast.error("Access Denied: You are not within the office location.");
            setLoading(false);
          }
        },
        (error) => {
          toast.dismiss(toastId);
          console.error("Location error:", error);
          toast.error("Location permission denied. Please allow location access to clock in/out.");
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } catch (e) {
      toast.dismiss(toastId);
      toast.error(e.message || "Failed to verify location");
      setLoading(false);
    }
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <div style={modalHead}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <LogIn size={18} color="#34d399" />
            <span style={{ fontWeight: 700, fontSize: 15, color: "var(--text-main)" }}>Clock In</span>
          </div>
          <button style={closeBtn} onClick={onDismiss}>
            <X size={16} />
          </button>
        </div>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--text-muted)" }}>
          You haven&apos;t clocked in today. Add an optional note and clock in to start your day.
        </p>
        <textarea
          style={textarea}
          placeholder="Add a note… (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
          <button className={actionStyles.secondary} style={ghostBtn} onClick={onDismiss}>
            Later
          </button>
          <button className={actionStyles.primary} style={primaryBtn} disabled={loading} onClick={handleClockIn}>
            {loading ? "Clocking in…" : <><LogIn size={13} style={{ marginRight: 5 }} />Clock In</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// Inline styles — Dark theme
const overlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", backdropFilter: "blur(10px)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modal = { background: "var(--bg-surface)", border: "1px solid var(--border-light)", borderRadius: 16, width: "100%", maxWidth: 420, padding: 24, boxShadow: "0 20px 60px rgba(0,0,0,0.95), 0 0 25px rgba(var(--primary-rgb), 0.15)" };
const modalHead = { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 };
const closeBtn = { width: 28, height: 28, border: "1px solid var(--border-light)", background: "var(--bg-elevated)", borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" };
const textarea = { width: "100%", minHeight: 80, padding: "9px 12px", border: "1px solid var(--border-light)", borderRadius: 8, fontSize: 13, color: "var(--text-main)", background: "var(--bg-elevated)", fontFamily: "inherit", resize: "vertical", outline: "none", boxSizing: "border-box" };
const ghostBtn = { padding: "8px 14px", fontSize: 13 };
const primaryBtn = { padding: "8px 16px", fontSize: 13, display: "flex", alignItems: "center" };


export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);
  const token = authState.token;
  const user = authState.user;
  const permissions = authState.permissions;

  const [showClockPrompt, setShowClockPrompt] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);

  // Determine if user is required to clock in (has hrms_attendance permission, except admin)
  const needsClockIn = useCallback(() => {
    const userRole = (user?.roles?.name || authState?.allRoles?.[user?.role_id] || "").toLowerCase().trim();
    if (userRole === "admin") return false;
    return permissions && permissions.includes("hrms_attendance");
  }, [permissions, user, authState?.allRoles]);

  // Poll clock status to keep geofence watcher state in sync
  useEffect(() => {
    if (!needsClockIn()) return;

    const checkStatus = () => {
      hrmsApi.getToday().then((res) => {
        const today = res?.data || res;
        if (today?.clock_in && !today?.clock_out) {
          setIsClockedIn(true);
        } else {
          setIsClockedIn(false);
        }
      }).catch(() => { });
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, [needsClockIn]);

  // Geofence exit watcher to automatically clock out employee
  useEffect(() => {
    if (!isClockedIn) return;

    let watchId = null;

    const startWatching = async () => {
      try {
        const { data: offices } = await supabase
          .from("hrms_office_location")
          .select("*");

        function calculateDistance(lat1, lon1, lat2, lon2) {
          const R = 6371e3;
          const phi1 = (lat1 * Math.PI) / 180;
          const phi2 = (lat2 * Math.PI) / 180;
          const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
          const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

          const a =
            Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          return R * c;
        }

        if (navigator.geolocation) {
          watchId = navigator.geolocation.watchPosition(
            async (position) => {
              const userLat = position.coords.latitude;
              const userLon = position.coords.longitude;

              if (!offices || offices.length === 0) {
                const distance = calculateDistance(userLat, userLon, 25.2048, 55.2708);
                if (distance > 20) {
                  try {
                    await hrmsApi.clockOut();
                    setIsClockedIn(false);
                    toast.error("Auto Clock-Out: You are outside the office area.");
                    window.dispatchEvent(new Event("clock_status_changed"));
                  } catch (err) {
                    console.error("Auto clockout error:", err);
                  }
                }
                return;
              }

              let inRangeOfAny = false;
              for (const office of offices) {
                const lat = parseFloat(office.latitude);
                const lon = parseFloat(office.longitude);
                const rad = office.radius ? parseFloat(office.radius) : 20;
                const distance = calculateDistance(userLat, userLon, lat, lon);
                if (distance <= rad) {
                  inRangeOfAny = true;
                  break;
                }
              }

              if (!inRangeOfAny) {
                try {
                  await hrmsApi.clockOut();
                  setIsClockedIn(false);
                  toast.error("Auto Clock-Out: You are outside the office area.");
                  window.dispatchEvent(new Event("clock_status_changed"));
                } catch (err) {
                  console.error("Auto clockout error:", err);
                }
              }
            },
            (error) => {
              console.error("WatchPosition location error:", error);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0
            }
          );
        }
      } catch (err) {
        console.error("Error setting up geofence watcher:", err);
      }
    };

    startWatching();

    return () => {
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [isClockedIn]);



  // Show clock-in prompt for employees who haven't clocked in today AND are at the office
  useEffect(() => {
    if (!needsClockIn()) return;

    // Check if already clocked in today
    hrmsApi.getToday().then((res) => {
      const today = res?.data || res;
      if (!today?.clock_in) {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              try {
                const { data: offices } = await supabase
                  .from("hrms_office_location")
                  .select("*");

                function calculateDistance(lat1, lon1, lat2, lon2) {
                  const R = 6371e3; // Earth radius in meters
                  const phi1 = (lat1 * Math.PI) / 180;
                  const phi2 = (lat2 * Math.PI) / 180;
                  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
                  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

                  const a =
                    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
                    Math.cos(phi1) * Math.cos(phi2) *
                    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
                  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                  return R * c;
                }

                const lat1 = position.coords.latitude;
                const lon1 = position.coords.longitude;

                if (!offices || offices.length === 0) {
                  const distance = calculateDistance(lat1, lon1, 25.2048, 55.2708);
                  if (distance <= 20) {
                    setShowClockPrompt(true);
                  }
                  return;
                }

                let inRange = false;
                for (const office of offices) {
                  const lat2 = parseFloat(office.latitude);
                  const lon2 = parseFloat(office.longitude);
                  const rad = office.radius ? parseFloat(office.radius) : 20;
                  const distance = calculateDistance(lat1, lon1, lat2, lon2);
                  if (distance <= rad) {
                    inRange = true;
                    break;
                  }
                }

                if (inRange) {
                  setShowClockPrompt(true);
                }
              } catch (_) { }
            },
            () => { }, // Ignore error, don't show prompt if permission denied/unavailable
            { enableHighAccuracy: true, timeout: 5000 }
          );
        }
      }
    }).catch(() => { });
  }, [needsClockIn]);

  // Redirect to login if not authenticated
  useEffect(() => {
    const storedToken =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token && !storedToken) {
      router.push("/");
    }
  }, [token, router]);

  // On refresh: permissions may be null in Redux but stored in localStorage.
  // We initialize from localStorage to prevent flashing, but always fetch the
  // latest permissions from Supabase in the background to stay synced.
  useEffect(() => {
    if (permissions === null) {
      const storedPerms = typeof window !== "undefined"
        ? localStorage.getItem("permissions")
        : null;
      if (storedPerms) {
        try {
          dispatch(setPermissions(JSON.parse(storedPerms)));
        } catch (_) { }
      }
    }

    const storedUser = typeof window !== "undefined"
      ? localStorage.getItem("user")
      : null;
    let parsedUser = null;
    try { parsedUser = storedUser ? JSON.parse(storedUser) : null; } catch (_) { }

    const userId = user?.id || parsedUser?.id;
    const userEmail = user?.email || parsedUser?.email;

    if (userId || userEmail) {
      fetchUserPermissions(userId, userEmail).then((perms) => {
        dispatch(setPermissions(perms));
      });
    }
  }, [user, dispatch]);

  // Route guard: redirect to first allowed route if user lacks permission for current route
  useEffect(() => {
    // Manually typed URLs block for disabled modules
    const blockedPaths = ["/crm", "/hrms", "/expenses"];
    const currentPath = pathname.toLowerCase();
    if (blockedPaths.some(p => currentPath === p || currentPath.startsWith(p + "/"))) {
      router.replace("/dashboard");
      return;
    }

    if (permissions === null) return; // not loaded yet, wait

    // Grant full access only to users with the Admin role
    const userRole = (user?.roles?.name || authState?.allRoles?.[user?.role_id] || "").toLowerCase().trim();
    if (userRole === "admin") return;

    // Define default sidebar menu order for fallback redirection
    const DEFAULT_MENU_ORDER = [
      "/dashboard",
      "/user",
      "/system-users",
      "/subscription-plans",
      "/deposits",
      "/indicators",
      "/marketplace",
      "/lunar-arena",
      "/referrals",
      "/recorded-classes",
      "/history",
      "/brokers",
      "/crm",
      "/hrms",
      "/expenses",
      "/contact-inquiries",
      "/white-label-inquiries",
      "/customer-support",
      "/settings"
    ];

    const SUPPORT_PERMISSIONS = [
      "support_tickets",
      "assign_ticket",
      "assigned_support_tickets",
      "all_support_tickets",
    ];

    // Find the first allowed path
    let fallbackPath = "/dashboard";
    const allowedPath = DEFAULT_MENU_ORDER.find((path) => {
      if (path === "/customer-support") {
        return SUPPORT_PERMISSIONS.some((p) => permissions.includes(p));
      }
      const requiredPerm = ROUTE_PERMISSIONS[path];
      return !requiredPerm || permissions.includes(requiredPerm);
    });
    if (allowedPath) {
      fallbackPath = allowedPath;
    }

    // If they land on dashboard but do not have dashboard permission, redirect to fallback
    if (pathname.toLowerCase() === "/dashboard" && !permissions.includes("dashboard")) {
      router.replace(fallbackPath);
      return;
    }

    for (const [prefix, perm] of Object.entries(ROUTE_PERMISSIONS)) {
      if (prefix === "/dashboard") continue; // Avoid self-redirect loop
      if (prefix === "/customer-support") {
        const hasSupportPerm = SUPPORT_PERMISSIONS.some((p) => permissions.includes(p));
        if (pathname.toLowerCase().startsWith(prefix) && !hasSupportPerm) {
          router.replace(fallbackPath);
          break;
        }
        continue;
      }
      if (prefix === "/lunar-arena" && pathname.toLowerCase().startsWith("/lunar-arena/withdrawals")) {
        const hasSettingsPerm = permissions.includes("setting") || permissions.includes("settings");
        if (!hasSettingsPerm) {
          router.replace(fallbackPath);
          break;
        }
        continue;
      }
      if (pathname.toLowerCase().startsWith(prefix) && !permissions.includes(perm)) {
        router.replace(fallbackPath);
        break;
      }
    }
  }, [pathname, permissions, router]);

  return (
    <HeaderProvider>
      <div className="user-panel-layout">
        <div className="sidebar-panel">
          <Sidebar />
        </div>
        <div className="children-layout">
          <Header />
          <div className="page-content">
            {children}
          </div>
        </div>
      </div>
      {showClockPrompt && (
        <ClockInPrompt
          onDismiss={() => setShowClockPrompt(false)}
          onSuccess={() => {
            setShowClockPrompt(false);
            setIsClockedIn(true);
            window.dispatchEvent(new Event("clock_status_changed"));
          }}
        />
      )}
    </HeaderProvider>
  );
}
