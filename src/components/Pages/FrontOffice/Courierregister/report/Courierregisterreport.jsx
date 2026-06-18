import React, { useEffect, useState, useMemo } from "react";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { FaEdit, FaTrash, FaEye } from 'react-icons/fa';
import Swal from 'sweetalert2';
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
// import CourierRegisterReportFilter from "./CourierRegisterReportFilter";
import CourierRegisterReportFilter from "./Courierregisterreportfilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import useReportExport from "../../../../../hooks/useReportExport";

const CourierRegisterReport = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();

  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { canView, canEdit, canDelete, message,
      loading: permLoading, fetched: permFetched } = usePermission('courierReport')

  /* ─── Client-side search filter ─── */
  const filteredCouriers = useMemo(() => {
    if (!searchQuery) return couriers;
    const q = searchQuery.toLowerCase();
    return couriers.filter((c) =>
      [
        c.sender_name,
        c.courier_company,
        c.tracking_number,
        c.received_by,
        c.delivered_to,
        c.status,
        c.remarks,
      ].some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [couriers, searchQuery]);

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
  const fetchCouriers = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const payload = buildPayload(currentFilters);
      const res = await axiosInstance.post(`/couriers-register-report`, payload);
      const data = res.data?.data || res.data || [];
      setCouriers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching couriers:", err);
      showToast.error(t("common.messages.error"));
      setCouriers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCouriers();
  }, []);

  /* ─── Filter Handlers ─── */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchCouriers(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = {
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
    };
    setFilters(cleared);
    fetchCouriers(cleared);
  };

  /* ─── Navigation & Delete ─── */
  const handleNew    = () => navigate('/courier-register/new')
  const handleEdit   = (row) => navigate(`/courier-register/edit/${row.couriersRegisterId || row.CourierRegisterId || row.id}`)

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'This will delete the courier record.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      await axiosInstance.get(`/delete-couriersregister/${row.couriersRegisterId || row.CourierRegisterId || row.id}`)
      showToast.success('Courier record deleted successfully')
      fetchCouriers()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    }
  }

  /* ─── Table Columns ─── */
  const columns = [
    { key: "SNo",             label: "Sl No",           width: "70px",  align: "center" },
    { key: "sender_name",     label: "Sender Name",     width: "150px" },
    { key: "courier_company", label: "Courier Company", width: "150px" },
    { key: "tracking_number", label: "Tracking No",     width: "140px", align: "center" },
    {
      key: "received_date",
      label: "Received Date",
      width: "130px",
      align: "center",
      render: (value) => {
        if (!value) return "-";
        const d = new Date(value);
        return d
          .toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
          .replace(/ /g, "-");
      },
    },
    { key: "received_by",  label: "Received By",  width: "140px" },
    { key: "delivered_to", label: "Delivered To", width: "140px" },
    {
      key: "status",
      label: "Status",
      width: "110px",
      align: "center",
      render: (value) => {
        if (!value) return "-";
        const colorMap = {
          Pending:   "bg-yellow-100 text-yellow-800",
          Delivered: "bg-green-100  text-green-800",
          Returned:  "bg-red-100    text-red-800",
          Transit:   "bg-blue-100   text-blue-800",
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
    "sender_name",
    "courier_company",
    "tracking_number",
    "received_date",
    "received_by",
    "delivered_to",
    "status",
    "remarks",
  ];

  /* ─── Export ─── */
  const exportColumns = [
    { key: "SNo",             label: "Sl No",           align: "center", width: 8  },
    { key: "sender_name",     label: "Sender Name",     align: "left",   width: 20 },
    { key: "courier_company", label: "Courier Company", align: "left",   width: 20 },
    { key: "tracking_number", label: "Tracking No",     align: "left",   width: 18 },
    { key: "received_date",   label: "Received Date",   align: "left",   width: 16 },
    { key: "received_by",     label: "Received By",     align: "left",   width: 18 },
    { key: "delivered_to",    label: "Delivered To",    align: "left",   width: 18 },
    { key: "status",          label: "Status",          align: "left",   width: 14 },
    { key: "remarks",         label: "Remarks",         align: "left",   width: 22 },
  ];

  const getExportOptions = () => {
    const tableDataWithSlNo = filteredCouriers.map((item, index) => ({
      ...item,
      SNo: index + 1,
      received_date: item.received_date
        ? new Date(item.received_date)
            .toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
            .replace(/ /g, "-")
        : "-",
    }));
    return {
      fileName: `Courier_Register_Report_${filters.fromDate}_to_${filters.toDate}`,
      title: "Courier Register Report",
      subtitle: `From: ${filters.fromDate}  To: ${filters.toDate}`,
      columns: exportColumns,
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!filteredCouriers.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!filteredCouriers.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

 const handleExportCsv = () => {
    if (!filteredCouriers.length) return showToast.error("No data to export");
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
  ]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.frontoffice", "Front Office")}
        subTitle="Courier Register Report"
        rightSideActionButtons={[
          ...(filteredCouriers.length > 0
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
        <CourierRegisterReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={filteredCouriers.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={filteredCouriers}
          actions={actions}
          loading={loading}
          maxHeight="74vh"
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={(key, row) => {
            if (key === "received_date") {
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
                Pending:   "bg-yellow-100 text-yellow-800",
                Delivered: "bg-green-100  text-green-800",
                Returned:  "bg-red-100    text-red-800",
                Transit:   "bg-blue-100   text-blue-800",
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

export default CourierRegisterReport;