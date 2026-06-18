import React, { useEffect, useState, useMemo } from "react";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { FaEdit, FaTrash } from 'react-icons/fa';
import Swal from 'sweetalert2';
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import DailyLogsReportFilter from "./DailyLogsReportFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import useReportExport from "../../../../../hooks/useReportExport";

const DailyLogsReport = () => {
  const { t } = useTranslation();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();

  const [dailyLogs, setDailyLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

const { canView, canEdit, canDelete, message,
      loading: permLoading, fetched: permFetched } = usePermission('dailylogReport')

  /* ─── Search Filter ─── */
  const filteredLogs = useMemo(() => {
    if (!searchQuery) return dailyLogs;
    const q = searchQuery.toLowerCase();
    return dailyLogs.filter((log) =>
      [
        log.name,
        log.phone,
        log.activity,
        log.status,
        log.remarks,
      ].some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [dailyLogs, searchQuery]);

  const frontOfficeApp = apps.find((app) => app.url === "/frontoffice");
  const menus = frontOfficeApp?.menus || [];

  const getTodayDate = () => new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    fromDate: getTodayDate(),
    toDate: getTodayDate(),
  });

  /* ─── Payload ─── */
  const buildPayload = (currentFilters) => ({
    from_date: currentFilters.fromDate ? currentFilters.fromDate + " " : "",
    to_date: currentFilters.toDate ? currentFilters.toDate + " " : "",
  });

  /* ─── API ─── */
  const fetchDailyLogs = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const payload = buildPayload(currentFilters);

      const res = await axiosInstance.post(`/dailylogs-report`, payload);
      const data = res.data?.data || res.data || [];

      setDailyLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching daily logs:", err);
      showToast.error(t("common.messages.error"));
      setDailyLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyLogs();
  }, []);

  /* ─── Filter Handlers ─── */
  const handleFilterChange = (field, value) => {
    const updated = { ...filters, [field]: value };
    setFilters(updated);
    fetchDailyLogs(updated);
  };

  const handleClearFilters = () => {
    const cleared = {
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
    };
    setFilters(cleared);
    fetchDailyLogs(cleared);
  };

  const navigate = useNavigate()

  const handleEdit = (row) =>
    navigate(`/frontoffice/daily-logs/edit/${row.DailyLogsId || row.id}`)

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'This will delete the daily log.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      await axiosInstance.get(`/delete-dailylogs/${row.DailyLogsId || row.id}`)
      showToast.success('Daily log deleted successfully')
      fetchDailyLogs()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    }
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
  ]

  const formatDate = (value) => {
  if (!value) return '-'
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [d, m, y] = value.split('-')
    return `${d}-${new Date(`${y}-${m}-${d}`).toLocaleString('en-GB', { month: 'short' })}-${y}`
  }
  const d = new Date(value)
  if (isNaN(d)) return value
  return d
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/ /g, '-')
}

  /* ─── Columns ─── */
  const columns = [
    { key: "SNo", label: "Sl No", width: "80px", align: "center" },
    { key: "log_date", label: "Log Date", width: "220px", align: "center", render: (value) => formatDate(value) },
    { key: "notes", label: "Notes", width: "280px" },
    // { key: "phone", label: "Phone", width: "150px", align: "center" },
    // { key: "activity", label: "Activity", width: "200px" },
    // {
    //   key: "status",
    //   label: "Status",
    //   width: "150px",
    //   align: "center",
    //   render: (value) => {
    //     const colorMap = {
    //       Completed: "bg-green-100 text-green-800",
    //       Pending: "bg-yellow-100 text-yellow-800",
    //       Cancelled: "bg-red-100 text-red-800",
    //     };
    //     const cls = colorMap[value] || "bg-gray-100 text-gray-700";

    //     return (
    //       <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
    //         {value || "-"}
    //       </span>
    //     );
    //   },
    // },
    // { key: "remarks", label: "Remarks", width: "200px" },
  ];

  const defaultVisibleColumns = [
    "SNo",
    "log_date",
    "notes",
    // "phone",
    // "activity",
    // "status",
    // "remarks",
  ];

  /* ─── Export ─── */
  const exportColumns = columns.map((col) => ({
    key: col.key,
    label: col.label,
    width: 20,
  }));

  const getExportOptions = () => {
    const dataWithIndex = dailyLogs.map((item, index) => ({
      ...item,
      SNo: index + 1,
    }));

    return {
      fileName: `Daily_Logs_Report_${filters.fromDate}_to_${filters.toDate}`,
      title: "Daily Logs Report",
      subtitle: `From: ${filters.fromDate} To: ${filters.toDate}`,
      columns: exportColumns,
      data: dataWithIndex,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!dailyLogs.length) return showToast.error("No data");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!dailyLogs.length) return showToast.error("No data");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!dailyLogs.length) return showToast.error("No data");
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

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle="Daily Logs Report"
       rightSideActionButtons={[
          ...(dailyLogs.length > 0
            ? [
                {
                  label: "Export Report",
                  variant: "primary",
                  dropdown: [
                    { label: "Excel", onClick: handleExportExcel },
                    { label: "PDF", onClick: handleExportPdf },
                    { label: "CSV", onClick: handleExportCsv },
                  ],
                },
              ]
            : []),
        ]}
      />

      {/* Filter */}
      <div className="p-3">
  <DailyLogsReportFilter
    filters={filters}
    onFilterChange={handleFilterChange}
    onClearFilters={handleClearFilters}
    recordCount={dailyLogs.length}
    loading={loading}
    searchQuery={searchQuery}
    onSearchChange={(e) => setSearchQuery(e.target.value)}
  />
</div>

      {/* Table */}
      <ContentTable
        columns={columns}
        data={filteredLogs}
        actions={actions}
        loading={loading}
        maxHeight="74vh"
        defaultVisibleColumns={defaultVisibleColumns}
      />
    </>
  );
};

export default DailyLogsReport;