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

/* ================= CONSTANTS ================= */

const ALL_VALUE = "ALL";

/* ================= STUDENTS RELATIVE REPORT COMPONENT ================= */

const StudentsRelativeReport = () => {
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();
  const isMobile = useIsMobile();

  const { canView, message, loading: permLoading, fetched: permFetched } =
    usePermission("studentrelativelist");

  const [relatives, setRelatives] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const tableRef = useRef(null);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const [academicYears, setAcademicYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);

  const defaultVisible = [
    "SNo",
    "AdmNo",
    "Name",
    "Standard",
    "Division",
    "OrderNo",
  ];
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisible);

  const [filters, setFilters] = useState({
    AccYear: "",
    StandardId: ALL_VALUE,
    DivisionId: ALL_VALUE,
  });

  const [searchQuery, setSearchQuery] = useState("");

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return;
    try {
      setLoading(true);
     const [yearRes, stdRes, divRes] = await Promise.all([
  axiosInstance.post('/accyears', { branchId, userId: null }),
  axiosInstance.post('/standards', { branchId, userId: null }),
  axiosInstance.post('/divisions', { branchId, userId: null }),
]);

      const years = yearRes?.data?.data || yearRes?.data || [];
      const stds = stdRes?.data?.data || stdRes?.data || [];
      const divs = divRes?.data?.data || divRes?.data || [];

      const safeYears = Array.isArray(years) ? years : [];
      const safeStds = Array.isArray(stds) ? stds : [];
      const safeDivs = Array.isArray(divs) ? divs : [];

      setAcademicYears(safeYears);
      setStandards(safeStds);
      setDivisions(safeDivs);

      if (safeYears.length > 0) {
        const activeYear =
          safeYears.find((y) => y.status === true) || safeYears[0];
        setFilters((prev) => ({ ...prev, AccYear: activeYear.AccYear }));
      }
    } catch (err) {
      console.error("Dropdown fetch error:", err?.response?.data || err);
      showToast.error("Failed to load dropdown options");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (branchId) fetchDropdowns();
  }, [branchId]);

  /* ================= GENERATE REPORT ================= */

  const handleGenerateReport = async () => {
    const newErrors = {};
    if (!filters.AccYear) newErrors.AccYear = "Academic Year is required";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      showToast.error("Please fill all required fields");
      return;
    }

    try {
      setFilterLoading(true);

      const payload = {
        accyear: filters.AccYear,
        standardId:
          filters.StandardId === ALL_VALUE ? null : parseInt(filters.StandardId),
        divId:
          filters.DivisionId === ALL_VALUE ? null : parseInt(filters.DivisionId),
      };
      console.log("📤 Sending Filters:", payload);

      const res = await axiosInstance.post(
        `students-relative-report`,
        payload,
      );

console.log("📥 API Response:", res);

      const data = res?.data?.data || res?.data || [];

      setRelatives(Array.isArray(data) ? data : []);

      setTimeout(() => {
        const isMobileNow = window.innerWidth < 768;
        if (!isMobileNow) {
          tableRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }
      }, 100);

      if (!data.length) {
        showToast.info("No records found for the selected criteria");
      } else {
        showToast.success(`Found ${data.length} record(s)`);
      }
    } catch (err) {
      console.error("Generate Report ERROR:", err?.response?.data || err);
      showToast.error("Failed to generate report");
      setRelatives([]);
    } finally {
      setFilterLoading(false);
    }
  };

  /* ================= AUTO-GENERATE ON INITIAL ACCYEAR LOAD ================= */

  const hasAutoGenerated = useRef(false);

  useEffect(() => {
    if (filters.AccYear && !hasAutoGenerated.current && canView) {
      hasAutoGenerated.current = true;
      handleGenerateReport();
    }
  }, [filters.AccYear, canView]);

  /* ================= FILTER CHANGE & RESET ================= */

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleReset = () => {
    const latestYear =
      academicYears.find((y) => y.status === true)?.AccYear ||
      academicYears[0]?.AccYear ||
      "";
    setFilters({
      AccYear: latestYear,
      StandardId: ALL_VALUE,
      DivisionId: ALL_VALUE,
    });
    setRelatives([]);
    setErrors({});
    setSearchQuery("");
  };

  /* ================= TABLE DATA ================= */

  const tableData = relatives.map((item, index) => ({
    ...item,
    SNo: index + 1,
  }));

  const filteredTableData = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((r) =>
      [
        r.studentname,
        r.admno,
        r.father,
        r.mother,
        r.fathermobile,
        r.mothermobile,
        r.guardian,
        r.relation,
        r.currentstandard,
        r.currentdivision,
      ].some((val) => val?.toString().toLowerCase().includes(q)),
    );
  }, [tableData, searchQuery]);

  /* ================= COLUMNS ================= */

  const columns = [
    { key: "SNo",              label: "Sl No",              width: "70px"  },
    { key: "AdmNo",            label: "Admission No",       width: "120px" },
    { key: "Name",      label: "Student Name",       width: "180px" },
    { key: "Standard",  label: "Standard",           width: "110px" },
    { key: "Division",  label: "Division",           width: "110px" },
    { key: "OrderNo",  label: "OrderNo",           width: "100px" },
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
      fileName: `Students_Relative_Report_${filters.AccYear}`,
      title: "Students Relative Report",
      subtitle: `Academic Year: ${filters.AccYear}`,
      columns: exportColumns,
      data: filteredTableData,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!relatives.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!relatives.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!relatives.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  /* ================= DROPDOWN OPTIONS ================= */

  const standardOptions = [
    { value: ALL_VALUE, label: "All Standards", isAll: true },
    ...standards.map((s) => ({ value: s.StandardId, label: s.Standard })),
  ];

  const divisionOptions = [
    { value: ALL_VALUE, label: "All Divisions", isAll: true },
    ...divisions.map((d) => ({ value: d.DivisionId, label: d.Division })),
  ];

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
      {/* ── Navbar ── */}
      <div className="sticky top-0 z-20">
        <Navbar
          menus={[]}
          pageTitle="Students"
          subTitle="Relative Report"
          rightSideActionButtons={[
            ...(relatives.length > 0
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

        {/* ── Filters ── */}
        <div>
          <div className="bg-white rounded-lg px-4 py-3 mb-3 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {/* Academic Year */}
              <div>
                <Dropdown
                  value={filters.AccYear}
                  onChange={(v) => handleFilterChange("AccYear", v)}
                  options={academicYears.map((y) => ({
                    value: y.AccYear,
                    label: y.AccYear,
                  }))}
                  placeholder="Select Year"
                  error={errors.AccYear}
                  searchable
                  disabled={loading}
                  label="Academic Year"
                />
              </div>

              {/* Standard */}
              <div>
                <Dropdown
                  value={filters.StandardId}
                  onChange={(v) => handleFilterChange("StandardId", v)}
                  options={standardOptions}
                  placeholder="All Standards"
                  searchable
                  disabled={loading}
                  onClear={() => handleFilterChange("StandardId", ALL_VALUE)}
                  clearValue={ALL_VALUE}
                  label="Standard"
                />
              </div>

              {/* Division */}
              <div>
                <Dropdown
                  value={filters.DivisionId}
                  onChange={(v) => handleFilterChange("DivisionId", v)}
                  options={divisionOptions}
                  placeholder="All Divisions"
                  searchable
                  disabled={loading}
                  onClear={() => handleFilterChange("DivisionId", ALL_VALUE)}
                  clearValue={ALL_VALUE}
                  label="Division"
                />
              </div>

              {/* Search */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  Search
                </label>
                <div className="relative">
                  <FaSearch
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                    size={12}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Name, Adm No, Mobile..."
                    className="w-full border border-gray-300 rounded pl-7 pr-3 py-1 text-sm outline-none focus:border-blue-400 bg-white"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-end gap-2">
                <button
                  onClick={handleGenerateReport}
                  disabled={filterLoading}
                  className="flex-1 bg-[#0a1f44] text-white py-1 px-4 rounded hover:bg-[#081933] disabled:bg-gray-400 flex items-center justify-center gap-2 font-medium"
                >
                  <FaSearch size={14} /> Show
                </button>
                <button
                  onClick={handleReset}
                  disabled={filterLoading}
                  className="flex-1 bg-gray-500 text-white py-1 px-4 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Table ── */}
        <div ref={tableRef}>
          <ContentTable
            columns={columns}
            data={filteredTableData}
            loading={filterLoading || loading}
            maxHeight={tableMaxHeight}
            onVisibleColumnsChange={setVisibleColumnKeys}
            defaultVisibleColumns={defaultVisible}
            emptyMessage={
              relatives.length === 0
                ? "Click 'Show' to view relative report"
                : "No records found"
            }
          />
        </div>
      </div>
    </div>
  );
};

export default StudentsRelativeReport;