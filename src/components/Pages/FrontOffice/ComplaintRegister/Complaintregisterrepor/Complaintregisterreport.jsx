import React, { useEffect, useState, useMemo } from "react";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { FaEdit, FaTrash } from "react-icons/fa";
import Swal from "sweetalert2";
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import ComplaintRegisterReportFilter from "./ComplaintRegisterReportFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import useReportExport from "../../../../../hooks/useReportExport";

const ComplaintRegisterReport = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { canView, canEdit, canDelete, message,
      loading: permLoading, fetched: permFetched } = usePermission('complaintReport') 

  /* ─── Client-side search filter ─── */
  const filteredComplaints = useMemo(() => {
  if (!searchQuery) return complaints;
  const q = searchQuery.toLowerCase();
  return complaints.filter((c) =>
    [
      c.name,
      c.phone,
      c.category,
      c.complaint,
      c.priority,
      c.assigned_to,
      c.status,
    ].some((val) => val?.toString().toLowerCase().includes(q))
  );
}, [complaints, searchQuery]);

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
  const fetchComplaints = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const payload = buildPayload(currentFilters);
      const res = await axiosInstance.post(`/complaint-register-report`, payload);
      const data = res.data?.data || res.data || [];
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching complaints:", err);
      showToast.error(t("common.messages.error"));
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  /* ─── Filter Handler ─── */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchComplaints(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = {
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
    };
    setFilters(cleared);
    fetchComplaints(cleared);
  };

  /* ─── Navigation ─── */
  const handleNew = () => navigate('/complaint-register/new');
 const handleEdit = (row) =>
  navigate(`/complaint-register/edit/${row.ComplaintRegisterId}`);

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
      await axiosInstance.get(`/delete-complaint-register/${row.ComplaintRegisterId}`)
      showToast.success(
        t("common.messages.deleteSuccess", { item: "Complaint" })
      );
      fetchComplaints();
    } catch (err) {
      console.error("Delete failed:", err);
      showToast.error(t("common.messages.error"));
    }
  };

  /* ─── Table Columns ─── */
  const columns = [
  { key: "SNo", label: "Sl No", width: "70px", align: "center" },
  { key: "name", label: "Complainant Name", width: "180px" },
  { key: "phone", label: "Phone", width: "170px", align: "center" },
  { key: "category", label: "Category", width: "180px" },
  { key: "complaint", label: "Complaint", width: "200px" },
  { key: "priority", label: "Priority", width: "130px", align: "center",
    render: (value) => {
      if (!value) return "-";
      const colorMap = {
        LOW: "bg-green-100 text-green-800",
        MEDIUM: "bg-yellow-100 text-yellow-800",
        HIGH: "bg-red-100 text-red-800",
      };
      const cls = colorMap[value] || "bg-gray-100 text-gray-700";
      return (
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
          {value}
        </span>
      );
    },
  },
  { key: "assigned_to", label: "Assigned To", width: "160px" },
  { key: "status", label: "Status", width: "150px", align: "center",
    render: (value) => {
      if (!value) return "-";
      const colorMap = {
        Open: "bg-yellow-100 text-yellow-800",
        "In Progress": "bg-blue-100 text-blue-800",
        Resolved: "bg-green-100 text-green-800",
        Closed: "bg-gray-100 text-gray-700",
      };
      const cls = colorMap[value] || "bg-gray-100 text-gray-700";
      return (
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
          {value}
        </span>
      );
    },
  },
  { key: "remarks", label: "Remarks", width: "160px" },
];

const defaultVisibleColumns = [
  "SNo",
  "name",
  "phone",
  "category",
  "complaint",
  "priority",
  "assigned_to",
  "remarks",
  "status",
];

  /* ─── Export ─── */
  const exportColumns = [
  { key: "SNo", label: "Sl No", align: "center", width: 8 },
  { key: "name", label: "Complainant Name", align: "left", width: 20 },
  { key: "phone", label: "Phone", align: "left", width: 14 },
  { key: "category", label: "Category", align: "left", width: 14 },
  { key: "complaint", label: "Complaint", align: "left", width: 22 },
  { key: "priority", label: "Priority", align: "left", width: 12 },
  { key: "assigned_to", label: "Assigned To", align: "left", width: 18 },
  { key: "status", label: "Status", align: "left", width: 14 },
  { key: "remarks", label: "Remarks", align: "left", width: 20 },
];

  const getExportOptions = () => {
    const tableDataWithSlNo = complaints.map((item, index) => ({
      ...item,
      SNo: index + 1,
    }));
    return {
      fileName: `Complaint_Register_Report_${filters.fromDate}_to_${filters.toDate}`,
      title: "Complaint Register Report",
      subtitle: `From: ${filters.fromDate}  To: ${filters.toDate}`,
      columns: exportColumns,
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!complaints.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!complaints.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

 const handleExportCsv = () => {
    if (!complaints.length) return showToast.error("No data to export");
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
        subTitle="Complaint Register Report"
        rightSideActionButtons={[
          // { label: t("common.actions.new", "New"), onClick: handleNew },
          ...(complaints.length > 0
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
        <ComplaintRegisterReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={complaints.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={filteredComplaints}
          actions={actions}
          loading={loading}
          maxHeight="74vh"
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={(key, row) => {
            if (["complaintDate", "resolvedDate"].includes(key)) {
              if (!row[key]) return "-";
              const d = new Date(row[key]);
              return d
                .toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
                .replace(/ /g, "-");
            }

            if (key === "status") {
              if (!row[key]) return "-";
              const colorMap = {
                Open: "bg-yellow-100 text-yellow-800",
                "In Progress": "bg-blue-100 text-blue-800",
                Resolved: "bg-green-100 text-green-800",
                Closed: "bg-gray-100 text-gray-700",
              };
              const cls = colorMap[row[key]] || "bg-gray-100 text-gray-700";
              return (
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
                  {row[key]}
                </span>
              );
            }

            return row[key] ?? "-";
          }}
        />
      </div>
    </>
  );
};

export default ComplaintRegisterReport;