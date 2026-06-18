import React, { useEffect, useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import AdmissionEnquiryReportFilter from "./AdmissionEnquiryReportFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import { FaEdit, FaTrash } from "react-icons/fa";
import Swal from "sweetalert2";
import useReportExport from "../../../../../hooks/useReportExport";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import { useTranslation } from "react-i18next";

/* ─── Helpers ─── */
const formatDate = (value) => {
  if (!value) return "-";
  try {
    return new Date(value)
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");
  } catch {
    return "-";
  }
};

const STATUS_COLORS = {
  Active:   "bg-green-100 text-green-800",
  Inactive: "bg-red-100 text-red-800",
};

const ALL_VALUE = "ALL";

/* ─── Component ─── */
const AdmissionEnquiryReport = () => {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const tableRef = useRef(null);
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();

  /* ── Redux ── */
  const branchId = useSelector((state) => state.auth?.userData?.branchId || 1);
  const userId = useSelector((state) => state.auth?.userData?.id);

  /* ── Permissions ── */
  const {
    canView, canEdit, canDelete,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission("admissionEnquiryReport");

  /* ── Menu setup ── */
  const frontOfficeApp = apps.find(
    (app) => app.url === "/front-office" || app.url === "/frontoffice"
  );
  const menus = frontOfficeApp?.menus || [];

  /* ── State ── */
  const [enquiries,    setEnquiries]    = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [searchQuery,  setSearchQuery]  = useState("");
  const [errors,       setErrors]       = useState({});

  /* ── Dropdown masters ── */
  const [accYearOptions, setAccYearOptions] = useState([]);
  const [classOptions,   setClassOptions]   = useState([]);
  const [placeOptions,   setPlaceOptions]   = useState([]);

  /* ── Filters ── */
  const getTodayDate = () => new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    accyear:  "",
    class:    ALL_VALUE,
    status:   ALL_VALUE,
    place:    ALL_VALUE,
    name:     "",
    fromDate: getTodayDate(),
    toDate:   getTodayDate(),
  });

  /* ─── Client-side search ─── */
  const tableData = useMemo(
    () => enquiries.map((item, index) => ({ ...item, SNo: index + 1 })),
    [enquiries]
  );

  const filteredEnquiries = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((e) =>
      [
        e.Name, e.FatherName, e.PhoneNo, e.MobileNo,
        e.RegistrationNo, e.AccYear,
      ].some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [tableData, searchQuery]);

  /* ─── Fetch Dropdowns ─── */
  const fetchDropdowns = async () => {
    try {
      setLoading(true);
      const [accRes, classRes, placeRes] = await Promise.allSettled([
  axiosInstance.post(`/accyears`,   { branchId: Number(branchId), userId:null}),   // ✅
  axiosInstance.post(`/standards`,  { branchId: Number(branchId), userId:null }),   // ✅
  axiosInstance.post(`/places`,     { branchId: Number(branchId), userId: null }),   // ✅
]);

      if (accRes.status === "fulfilled") {
        const data = accRes.value.data?.data || accRes.value.data || [];
        const safeYears = Array.isArray(data) ? data : [];
        setAccYearOptions(safeYears);
        // Auto-set active year
        if (safeYears.length > 0) {
          const active = safeYears.find((y) => y.status === true) || safeYears[0];
          setFilters((prev) => ({ ...prev, accyear: active.AccYear }));
        }
      }
      if (classRes.status === "fulfilled") {
        const data = classRes.value.data?.data || classRes.value.data || [];
        setClassOptions(Array.isArray(data) ? data : []);
      }
      if (placeRes.status === "fulfilled") {
        const data = placeRes.value.data?.data || placeRes.value.data || [];
        setPlaceOptions(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Dropdown fetch error:", err);
      showToast.error("Failed to load filter options");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  if (branchId && userId) fetchDropdowns();
}, [branchId, userId]);
  /* ─── Build API Payload ─── */
  const buildPayload = (f) => ({
    accyear:  f.accyear  || null,
    class:    f.class  !== ALL_VALUE ? Number(f.class)  : null,
    status:   f.status !== ALL_VALUE ? f.status === "true" : null,
    place:    f.place  !== ALL_VALUE ? Number(f.place)  : null,
    name:     f.name   || null,
    fromDate: f.fromDate || null,
    toDate:   f.toDate   || null,
    userId: null,
  });

  /* ─── Generate Report ─── */
  const handleGenerateReport = async (currentFilters = filters) => {
    const newErrors = {};
    if (!currentFilters.accyear) newErrors.accyear = "Academic Year is required";
    if (!currentFilters.fromDate) newErrors.fromDate = "From Date is required";
    if (!currentFilters.toDate)   newErrors.toDate   = "To Date is required";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      showToast.error("Please fill all required fields");
      return;
    }

    try {
      setFilterLoading(true);
      const payload = buildPayload(currentFilters);
      console.log("📤 Admission Enquiry Report Payload:", payload);
      const res = await axiosInstance.post("/admissionenquiry-report", payload);
      console.log("📥 API Response:", res);
      const data = res.data?.data || res.data || [];
      setEnquiries(Array.isArray(data) ? data : []);

      setTimeout(() => {
        tableRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 100);

      if (!data.length) {
        showToast.info("No records found for the selected criteria");
      } else {
        showToast.success(`Found ${data.length} record(s)`);
      }
    } catch (err) {
      console.error("Report fetch ERROR:", err);
      showToast.error(t("common.messages.error"));
      setEnquiries([]);
    } finally {
      setFilterLoading(false);
    }
  };

  /* ─── Auto-generate once AccYear is loaded ─── */
  const hasAutoGenerated = useRef(false);
  useEffect(() => {
    if (filters.accyear && !hasAutoGenerated.current && canView) {
      hasAutoGenerated.current = true;
      handleGenerateReport(filters);
    }
  }, [filters.accyear, canView]);

  /* ─── Filter Handlers ─── */
  const handleFilterChange = (fieldName, value) => {
    setFilters((prev) => ({ ...prev, [fieldName]: value }));
    if (errors[fieldName]) setErrors((prev) => ({ ...prev, [fieldName]: "" }));
  };

  const handleReset = () => {
    const active =
      accYearOptions.find((y) => y.status === true)?.AccYear ||
      accYearOptions[0]?.AccYear || "";
    const cleared = {
      accyear:  active,
      class:    ALL_VALUE,
      status:   ALL_VALUE,
      place:    ALL_VALUE,
      name:     "",
      fromDate: getTodayDate(),
      toDate:   getTodayDate(),
    };
    setFilters(cleared);
    setEnquiries([]);
    setErrors({});
    setSearchQuery("");
  };

  /* ─── Table Columns ─── */
  const columns = [
    { key: "SNo",            label: "Sl No",          width: "70px",  align: "center" },
    { key: "AccYear",        label: "Acc Year",        width: "120px" },
    { key: "Standard", label: "Standard", width: "150px" },
    { key: "RegistrationNo", label: "Reg No",          width: "130px" },
    { key: "Name",           label: "Student Name",    width: "180px" },
    { key: "FatherName",     label: "Father's Name",   width: "160px" },
    { key: "PhoneNo",        label: "Phone",           width: "130px", align: "center" },
    { key: "MobileNo",       label: "Mobile",          width: "130px", align: "center" },
    {
      key: "Edate",
      label: "Enquiry Date",
      width: "130px",
      align: "center",
      render: (value) => formatDate(value),
    },
    {
      key: "DOB",
      label: "DOB",
      width: "120px",
      align: "center",
      render: (value) => formatDate(value),
    },
    {
      key: "Lastdate",
      label: "Last Date",
      width: "130px",
      align: "center",
      render: (value) => formatDate(value),
    },
    {
      key: "Tentativedate",
      label: "Tentative Date",
      width: "140px",
      align: "center",
      render: (value) => formatDate(value),
    },
    {
      key: "JoinedStatus",
      label: "Joined",
      width: "90px",
      align: "center",
      render: (value) =>
        value ? (
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
            Yes
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
            No
          </span>
        ),
    },
  ];

  const defaultVisibleColumns = [
    "SNo", "AccYear", "Standard","RegistrationNo", "Name", "FatherName",
    "PhoneNo", "MobileNo", "Edate", "JoinedStatus",
  ];

  /* ─── Export ─── */
  const exportColumns = [
    { key: "SNo",            label: "Sl No",         align: "center", width: 8  },
    { key: "AccYear",        label: "Acc Year",       align: "left",   width: 14 },
    { key: "Standard", label: "Standard", align: "left", width: 18 },
    { key: "RegistrationNo", label: "Reg No",         align: "left",   width: 15 },
    { key: "Name",           label: "Student Name",   align: "left",   width: 22 },
    { key: "FatherName",     label: "Father's Name",  align: "left",   width: 20 },
    { key: "PhoneNo",        label: "Phone",          align: "left",   width: 16 },
    { key: "MobileNo",       label: "Mobile",         align: "left",   width: 16 },
    { key: "Edate",          label: "Enquiry Date",   align: "left",   width: 16 },
    { key: "DOB",            label: "DOB",            align: "left",   width: 14 },
    { key: "Lastdate",       label: "Last Date",      align: "left",   width: 14 },
    { key: "Tentativedate",  label: "Tentative Date", align: "left",   width: 16 },
    { key: "JoinedStatus",   label: "Joined",         align: "center", width: 10 },
  ];

  const getExportOptions = () => {
    const exportData = filteredEnquiries.map((item) => ({
      ...item,
      Edate:         formatDate(item.Edate),
      DOB:           formatDate(item.DOB),
      Lastdate:      formatDate(item.Lastdate),
      Tentativedate: formatDate(item.Tentativedate),
      JoinedStatus:  item.JoinedStatus ? "Yes" : "No",
    }));
    return {
      fileName: `Admission_Enquiry_Report_${filters.accyear}_${filters.fromDate}_to_${filters.toDate}`,
      title:    "Admission Enquiry Report",
      subtitle: `Academic Year: ${filters.accyear || "All"}  |  From: ${filters.fromDate}  To: ${filters.toDate}`,
      columns:  exportColumns,
      data:     exportData,
      theme:    "professional",
    };
  };

  const handleExportExcel = () => {
    if (!enquiries.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };
  const handleExportPdf = () => {
    if (!enquiries.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };
  const handleExportCsv = () => {
    if (!enquiries.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  /* ─── Edit / Delete ─── */
  const handleEdit = (row) => {
    const id = row.EnquiryId;  // ✅ confirmed correct key from AdmissionEnquiryList
    if (!id) {
      console.error("❌ EnquiryId missing", row);
      return;
    }
    navigate(`/admission-enquiry/edit/${id}`, {
      state: { enquiryData: row, menus },
    });
  };

  const handleDelete = async (row) => {
    const id = row.EnquiryId;  // ✅ confirmed correct key
    const result = await Swal.fire({
      title:             "Are you sure?",
      text:              "Delete this admission enquiry record?",
      icon:              "warning",
      showCancelButton:  true,
      confirmButtonText: "Delete",
      cancelButtonText:  "Cancel",
      confirmButtonColor: "#d33",
    });
    if (!result.isConfirmed) return;

    try {
      setFilterLoading(true);
      await axiosInstance.get(`/delete-admissionenquiry/${id}`);  // ✅ GET method
      showToast.success("Admission enquiry deleted successfully");
      setEnquiries((prev) => prev.filter((e) => e.EnquiryId !== id));
    } catch (err) {
      console.error("Delete ERROR:", err);
      showToast.error(err?.response?.data?.message || "Failed to delete record");
    } finally {
      setFilterLoading(false);
    }
  };

  /* ─── Permission Guards ─── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!canView) return <NoAccess message={message.view} />;

  /* ─── Render ─── */
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* ── Navbar ── */}
      <Navbar
          menus={menus}
          pageTitle={t("apps.frontoffice", "Front Office")}
          subTitle="Admission Enquiry Report"
          rightSideActionButtons={[
            ...(enquiries.length > 0
              ? [
                  {
                    label: "Export Report",
                    variant: "primary",
                    icon: (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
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

      {/* ── Main Content Container ── */}
      <div className="flex-1 overflow-y-auto">
        {/* ── Filter ── */}
        <div className="p-3 relative">
          <AdmissionEnquiryReportFilter
            filters={filters}
            errors={errors}
            onFilterChange={handleFilterChange}
            onGenerateReport={() => handleGenerateReport(filters)}
            onReset={handleReset}
            recordCount={filteredEnquiries.length}
            loading={loading}
            userId={userId}
            filterLoading={filterLoading}
            searchQuery={searchQuery}
            onSearchChange={(e) => setSearchQuery(e.target.value)}
            accYearOptions={accYearOptions}
            classOptions={classOptions}
            placeOptions={placeOptions}
          />
        </div>

        {/* ── Table ── */}
        <div ref={tableRef} className="p-3 pt-0">
          <ContentTable
            columns={columns}
            data={filteredEnquiries}
            actions={[
              ...(canEdit
                ? [{
                    label:     "Edit",
                    icon:      <FaEdit className="w-4 h-4" />,
                    className: "text-yellow-600 hover:text-yellow-800",
                    onClick:   handleEdit,
                    variant:   "outline",
                  }]
                : []),
              ...(canDelete
                ? [{
                    label:     "Delete",
                    icon:      <FaTrash className="w-4 h-4" />,
                    className: "text-red-600 hover:text-red-800",
                    onClick:   handleDelete,
                    variant:   "outline",
                    danger:    true,
                  }]
                : []),
            ]}
            loading={filterLoading || loading}
            maxHeight="65vh"
            defaultVisibleColumns={defaultVisibleColumns}
            emptyMessage={
              enquiries.length === 0
                ? "Click 'Show' to view the report"
                : "No records match your search"
            }
            renderCell={(key, row) => {
              if (["Edate", "DOB", "Lastdate", "Tentativedate"].includes(key))
                return formatDate(row[key]);
              if (key === "JoinedStatus")
                return row[key] ? (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                    Yes
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                    No
                  </span>
                );
              return row[key] ?? "-";
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default AdmissionEnquiryReport;