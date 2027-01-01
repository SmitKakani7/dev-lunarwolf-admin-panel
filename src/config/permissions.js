const tournamentPermission = {
  name: "tournament",
  label: "Lunar Arena",
  description: "Access to tournament administration and withdrawal reviews",
  path: "/lunar-arena",
  children: [
    {
      name: "tournament_score_adjust",
      label: "Adjust Score Bonus",
      description: "Ability to apply a one-time ranking score bonus to active tournament accounts",
    },
  ],
};

export const SYSTEM_PERMISSIONS = [
  tournamentPermission,
  {
    name: "dashboard",
    label: "Dashboard Module",
    description: "Access to the main Dashboard page and views",
    path: "/dashboard",
    children: [
      { name: "view_admin_dashboard", label: "Admin Dashboard View", description: "Ability to view the main admin system dashboard" },
      { name: "view_sales_dashboard", label: "Sales Dashboard View", description: "Ability to view the main sales team dashboard" },
      { name: "view_employee_dashboard", label: "Employee HRMS Dashboard View", description: "Ability to view individual employee HRMS dashboard" }
    ]
  },
  {
    name: "user",
    label: "User Management Module",
    description: "Access to User list page and view users",
    path: "/user",
    children: [
      { name: "create_user", label: "Create User", description: "Ability to add new users/employees" },
      { name: "edit_user", label: "Edit User", description: "Ability to edit existing user profiles" },
      { name: "delete_user", label: "Delete User", description: "Ability to delete/deactivate users" },
      { name: "add_credits", label: "Add Credits", description: "Ability to allocate/distribute credits to users" },
    ]
  },
  {
    name: "crm",
    label: "CRM Module",
    description: "Access to CRM dashboards and leads list",
    path: "/crm",
    children: [
      { name: "crm_dashboard", label: "CRM Dashboard Tab", description: "Ability to view the CRM dashboard tab" },
      { name: "crm_leads", label: "CRM Leads Tab", description: "Ability to view and filter the CRM leads list" },
      { name: "crm_reports", label: "CRM Reports Tab", description: "Ability to access the CRM Reports page" },
      { name: "create_lead", label: "Create Lead", description: "Ability to create new leads" },
      { name: "edit_lead", label: "Edit Lead", description: "Ability to edit existing leads" },
      { name: "delete_lead", label: "Delete Lead", description: "Ability to delete crm leads" },
      { name: "assign_lead", label: "Assign Lead Agent", description: "Ability to reassign lead agent" },
      { name: "view_all_leads", label: "View All Leads", description: "Access to view all CRM leads instead of only assigned ones" }
    ]
  },
  {
    name: "hrms",
    label: "HRMS Module",
    description: "Access to employee attendance, leaves, and salary",
    path: "/hrms",
    children: [
      { name: "hrms_dashboard", label: "HRMS Dashboard Tab", description: "Access to HRMS analytics dashboard" },
      { name: "hrms_attendance", label: "Attendance Tab", description: "Ability to view and clock attendance" },
      { name: "hrms_leaves", label: "Leave Requests Tab", description: "Ability to view and request leaves" },
      { name: "hrms_salary", label: "Salary Details Tab", description: "Ability to view salary records" },
      { name: "hrms_config", label: "Employee Config Tab", description: "Ability to configure employee hours/salaries" },
      { name: "manage_attendance", label: "Manage Employee Attendance", description: "Ability to view other employees' attendance" },
      { name: "manage_leaves", label: "Manage Employee Leaves", description: "Ability to approve or reject leave requests" },
      { name: "manage_salary", label: "Manage Employee Salaries", description: "Ability to calculate and adjust employee salaries" }
    ]
  },
  {
    name: "expenses",
    label: "Expenses Module",
    description: "Access to employee and company expenses",
    path: "/expenses"
  },
  {
    name: "emails",
    label: "Email Marketing Module",
    description: "Access to email templates and compose send email",
    path: "/emails"
  },
  {
    name: "contact_inquiries",
    label: "Contact Inquiries Module",
    description: "Access to view and manage contact form inquiries",
    path: "/contact-inquiries"
  },
  {
    name: "white_label_inquiries",
    label: "White Label Inquiries Module",
    description: "Access to view and manage institutional white-label inquiries",
    path: "/white-label-inquiries"
  },
  {
    name: "support_tickets",
    label: "Customer Support",
    description: "Access to customer support ticket queue and management",
    path: "/customer-support",
    children: [
      { name: "assign_ticket", label: "Assign Ticket", description: "Ability to assign tickets to agents" },
      { name: "assigned_support_tickets", label: "Assigned Customer Support", description: "Ability to view and handle support tickets assigned to the current employee" },
      { name: "all_support_tickets", label: "All Customer Support", description: "Access to view all support tickets, assign employees, and delete tickets" }
    ]
  },
  {
    name: "recorded_classes",
    label: "Education Module",
    description: "Access to create, publish and manage recorded classes, categories and students",
    path: "/recorded-classes"
  },
  {
    name: "history",
    label: "History Log Module",
    description: "Access to activity logs and history data",
    path: "/history"
  },
  {
    name: "referrals",
    label: "Referrals Module",
    description: "Access to viewing and searching user referrals",
    path: "/referrals"
  },
  {
    name: "brokers",
    label: "Brokers Module",
    description: "Access to view and manage partner brokers",
    path: "/brokers"
  },
  {
    name: "deposits",
    label: "Crypto Deposits & Payments",
    description: "Access to view crypto deposits and payment transactions",
    path: "/deposits"
  },
  {
    name: "indicators",
    label: "Bot Indicators & Conditions",
    description: "Access to manage custom bot indicators, trigger conditions, and parameter schemas",
    path: "/indicators"
  },
  {
    name: "marketplace",
    label: "EA Marketplace Module",
    description: "Access to manage marketplace categories, strategies/bots, plans, and view buyer requests",
    path: "/marketplace"
  },
  {
    name: "telegram",
    label: "Telegram Assistant Module",
    description: "Access to Telegram Assistant bot settings, linked users, and escalations",
    path: "/admin/telegram-assistant",
    children: [
      {
        name: "telegram_channel_post",
        label: "Post to Telegram Channels",
        description: "Ability to compose and post messages to configured Telegram community channels",
      },
    ],
  },
  {
    name: "setting",
    label: "Settings Module",
    description: "Access to core Settings (credits, lookups, projects)",
    path: "/settings",
    children: [
      { name: "credits_management", label: "Credits Management", description: "Access to credits configuration" },
      { name: "projects_management", label: "Projects Configuration", description: "Access to projects lookup settings" },
      { name: "sources_management", label: "Lead Sources Configuration", description: "Access to lead sources lookup settings" },
      { name: "statuses_management", label: "Lead Statuses Configuration", description: "Access to lead statuses lookup settings" },
      { name: "role_management", label: "Role Management", description: "Access to creating and editing roles" },
      { name: "permissions_management", label: "System Permissions", description: "Access to system permissions tab" },
      { name: "role_permissions_management", label: "Assign Role Permissions", description: "Access to assigning permissions to roles" },
      { name: "languages_management", label: "Languages Configuration", description: "Access to crm languages lookup settings" },
      { name: "departments_management", label: "Departments Configuration", description: "Access to crm departments lookup settings" },
      { name: "social_links_management", label: "Social Links Management", description: "Access to manage public community and social media links" },
      { name: "referral_plan_addons", label: "Referral Plan Addons", description: "Access to referral plan add-on bonus credits" }
    ]
  },
  {
    name: "setting",
    label: "Referral Plan Addons",
    description: "Access to manage referral plan add-on bonus credits per plan tier",
    path: "/admin/referral-plan-addons"
  }
];

