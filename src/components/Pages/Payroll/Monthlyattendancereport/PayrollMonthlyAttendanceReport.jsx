import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import Navbar from "../../../Common/Navbar";
import ContentTable from "../../../Common/LayOut/ContentTable";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { apps } from "../../../../utils/menuData";
import useReportExport from "../../../../hooks/useReportExport";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";
import Dropdown from "../../../Common/LayOut/Dropdown";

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

/* ─────────────────────────────────────────────
   Helper: compute attendance counts from array
   Adjust status string values to match your API
───────────────────────────────────────────── */
const computeAttendance = (attendance) => {
  // Guard: ensure we always work with a real array
 const entries = attendance && typeof attendance === "object" && !Array.isArray(attendance)
  ? Object.values(attendance)
  : [];
const present = entries.filter((s) => ["P", "Present", "present"].includes(s)).length;
const absent  = entries.filter((s) => ["A", "Absent",  "absent" ].includes(s)).length;
const leave   = entries.filter((s) => ["L", "Leave",   "leave", "CL", "SL", "EL"].includes(s)).length;
const lop     = entries.filter((s) => ["LOP", "lop",   "Loss of Pay"].includes(s)).length;
const halfday = entries.filter((s) => ["HalfDay", "Half Day", "halfday"].includes(s)).length;
const total   = entries.length;
return { total, present, absent, leave, lop, halfday };
};

/* ─────────────────────────────────────────────
   Mobile card
───────────────────────────────────────────── */
const AttendanceCard = ({ row }) => (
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
    </div>

    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Total Days" value={row.totaldays} />
<CardField label="Present"    value={row.presentdays} />
<CardField label="Absent"     value={row.absentdays} />
{/* <CardField label="Leave"      value={row.leavedays} /> */}
<CardField label="Half Day"   value={row.halfday} />
{/* <CardField label="LOP"        value={row.lop} /> */}
    </div>
  </div>
);

const CardField = ({ label, value }) => (
  <div className="flex flex-col">
    <span
      className="text-gray-400 font-medium uppercase tracking-wide"
      style={{ fontSize: "10px" }}
    >
      {label}
    </span>
    <span className="text-gray-700 font-medium truncate">{value ?? "—"}</span>
  </div>
);

