"use client";
import React from "react";
import { usePathname } from "next/navigation";
import styles from "./header.module.scss";
import { useHeader } from "./HeaderContext";

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/user": "Users",
  "/referrals": "Referrals",
  "/history": "History",
  "/crm": "CRM",
  "/hrms": "HRMS",
  "/expenses": "Expenses",
  "/newsletter": "Newsletter Subscribers",
  "/role-management": "Role Management",
  "/settings": "Settings",
  "/social-links": "Social Links",
};

function getPageTitle(pathname) {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  const match = Object.keys(ROUTE_TITLES).find(
    (route) => route !== "/" && pathname.startsWith(route)
  );
  return match ? ROUTE_TITLES[match] : "Admin Panel";
}

export default function Header() {
  const pathname = usePathname();
  const title = getPageTitle(pathname);
  const { headerContent } = useHeader();

  return (
    <header className={styles.userheader}>
      <div className={styles.title}>
        <h2>{title}</h2>
      </div>
      {headerContent && (
        <div className={styles.headerActions}>
          {headerContent}
        </div>
      )}
    </header>
  );
}