// Helper to get a flat list of all permission names and descriptions configured in code
export function getFlatSystemPermissions() {
  const flat = [];
  SYSTEM_PERMISSIONS.forEach(parent => {
    flat.push({ name: parent.name, description: parent.description });
    if (parent.children) {
      parent.children.forEach(child => {
        flat.push({ name: child.name, description: child.description });
      });
    }
  });
  return flat;
}

// Dynamically categorize permission name into module structures
export function getPermissionModule(name) {
  const n = name.toLowerCase().trim();

  if (n === tournamentPermission.name || n === "tournament_score_adjust" || n.startsWith("tournament_")) {
    return tournamentPermission;
  }
  
  // Education Module
  if (n === "recorded_classes" || n.startsWith("recorded_classes_")) {
    return { name: "recorded_classes", label: "Education Module", description: "Access to create, publish and manage recorded classes, categories and students" };
  }

  // Deposits & Payments Module
  if (n === "deposits" || n.startsWith("deposits_") || n.includes("deposit") || n.includes("payment")) {
    return { name: "deposits", label: "Crypto Deposits & Payments", description: "Access to view crypto deposits and payment transactions" };
  }

  // Indicators Module
  if (n === "indicators" || n.startsWith("indicator") || n.includes("indicator") || n.includes("signal")) {
    return { name: "indicators", label: "Bot Indicators & Conditions", description: "Access to manage custom bot indicators, trigger conditions, and parameter schemas" };
  }

  // Marketplace Module
  if (n === "marketplace" || n.startsWith("marketplace_")) {
    return { name: "marketplace", label: "EA Marketplace Module", description: "Access to manage marketplace categories, strategies/bots, plans, and view buyer requests" };
  }

  // Telegram Assistant Module
  if (n === "telegram" || n.startsWith("telegram_")) {
    return { name: "telegram", label: "Telegram Assistant Module", description: "Access to Telegram Assistant bot settings, linked users, and escalations" };
  }

  // Brokers Module
  if (n === "brokers" || n.startsWith("brokers_") || n.includes("broker")) {
    return { name: "brokers", label: "Brokers Module", description: "Access to view and manage partner brokers" };
  }

  // Referrals Module
  if (n === "referrals" || n.startsWith("referrals_") || n.includes("referral")) {
    return { name: "referrals", label: "Referrals Module", description: "Access to viewing and searching user referrals" };
  }

  // CRM Module
  if (n === "crm" || n.startsWith("crm_") || n.includes("lead")) {
    return { name: "crm", label: "CRM Module", description: "Access to CRM dashboards and leads list" };
  }
  
  // HRMS Module
  if (n === "hrms" || n.startsWith("hrms_") || n.includes("attendance") || n.includes("leaves") || n.includes("salary")) {
    return { name: "hrms", label: "HRMS Module", description: "Access to employee attendance, leaves, and salary" };
  }

  // Dashboard Module
  if (n === "dashboard" || n.startsWith("dashboard_") || n.includes("dashboard")) {
    return { name: "dashboard", label: "Dashboard Module", description: "Access to the main Dashboard page and views" };
  }
  
  // Expenses & Reimbursements Module
  if (
    n === "expenses" ||
    n.startsWith("expenses_") ||
    n.includes("expense") ||
    n.includes("reimburse") ||
    n.includes("reimb")
  ) {
    return { name: "expenses", label: "Expenses & Reimbursements Module", description: "Access to company expenses and employee reimbursement requests" };
  }
  
  // White Label Inquiries Module
  if (n === "white_label_inquiries" || n.startsWith("white_label_") || n.includes("white_label") || n.includes("whitelabel")) {
    return { name: "white_label_inquiries", label: "White Label Inquiries Module", description: "Access to view and manage institutional white-label inquiries" };
  }
  // Customer Support Module
  if (
    n === "support_tickets" ||
    n === "assign_ticket" ||
    n === "assigned_support_tickets" ||
    n === "all_support_tickets" ||
    n.includes("ticket") ||
    n.includes("support")
  ) {
    return { name: "support_tickets", label: "Customer Support", description: "Access to customer support ticket queue and management" };
  }
  // Contact Inquiries Module
  if (n === "contact_inquiries" || n.startsWith("contact_inquiries_") || n.includes("contact_inquir") || n.includes("inquiry")) {
    return { name: "contact_inquiries", label: "Contact Inquiries Module", description: "Access to view and manage contact form inquiries" };
  }
  // User Management Module
  if (n === "user" || n.includes("user") || n === "add_credits") {
    return { name: "user", label: "User Management Module", description: "Access to User list page and view users" };
  }
  // History Log Module
  if (n === "history" || n.includes("history") || n.includes("log")) {
    return { name: "history", label: "History Log Module", description: "Access to activity logs and history data" };
  }
  // Settings Module
  if (n === "setting" || n === "settings" || n.startsWith("setting_") || n.startsWith("settings_") || n.includes("management") || n.includes("config") || n.includes("role") || n.includes("permission")) {
    return { name: "setting", label: "Settings Module", description: "Access to core Settings (credits, lookups, projects)" };
  }
  
  // Fallback for custom / platform-specific permissions
  return { name: "other", label: "Other Permissions", description: "Custom and platform-specific permissions" };
}

// Convert a database permission name into a beautiful Title Case label (First capital letter, others lowercase)
export function getPermissionLabel(name) {
  if (!name) return "";
  const n = name.toLowerCase().trim();
  if (n === "support_tickets") return "Customer Support";
  if (n === "assign_ticket") return "Assign Ticket";
  if (n === "assigned_support_tickets") return "Assigned Customer Support";
  if (n === "all_support_tickets") return "All Customer Support";
  const clean = name.replace(/[_-]+/g, " ").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

