import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { FaEdit, FaTrash } from "react-icons/fa";

import Navbar from "../../../Common/Navbar";
import ContentTable from "../../../Common/LayOut/ContentTable";
import EmployeeReportFilter from "./EmployeeReportFilter";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { apps } from "../../../../utils/menuData";
import useReportExport from "../../../../hooks/useReportExport";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";

/* ─── true when viewport < 768 px (md breakpoint) ─── */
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
   Active status badge
───────────────────────────────────────────── */
const ActiveBadge = ({ value }) => {
  const isActive = value === true || value === 1 || value === "true";
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
        isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
      }`}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
};

/* ─────────────────────────────────────────────
   Date formatter
───────────────────────────────────────────── */
const formatDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d)) return "-";
  const day   = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "short" });
  return `${day} - ${month} - ${d.getFullYear()}`;
};

/* ─────────────────────────────────────────────
   Mobile card
───────────────────────────────────────────── */
const EmployeeCard = ({ row, onEdit, onDelete, onCanEdit, onCanDelete }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
    {/* Header */}
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold
                       flex items-center justify-center border border-blue-100"
        >
          {row.SNo}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 text-sm leading-tight truncate">
            {row.employeename}
          </p>
          <p className="text-xs text-gray-500 truncate">{row.employeecode}</p>
        </div>
      </div>
      <ActiveBadge value={row.active} />
    </div>

    {/* Detail grid */}
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Designation"  value={row.designationname} />
      <CardField label="Category"     value={row.employeecategory} />
      <CardField label="Gender"       value={row.gender} />
      <CardField label="Mobile"       value={row.mobileno} />
      <CardField label="Joining Date" value={row.joiningdate ? formatDate(row.joiningdate) : "—"} />
      <CardField label="Blood Group"  value={row.bloodgroup} />
    </div>

    {/* Actions */}
    <div className="flex gap-2 pt-1 border-t border-gray-100">
      {onCanEdit && (
        <button
          onClick={() => onEdit(row)}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg
                     text-xs font-medium text-yellow-700 bg-yellow-50 hover:bg-yellow-100 transition-colors"
        >
          <FaEdit size={11} /> Edit
        </button>
      )}
      {onCanDelete && (
        <button
          onClick={() => onDelete(row)}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg
                     text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 transition-colors"
        >
          <FaTrash size={11} /> Delete
        </button>
      )}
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
    <span className="text-gray-700 font-medium truncate">{value || "—"}</span>
  </div>
);

/* ═══════════════════════════════════════════
   Main component
═══════════════════════════════════════════ */
const EmployeeReport = () => {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("employeeReport");

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const defaultVisibleColumns = [
    "SNo",
    "employeecode",
    "employeename",
    "designationname",
    "employeecategory",
    "gender",
    "mobileno",
    "email",
    "joiningdate",
    "active",
  ];

  const [employees, setEmployees]           = useState([]);
  const [loading, setLoading]               = useState(false);
  const [searchQuery, setSearchQuery]       = useState("");
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const hrApp = apps.find((app) => app.url === "/hr");
  const menus = hrApp?.menus || [];

  const [filters, setFilters] = useState({
    branchId: branchId,
    employeeCategory: "",
    designationName:  "",
    userId: userId,
  });

  /* ── filtered + numbered ── */
  const filteredEmployees = useMemo(() => {
    if (!searchQuery) return employees;
    const q = searchQuery.toLowerCase();
    return employees.filter((e) =>
      [e.employeename, e.employeecode, e.mobileno, e.email, e.designationname, e.employeecategory]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [employees, searchQuery]);

  const numberedEmployees = useMemo(
    () => filteredEmployees.map((e, i) => ({ ...e, SNo: i + 1 })),
    [filteredEmployees]
  );

  /* ── Build payload ── */
  const buildPayload = (f) => ({
    branchId:         Number(branchId),
    employeeCategory: f.employeeCategory || "",
    designationName:  f.designationName  || "",
    userId:          Number(userId),
  });

  /* ── Fetch ── */
  const fetchEmployees = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const res = await axiosInstance.post(`/employee-report`, buildPayload(currentFilters));
      const raw = res.data?.data || res.data || [];
      // Normalise keys to lowercase
      setEmployees(
        raw.map((item) =>
          Object.keys(item).reduce((acc, key) => {
            acc[key.toLowerCase()] = item[key];
            return acc;
          }, {})
        )
      );
    } catch (err) {
      console.error("Error fetching employee report:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [branchId]);

  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchEmployees(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = { employeeCategory: "", designationName: "" };
    setFilters(cleared);
    fetchEmployees(cleared);
  };

  const handleEdit   = (row) => navigate(`/employee/edit/${row.employeeId}`);
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title:               t("common.confirm.title"),
      text:                t("common.confirm.deleteMessage"),
      icon:                "warning",
      showCancelButton:    true,
      confirmButtonText:   t("common.actions.delete"),
      cancelButtonText:    t("common.actions.cancel"),
      confirmButtonColor:  "#d33",
    });
    if (!result.isConfirmed) return;
    try {
      await axiosInstance.get(`/delete-employee/${row.employeeId}`);
      showToast.success(
        t("common.messages.deleteSuccess", { item: t("employeeReport.title") })
      );
      fetchEmployees();
    } catch (err) {
      showToast.error(t("common.messages.error"));
    }
  };

  /* ── Table columns — matching backend response fields ── */
  const columns = [
    { key: "SNo",               label: "Sl No",              width: "80px",  align: "center" },
    { key: "employeecode",      label: "Employee Code",      width: "130px" },
    { key: "employeename",      label: "Employee Name",      width: "190px" },
    { key: "designationname",   label: "Designation",        width: "150px" },
    { key: "employeecategory",  label: "Category",           width: "150px" },
    { key: "gender",            label: "Gender",             width: "90px",  align: "center" },
    { key: "dob",               label: "Date of Birth",      width: "130px", align: "center" },
    { key: "maritalstatus",     label: "Marital Status",     width: "120px", align: "center" },
    { key: "qualification",     label: "Qualification",      width: "130px" },
    { key: "bloodgroup",        label: "Blood Group",        width: "100px", align: "center" },
    { key: "phoneno",           label: "Phone No",           width: "120px" },
    { key: "mobileno",          label: "Mobile No",          width: "120px" },
    { key: "email",             label: "Email",              width: "200px" },
    { key: "address",           label: "Address",            width: "220px" },
    { key: "joiningdate",       label: "Joining Date",       width: "130px", align: "center" },
    { key: "terminationdate",   label: "Termination Date",   width: "140px", align: "center" },
    { key: "active",            label: "Status",             width: "100px", align: "center" },
    { key: "guardian",          label: "Guardian",           width: "140px" },
    { key: "relation",          label: "Relation",           width: "100px" },
    { key: "bankname",          label: "Bank Name",          width: "160px" },
    { key: "branchname",        label: "Branch Name",        width: "160px" },
    { key: "accountno",         label: "Account No",         width: "140px" },
    { key: "ifsccode",          label: "IFSC Code",          width: "120px" },
    { key: "voucherno",         label: "Voucher No",         width: "120px" },
    { key: "narration",         label: "Narration",          width: "200px" },
    { key: "remark",            label: "Remark",             width: "180px" },
    { key: "createddate",       label: "Created Date",       width: "150px", align: "center" },
    { key: "createduser",       label: "Created By",         width: "120px" },
    { key: "modifieddate",      label: "Modified Date",      width: "150px", align: "center" },
    { key: "modifieduser",      label: "Modified By",        width: "120px" },
  ];

  /* ── renderCell (desktop) ── */
  const renderCell = (key, row) => {
    if (key === "active") return <ActiveBadge value={row.active} />;

    if (["dob", "joiningdate", "terminationdate", "createddate", "modifieddate"].includes(key)) {
      return formatDate(row[key]);
    }

    return row[key] ?? "-";
  };

  /* ── Export helpers ── */
  const getExportOptions = () => ({
    fileName: "Employee_Report",
    title:    "Employee Report",
    subtitle: [
      filters.employeeCategory && `Category: ${filters.employeeCategory}`,
      filters.designationName  && `Designation: ${filters.designationName}`,
    ]
      .filter(Boolean)
      .join(" | ") || "All Employees",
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
    data:  numberedEmployees,
    theme: "professional",
  });

  const handleExportExcel = () => {
    if (!employees.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };
  const handleExportPdf = () => {
    if (!employees.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };
  const handleExportCsv = () => {
    if (!employees.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  const actions = [
    ...(canEdit   ? [{ label: <FaEdit />,  className: "text-yellow-600", onClick: handleEdit   }] : []),
    ...(canDelete ? [{ label: <FaTrash />, className: "text-red-600",    onClick: handleDelete }] : []),
  ];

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
        pageTitle={t("apps.employees", "Employee")}
        subTitle={t("employeeReport.title", "Employee Report")}
        actionButtons={[]}
        rightSideActionButtons={[
          ...(employees.length > 0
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

      {/* ── Filter ── */}
      <div className="p-3">
        <EmployeeReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={employees.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ══════════ DESKTOP TABLE ══════════ */}
      <div className="hidden md:block">
        <ContentTable
          columns={columns}
          data={numberedEmployees}
          // actions={actions}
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
          /* Skeleton */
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
                  <div className="h-5 w-16 bg-gray-200 rounded-full" />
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
        ) : numberedEmployees.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <p className="text-sm text-gray-500 font-medium">No employees found</p>
          </div>
        ) : (
          <>
            {/* Record count */}
            <div className="px-3 pt-1 pb-2">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {numberedEmployees.length} employee
                {numberedEmployees.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Cards */}
            <div className="px-3 space-y-3">
              {numberedEmployees.map((row) => (
                <EmployeeCard
                  key={row.employeeid ?? row.SNo}
                  row={row}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onCanEdit={canEdit}
                  onCanDelete={canDelete}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EmployeeReport;