/* ═══════════════════════════════════════════
   Main component
═══════════════════════════════════════════ */
const PayrollMonthlyAttendanceReport = () => {
  const { t }    = useTranslation();
  const isMobile = useIsMobile();

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const {
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("monthlyAttendanceReport");

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const payrollApp = apps.find((app) => app.nameKey === "apps.payroll");
  const menus      = payrollApp?.menus || [];

  /* ── Default filters ── */
  const defaultFilters = useMemo(
    () => ({
      branch_id:      Number(branchId),
      designation_id: "0",
      month:          `${new Date().toISOString().slice(0, 7)}-01`,
      status:         "All",
    }),
    [branchId]
  );

  const defaultVisibleColumns = [
  "SNo", "employeecode", "employeename",
  "totaldays", "presentdays", "absentdays", "halfday", 
];

  const [records,            setRecords]            = useState([]);
  const [loading,            setLoading]            = useState(false);
  const [searchQuery,        setSearchQuery]        = useState("");
  const [visibleColumns,     setVisibleColumns]     = useState(defaultVisibleColumns);
  const [filters,            setFilters]            = useState(defaultFilters);

  /* ── Dropdown options ── */
  const [designationOptions, setDesignationOptions] = useState([{ value: "0", label: "-- All --" }]);
  const [dropdownLoading,    setDropdownLoading]    = useState(false);

  const statusOptions = [
    { value: "All",      label: "All" },
    { value: "Active",   label: "Active" },
    { value: "Inactive", label: "Inactive" },
  ];

  /* ── Fetch designations ── */
  useEffect(() => {
    const fetchDesignations = async () => {
      try {
        setDropdownLoading(true);
        const res  = await axiosInstance.post("/designations", { branchId: Number(branchId), userId: null });
        const data = res?.data || res || [];
        const arr  = Array.isArray(data) ? data : data?.data || [];
        setDesignationOptions([
          { value: "0", label: "-- All --" },
          ...arr.map((d) => ({ value: d.designationId, label: d.designationName })),
        ]);
      } catch (err) {
        console.error("Failed to fetch designations:", err);
      } finally {
        setDropdownLoading(false);
      }
    };
    fetchDesignations();
  }, [branchId]);

  /* ── Filtered + numbered ── */
  const filteredRecords = useMemo(() => {
    if (!searchQuery) return records;
    const q = searchQuery.toLowerCase();
    return records.filter((r) =>
      [r.employeename, r.employeecode].some((v) =>
        v?.toString().toLowerCase().includes(q)
      )
    );
  }, [records, searchQuery]);

  const numberedRecords = useMemo(
    () => filteredRecords.map((r, i) => ({ ...r, SNo: i + 1 })),
    [filteredRecords]
  );

  /* ── Build payload ── */
  const buildPayload = (f) => ({
    branch_id:      Number(branchId),
    designation_id: f.designation_id ?? "0",
    month:          f.month || `${new Date().toISOString().slice(0, 7)}-01`,
    status:         f.status || "All",
  });

  /* ── Fetch report ── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const res = await axiosInstance.post(
        "/monthly-attandance-report",
        buildPayload(currentFilters)
      );

      // Support both wrapped and unwrapped responses
      const raw = res?.rows ?? res?.data?.rows ?? res?.data ?? res ?? [];
      const dataRows = Array.isArray(raw) ? raw : [];

      setRecords(
        dataRows.map((item) => {
          // API returns camelCase — normalise + compute attendance totals
          const { total, present, absent, leave, lop, halfday } = computeAttendance(item.attendance);

          return {
            sl_no:        item.sl_no,
            employeeid:   item.employeeId,
            employeecode: item.employeeCode,
            employeename: item.employeeName,
            // Keep these if the API adds them later
            designationname: item.designationName || item.designationname || "-",
            status:          item.status || "-",
            // Computed from attendance[]
            totaldays:    total,
            presentdays:  present,
            absentdays:   absent,
//             leavedays:    leave,
// lop,
halfday,
attendance:   item.attendance || {},
          };
        })
      );
    } catch (err) {
      console.error("❌ Monthly attendance report fetch failed:", err);
      showToast.error(t("common.messages.error", "Failed to fetch data"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  /* ── Columns ── */
 const columns = [
  { key: "SNo",          label: "Sl No",        width: "70px",  align: "center" },
  { key: "employeecode", label: "Emp Code",      width: "120px" },
  { key: "employeename", label: "Employee Name", width: "200px" },
  { key: "totaldays",    label: "Total Days",    width: "110px", align: "center" },
  { key: "presentdays",  label: "Present",       width: "100px", align: "center" },
  { key: "absentdays",   label: "Absent",        width: "100px", align: "center" },
  // { key: "leavedays",    label: "Leave",         width: "100px", align: "center" },
  { key: "halfday",      label: "Half Day",      width: "100px", align: "center" },
  // { key: "lop",          label: "LOP",           width: "90px",  align: "center" },
];

  /* ── renderCell ── */
  const renderCell = (key, row) => row[key] ?? "-";

  /* ── Export ── */
  const getExportOptions = () => {
    const monthLabel = filters.month
      ? new Date(filters.month).toLocaleString("en-US", { month: "long", year: "numeric" })
      : "All Months";
    return {
      fileName: "Monthly_Attendance_Report",
      title:    "Monthly Attendance Report",
      subtitle: monthLabel,
      columns: visibleColumns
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
        subTitle="Monthly Attendance Report"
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
                      icon: <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" /></svg>,
                      onClick: handleExportExcel,
                    },
                    {
                      label: "PDF (.pdf)",
                      icon: <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>,
                      onClick: handleExportPdf,
                    },
                    {
                      label: "CSV (.csv)",
                      icon: <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>,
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
        <div className="bg-white border-b border-gray-200 p-4 rounded">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">

            {/* Month */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Month</label>
              <input
                type="month"
                value={filters.month ? filters.month.slice(0, 7) : ""}
                onChange={(e) =>
                  handleFilterChange("month", e.target.value ? `${e.target.value}-01` : "")
                }
                className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs outline-none focus:border-blue-400 bg-white"
              />
            </div>

            {/* Designation */}
            <Dropdown
              label="Designation"
              value={filters.designation_id}
              onChange={(val) => handleFilterChange("designation_id", val)}
              options={designationOptions}
              placeholder="-- All --"
              disabled={dropdownLoading}
            />

            {/* Status */}
            <Dropdown
              label="Status"
              value={filters.status}
              onChange={(val) => handleFilterChange("status", val)}
              options={statusOptions}
              placeholder="All"
            />

            {/* Search */}
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <svg
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3 h-3 pointer-events-none"
                  fill="currentColor" viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M12.9 14.32a8 8 0 111.414-1.414l4.387 4.387-1.414 1.414-4.387-4.387zM8 14A6 6 0 108 2a6 6 0 000 12z"
                    clipRule="evenodd"
                  />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name, Code..."
                  className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs outline-none focus:border-blue-400 bg-white"
                />
              </div>
            </div>

            {/* Clear */}
            <div className="flex items-end col-span-2 sm:col-span-1">
              <button
                onClick={handleClearFilters}
                disabled={loading}
                className="w-full px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-xs font-medium rounded transition-colors disabled:opacity-50"
              >
                Clear Filters
              </button>
            </div>

            {/* Loading spinner */}
            {loading && (
              <div className="flex items-end pb-1">
                <span className="text-xs text-blue-600 flex items-center gap-1">
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Loading...
                </span>
              </div>
            )}
          </div>

          {/* Record count */}
          {/* {!loading && (
            <p className="text-xs text-gray-500 mt-2">
              Showing{" "}
              <span className="font-semibold text-gray-700">{numberedRecords.length}</span>{" "}
              record{numberedRecords.length !== 1 ? "s" : ""}
            </p>
          )} */}
        </div>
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
              <div
                key={n}
                className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse space-y-3"
              >
                <div className="flex justify-between items-center">
                  <div className="flex gap-2 items-center">
                    <div className="w-7 h-7 rounded-full bg-gray-200" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-32 bg-gray-200 rounded" />
                      <div className="h-2.5 w-20 bg-gray-100 rounded" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4, 5].map((m) => (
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
                <path
                  strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-sm text-gray-500 font-medium">No attendance records found</p>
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
                <AttendanceCard key={row.employeeid ?? row.sl_no ?? i} row={row} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PayrollMonthlyAttendanceReport;