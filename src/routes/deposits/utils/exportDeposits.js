import * as XLSX from "xlsx";
import { format } from "date-fns";

function formatDateTime(isoString) {
  if (!isoString) return "—";
  try {
    return format(new Date(isoString), "dd MMM yyyy, hh:mm a");
  } catch {
    return String(isoString);
  }
}

function formatStatusLabel(status) {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "COMPLETED":
    case "SUCCESS":
      return "Completed";
    case "PAID":
      return "Paid";
    case "WAITING_PAYMENT":
      return "Waiting Payment";
    case "CREATED":
      return "Created";
    case "PENDING":
      return "Pending";
    case "EXPIRED":
      return "Expired";
    case "CANCELLED":
      return "Cancelled";
    case "FAILED":
      return "Failed";
    default:
      return status || "Unknown";
  }
}

function extractDepositRow(item) {
  const orderId = item.cregis_order_id || item.invoice_number || item.id || "—";
  let userEmail = item.users?.email || item.user?.email || item.email || "";
  let userName = item.users?.full_name || item.user?.full_name || "";

  if (!userEmail && item.webhook_payload) {
    try {
      const rawData = item.webhook_payload.data;
      const parsed = typeof rawData === "string" ? JSON.parse(rawData) : rawData;
      if (parsed?.payer_email) {
        userEmail = parsed.payer_email;
        userName = parsed.payer_id || userEmail.split("@")[0];
      }
    } catch (_) {}
  }
  if (!userName) {
    userName = userEmail ? userEmail.split("@")[0] : "Anonymous User";
  }

  const planName =
    item.subscription_plans?.name ||
    item.plan_name ||
    item.tier ||
    item.plan ||
    "Direct Deposit";
  const amount = Number(item.amount || 0);
  const currency = item.currency || "USDT";
  const chain = (item.chain || "TRON").toUpperCase();
  const statusUpper = (item.status || "").toUpperCase();

  return {
    orderId,
    userName,
    userEmail: userEmail || "—",
    planName,
    amount,
    currency,
    amountFormatted: `${amount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`,
    chain,
    depositAddress: item.deposit_address || "—",
    txHash: item.tx_hash || "— Pending",
    statusUpper,
    statusLabel: formatStatusLabel(item.status),
    createdAt: formatDateTime(item.created_at),
    completedAt: formatDateTime(item.completed_at),
  };
}

function buildExportFilename(extension, filters = {}) {
  const { startDate, endDate } = filters;
  const today = format(new Date(), "yyyy-MM-dd");
  if (startDate && endDate) {
    return `Crypto_Deposits_${startDate}_to_${endDate}.${extension}`;
  }
  if (startDate) {
    return `Crypto_Deposits_from_${startDate}.${extension}`;
  }
  if (endDate) {
    return `Crypto_Deposits_until_${endDate}.${extension}`;
  }
  return `Crypto_Deposits_${today}.${extension}`;
}

function buildFilterSummary(filters = {}) {
  const parts = [];
  if (filters.startDate || filters.endDate) {
    parts.push(`Date: ${filters.startDate || "Start"} to ${filters.endDate || "Today"}`);
  }
  if (filters.status && filters.status !== "ALL") {
    parts.push(`Status: ${formatStatusLabel(filters.status)}`);
  }
  if (filters.chain && filters.chain !== "ALL") {
    parts.push(`Network: ${filters.chain}`);
  }
  if (filters.search && filters.search.trim()) {
    parts.push(`Search: "${filters.search.trim()}"`);
  }
  return parts.length > 0 ? parts.join("  |  ") : "Filters: All Records";
}

export function exportDepositsToExcel(deposits = [], filters = {}) {
  const rows = deposits.map((item, index) => {
    const r = extractDepositRow(item);
    return {
      "Sr No.": index + 1,
      "Order ID": r.orderId,
      "User Name": r.userName,
      "User Email": r.userEmail,
      "Plan": r.planName,
      "Amount": Number(r.amount.toFixed(2)),
      "Currency": r.currency,
      "Network": r.chain,
      "Deposit Address": r.depositAddress,
      "Tx Hash": r.txHash,
      "Status": r.statusLabel,
      "Created Date": r.createdAt,
      "Completed Date": r.completedAt,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Crypto Deposits");

  const maxLens = {};
  rows.forEach((row) => {
    Object.entries(row).forEach(([col, val]) => {
      const len = String(val ?? "").length;
      maxLens[col] = Math.max(maxLens[col] || col.length, len);
    });
  });
  worksheet["!cols"] = Object.keys(maxLens).map((col) => ({
    wch: Math.min(48, maxLens[col] + 3),
  }));

  XLSX.writeFile(workbook, buildExportFilename("xlsx", filters));
}

export async function exportDepositsToPDF(deposits = [], filters = {}) {
  const jspdfMod = await import("jspdf");
  const jsPDF = jspdfMod.jsPDF || jspdfMod.default;
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const normalizedRows = deposits.map(extractDepositRow);

  let completedCount = 0;
  let completedVolume = 0;
  normalizedRows.forEach((r) => {
    if (r.statusUpper === "COMPLETED" || r.statusUpper === "PAID" || r.statusUpper === "SUCCESS") {
      completedCount += 1;
      completedVolume += r.amount;
    }
  });

  doc.setFontSize(16);
  doc.setTextColor(24, 201, 139);
  doc.text("Crypto Deposits & Payments Report", 10, 15);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}   |   Total Records: ${normalizedRows.length}   |   Completed: ${completedCount} ($${completedVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT)`,
    10,
    21
  );
  doc.text(buildFilterSummary(filters), 10, 26);

  const tableBody = normalizedRows.map((r, index) => [
    String(index + 1),
    r.orderId,
    r.userName,
    r.userEmail,
    r.planName,
    r.amountFormatted,
    r.chain,
    r.txHash,
    r.statusLabel,
    r.createdAt,
  ]);

  autoTable(doc, {
    startY: 30,
    margin: { left: 10, right: 10, bottom: 14 },
    head: [["Sr", "Order ID", "User", "Email", "Plan", "Amount", "Network", "Tx Hash", "Status", "Date"]],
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
      1: { cellWidth: 28 },
      2: { cellWidth: 30 },
      3: { cellWidth: 42 },
      4: { cellWidth: 26 },
      5: { cellWidth: 24, fontStyle: "bold" },
      6: { cellWidth: 20, halign: "center" },
      7: { cellWidth: 42 },
      8: { cellWidth: 22, halign: "center", fontStyle: "bold" },
      9: { cellWidth: 33 },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 8) {
        const statusUpper = normalizedRows[data.row.index]?.statusUpper;
        if (statusUpper === "COMPLETED" || statusUpper === "PAID" || statusUpper === "SUCCESS") {
          data.cell.styles.textColor = [5, 150, 105];
        } else if (statusUpper === "WAITING_PAYMENT" || statusUpper === "CREATED" || statusUpper === "PENDING") {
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
