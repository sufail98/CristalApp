import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import Navbar from "../../../Common/Navbar";
import ContentTable from "../../../Common/LayOut/ContentTable";
import SalaryReportFilter from "./SalaryReportFilter";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { apps } from "../../../../utils/menuData";
import useReportExport from "../../../../hooks/useReportExport";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";

/* ─── Mobile breakpoint hook ─── */
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.innerWidth < 768
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
};

/* ─── Date formatter ─── */
const formatDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d)) return "-";
  const day   = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "short" });
  return `${day} - ${month} - ${d.getFullYear()}`;
};

/* ─── Currency formatter ─── */
const formatCurrency = (val) => {
  const n = parseFloat(val);
  if (isNaN(n)) return "-";
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/* ─── Generate Pay Slip HTML for printing ─── */
const generatePayslipHTML = (data) => {
  const val = (v) => (v !== undefined && v !== null && v !== "") ? v : "N/A";
  const fmt = (v) => {
    const n = parseFloat(v);
    return isNaN(n) ? "0.00" : n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
  };

  const logoUrl    = data.school_logo
    ? `https://online.cristaledu.com/Api/public${data.school_logo}`
    : null;
  const earnings   = Array.isArray(data.earnings)   ? data.earnings   : [];
  const deductions = Array.isArray(data.deductions) ? data.deductions : [];
  const maxLen     = Math.max(earnings.length, deductions.length, 1);

  let edRows = "";
  for (let i = 0; i < maxLen; i++) {
    const e = earnings[i]   || null;
    const d = deductions[i] || null;
    edRows += `
      <tr>
        <td class="e-name">${e ? e.name : ""}</td>
        <td class="e-amt">${e ? fmt(e.amount) : ""}</td>
        <td class="d-name">${d ? d.name + " :" : ""}</td>
        <td class="d-amt">${d ? fmt(d.amount) : ""}</td>
      </tr>`;
  }

  const addressLine = (data.address && data.address !== "N/A")
    ? `<div class="school-sub">${data.address}</div>` : "";
  const phoneLine   = (data.phone   && data.phone   !== "N/A")
    ? `<div class="school-sub">${data.phone}</div>`   : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Pay Slip</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 12px;
      color: #000;
      background: #fff;
      padding: 14px 20px;
      max-width: 760px;
      margin: 0 auto;
    }

    /* ── School header ── */
    .school-hdr {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .school-name { font-size: 18px; font-weight: 700; }
    .school-sub  { font-size: 11.5px; margin-top: 2px; }
    .logo        { width: 70px; height: 70px; object-fit: contain; }

    /* ── Outer bordered box ── */
    .slip-box {
      width: 100%;
    }

    /* ── "Pay Slip" title ── */
    .slip-title {
      text-align: center;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 1px;
      padding: 4px 0;
      border: 3px double #000;
    }

    /* ── All inner tables share these base rules ── */
    .info-tbl,
    .ed-tbl {
      width: 100%;
      border-collapse: collapse;
    }

    /* ── Employee info + Attendance ── */
    .info-tbl td {
      padding: 5px 7px;
      font-size: 12px;
      vertical-align: middle;
      border-bottom: none;
      line-height: 1.15;
    }

    /* thick line after designation */
    .row-desig td {
      border-bottom: 2px solid #000 !important;
      padding-bottom: 8px !important;
    }

    /* label columns */
    .lbl  { width: 14%; white-space: nowrap; }
    /* colon column */
    .col  { width: 1%; padding: 1px 2px; white-space: nowrap; text-align: center; }
    /* value columns */
    .val  { font-weight: 600; }
   .vbold {
      font-weight: 700;
      text-align: right;
      padding-right: 8px;
    }
    /* numeric value — right-aligned, used for attendance numbers */
    .num  { text-align: right; font-weight: 600; padding-right: 12px; }

    /* ── Earnings / Deductions ── */
.ed-tbl th {
  font-size: 12px;
  font-weight: 700;
  padding: 5px 8px;
  border-top: 3px double #000;
  border-bottom: 3px double #000;
  background: #fff;
  text-align: left;
}

    /* center separator only inside body */
    .ed-tbl tbody td:nth-child(3),
    .ed-tbl tfoot td:nth-child(3) {
      border-left: 1px solid #000;
    }

    .ed-tbl th.r { text-align: right; }

.ed-tbl td {
  font-size: 12px;
  padding: 5px 8px;
  border-bottom: 1px solid #ccc;
  vertical-align: middle;
  line-height: 1.4;
}

    /* column widths */
    .e-name { width: 36%; }
    .e-amt  { width: 14%; text-align: right; }
    .d-name { width: 36%; }
    .d-amt  { width: 14%; text-align: right; }

    /* ── Totals ── */
.totals td {
  font-weight: 700;
  padding: 4px 8px;
  border-top: 1.5px solid #000;
  border-bottom: 1px solid #000;
}

    .totals td.r { text-align: right; }

    /* ── Net Pay ── */
.netpay td {
  font-weight: 700;
  font-size: 12.5px;
  padding: 4px 8px;
  border-top: 1.5px solid #000;
  border-bottom: 3px double #000;
}

    .netpay td.r { text-align: right; }

    /* ── Words & signatory ── */
    .words     { font-size: 11.5px; font-style: italic; padding: 4px 8px 2px 8px; }
    .signatory { text-align: right; font-size: 12px; font-weight: 700;
                 padding: 14px 10px 4px 8px; }

    @media print {
      body { padding: 6px 10px; }
      @page { size: A4 portrait; margin: 6mm; }
    }
  </style>
</head>
<body>

  <!-- ═══ SCHOOL HEADER ═══ -->
  <div class="school-hdr">
    <div>
      <div class="school-name">${data.school_name || "N/A"}</div>
      ${addressLine}
      ${phoneLine}
    </div>
    ${logoUrl
      ? `<img class="logo" src="${logoUrl}" alt="logo" onerror="this.style.display='none'"/>`
      : ""}
  </div>

  <!-- ═══ BORDERED BOX ═══ -->
  <div class="slip-box">

    <!-- Title -->
    <div class="slip-title">Pay Slip</div>

    <!-- Employee info -->
    <table class="info-tbl">
      <tbody>
        <tr>
          <td class="lbl">Employee Code</td>
          <td class="col">&nbsp;:&nbsp;</td>
          <td class="val" style="width:20%">${val(data.employee_code)}</td>
          <td class="lbl" style="width:18%; padding-left:38px;">Salary Month</td>
          <td class="col">&nbsp;:&nbsp;</td>
          <td class="vbold" style="text-align:right; padding-right:8px;">${val(data.salary_month)}</td>
        </tr>
        <tr>
          <td class="lbl">Employee Name:</td>
          <td class="col"></td>
          <td class="val">${val(data.employee_name)}</td>
          <td class="lbl" style="width:18%; padding-left:38px;">Salary Date</td>
          <td class="col">&nbsp;:&nbsp;</td>
          <td class="vbold" style="text-align:right; padding-right:8px;">${val(data.salary_date)}</td>
        </tr>
        <tr class="row-desig">
          <td class="lbl">Designation</td>
          <td class="col">&nbsp;:&nbsp;</td>
          <td class="val" colspan="4">${val(data.designation)}</td>
        </tr>

        <!-- ── Attendance ── -->
        <tr>
          <td class="lbl">Working Days</td>
          <td class="col">&nbsp;:&nbsp;</td>
          <td class="num" style="width:20%">${val(data.working_days)}</td>
          <td class="lbl" style="width:18%; padding-left:38px;">Present Days</td>
          <td class="col">&nbsp;:&nbsp;</td>
          <td class="num" style="text-align:right; padding-right:8px;">${val(data.present_days)}</td>
        </tr>
        <tr>
          <tr>
  <td class="lbl">Pending CL</td>
  <td class="col">&nbsp;:&nbsp;</td>
  <td class="num" style="width:28%">${val(data.pending_cl)}</td>
  <td colspan="3"></td>
</tr>
<tr>
  <td class="lbl">Casual Leave</td>
  <td class="col">&nbsp;:&nbsp;</td>
  <td class="num" style="width:28%">${val(data.casual_leave)}</td>
  <td colspan="3"></td>
</tr>
<tr>
  <td class="lbl">LOP Days</td>
  <td class="col"></td>
  <td class="num" style="width:28%">${val(data.lop_days)}</td>
  <td colspan="3"></td>
</tr>
      </tbody>
    </table>

    <!-- ── Earnings / Deductions ── -->
    <table class="ed-tbl">
      <thead>
        <tr>
          <th class="e-name">Earnings</th>
          <th class="e-amt r">Amount</th>
          <th class="d-name">Deductions</th>
          <th class="d-amt r">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${edRows}
      </tbody>
      <tfoot>
        <tr class="totals">
          <td><strong>Total Earnings :</strong></td>
          <td class="r">${fmt(data.total_earnings)}</td>
          <td><strong>Total Deductions :</strong></td>
          <td class="r">${fmt(data.total_deductions)}</td>
        </tr>
        <tr class="netpay">
          <td><strong>Net Pay :</strong></td>
          <td class="r">${fmt(data.net_pay)}</td>
          <td colspan="2"></td>
        </tr>
      </tfoot>
    </table>

    <!-- Amount in words -->
    <div class="words">${val(data.amount_in_words)}</div>

    <!-- Authorised Signatory -->
    <div class="signatory">Authorised Signatory</div>

  </div><!-- /slip-box -->

  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
};

/* ─────────────────────────────────────────────
   PrintButton component
───────────────────────────────────────────── */
const PrintButton = ({ row, filters, branchId }) => {
  const [printing, setPrinting] = useState(false);

  const handlePrint = async () => {
    const employeeId = row.employeeid || row.employee_id || row.id;
    if (!employeeId) {
      showToast.error("Employee ID not found");
      return;
    }

    try {
      setPrinting(true);

      const payload = {
        employee_id: Number(employeeId),
        month:       filters.month || `${new Date().toISOString().slice(0, 7)}-01`,
        branch_id:   Number(branchId),
      };

      // Use axiosInstance so all headers (X-Database-Name, Authorization, etc.)
      // are automatically included — same as every other API call in this app.
      const res = await axiosInstance.post(
        "https://online.cristaledu.com/Api/public/api/payslip",
        payload
      );

      // axiosInstance interceptor already unwraps res.data, so `res` IS the body
      // (same pattern: fetchReport uses res?.rows directly, not res.data?.rows).
      // Guard for both cases just in case.
      const json = res?.status === true ? res : (res?.data ?? res);

      if (!json?.status || !json?.data) {
        throw new Error(json?.message || "Failed to fetch pay slip");
      }

      const html = generatePayslipHTML(json.data);
      const win  = window.open("", "_blank", "width=850,height=700");
      if (!win) {
        showToast.error("Pop-up blocked. Please allow pop-ups and try again.");
        return;
      }
      win.document.write(html);
      win.document.close();
    } catch (err) {
      console.error("Pay slip error:", err);
      showToast.error(err.message || "Failed to load pay slip");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <button
      onClick={handlePrint}
      disabled={printing}
      title="Print Pay Slip"
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium
        transition-all duration-150 select-none
        ${printing
          ? "bg-blue-50 text-blue-400 border border-blue-200 cursor-not-allowed"
          : "bg-blue-600 hover:bg-blue-700 text-white border border-blue-600 hover:shadow-sm cursor-pointer"
        }
      `}
    >
      {printing ? (
        <>
          <svg
            className="w-3 h-3 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12" cy="12" r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span>Loading...</span>
        </>
      ) : (
        <>
          <svg
            className="w-3 h-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          <span>Print</span>
        </>
      )}
    </button>
  );
};

/* ─────────────────────────────────────────────
   Mobile card — fields match actual API response
───────────────────────────────────────────── */
const SalaryCard = ({ row, filters, branchId }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center border border-blue-100">
          {row.SNo}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 text-sm leading-tight truncate">
            {row.employeename || "-"}
          </p>
          <p className="text-xs text-gray-500 truncate">{row.employeecode || "-"}</p>
        </div>
      </div>
      <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-1 rounded whitespace-nowrap">
        ₹ {formatCurrency(row.paidsalary)}
      </span>
    </div>

    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Salary Date" value={row.salarydate ? formatDate(row.salarydate) : "-"} />
      <CardField label="Salary"      value={`₹ ${formatCurrency(row.salary)}`} />
      <CardField label="Advance"     value={`₹ ${formatCurrency(row.advance)}`} />
      <CardField label="Bonus"       value={`₹ ${formatCurrency(row.bonus)}`} />
      <CardField label="Deduction"   value={`₹ ${formatCurrency(row.deduction)}`} />
      <CardField label="LOP"         value={`₹ ${formatCurrency(row.lop)}`} />
    </div>

    {/* Print button in mobile card */}
    <div className="pt-1 border-t border-gray-100">
      <PrintButton row={row} filters={filters} branchId={branchId} />
    </div>
  </div>
);

const CardField = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-gray-400 font-medium uppercase tracking-wide" style={{ fontSize: "10px" }}>
      {label}
    </span>
    <span className="text-gray-700 font-medium truncate">{value || "—"}</span>
  </div>
);

/* ═══════════════════════════════════════════
   Main component
═══════════════════════════════════════════ */
const SalaryReport = () => {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const userId   = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const {
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("salaryReport");

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const payrollApp = apps.find((app) => app.nameKey === "apps.payroll");
  const menus      = payrollApp?.menus || [];

  /* ── Default filters matching API payload ── */
  const defaultFilters = useMemo(() => ({
    designation_id: "0",
    month:          `${new Date().toISOString().slice(0, 7)}-01`,
    branch_id:      Number(branchId),
    category_id:    "0",
    cash_bank_id:   "0",
  }), [branchId]);

  /* ── Visible columns match actual API fields (all lowercased) ── */
  const defaultVisibleColumns = [
    "SNo",
    "employeecode",
    "employeename",
    "salarydate",
    "salary",
    "advance",
    "bonus",
    "deduction",
    "lop",
    "paidsalary",
    "actions",
  ];

  const [records,        setRecords]        = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [searchQuery,    setSearchQuery]    = useState("");
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);
  const [filters,        setFilters]        = useState(defaultFilters);

  /* ── Filtered + numbered rows ── */
  const filteredRecords = useMemo(() => {
    if (!searchQuery) return records;
    const q = searchQuery.toLowerCase();
    return records.filter((r) =>
      [r.employeename, r.employeecode].some((val) =>
        val?.toString().toLowerCase().includes(q)
      )
    );
  }, [records, searchQuery]);

  const numberedRecords = useMemo(
    () => filteredRecords.map((r, i) => ({ ...r, SNo: i + 1 })),
    [filteredRecords]
  );

  /* ── Build API payload ── */
  const buildPayload = (f) => ({
    designation_id: f.designation_id ?? "0",
    month:          f.month || `${new Date().toISOString().slice(0, 7)}-01`,
    branch_id:      Number(branchId),
    category_id:    f.category_id ?? "0",
    cash_bank_id:   f.cash_bank_id ?? "0",
  });

  /* ── Fetch salary report ── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const res = await axiosInstance.post("/salary-report", buildPayload(currentFilters));

      console.log("res keys:", Object.keys(res));
      console.log("res.data:", res.data);
      console.log("res.data type:", typeof res.data);
      console.log("full res:", res);

      const raw = res?.rows || [];

      const dataRows = Array.isArray(raw)
        ? raw.filter(
            (item) =>
              item.employeeName !== "Total :" &&
              item.employeename !== "Total :"
          )
        : [];

      const normalised = dataRows.map((item) =>
        Object.keys(item).reduce((acc, key) => {
          acc[key.toLowerCase()] = item[key];
          return acc;
        }, {})
      );

      console.log("✅ Normalised rows (lowercased keys):");
      console.table(normalised);

      setRecords(normalised);
    } catch (err) {
      console.error("❌ Salary report fetch failed:", err);
      console.error("Status:", err?.response?.status);
      console.error("Response data:", err?.response?.data);
      showToast.error(t("common.messages.error", "Failed to fetch data"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [branchId]);

  const handleFilterChange = (field, value) => {
    const updated = { ...filters, [field]: value };
    setFilters(updated);
    fetchReport(updated);
  };

  const handleClearFilters = () => {
    setFilters(defaultFilters);
    setSearchQuery("");
    fetchReport(defaultFilters);
  };

  /* ── Table columns — match actual API field names (lowercased) ── */
  const columns = [
    { key: "SNo",          label: "Sl No",        width: "70px",  align: "center" },
    { key: "employeecode", label: "Emp Code",      width: "120px" },
    { key: "employeename", label: "Employee Name", width: "200px" },
    { key: "salarydate",   label: "Salary Date",   width: "130px", align: "center" },
    { key: "salary",       label: "Salary",        width: "120px", align: "right" },
    { key: "advance",      label: "Advance",       width: "120px", align: "right" },
    { key: "bonus",        label: "Bonus",         width: "110px", align: "right" },
    { key: "deduction",    label: "Deduction",     width: "120px", align: "right" },
    { key: "lop",          label: "LOP",           width: "100px", align: "right" },
    { key: "paidsalary",   label: "Paid Salary",   width: "130px", align: "right" },
    { key: "actions",      label: "Pay Slip",      width: "110px", align: "center" },
  ];

  /* ── renderCell — match actual API field names ── */
  const renderCell = (key, row) => {
    if (["salary", "advance", "bonus", "deduction", "lop", "paidsalary"].includes(key)) {
      return (
        <span className="font-mono tabular-nums">
          {formatCurrency(row[key])}
        </span>
      );
    }
    if (key === "salarydate") return formatDate(row[key]);
    if (key === "actions") {
      return (
        <PrintButton row={row} filters={filters} branchId={branchId} />
      );
    }
    return row[key] ?? "-";
  };

  /* ── Export helpers (exclude actions column from exports) ── */
  const getExportOptions = () => {
    const monthLabel = filters.month
      ? new Date(filters.month).toLocaleString("en-US", { month: "long", year: "numeric" })
      : "All Months";
    return {
      fileName: "Salary_Report",
      title:    "Salary Report",
      subtitle: monthLabel,
      columns: visibleColumns
        .filter((key) => key !== "actions")
        .map((key) => {
          const col = columns.find((c) => c.key === key);
          if (!col) return null;
          return {
            key:   col.key,
            label: col.label,
            align: col.align ?? "left",
            width: Math.max(10, Math.round((parseInt(col.width) || 100) / 8)),
          };
        })
        .filter(Boolean),
      data:  numberedRecords,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!records.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };
  const handleExportPdf = () => {
    if (!records.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };
  const handleExportCsv = () => {
    if (!records.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  const tableMaxHeight = isMobile ? undefined : "calc(100vh - 230px)";

  /* ── Permission gates ── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!canView) return <NoAccess message={message.view} />;

  /* ══════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">
      <Navbar
        menus={menus}
        pageTitle={t("apps.payroll", "Payroll")}
        subTitle={t("salaryReport.title", "Salary Report")}
        actionButtons={[]}
        rightSideActionButtons={[
          ...(records.length > 0
            ? [
                {
                  label:   "Export Report",
                  variant: "primary",
                  icon: (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),
                  dropdown: [
                    {
                      label: "Excel (.xlsx)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: "PDF (.pdf)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: "CSV (.csv)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      ),
                      onClick: handleExportCsv,
                    },
                  ],
                },
              ]
            : []),
        ]}
      />

      {/* ── Filter bar ── */}
      <div className="p-3">
        <SalaryReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={numberedRecords.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ══════════ DESKTOP TABLE ══════════ */}
      <div className="hidden md:block">
        <ContentTable
          columns={columns}
          data={numberedRecords}
          loading={loading}
          maxHeight={tableMaxHeight}
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={renderCell}
          onVisibleColumnsChange={setVisibleColumns}
        />
      </div>

      {/* ══════════ MOBILE CARD VIEW ══════════ */}
      <div className="block md:hidden pb-20">
        {loading ? (
          <div className="px-3 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex gap-2 items-center">
                    <div className="w-7 h-7 rounded-full bg-gray-200" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-32 bg-gray-200 rounded" />
                      <div className="h-2.5 w-20 bg-gray-100 rounded" />
                    </div>
                  </div>
                  <div className="h-6 w-20 bg-gray-200 rounded" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4, 5, 6].map((m) => (
                    <div key={m} className="space-y-1">
                      <div className="h-2 w-10 bg-gray-100 rounded" />
                      <div className="h-3 w-24 bg-gray-200 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : numberedRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
              </svg>
            </div>
            <p className="text-sm text-gray-500 font-medium">No salary records found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting the month or filters above</p>
          </div>
        ) : (
          <>
            <div className="px-3 pt-1 pb-2">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {numberedRecords.length} record{numberedRecords.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="px-3 space-y-3">
              {numberedRecords.map((row, i) => (
                <SalaryCard
                  key={row.employeeid ?? row.sl_no ?? i}
                  row={row}
                  filters={filters}
                  branchId={branchId}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SalaryReport;