import React, { useEffect, useState, useMemo, useCallback } from "react";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { FaEdit, FaTrash } from 'react-icons/fa';
import Swal from 'sweetalert2';
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import CallLogReportFilter from "./CallLogReportFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import useReportExport from "../../../../../hooks/useReportExport";

const CallLogReport = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();

  const [callLogs, setCallLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { canView, canEdit, canDelete, message,
        loading: permLoading, fetched: permFetched } = usePermission('calllogReport')


  /* ─── Client-side search filter ─── */
  const filteredCallLogs = useMemo(() => {
    if (!searchQuery) return callLogs;
    const q = searchQuery.toLowerCase();
    return callLogs.filter((c) =>
      [
        c.caller_name,
        c.phone,
        c.call_type,
        c.purpose,
        c.forwarded_to,
        c.message,
      ].some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [callLogs, searchQuery]);

  const frontOfficeApp = apps.find((app) => app.url === "/frontoffice/dashboard");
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
  const fetchCallLogs = useCallback(
    async (currentFilters = filters) => {
      try {
        setLoading(true);
        const payload = buildPayload(currentFilters);
        const res = await axiosInstance.post(`/calllogs-report`, payload);
        const data = res.data?.data || res.data || [];
        setCallLogs(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching call logs:", err);
        showToast.error(t("common.messages.error"));
        setCallLogs([]);
      } finally {
        setLoading(false);
      }
    },
    [filters, t]
  );

  useEffect(() => {
    fetchCallLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ─── Filter Handler ─── */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchCallLogs(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = {
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
    };
    setFilters(cleared);
    fetchCallLogs(cleared);
  };

  /* ─── Table Columns ─── */
  const columns = [
    { key: "SNo",          label: "Sl No",        width: "70px",  align: "center" },
    // { key: "CallLogId",    label: "Call Log Id",   width: "120px", align: "center" },
    // { key: "callDate",     label: "Call Date",     width: "140px", align: "center",
    //   render: (value) => {
    //     if (!value) return "-";
    //     const d = new Date(value);
    //     return d
    //       .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    //       .replace(/ /g, "-");
    //   },
    // },
    { key: "caller_name",  label: "Caller Name",   width: "180px" },
    { key: "phone",        label: "Phone",         width: "140px", align: "center" },
    { key: "call_type",    label: "Call Type",     width: "180px", align: "center",
      render: (value) => {
        if (!value) return "-";
        const colorMap = {
          Incoming: "bg-blue-100 text-blue-800",
          Outgoing: "bg-purple-100 text-purple-800",
          Missed:   "bg-red-100 text-red-700",
        };
        const cls = colorMap[value] || "bg-gray-100 text-gray-700";
        return (
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
            {value}
          </span>
        );
      },
    },
    { key: "purpose",      label: "Purpose",       width: "180px" },
    { key: "forwarded_to", label: "Forwarded To",  width: "160px" },
    { key: "message",      label: "Message",       width: "200px" },
  ];

  const defaultVisibleColumns = [
    "SNo",
    // "CallLogId",
    // "callDate",
    "caller_name",
    "phone",
    "call_type",
    "purpose",
    "forwarded_to",
    "message",
  ];

  /* ─── Export ─── */
  const exportColumns = [
    { key: "SNo",          label: "Sl No",       align: "center", width: 8  },
    // { key: "CallLogId",    label: "Call Log Id",  align: "left",   width: 16 },
    // { key: "callDate",     label: "Call Date",    align: "left",   width: 16 },
    { key: "caller_name",  label: "Caller Name",  align: "left",   width: 20 },
    { key: "phone",        label: "Phone",        align: "left",   width: 14 },
    { key: "call_type",    label: "Call Type",    align: "left",   width: 14 },
    { key: "purpose",      label: "Purpose",      align: "left",   width: 20 },
    { key: "forwarded_to", label: "Forwarded To", align: "left",   width: 18 },
    { key: "message",      label: "Message",      align: "left",   width: 25 },
  ];

  const getExportOptions = () => {
    const tableDataWithSlNo = filteredCallLogs.map((item, index) => ({
      ...item,
      SNo: index + 1,
    }));
    return {
      fileName: `Call_Log_Report_${filters.fromDate}_to_${filters.toDate}`,
      title: "Call Log Report",
      subtitle: `From: ${filters.fromDate}  To: ${filters.toDate}`,
      columns: exportColumns,
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!filteredCallLogs.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!filteredCallLogs.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!filteredCallLogs.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

 const handleEdit = (row) =>
    navigate(`/frontoffice/calls/edit/${row.CallLogId || row.id}`)

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'This will delete the call log.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      await axiosInstance.get(`/delete-calllogs/${row.CallLogId || row.id}`)
      showToast.success('Call log deleted successfully')
      fetchCallLogs()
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
        pageTitle={t("apps.frontoffice", "Front Office")}
        subTitle="Call Log Report"
        rightSideActionButtons={[
          ...(filteredCallLogs.length > 0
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
        <CallLogReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={filteredCallLogs.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={filteredCallLogs}
          actions={actions}
          loading={loading}
          maxHeight="74vh"
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={(key, row) => {
            if (key === "callDate") {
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

            if (key === "call_type") {
              if (!row[key]) return "-";
              const colorMap = {
                Incoming: "bg-blue-100 text-blue-800",
                Outgoing: "bg-purple-100 text-purple-800",
                Missed:   "bg-red-100 text-red-700",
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

export default CallLogReport;