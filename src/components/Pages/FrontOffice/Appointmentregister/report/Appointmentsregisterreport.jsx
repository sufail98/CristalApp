import React, { useEffect, useState, useMemo } from "react";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import AppointmentsRegisterReportFilter from "./Appointmentsregisterreportfilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import { FaEdit, FaTrash } from 'react-icons/fa'
import Swal from 'sweetalert2'
import useReportExport from "../../../../../hooks/useReportExport";
import { useSelector } from "react-redux";

/* ─── Helpers ─── */
const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  return d
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/ /g, "-");
};

const formatTime = (value) => {
  if (!value) return "-";
  const [hour, minute] = value.toString().split(":");
  if (hour === undefined || minute === undefined) return value;
  const h = parseInt(hour, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${minute} ${ampm}`;
};

const STATUS_COLORS = {
  Scheduled: "bg-blue-100 text-blue-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-800",
  "No Show": "bg-yellow-100 text-yellow-800",
  Pending: "bg-orange-100 text-orange-800",
};

/* ─── Component ─── */
const AppointmentsRegisterReport = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();


const userId = useSelector((state) => state.auth?.userData?.id);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { canView, canEdit, canDelete, message,
      loading: permLoading, fetched: permFetched } = usePermission('appointmentsReport')

  /* ─── Client-side search filter ─── */
  const filteredAppointments = useMemo(() => {
    if (!searchQuery) return appointments;
    const q = searchQuery.toLowerCase();
    return appointments.filter((a) =>
      [
        a.visitorName,
        a.Phone,
        a.staff_id,
        a.purpose,
        a.status,
      ].some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [appointments, searchQuery]);

  // ✅ Correct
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
    userId: Number(userId),
  });

  /* ─── API ─── */
  const fetchAppointments = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const payload = buildPayload(currentFilters);
      const res = await axiosInstance.post(`/appointments-register-report`, payload);
      const data = res.data?.data || res.data || [];
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching appointments:", err);
      showToast.error(t("common.messages.error"));
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

useEffect(() => {
  if (userId) fetchAppointments();
}, [userId]);

  /* ─── Filter Handlers ─── */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchAppointments(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = { fromDate: getTodayDate(), toDate: getTodayDate() };
    setFilters(cleared);
    fetchAppointments(cleared);
  };

  /* ─── Table Columns ─── */
  const columns = [
    { key: "SNo",         label: "Sl No",        width: "70px",  align: "center" },
    { key: "visitorName", label: "Visitor Name",  width: "160px" },
    { key: "Phone",       label: "Phone",         width: "130px", align: "center" },
    { key: "staff_id",    label: "Staff",  width: "150px" },
    {
      key: "meeting_date",
      label: "Meeting Date",
      width: "130px",
      align: "center",
      render: (value) => formatDate(value),
    },
    {
      key: "meeting_time",
      label: "Meeting Time",
      width: "120px",
      align: "center",
      render: (value) => formatTime(value),
    },
    { key: "purpose", label: "Purpose", width: "160px" },
    {
      key: "status",
      label: "Status",
      width: "120px",
      align: "center",
      render: (value) => {
        const cls = STATUS_COLORS[value] || "bg-gray-100 text-gray-700";
        return (
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
            {value || "-"}
          </span>
        );
      },
    },
  ];

  const defaultVisibleColumns = [
    "SNo",
    "visitorName",
    "Phone",
    "staff_id",
    "meeting_date",
    "meeting_time",
    "purpose",
    "status",
  ];

  /* ─── Export ─── */
  const exportColumns = [
    { key: "SNo",          label: "Sl No",        align: "center", width: 8  },
    { key: "visitorName",  label: "Visitor Name",  align: "left",   width: 20 },
    { key: "Phone",        label: "Phone",         align: "left",   width: 18 },
    { key: "staff_id",     label: "Staff",  align: "left",   width: 18 },
    { key: "meeting_date", label: "Meeting Date",  align: "left",   width: 18 },
    { key: "meeting_time", label: "Meeting Time",  align: "left",   width: 18 },
    { key: "purpose",      label: "Purpose",       align: "left",   width: 20 },
    { key: "status",       label: "Status",        align: "left",   width: 14 },
  ];

  const getExportOptions = () => {
    const tableDataWithSlNo = appointments.map((item, index) => ({
      ...item,
      SNo: index + 1,
      meeting_date: formatDate(item.meeting_date),
      meeting_time: formatTime(item.meeting_time),
    }));
    return {
      fileName: `Appointments_Register_Report_${filters.fromDate}_to_${filters.toDate}`,
      title: "Appointments Register Report",
      subtitle: `From: ${filters.fromDate}  To: ${filters.toDate}`,
      columns: exportColumns,
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!appointments.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!appointments.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!appointments.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  const handleEdit = (row) => {
  console.log("Edit row:", row)

  const id = row.AppointmentsRegisterId   // ✅ correct key

  if (!id) {
    console.error("❌ ID missing", row)
    return
  }

  navigate(`/appointment-register/edit/${id}`, {
    state: { menus },
  })
}

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this appointment record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-appointment/${row.AppointmentsRegisterId}`)
      showToast.success('Appointment deleted successfully')
      setAppointments((prev) =>
  prev.filter((a) => a.AppointmentsRegisterId !== row.AppointmentsRegisterId)
)
    } catch (err) {
      console.error('Delete ERROR:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete record')
    } finally {
      setLoading(false)
    }
  }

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
        subTitle="Appointments Register Report"
        rightSideActionButtons={[
          ...(appointments.length > 0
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
        <AppointmentsRegisterReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={appointments.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={filteredAppointments}
          actions={[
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
]}
          loading={loading}
          maxHeight="74vh"
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={(key, row) => {
            if (key === "meeting_date") return formatDate(row[key]);
            if (key === "meeting_time") return formatTime(row[key]);
            if (key === "status") {
              const cls = STATUS_COLORS[row[key]] || "bg-gray-100 text-gray-700";
              return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
                  {row[key] || "-"}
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

export default AppointmentsRegisterReport;