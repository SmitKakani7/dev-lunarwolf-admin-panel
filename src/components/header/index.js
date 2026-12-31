"use client";
import React from "react";
import { usePathname } from "next/navigation";
import styles from "./header.module.scss";
import { useHeader } from "./HeaderContext";

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/user": "Users",
  "/system-users": "System Users",
  "/subscription-plans": "Subscription Plans",
  "/deposits": "Crypto Deposits",
  "/payments": "Payments",
  "/indicators": "Bot Indicators",
  "/marketplace": "EA Marketplace",
  "/lunar-arena": "Lunar Arena",
  "/referrals": "Referrals",
  "/affiliate": "Referrals",
  "/referral-plan-addons": "Referral Plan Addons",
  "/admin/referral-plan-addons": "Referral Plan Addons",
  "/brokers": "Brokers",
  "/broker-credits": "Broker Credit Requests",
  "/telegram-community": "Telegram Community",
  "/admin/telegram-assistant": "Telegram Assistant",
  "/recorded-classes": "Education",
  "/history": "History",
  "/crm": "CRM",
  "/hrms": "HRMS",
  "/expenses": "Expenses",
  "/contact-inquiries": "Contact Inquiries",
  "/white-label-inquiries": "White Label Inquiries",
  "/customer-support": "Customer Support",
  "/emails": "Email Marketing",
  "/email-templates": "Email Templates",
  "/send-email": "Send Email",
  "/role-management": "Role Management",
  "/settings": "Settings",
  "/social-links": "Social Links",
};

function getPageTitle(pathname) {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  const match = Object.keys(ROUTE_TITLES).find(
    (route) => pathname.startsWith(`${route}/`)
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
