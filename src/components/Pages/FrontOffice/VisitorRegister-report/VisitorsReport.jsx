import React, { useEffect, useState, useMemo } from "react";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { FaEdit, FaTrash } from "react-icons/fa";
import Navbar from "../../../Common/Navbar";
import ContentTable from "../../../Common/LayOut/ContentTable";
import VisitorsReportFilter from "./VisitorsReportFilter";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { apps } from "../../../../utils/menuData";
import useReportExport from "../../../../hooks/useReportExport";

const BRANCH_ID = 1;

const VisitorsReport = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

 const { canAdd, canEdit, canDelete, canView, message,
      loading: permLoading, fetched: permFetched } = usePermission('visitorsReport')

  const filteredVisitors = useMemo(() => {
    if (!searchQuery) return visitors;
    const q = searchQuery.toLowerCase();
    return visitors.filter((v) =>
      [v.visitorName, v.Phone, v.person_to_meet, v.purpose]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [visitors, searchQuery]);

  const frontOfficeApp = apps.find((app) => app.url === "/frontoffice");
  const menus = frontOfficeApp?.menus || [];

  const getTodayDate = () => new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    fromDate: getTodayDate(),
    toDate: getTodayDate(),
  });

  /* ─── Build Payload ─── */
  const buildPayload = (currentFilters) => ({
    from_date: currentFilters.fromDate ? currentFilters.fromDate + " " : "",
    to_date: currentFilters.toDate ? currentFilters.toDate + " " : "",
  });

  /* ─── API ─── */
  const fetchVisitors = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const payload = buildPayload(currentFilters);
      const res = await axiosInstance.post(`/visitors-Report`, payload);
      const data = res.data?.data || res.data || [];

      setVisitors(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching visitors:", err);
      showToast.error(t("common.messages.error"));
      setVisitors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
  }, []);

  /* ─── Filter Handler ─── */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchVisitors(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = {
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
    };
    setFilters(cleared);
    fetchVisitors(cleared);
  };

  /* ─── Navigation ─── */
  const handleNew = () => navigate("/visitor-register/new");
  const handleEdit = (row) =>
    navigate(`/visitor-register/edit/${row.VisitorsId || row.id}`);

  /* ─── Delete ─── */
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t("common.confirm.title"),
      text: t("common.confirm.deleteMessage", "Are you sure?"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.cancel"),
      confirmButtonColor: "#d33",
    });
    if (!result.isConfirmed) return;

    try {
      await axiosInstance.get(`/delete-visitorsregister/${row.VisitorsId || row.id}`);
      showToast.success(t("common.messages.deleteSuccess", { item: "Visitor" }));
      fetchVisitors();
    } catch (err) {
      console.error("Delete failed:", err);
      showToast.error(t("common.messages.error"));
    }
  };

  /* ─── Columns ─── */
  const columns = [
    { key: "SNo", label: "Sl No", width: "80px", align: "center" },
    { key: "visitorName", label: "Visitor Name", width: "180px" },
    { key: "Address", label: "Address", width: "200px" },
    { key: "Phone", label: "Phone", width: "140px", align: "center" },
    { key: "purpose", label: "Purpose", width: "160px" },
    { key: "person_to_meet", label: "Person to Meet", width: "180px" },
    { key: "remarks", label: "Remarks", width: "200px" },
    {
      key: "in_time",
      label: "In Time",
      width: "180px",
      align: "center",
      render: (value) => {
        if (!value) return "-";
        const d = new Date(value);
        const date = d
          .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
          .replace(/ /g, "-");
        const h = String(d.getHours()).padStart(2, "0");
        const m = String(d.getMinutes()).padStart(2, "0");
        return `${date} ${h}:${m}`;
      },
    },
    {
      key: "out_time",
      label: "Out Time",
      width: "180px",
      align: "center",
      render: (value) => {
        if (!value) return "-";
        const d = new Date(value);
        const date = d
          .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
          .replace(/ /g, "-");
        const h = String(d.getHours()).padStart(2, "0");
        const m = String(d.getMinutes()).padStart(2, "0");
        return `${date} ${h}:${m}`;
      },
    },
    // { key: "Remarks", label: "Remarks", width: "150px" },
  ];

  const defaultVisibleColumns = [
    "SNo",
    "visitorName",
    "Phone",
    "purpose",
    "person_to_meet",
    "in_time",
    "out_time",
  ];

  /* ================= EXPORT OPTIONS & HANDLERS ================= */

  const exportColumns = [
    { key: "SNo", label: "Sl No", align: "center", width: 8 },
    { key: "visitorName", label: "Visitor Name", align: "left", width: 20 },
    { key: "Phone", label: "Phone", align: "left", width: 14 },
    { key: "purpose", label: "Purpose", align: "left", width: 18 },
    { key: "person_to_meet", label: "Person to Meet", align: "left", width: 16 },
    { key: "Address", label: "Address", align: "left", width: 20 },
    { key: "remarks", label: "Remarks", align: "left", width: 20 },
    { key: "in_time", label: "In Time", align: "left", width: 16 },
    { key: "out_time", label: "Out Time", align: "left", width: 16 },
  ];

  const getExportOptions = () => {
    const tableDataWithSlNo = visitors.map((item, index) => ({
      ...item,
      SNo: index + 1,
    }));
    return {
      fileName: `Visitors_Report_${filters.fromDate}_to_${filters.toDate}`,
      title: "Visitors Report",
      subtitle: `From: ${filters.fromDate} To: ${filters.toDate}`,
      columns: exportColumns,
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!visitors.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!visitors.length) return showToast.error("No data to export");
    exportGenericToPdf({
      ...getExportOptions(),
      orientation: "landscape",
    });
  };

 const handleExportCsv = () => {
    if (!visitors.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) {
    return <NoAccess message={message.view} />
  }

  const actions = [
  ...(canEdit ? [{
    label: 'Edit',
    icon: <FaEdit className="w-4 h-4" />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: handleEdit,
    variant: 'outline',
  }] : []),
  ...(canDelete ? [{
    label: 'Delete',
    icon: <FaTrash className="w-4 h-4" />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
    variant: 'outline',
    danger: true,
  }] : []),
];

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.frontoffice", "Front Office")}
        subTitle="Visitors Report"
        rightSideActionButtons={[
        //   { label: t("common.actions.new", "New"), onClick: handleNew },
          ...(visitors.length > 0
            ? [
                {
                  label: "Export Report",
                  variant: "primary",
                  icon: (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),
                  dropdown: [
                    {
                      label: "Excel (.xlsx)",
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-emerald-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: "PDF (.pdf)",
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-red-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: "CSV (.csv)",
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-blue-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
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
      <div className="p-3 relative">
        <VisitorsReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={visitors.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={filteredVisitors}
          actions={actions}
          loading={loading}
          maxHeight="74vh"
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={(key, row) => {
            // Date/Time fields
            if (["in_time", "out_time"].includes(key)) {
              if (!row[key]) return "-";
              const d = new Date(row[key]);
              const date = d
                .toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
                .replace(/ /g, "-");
              const h = String(d.getHours()).padStart(2, "0");
              const m = String(d.getMinutes()).padStart(2, "0");
              return `${date} ${h}:${m}`;
            }

            return row[key] ?? "-";
          }}
        />
      </div>
    </>
  );
};

export default VisitorsReport;
