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

/* ================= SEARCHABLE SELECT COMPONENT ================= */

const CompactSelect = ({
  value, onChange, options = [], placeholder = "Select",
  error, disabled, searchable = false, onClear, clearValue,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) { setIsOpen(false); setSearch(""); }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && inputRef.current) inputRef.current.focus();
  }, [isOpen, searchable]);

  const selected = options.find((o) => String(o.value) === String(value));
  const showClear = onClear && value !== undefined && value !== null && value !== "" && String(value) !== String(clearValue);
  const filtered = searchable && search
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <div ref={ref} className="relative">
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full border rounded px-3 py-2 text-sm flex justify-between items-center cursor-pointer
          ${error ? "border-red-500" : "border-gray-300"}
          ${disabled ? "bg-gray-100 cursor-not-allowed" : "bg-white"}`}
      >
        <span className={selected ? "text-gray-900" : "text-gray-400"}>
          {selected ? selected.label : placeholder}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {showClear && (
            <span
              onClick={(e) => { e.stopPropagation(); onClear(); setIsOpen(false); setSearch(""); }}
              className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
              title="Clear selection"
            >✕</span>
          )}
          <svg className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-[999] w-full bg-white border border-gray-300 rounded mt-1 shadow-lg">
          {searchable && (
            <div className="p-2 border-b border-gray-200">
              <input
                ref={inputRef} type="text" value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()} placeholder="Search..."
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm outline-none focus:border-blue-400"
              />
            </div>
          )}
          <div className="max-h-[200px] overflow-y-auto">
            {filtered.length > 0 ? (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(""); }}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-50
                    ${String(opt.value) === String(value) ? "bg-blue-100 font-medium" : ""}
                    ${opt.isAll ? "font-semibold text-blue-600 border-b border-gray-100" : ""}`}
                >{opt.label}</div>
              ))
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500">No options found</div>
            )}
          </div>
        </div>
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

/* ================= CONSTANTS ================= */

const ALL_VALUE = "ALL";


/* ================= SINGLE STUDENT MARKLIST REPORT ================= */

