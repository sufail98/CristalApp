import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { FaEdit, FaTrash } from "react-icons/fa";

import Navbar from "../../../Common/Navbar";
import ContentTable from "../../../Common/LayOut/ContentTable";
import ClassChargeReportFilter from "./ClassChargeReportFilter";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { apps } from "../../../../utils/menuData";
import useReportExport from "../../../../hooks/useReportExport";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";

/* ─── Mobile detection ─── */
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

/* ─── Status badge ─── */
const StatusBadge = ({ value }) => {
  const isActive = value === "Active" || value === true || value === 1;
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

/* ─── Date formatter ─── */
const formatDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d)) return "-";
  const day   = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "short" });
  return `${day} - ${month} - ${d.getFullYear()}`;
};

/* ─── Card field ─── */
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

/* ─── Mobile card ─── */
const ClassChargeCard = ({ row, onEdit, onDelete, onCanEdit, onCanDelete }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
    {/* Header */}
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-xs
                     font-semibold flex items-center justify-center border border-blue-100"
        >
          {row.SNo}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 text-sm leading-tight truncate">
            {row.employeename}
          </p>
          <p className="text-xs text-gray-500 truncate">{row.standardname}</p>
        </div>
      </div>
      <StatusBadge value={row.status} />
    </div>

    {/* Detail grid */}
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Division"  value={row.divisionname}  />
      <CardField label="Subject"   value={row.subjectname}   />
      <CardField label="Acc Year"  value={row.accyear}       />
      <CardField label="From Date" value={formatDate(row.fromdate)} />
      <CardField label="To Date"   value={formatDate(row.todate)}   />
      <CardField label="Charge"    value={row.charge}        />
    </div>

    {/* Actions */}
    {(onCanEdit || onCanDelete) && (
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
    )}
  </div>
);

/* ══════════════════════════════════════════
   Main Component
══════════════════════════════════════════ */
const ClassChargeReport = () => {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const {
    canAdd, canEdit, canDelete, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission("classChargeReport");

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const userId   = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const hrApp = apps.find((app) => app.url === "/hr");
  const menus = hrApp?.menus || [];

  const defaultVisibleColumns = [
    "SNo",
    "employeename",
    "accyear",
    "standard",
    "division",
    "subjectname",
    "status",
    "createddate",
    // "createduser",
  ];

  const [records,        setRecords]        = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [searchQuery,    setSearchQuery]    = useState("");
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);

  const [filters, setFilters] = useState({
    accYear:    "",
    employeeId: "",
    standardId: "",
    divisionId: "",
    subjectId:  "",
    status:     "",
    fromDate:   "",
    toDate:     "",
  });

  /* ── Search filter ── */
  const filteredRecords = useMemo(() => {
    if (!searchQuery) return records;
    const q = searchQuery.toLowerCase();
    return records.filter((r) =>
      [r.employeename, r.standardname, r.divisionname, r.subjectname, r.accyear]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [records, searchQuery]);

  const numberedRecords = useMemo(
    () => filteredRecords.map((r, i) => ({ ...r, SNo: i + 1 })),
    [filteredRecords]
  );

  /* ── Build payload ── */
  const buildPayload = (f) => ({
    accYear:    f.accYear    || null,
    employeeId: f.employeeId || null,
    standardId: f.standardId || null,
    divisionId: f.divisionId || null,
    subjectId:  f.subjectId  || null,
    status:     f.status     || null,
    fromDate:   f.fromDate   || null,
    toDate:     f.toDate     || null,
    userId:     Number(userId),
  });

  /* ── Fetch ── */
  const fetchRecords = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const res = await axiosInstance.post(`/classcharge-report`, buildPayload(currentFilters));
      const raw = res.data?.data || res.data || [];
      setRecords(
        raw.map((item) =>
          Object.keys(item).reduce((acc, key) => {
            acc[key.toLowerCase()] = item[key];
            return acc;
          }, {})
        )
      );
    } catch (err) {
      console.error("Error fetching class charge report:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [branchId]);

  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchRecords(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = {
      accYear: "", employeeId: "", standardId: "",
      divisionId: "", subjectId: "", status: "",
      fromDate: "", toDate: "",
    };
    setFilters(cleared);
    fetchRecords(cleared);
  };

  const handleEdit   = (row) => navigate(`/classcharge/edit/${row.classchargeId}`);
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title:              t("common.confirm.title"),
      text:               t("common.confirm.deleteMessage"),
      icon:               "warning",
      showCancelButton:   true,
      confirmButtonText:  t("common.actions.delete"),
      cancelButtonText:   t("common.actions.cancel"),
      confirmButtonColor: "#d33",
    });
    if (!result.isConfirmed) return;
    try {
      await axiosInstance.get(`/delete-classcharge/${row.classchargeId}`);
      showToast.success(t("common.messages.deleteSuccess", { item: "Class Charge" }));
      fetchRecords();
    } catch (err) {
      showToast.error(t("common.messages.error"));
    }
  };

  /* ── Table columns ── */
  const columns = [
    { key: "SNo",                  label: "Sl No",          width: "70px",  align: "center" },
    { key: "employeename",         label: "Employee",        width: "220px" },
    { key: "accyear",              label: "Acc Year",        width: "110px", align: "center" },
    { key: "standard",             label: "Standard",        width: "120px", align: "center" },
    { key: "division",             label: "Division",        width: "120px", align: "center" },
    { key: "subjectname",          label: "Subject",         width: "130px" },
    { key: "status",               label: "Status",          width: "100px", align: "center" },
    { key: "remark",               label: "Remark",          width: "180px" },
    { key: "createddate",          label: "Created Date",    width: "150px", align: "center" },
    // { key: "createduser",          label: "Created By",      width: "120px" },
  ];

  /* ── renderCell ── */
  const renderCell = (key, row) => {
    if (key === "status") return <StatusBadge value={row.status} />;
    if (["createddate"].includes(key)) return formatDate(row[key]);
    return row[key] ?? "-";
  };

  /* ── Export ── */
  const getExportOptions = () => ({
    fileName: "ClassCharge_Report",
    title:    "Class Charge Report",
    subtitle: [
      filters.accYear    && `Acc Year: ${filters.accYear}`,
      filters.status     && `Status: ${filters.status}`,
      filters.fromDate   && `From: ${filters.fromDate}`,
      filters.toDate     && `To: ${filters.toDate}`,
    ].filter(Boolean).join(" | ") || "All Records",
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
  });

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
        subTitle={t("classChargeReport.title", "Class Charge Report")}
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

      {/* ── Filter ── */}
      <div className="p-3">
        <ClassChargeReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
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
        ) : numberedRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 17v-2m3 2v-4m3 4v-6M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z"
                />
              </svg>
            </div>
            <p className="text-sm text-gray-500 font-medium">No records found</p>
          </div>
        ) : (
          <>
            <div className="px-3 pt-1 pb-2">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {numberedRecords.length} record{numberedRecords.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="px-3 space-y-3">
              {numberedRecords.map((row) => (
                <ClassChargeCard
                  key={row.classchargeid ?? row.SNo}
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

export default ClassChargeReport;