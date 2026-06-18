import React, { useEffect, useState, useRef, useMemo } from "react";
import ContentTable from "../../Common/LayOut/ContentTable";
import Navbar from "../../Common/Navbar";
import axiosInstance from "../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import { showToast } from "../../../utils/toast";
import { FaSearch } from "react-icons/fa";
import useReportExport from "../../../hooks/useReportExport";
import Dropdown from "../../Common/LayOut/Dropdown";
import usePermission from "../../../hooks/usePermission";
import NoAccess from "../../Common/NoAccess";

/* ================= MOBILE HOOK ================= */
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.innerWidth < 768,
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
};

/* ================= STUDENT PERMISSION REPORT ================= */
const StudentPermissionReport = () => {
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();
  const isMobile = useIsMobile();

  const { canView, message, loading: permLoading, fetched: permFetched } =
    usePermission("studentpermission");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [academicYears, setAcademicYears] = useState([]);
  const [dropdownLoading, setDropdownLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const tableRef = useRef(null);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId = useSelector((state) => state.auth.userData?.id);

  /* ── Permission type options ── */
  const permissionTypeOptions = [
    { value: null, label: "-- All Types --" },
    { value: "Late Coming", label: "Late Coming" },
    { value: "Early going", label: "Early going" },
  ];

  const defaultVisible = [
    "SNo",
    "AdmNo",
    "StudentName",
    "AccYear",
    "PermissionType",
    "MobileNo",
    "PermissionDate",
    "PermissionTime",
    "Reason",
    "Remark",
  ];
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisible);

  const getTodayDate = () => new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    AccYear: null,
    AdmNo: "",
    PermissionType: null,
    MobileNo: "",
    FromDate: getTodayDate(),
    ToDate: getTodayDate(),
  });

  const [searchQuery, setSearchQuery] = useState("");

  /* ================= FETCH ACADEMIC YEARS ================= */
  const fetchAcademicYears = async () => {
    if (!branchId) return;
    try {
      setDropdownLoading(true);
      const yearRes = await axiosInstance.post("/accyears", {
        branchId,
        userId: String(userId),
      });
      const years = yearRes?.data?.data || yearRes?.data || [];
      const safeYears = Array.isArray(years) ? years : [];
      setAcademicYears(safeYears);

      // Auto-select active year
      if (safeYears.length > 0 && filters.AccYear === null) {
        const activeYear =
          safeYears.find((y) => y.status === true) || safeYears[0];
        if (activeYear?.AccYear) {
          setFilters((prev) => ({ ...prev, AccYear: activeYear.AccYear }));
        }
      }
    } catch (err) {
      console.error("AccYear fetch error:", err?.response?.data || err);
      showToast.error("Failed to load academic years");
    } finally {
      setDropdownLoading(false);
    }
  };

  useEffect(() => {
    if (branchId && canView) fetchAcademicYears();
  }, [branchId, canView]);

  /* ================= ACADEMIC YEAR OPTIONS ================= */
  const accYearOptions = [
    { value: null, label: "-- All Years --" },
    ...academicYears.map((y) => ({ value: y.AccYear, label: y.AccYear })),
  ];

  /* ================= GENERATE REPORT ================= */
  const handleGenerateReport = async (currentFilters = filters) => {
    try {
      setFilterLoading(true);

      const payload = {
        userId: String(userId || "1"),
        accyear: currentFilters.AccYear || null,
        admno: currentFilters.AdmNo?.trim() || null,
        permissiontype: currentFilters.PermissionType || null,
        mobileno: currentFilters.MobileNo?.trim() || null,
        fromdate: currentFilters.FromDate || null,
        todate: currentFilters.ToDate || null,
      };

      const res = await axiosInstance.post(`student-permission/report`, payload);

      const data = res?.data?.data || res?.data || [];
      const safe = Array.isArray(data) ? data : [];

      setRecords(safe);

      setTimeout(() => {
        if (window.innerWidth >= 768) {
          tableRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }
      }, 100);

      if (!safe.length) {
        showToast.info("No records found for the selected criteria");
      } else {
        showToast.success(`Found ${safe.length} record(s)`);
      }
    } catch (err) {
      console.error("Permission Report ERROR:", err?.response?.data || err);
      showToast.error("Failed to generate report");
      setRecords([]);
    } finally {
      setFilterLoading(false);
    }
  };

  /* ================= AUTO-GENERATE ON LOAD ================= */
  const hasAutoGenerated = useRef(false);

  useEffect(() => {
    if (canView && filters.AccYear && !hasAutoGenerated.current) {
      hasAutoGenerated.current = true;
      handleGenerateReport();
    }
  }, [canView, filters.AccYear]);

  /* ================= FILTER CHANGE & RESET ================= */
  const handleFilterChange = (key, value) => {
    const normalized =
      value === "" || value === undefined || value === 0 ? null : value;
    setFilters((prev) => ({ ...prev, [key]: normalized }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleTextChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    const activeYear =
      academicYears.find((y) => y.status === true)?.AccYear ||
      academicYears[0]?.AccYear ||
      null;

    const cleared = {
      AccYear: activeYear,
      AdmNo: "",
      PermissionType: null,
      MobileNo: "",
      FromDate: "",
      ToDate: "",
    };
    setFilters(cleared);
    setErrors({});
    setSearchQuery("");
    handleGenerateReport(cleared);
  };

  /* ================= HELPERS ================= */
  const formatDate = (val) => {
    if (!val) return "";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const formatTime = (val) => {
    if (!val) return "";
    const [hStr, mStr] = val.split(":");
    const h = parseInt(hStr, 10);
    const m = mStr || "00";
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${String(h12).padStart(2, "0")}:${m} ${ampm}`;
  };

  /* ================= TABLE DATA ================= */
  const tableData = useMemo(
    () =>
      records.map((item, index) => ({
        ...item,
        SNo: index + 1,
        AdmNo: item.admno || "",
        StudentName: item.Name || "",
        AccYear: item.accyear || "",
        PermissionType: item.permissiontype || "",
        MobileNo: item.mobileno || "",
        PermissionDate: formatDate(item.permissiondate || item.fromdate || ""),
        PermissionTime: formatTime(item.permissiontime || ""),
        IssuedTime: formatTime(item.issuedtime || ""),
        Reason: item.reason || "",
        Remark: item.narration || item.remark || "",
        CollectedBy: item.collectedby || "",
        Relation: item.relation || "",
      })),
    [records],
  );

  const filteredTableData = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((r) =>
      [
        r.AdmNo,
        r.StudentName,
        r.AccYear,
        r.PermissionType,
        r.MobileNo,
        r.Reason,
        r.Remark,
      ].some((val) => val?.toString().toLowerCase().includes(q)),
    );
  }, [tableData, searchQuery]);

  /* ================= COLUMNS ================= */
  const columns = [
    { key: "SNo", label: "Sl No", width: "70px" },
    { key: "AdmNo", label: "Adm No", width: "120px" },
    { key: "StudentName", label: "Student Name", width: "180px" },
    { key: "AccYear", label: "Acad. Year", width: "110px" },
    { key: "PermissionType", label: "Permission Type", width: "140px" },
    { key: "MobileNo", label: "Mobile No", width: "130px" },
    { key: "PermissionDate", label: "Date", width: "110px" },
    { key: "PermissionTime", label: "Time", width: "100px" },
    { key: "Reason", label: "Reason", width: "160px" },
    { key: "Remark", label: "Remark", width: "160px" },
    { key: "CollectedBy", label: "Collected By", width: "130px" },
    { key: "Relation", label: "Relation", width: "110px" },
  ];

  /* ================= EXPORT ================= */
  const getExportOptions = () => {
    const exportColumns = columns
      .filter((col) => visibleColumnKeys.includes(col.key))
      .map((col) => ({
        key: col.key,
        label: col.label,
        align: col.key === "SNo" ? "center" : "left",
        width: Math.round(parseInt(col.width) / 7) || 14,
      }));

    return {
      fileName: "Student_Permission_Report",
      title: "Student Permission Report",
      subtitle: filters.AdmNo
        ? `Admission No: ${filters.AdmNo}`
        : filters.AccYear
        ? `Academic Year: ${filters.AccYear}`
        : "All Students",
      columns: exportColumns,
      data: filteredTableData,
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

  const tableMaxHeight = isMobile ? undefined : "70vh";

  /* ================= PERMISSION GUARD ================= */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!canView) return <NoAccess message={message.view} />;

  /* ================= RENDER ================= */
  return (
    <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">
      {/* ── Sticky: Navbar + Filters ── */}
      <div className="sticky top-0 z-20 bg-gray-50">
        {/* ── Navbar ── */}
        <Navbar
          menus={[]}
          pageTitle="Students"
          subTitle="Permission Report"
          rightSideActionButtons={[
            ...(records.length > 0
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
                      { label: "Excel (.xlsx)", onClick: handleExportExcel },
                      { label: "PDF (.pdf)", onClick: handleExportPdf },
                      { label: "CSV (.csv)", onClick: handleExportCsv },
                    ],
                  },
                ]
              : []),
          ]}
        />

        {/* ── Filters ── */}
        <div className="bg-white rounded-lg px-4 py-3 mb-3 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">
            {/* Academic Year */}
            <div>
              <Dropdown
                value={filters.AccYear}
                onChange={(v) => handleFilterChange("AccYear", v)}
                options={accYearOptions}
                placeholder="-- All Years --"
                disabled={loading || dropdownLoading}
                searchable
                label="Academic Year"
              />
            </div>

            {/* Admission No */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Admission No
              </label>
              <input
                type="text"
                value={filters.AdmNo}
                onChange={(e) => handleTextChange("AdmNo", e.target.value)}
                placeholder="e.g. ADM001"
                className="w-full border border-gray-300 rounded px-3 py-1 text-sm outline-none focus:border-blue-400 bg-white"
              />
            </div>

            {/* Permission Type */}
            <div>
              <Dropdown
                value={filters.PermissionType}
                onChange={(v) => handleFilterChange("PermissionType", v)}
                options={permissionTypeOptions}
                placeholder="-- All Types --"
                disabled={loading}
                label="Permission Type"
              />
            </div>

            {/* Mobile No */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Mobile No
              </label>
              <input
                type="text"
                value={filters.MobileNo}
                onChange={(e) => handleTextChange("MobileNo", e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full border border-gray-300 rounded px-3 py-1 text-sm outline-none focus:border-blue-400 bg-white"
              />
            </div>

            {/* From Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                From Date
              </label>
              <input
                type="date"
                value={filters.FromDate}
                onChange={(e) => handleTextChange("FromDate", e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-1 text-sm outline-none focus:border-blue-400 bg-white"
              />
            </div>

            {/* To Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                To Date
              </label>
              <input
                type="date"
                value={filters.ToDate}
                onChange={(e) => handleTextChange("ToDate", e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-1 text-sm outline-none focus:border-blue-400 bg-white"
              />
            </div>

            {/* Search + Buttons */}
            <div className="flex flex-col gap-1">
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Search
              </label>
              <div className="relative mb-1">
                <FaSearch
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                  size={12}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name, Adm No, Type..."
                  className="w-full border border-gray-300 rounded pl-7 pr-3 py-1 text-sm outline-none focus:border-blue-400 bg-white"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleGenerateReport()}
                  disabled={filterLoading}
                  className="flex-1 bg-[#0a1f44] text-white py-1 px-3 rounded hover:bg-[#081933] disabled:bg-gray-400 flex items-center justify-center gap-1 font-medium text-sm"
                >
                  <FaSearch size={12} /> Show
                </button>
                <button
                  onClick={handleReset}
                  disabled={filterLoading}
                  className="flex-1 bg-gray-500 text-white py-1 px-3 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium text-sm"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Table (OUTSIDE sticky) ── */}
      <div ref={tableRef}>
        <ContentTable
          columns={columns}
          data={filteredTableData}
          loading={filterLoading || loading}
          maxHeight={tableMaxHeight}
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisible}
          emptyMessage={
            records.length === 0
              ? "Click 'Show' to view permission records"
              : "No records found"
          }
        />
      </div>
    </div>
  );
};

export default StudentPermissionReport;