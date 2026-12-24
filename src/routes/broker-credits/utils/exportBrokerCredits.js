import * as XLSX from "xlsx";
import { format } from "date-fns";

const TYPE_LABELS = {
  welcome: "Welcome",
  link: "Link Account",
  deposit: "Deposit",
  lot: "Lot Credits",
};

function formatDateTime(isoString) {
  if (!isoString) return "—";
  try {
    return format(new Date(isoString), "dd MMM yyyy, hh:mm a");
  } catch {
    return String(isoString);
  }
}

function formatStatusLabel(status) {
  const s = (status || "pending").toLowerCase();
  if (s === "approved") return "Approved";
  if (s === "rejected") return "Rejected";
  if (s === "pending") return "Pending";
  return status || "Unknown";
}

function extractBrokerRequestRow(req) {
  const u = req?.users || {};
  const userName =
    u.full_name ||
    `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
    "Unnamed User";
  const email = u.email || req?.email || "—";
  const phone = u.phone_number || "—";
  const typeKey = (req?.request_type || "").toLowerCase();
  const typeLabel = TYPE_LABELS[typeKey] || req?.request_type || "—";
  const accountNumber =
    req?.account_number || req?.admin_context?.linked_account_number || "—";
  const statusKey = (req?.status || "pending").toLowerCase();

  return {
    userName,
    email,
    phone,
    brokerName: req?.broker_name || "—",
    typeLabel,
    accountNumber: String(accountNumber),
    statusKey,
    statusLabel: formatStatusLabel(req?.status),
    creditsAwarded:
      req?.credits_awarded !== undefined && req?.credits_awarded !== null
        ? req.credits_awarded
        : "—",
    depositAmount:
      req?.deposit_amount !== undefined && req?.deposit_amount !== null
        ? Number(req.deposit_amount).toFixed(2)
        : "—",
    lotCount:
      req?.lot_count !== undefined && req?.lot_count !== null
        ? req.lot_count
        : "—",
    rejectedReason: req?.rejected_reason || "—",
    createdAt: formatDateTime(req?.created_at),
    approvedAt: formatDateTime(req?.approved_at),
  };
}

function buildExportFilename(extension, filters = {}) {
  const { startDate, endDate } = filters;
  const today = format(new Date(), "yyyy-MM-dd");
  if (startDate && endDate) {
    return `Broker_Credit_Requests_${startDate}_to_${endDate}.${extension}`;
  }
  if (startDate) {
    return `Broker_Credit_Requests_from_${startDate}.${extension}`;
  }
  if (endDate) {
    return `Broker_Credit_Requests_until_${endDate}.${extension}`;
  }
  return `Broker_Credit_Requests_${today}.${extension}`;
}

function buildFilterSummary(filters = {}) {
  const parts = [];
  if (filters.status && filters.status !== "all") {
    parts.push(`Status: ${formatStatusLabel(filters.status)}`);
  } else {
    parts.push("Status: All Requests");
  }
  if (filters.brokerName) {
    parts.push(`Broker: ${filters.brokerName}`);
  }
  if (filters.requestType && filters.requestType !== "all") {
    parts.push(`Type: ${TYPE_LABELS[filters.requestType] || filters.requestType}`);
  }
  if (filters.startDate || filters.endDate) {
    parts.push(`Date: ${filters.startDate || "Start"} to ${filters.endDate || "Today"}`);
  }
  return parts.join("  |  ");
}

export function exportBrokerCreditsToExcel(requests = [], filters = {}) {
  const rows = requests.map((req, index) => {
    const r = extractBrokerRequestRow(req);
    return {
      "Sr No.": index + 1,
      "User Name": r.userName,
      "Email": r.email,
      "Phone": r.phone,
      "Broker": r.brokerName,
      "Request Type": r.typeLabel,
      "Account Number": r.accountNumber,
      "Status": r.statusLabel,
      "Credits Awarded": r.creditsAwarded,
      "Deposit Amount ($)": r.depositAmount,
      "Lot Count": r.lotCount,
      "Rejection Reason": r.rejectedReason,
      "Created Date": r.createdAt,
      "Approved Date": r.approvedAt,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Broker Credit Requests");

  const maxLens = {};
  rows.forEach((row) => {
    Object.entries(row).forEach(([col, val]) => {
      const len = String(val ?? "").length;
      maxLens[col] = Math.max(maxLens[col] || col.length, len);
    });
  });
  worksheet["!cols"] = Object.keys(maxLens).map((col) => ({
    wch: Math.min(45, maxLens[col] + 3),
  }));

  XLSX.writeFile(workbook, buildExportFilename("xlsx", filters));
}

export async function exportBrokerCreditsToPDF(requests = [], filters = {}) {
  const jspdfMod = await import("jspdf");
  const jsPDF = jspdfMod.jsPDF || jspdfMod.default;
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const normalizedRows = requests.map(extractBrokerRequestRow);

  let approvedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;
  let totalCredits = 0;

  normalizedRows.forEach((r) => {
    if (r.statusKey === "approved") {
      approvedCount += 1;
      if (r.creditsAwarded !== "—") totalCredits += Number(r.creditsAwarded) || 0;
    } else if (r.statusKey === "rejected") {
      rejectedCount += 1;
    } else {
      pendingCount += 1;
    }
  });

  doc.setFontSize(16);
  doc.setTextColor(24, 201, 139);
  doc.text("Broker Credit Requests Report", 10, 15);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}   |   Total: ${normalizedRows.length}   |   Pending: ${pendingCount}   |   Approved: ${approvedCount} (${totalCredits.toLocaleString()} Credits)   |   Rejected: ${rejectedCount}`,
    10,
    21
  );
  doc.text(buildFilterSummary(filters), 10, 26);

  const tableBody = normalizedRows.map((r, index) => [
    String(index + 1),
    r.userName,
    r.email,
    r.phone,
    r.brokerName,
    r.typeLabel,
    r.accountNumber,
    String(r.creditsAwarded),
    r.statusLabel,
    r.createdAt,
  ]);

  autoTable(doc, {
    startY: 30,
    margin: { left: 10, right: 10, bottom: 14 },
    head: [["Sr", "User", "Email", "Phone", "Broker", "Type", "Account #", "Credits", "Status", "Created"]],
    body: tableBody,
    theme: "striped",
    headStyles: {
      fillColor: [18, 18, 18],
      textColor: [24, 201, 139],
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: 2.5,
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [30, 30, 30],
      overflow: "linebreak",
      valign: "middle",
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 30 },
      2: { cellWidth: 46 },
      3: { cellWidth: 28 },
      4: { cellWidth: 27 },
      5: { cellWidth: 22, halign: "center" },
      6: { cellWidth: 30 },
      7: { cellWidth: 20, halign: "center", fontStyle: "bold" },
      8: { cellWidth: 22, halign: "center", fontStyle: "bold" },
      9: { cellWidth: 42 },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 8) {
        const statusKey = normalizedRows[data.row.index]?.statusKey;
        if (statusKey === "approved") {
          data.cell.styles.textColor = [5, 150, 105];
        } else if (statusKey === "pending") {
          data.cell.styles.textColor = [217, 119, 6];
        } else {
          data.cell.styles.textColor = [220, 38, 38];
        }
      }
    },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() - 10,
      doc.internal.pageSize.getHeight() - 7,
      { align: "right" }
    );
  }

  doc.save(buildExportFilename("pdf", filters));
}