const SingleStudentMarklistReport = () => {
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('singleStudentMarklist');

  const isMobile = useIsMobile();
  const tableMaxHeight = isMobile ? undefined : "70vh";

  // ✅ Hooks inside the component
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId   = useSelector((state) => state.auth.userData?.id);

  const [markList, setMarkList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const tableRef = useRef(null);

  const [academicYears, setAcademicYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [examTerms, setExamTerms] = useState([]);

  const [filters, setFilters] = useState({
    AccYear:      "",
    StandardId:   ALL_VALUE,
    DivisionId:   ALL_VALUE,
    ExamTermName: ALL_VALUE,
    Admno:        "",
  });

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return;
    try {
      setLoading(true);
      const [yearRes, stdRes, divRes, examTermRes] = await Promise.all([
        axiosInstance.post(`/accyears`,    { branchId, userId }),
        axiosInstance.post(`/standards`,   { branchId, userId }),
        axiosInstance.post(`/divisions`,   { branchId, userId }),
        axiosInstance.post(`/ExamTerms`,   { branchId, userId }),
      ]);

      const years = Array.isArray(yearRes?.data?.data || yearRes?.data)
        ? (yearRes?.data?.data || yearRes?.data) : [];
      const stds = Array.isArray(stdRes?.data?.data || stdRes?.data)
        ? (stdRes?.data?.data || stdRes?.data) : [];
      const divs = Array.isArray(divRes?.data?.data || divRes?.data)
        ? (divRes?.data?.data || divRes?.data) : [];
      const terms = Array.isArray(examTermRes?.data?.data || examTermRes?.data)
        ? (examTermRes?.data?.data || examTermRes?.data) : [];

      setAcademicYears(years);
      setStandards(stds);
      setDivisions(divs);
      setExamTerms(terms);

      if (years.length > 0) {
        const activeYear = years.find((y) => y.status === true) || years[0];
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
        branchId,
        userId,
        accYear:      filters.AccYear,
        standardId:   filters.StandardId === ALL_VALUE ? null : parseInt(filters.StandardId),
        divisionId:   filters.DivisionId === ALL_VALUE ? null : parseInt(filters.DivisionId),
        examTermName: filters.ExamTermName === ALL_VALUE ? null : filters.ExamTermName,
        admno:        filters.Admno.trim() || null,
      };

      const res = await axiosInstance.post("/single-student-marklist-term-type", payload);

      const data = res?.data?.data || res?.data || [];
      const normalized = Array.isArray(data) ? data : [];

      setMarkList(normalized);

      setTimeout(() => {
        if (!isMobile) {
          tableRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 100);

      if (!normalized.length) {
        showToast.info("No marklist data found for the selected criteria");
      } else {
        showToast.success(`Marklist loaded — ${normalized.length} subject(s)`);
      }
    } catch (err) {
      console.error("Generate Marklist ERROR:", err?.response?.data || err);
      showToast.error("Failed to generate marklist");
      setMarkList([]);
    } finally {
      setFilterLoading(false);
    }
  };

  /* ================= FILTER CHANGE ================= */

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  /* ================= RESET ================= */

  const handleReset = () => {
    const latestYear =
      academicYears.find((y) => y.status === true)?.AccYear ||
      academicYears[0]?.AccYear || "";
    setFilters({
      AccYear:      latestYear,
      StandardId:   ALL_VALUE,
      DivisionId:   ALL_VALUE,
      ExamTermName: ALL_VALUE,
      Admno:        "",
    });
    setMarkList([]);
    setErrors({});
    setSearchQuery("");
  };

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: "SNo",          label: "Sl No",         width: "70px"  },
    { key: "SubjectCode",  label: "Subject Code",  width: "120px" },
    { key: "SubjectName",  label: "Subject",       width: "200px" },
    { key: "MaxMark",      label: "Max Mark",      width: "100px" },
    { key: "MinMark",      label: "Min Mark",      width: "100px" },
    { key: "ObtainedMark", label: "Marks Obtained",width: "130px" },
    { key: "Grade",        label: "Grade",         width: "90px"  },
    { key: "GradePoint",   label: "Grade Point",   width: "110px" },
    { key: "Result",       label: "Result",        width: "100px" },
    { key: "Remarks",      label: "Remarks",       width: "150px" },
  ];

  const exportColumns = [
    { key: "SNo",          label: "Sl No",         align: "center", width: 8  },
    { key: "SubjectCode",  label: "Subject Code",  align: "left",   width: 14 },
    { key: "SubjectName",  label: "Subject",       align: "left",   width: 24 },
    { key: "MaxMark",      label: "Max Mark",      align: "center", width: 12 },
    { key: "MinMark",      label: "Min Mark",      align: "center", width: 12 },
    { key: "ObtainedMark", label: "Marks Obtained",align: "center", width: 16 },
    { key: "Grade",        label: "Grade",         align: "center", width: 10 },
    { key: "GradePoint",   label: "Grade Point",   align: "center", width: 12 },
    { key: "Result",       label: "Result",        align: "center", width: 12 },
    { key: "Remarks",      label: "Remarks",       align: "left",   width: 18 },
  ];

  const tableData = markList.map((item, index) => ({ ...item, SNo: index + 1 }));

  const filteredTableData = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((s) =>
      [s.SubjectName, s.SubjectCode, s.Grade, s.Result]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [tableData, searchQuery]);

  /* ================= DROPDOWN OPTIONS ================= */

  const standardOptions = [
    { value: ALL_VALUE, label: "All Standards", isAll: true },
    ...standards.map((s) => ({ value: s.StandardId, label: s.Standard })),
  ];

  const divisionOptions = [
    { value: ALL_VALUE, label: "All Divisions", isAll: true },
    ...divisions.map((d) => ({ value: d.DivisionId, label: d.Division })),
  ];

  const examTermOptions = [
    { value: ALL_VALUE, label: "All Terms", isAll: true },
    ...examTerms.map((t) => ({
      value: t.ExamTermName,
      label: t.ExamTermName,
    })),
  ];

  /* ================= EXPORT ================= */

  const termLabel = examTermOptions.find((t) => t.value === filters.ExamTermName)?.label || filters.ExamTermName;

  const getExportOptions = () => ({
    fileName: `Marklist_${filters.Admno}_${filters.AccYear}_${termLabel}`,
    title: "Single Student Marklist",
    subtitle: `Adm No: ${filters.Admno} | Year: ${filters.AccYear} | Term: ${termLabel}`,
    columns: exportColumns,
    data: tableData,
    theme: "professional",
  });

  const handleExportExcel = () => {
    if (!markList.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!markList.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!markList.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  /* ================= RENDER ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!canView) return <NoAccess message={message.view} />;

  return (
    <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">

      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          handleFilterChange("Admno", admno);
          setIsStudentModalOpen(false);
        }}
        branchId={branchId}
      />

      <div className="sticky top-0 z-20">
        <Navbar
          subTitle="Single Student Marklist Report"
          actionButtons={[
            ...(markList.length > 0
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

        {/* ── Filter Bar ── */}
        <div className="bg-white rounded-lg px-4 py-3 mb-3 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <CompactSelect
                value={filters.AccYear}
                onChange={(v) => handleFilterChange("AccYear", v)}
                options={academicYears.map((y) => ({ value: y.AccYear, label: y.AccYear }))}
                placeholder="Select Year"
                error={errors.AccYear}
                searchable
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Standard</label>
              <CompactSelect
                value={filters.StandardId}
                onChange={(v) => handleFilterChange("StandardId", v)}
                options={standardOptions}
                placeholder="All Standards"
                searchable
                disabled={loading}
                onClear={() => handleFilterChange("StandardId", ALL_VALUE)}
                clearValue={ALL_VALUE}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Division</label>
              <CompactSelect
                value={filters.DivisionId}
                onChange={(v) => handleFilterChange("DivisionId", v)}
                options={divisionOptions}
                placeholder="All Divisions"
                searchable
                disabled={loading}
                onClear={() => handleFilterChange("DivisionId", ALL_VALUE)}
                clearValue={ALL_VALUE}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Exam Term</label>
              <CompactSelect
                value={filters.ExamTermName}
                onChange={(v) => handleFilterChange("ExamTermName", v)}
                options={examTermOptions}
                placeholder="All Terms"
                disabled={loading}
                onClear={() => handleFilterChange("ExamTermName", ALL_VALUE)}
                clearValue={ALL_VALUE}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Admission No</label>
              <div
                onClick={() => !loading && setIsStudentModalOpen(true)}
                className={`w-full border rounded px-3 py-2 text-sm flex justify-between items-center cursor-pointer bg-white
                  ${loading ? "bg-gray-100 cursor-not-allowed" : "hover:border-blue-400"}
                  ${errors.Admno ? "border-red-500" : "border-gray-300"}`}
              >
                <span className={filters.Admno ? "text-gray-900" : "text-gray-400"}>
                  {filters.Admno || "Select Student"}
                </span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {filters.Admno && (
                    <span
                      onClick={(e) => { e.stopPropagation(); handleFilterChange("Admno", ""); }}
                      className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
                    >✕</span>
                  )}
                  <FaSearch size={12} className="text-gray-400" />
                </div>
              </div>
              {errors.Admno && <p className="text-red-500 text-xs mt-1">{errors.Admno}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Subject, Grade..."
                  className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-sm outline-none focus:border-blue-400 bg-white"
                />
              </div>
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={handleGenerateReport}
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
      </div>

      {/* ── Table ── */}
      <div ref={tableRef}>
        <ContentTable
          columns={columns}
          data={filteredTableData}
          loading={filterLoading || loading}
          maxHeight={tableMaxHeight}
          defaultVisibleColumns={[
            "SNo", "SubjectCode", "SubjectName",
            "MaxMark", "MinMark", "ObtainedMark",
            "Grade", "GradePoint", "Result",
          ]}
          emptyMessage={
            markList.length === 0
              ? "Fill all required fields and click 'Generate' to view the marklist"
              : "No subjects found"
          }
        />
      </div>
    </div>
  );
};

export default SingleStudentMarklistReport;