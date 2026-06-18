import React, { useEffect, useState, useRef, useMemo } from "react";
import ContentTable from "../../Common/LayOut/ContentTable";
import Navbar from "../../Common/Navbar";
import axiosInstance from "../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import { showToast } from "../../../utils/toast";
import { FaSearch } from "react-icons/fa";
import useReportExport from "../../../hooks/useReportExport";
import StudentSelectionModal from "../Admission/Registration/StudentPermission/StudentSelectionModal";
import usePermission from "../../../hooks/usePermission";
import NoAccess from "../../Common/NoAccess";

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768
  )
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return isMobile
}

/* ================= CONSTANTS ================= */

const DEFAULT_PER_PAGE = 20;

/* ================= DIARY STUDENT REPORT ================= */

const DiaryStudentReport = () => {
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();
  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('diaryStudentReport')
  const isMobile = useIsMobile()                        // ← ADD
const tableMaxHeight = isMobile ? undefined : "70vh"

  const [reportData, setReportData]     = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading]           = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [errors, setErrors]             = useState({});
  const [searchQuery, setSearchQuery]   = useState("");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage]                     = useState(DEFAULT_PER_PAGE);

  const tableRef = useRef(null);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId = useSelector((state) => state.auth.userData?.id)
  const [accYears, setAccYears] = useState([]);

  const [filters, setFilters] = useState({
    accYear: "",
    admno:   "",
    date:    "",
  });

  /* ================= FETCH ACC YEARS ================= */

  const fetchAccYears = async () => {
  try {
    const res = await axiosInstance.post(`/accyears`, { branchId, userId })
    const list = Array.isArray(res?.data?.data || res?.data)
      ? (res?.data?.data || res?.data)
      : [];
    setAccYears(list);

    const activeYear = list.find((y) => y.status === true) || list[0];
    if (activeYear) {
      setFilters((prev) => ({ ...prev, accYear: activeYear.AccYear }));
    }
  } catch (err) {
    console.error("AccYear fetch error:", err);
    showToast.error("Failed to load academic years");
  }
};

  useEffect(() => {
    if (branchId) fetchAccYears();
  }, [branchId]);

  /* ================= GENERATE REPORT ================= */

  const validate = () => {
    const e = {};
    if (!filters.admno.trim()) e.admno = "Please select a student";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleGenerateReport = async (page = 1) => {
    if (!validate()) return;
    setErrors({});

    try {
      setFilterLoading(true);
      setHasGenerated(true);

      const payload = {
        branchId: branchId,
        userId,
        accYear:  filters.accYear || null,
        admno:    filters.admno.trim(),
        date:     filters.date || null,
        limits:   perPage,
        page:     page,
      };

      console.log("Diary Student Report payload:", payload);

      const res = await axiosInstance.post("/diary-for-student", payload);
      console.log("Diary Student Report response:", res);

      const data  = res?.data?.data || res?.data || [];
      const normalized = Array.isArray(data) ? data : [];
      const total = res?.data?.total || res?.data?.totalRecords || normalized.length;

      setReportData(normalized);
      setTotalRecords(total);
      setCurrentPage(page);
setTimeout(() => {
  if (!isMobile) {
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}, 100);

      if (!normalized.length) {
        showToast.info("No diary records found for the selected criteria");
      } else {
        showToast.success(`Diary report loaded — ${normalized.length} record(s)`);
      }
    } catch (err) {
      console.error("Diary Student Report ERROR:", err?.response?.data || err);
      showToast.error("Failed to generate diary report");
      setReportData([]);
    } finally {
      setFilterLoading(false);
    }
  };

  /* ================= PAGINATION ================= */

  const totalPages = Math.ceil(totalRecords / perPage);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;
    handleGenerateReport(page);
  };

  /* ================= FILTER CHANGE ================= */

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  /* ================= RESET ================= */

  const handleReset = () => {
    setFilters({ accYear: accYears[0]?.AccYear || "", admno: "", date: "" });
    setReportData([]);
    setTotalRecords(0);
    setCurrentPage(1);
    setErrors({});
    setSearchQuery("");
    setHasGenerated(false);
  };

  /* ================= ACC YEAR OPTIONS ================= */

  const accYearOptions = accYears.map((y) => ({
    value: y.AccYear,
    label: y.AccYear,
  }));

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: "SNo",          label: "Sl No",        width: "70px"  },
    { key: "date",         label: "Date",          width: "120px" },
    { key: "subject",      label: "Subject",       width: "160px" },
    { key: "standard",     label: "Standard",      width: "120px" },
    { key: "division",     label: "Division",      width: "100px" },
    { key: "diaryNote",    label: "Diary Note",    width: "260px" },
    { key: "teacherName",  label: "Teacher",       width: "160px" },
    { key: "createdDate",  label: "Created Date",  width: "140px" },
  ];

  const exportColumns = [
    { key: "SNo",         label: "Sl No",        align: "center", width: 8  },
    { key: "date",        label: "Date",          align: "center", width: 14 },
    { key: "subject",     label: "Subject",       align: "left",   width: 18 },
    { key: "standard",    label: "Standard",      align: "left",   width: 14 },
    { key: "division",    label: "Division",      align: "left",   width: 12 },
    { key: "diaryNote",   label: "Diary Note",    align: "left",   width: 32 },
    { key: "teacherName", label: "Teacher",       align: "left",   width: 20 },
    { key: "createdDate", label: "Created Date",  align: "center", width: 16 },
  ];

  /* ================= TABLE DATA ================= */

  const tableData = reportData.map((item, index) => ({
    ...item,
    SNo:         (currentPage - 1) * perPage + index + 1,
    date:        item.Date         || item.date         || "—",
    subject:     item.Subject      || item.subject      || "—",
    standard:    item.Standard     || item.standard     || item.ClassStandardName || "—",
    division:    item.Division     || item.division     || item.ClassDivisionName  || "—",
    diaryNote:   item.DiaryNote    || item.diaryNote    || item.Note || item.note  || "—",
    teacherName: item.TeacherName  || item.teacherName  || item.PostedBy || "—",
    createdDate: item.CreatedDateFormatted
      ? `${item.CreatedDateFormatted}${item.CreatedTime ? " " + item.CreatedTime : ""}`
      : item.CreatedDate || "—",
  }));

  const filteredTableData = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((row) =>
      [row.date, row.subject, row.standard, row.division, row.diaryNote, row.teacherName]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [tableData, searchQuery]);

  /* ================= EXPORT ================= */

  const getExportOptions = () => ({
    fileName: `DiaryStudentReport_${filters.admno || "Student"}_${new Date().toISOString().slice(0, 10)}`,
    title:    "Class Diary — Student Report",
    subtitle: `Admission No: ${filters.admno || "—"} | Acc Year: ${filters.accYear || "All"} | Date: ${filters.date || "All"}`,
    columns:  exportColumns,
    data:     tableData,
    theme:    "professional",
  });

  const handleExportExcel = () => {
    if (!reportData.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };
  const handleExportPdf = () => {
    if (!reportData.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };
  const handleExportCsv = () => {
    if (!reportData.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  /* ================= RENDER ================= */

   if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />


  return (
  <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">

    {/* Modal outside sticky */}
    <StudentSelectionModal
      isOpen={isStudentModalOpen}
      onClose={() => setIsStudentModalOpen(false)}
      onSelectStudent={(admno) => {
        handleFilterChange("admno", admno);
        setIsStudentModalOpen(false);
      }}
      branchId={branchId}
    />

    <div className="sticky top-0 z-20">
      <Navbar
        subTitle="Diary Student Report"
        actionButtons={[
          ...(reportData.length > 0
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
                          <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: "PDF (.pdf)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: "CSV (.csv)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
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

      {/* ── Filter Bar inside sticky ── */}
      <div className="bg-white rounded-lg px-4 py-3 mb-3 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
            <select
              value={filters.accYear}
              onChange={(e) => handleFilterChange("accYear", e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white"
            >
              <option value="">All Years</option>
              {accYearOptions.map((y) => (
                <option key={y.value} value={y.value}>{y.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Admission No <span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => setIsStudentModalOpen(true)}
              className={`w-full border rounded px-3 py-2 text-sm flex justify-between items-center cursor-pointer bg-white hover:border-blue-400
                ${errors.admno ? "border-red-500" : "border-gray-300"}`}
            >
              <span className={filters.admno ? "text-gray-900" : "text-gray-400"}>
                {filters.admno || "Select Student"}
              </span>
              <div className="flex items-center gap-1 flex-shrink-0">
                {filters.admno && (
                  <span
                    onClick={(e) => { e.stopPropagation(); handleFilterChange("admno", ""); }}
                    className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
                    title="Clear"
                  >✕</span>
                )}
                <FaSearch size={12} className="text-gray-400" />
              </div>
            </div>
            {errors.admno && <p className="text-red-500 text-xs mt-1">{errors.admno}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <div className="relative">
              <input
                type="date"
                value={filters.date}
                onChange={(e) => handleFilterChange("date", e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white"
              />
              {filters.date && (
                <span
                  onClick={() => handleFilterChange("date", "")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs cursor-pointer transition-colors"
                  title="Clear"
                >✕</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Subject, Note, Teacher..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-sm outline-none focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          <div className="flex items-end gap-2 lg:col-span-3">
            <button
              onClick={() => handleGenerateReport(1)}
              disabled={filterLoading || loading}
              className="flex-1 bg-[#0a1f44] text-white py-2 px-4 rounded hover:bg-[#081933] disabled:bg-gray-400 flex items-center justify-center gap-2 font-medium"
            >
              <FaSearch size={14} /> Generate
            </button>
            <button
              onClick={handleReset}
              disabled={filterLoading}
              className="flex-1 bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium"
            >
              Reset
            </button>
          </div>

        </div>
      </div>
    </div> {/* ← sticky closes HERE */}

    {/* ── Summary Bar ── */}
    {hasGenerated && reportData.length > 0 && (
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 mb-3 flex items-center justify-between text-sm text-blue-800">
        <span>
          Showing{" "}
          <strong>{(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, totalRecords)}</strong>
          {" "}of <strong>{totalRecords}</strong> record(s)
        </span>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1 || filterLoading}
              className="px-3 py-1 rounded border border-blue-300 bg-white hover:bg-blue-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium"
            >← Prev</button>
            <span className="text-xs font-semibold">Page {currentPage} / {totalPages}</span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages || filterLoading}
              className="px-3 py-1 rounded border border-blue-300 bg-white hover:bg-blue-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium"
            >Next →</button>
          </div>
        )}
      </div>
    )}

    {/* ── Table outside sticky ── */}
    <div ref={tableRef}>
      <ContentTable
        columns={columns}
        data={filteredTableData}
        loading={filterLoading || loading}
        maxHeight={tableMaxHeight}
        defaultVisibleColumns={[
          "SNo", "date", "subject", "standard",
          "division", "diaryNote", "teacherName", "createdDate",
        ]}
        emptyMessage={
          !hasGenerated
            ? "Select a student and click 'Generate' to view the diary report"
            : "No diary records found for the selected criteria"
        }
      />
    </div>

  </div>
);
};

export default DiaryStudentReport;