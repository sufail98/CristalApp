import React, { useEffect, useState, useRef, useMemo } from "react";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import Navbar from "../../../../Common/Navbar";
import axiosInstance from "../../../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import { showToast } from "../../../../../utils/toast";
import { FaSearch } from "react-icons/fa";
import useReportExport from "../../../../../hooks/useReportExport";

/* ================= SEARCHABLE SELECT COMPONENT ================= */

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

/* ================= IMAGE PREVIEW MODAL ================= */

const ImagePreviewModal = ({ images, startIndex, onClose }) => {
  const [current, setCurrent] = useState(startIndex);

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80"
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-full mx-4 bg-white rounded-lg overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-gray-100 border-b">
          <span className="text-sm font-medium text-gray-700">
            Image {current + 1} of {images.length}
          </span>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-500 hover:text-white text-gray-700 font-bold text-sm transition-colors"
          >✕</button>
        </div>

        {/* Image */}
        <div className="flex items-center justify-center bg-gray-900 min-h-[300px] max-h-[70vh]">
          <img
            src={images[current]}
            alt={`Preview ${current + 1}`}
            className="max-h-[70vh] max-w-full object-contain"
          />
        </div>

        {/* Nav */}
        {images.length > 1 && (
          <div className="flex items-center justify-center gap-4 px-4 py-3 bg-gray-100 border-t">
            <button
              onClick={() => setCurrent((p) => Math.max(0, p - 1))}
              disabled={current === 0}
              className="px-4 py-1.5 rounded border border-gray-300 bg-white hover:bg-blue-50 disabled:opacity-40 text-sm font-medium"
            >← Prev</button>
            <div className="flex gap-1.5">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${i === current ? "bg-blue-600" : "bg-gray-300 hover:bg-gray-500"}`}
                />
              ))}
            </div>
            <button
              onClick={() => setCurrent((p) => Math.min(images.length - 1, p + 1))}
              disabled={current === images.length - 1}
              className="px-4 py-1.5 rounded border border-gray-300 bg-white hover:bg-blue-50 disabled:opacity-40 text-sm font-medium"
            >Next →</button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ================= FILES CELL COMPONENT ================= */

const FilesCell = ({ files }) => {
  const [preview, setPreview] = useState(null); // { images, startIndex }

  if (!Array.isArray(files) || files.length === 0) {
    return <span className="text-gray-400 text-xs">—</span>;
  }

  const images = files.map((f) => f.Image).filter(Boolean);

  return (
    <>
      <div className="flex flex-wrap gap-1">
        {images.map((img, i) => (
          <img
            key={i}
            src={img}
            alt={`file-${i + 1}`}
            // onClick={() => setPreview({ images, startIndex: i })}  
            className="w-10 h-10 rounded object-cover border border-gray-200 cursor-pointer hover:opacity-80 hover:border-blue-400 transition-all"
            title={`Click to preview (${i + 1}/${images.length})`}
          />
        ))}
      </div>

      {preview && (
        <ImagePreviewModal
          images={preview.images}
          startIndex={preview.startIndex}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
};

/* ================= CONSTANTS ================= */

const ALL_VALUE = "ALL";
const DEFAULT_PER_PAGE = 10;

/* ================= FEED MASTER REPORT ================= */

const FeedMasterReport = () => {
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();
  const isMobile = useIsMobile()                        // ← ADD
const tableMaxHeight = isMobile ? undefined : "70vh"

  const [reportData, setReportData] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [hasGenerated, setHasGenerated] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(DEFAULT_PER_PAGE);

  const tableRef = useRef(null);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId = useSelector((state) => state.auth.userData?.id)

  const { canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('feedmasterreport')

  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);

const today = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"

const [filters, setFilters] = useState({
  StandardId:   ALL_VALUE,
  DivisionId:   ALL_VALUE,
  fromDateTime: today,
  admissionNo:  "",
});

  /* ================= HELPERS — resolve names from arrays ================= */

  const resolveStandardNames = (standardIdArray) => {
  if (!Array.isArray(standardIdArray) || standardIdArray.length === 0) return "—";
  const names = standardIdArray.map((s) => s.Standard || `Std ${s.StandardId}`);
  return [...new Set(names)].join(", ");
};

const resolveDivisionNames = (standardIdArray) => {
  if (!Array.isArray(standardIdArray) || standardIdArray.length === 0) return "—";
  const names = standardIdArray.map((s) => s.Division || `Div ${s.DivisionId}`);
  return [...new Set(names)].join(", ");
};

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return;
    try {
      setLoading(true);
      const [stdRes, divRes] = await Promise.all([
  axiosInstance.post(`/standards`, { branchId, userId }),
  axiosInstance.post(`/divisions`, { branchId, userId }),
])

      const stds = Array.isArray(stdRes?.data?.data || stdRes?.data)
        ? (stdRes?.data?.data || stdRes?.data) : [];
      const divs = Array.isArray(divRes?.data?.data || divRes?.data)
        ? (divRes?.data?.data || divRes?.data) : [];

      setStandards(stds);
      setDivisions(divs);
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

  const handleGenerateReport = async (page = 1) => {
    setErrors({});

    try {
      setFilterLoading(true);
      setHasGenerated(true);

     const payload = {
  branchId:     branchId,
  userId, 
  standardId:   filters.StandardId === ALL_VALUE ? null : parseInt(filters.StandardId),
  divisionId:   filters.DivisionId === ALL_VALUE ? null : parseInt(filters.DivisionId),
  fromDateTime: filters.fromDateTime || null,
  admissionNo:  filters.admissionNo.trim() || null,
  page:         page,
  per_page:     perPage,
};

      console.log("Feed Report payload:", payload);

      const res = await axiosInstance.post("/feed-report", payload);
      console.log("Feed Report response:", res);

      const data = res?.data?.data || res?.data || [];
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
        showToast.info("No feed data found for the selected criteria");
      } else {
        showToast.success(`Feed report loaded — ${normalized.length} record(s)`);
      }
    } catch (err) {
      console.error("Generate Feed Report ERROR:", err?.response?.data || err);
      showToast.error("Failed to generate feed report");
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
    setFilters({
  StandardId:   ALL_VALUE,
  DivisionId:   ALL_VALUE,
  fromDateTime: new Date().toISOString().slice(0, 10),
  admissionNo:  "",
});
    setReportData([]);
    setTotalRecords(0);
    setCurrentPage(1);
    setErrors({});
    setSearchQuery("");
    setHasGenerated(false);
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

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: "SNo",         label: "Sl No",        width: "70px"  },
    { key: "feedText",    label: "Feed Text",     width: "220px" },
    { key: "feedTarget",  label: "Feed Target",   width: "140px" },
    { key: "standard",    label: "Standard",      width: "180px" },
    { key: "division",    label: "Division",      width: "180px" },
    { key: "createdDate", label: "Created Date",  width: "160px" },
    { key: "files", label: "Files", width: "180px" },
  ];

  const exportColumns = [
    { key: "SNo",         label: "Sl No",        align: "center", width: 8  },
    { key: "feedText",    label: "Feed Text",     align: "left",   width: 28 },
    { key: "feedTarget",  label: "Feed Target",   align: "left",   width: 16 },
    { key: "standard",    label: "Standard",      align: "left",   width: 18 },
    { key: "division",    label: "Division",      align: "left",   width: 14 },
    { key: "createdDate", label: "Created Date",  align: "center", width: 20 },
    { key: "filesCount",  label: "Files",         align: "center", width: 10 },
  ];

  /* ================= TABLE DATA ================= */

  const tableData = reportData.map((item, index) => ({
    ...item,
    SNo:         (currentPage - 1) * perPage + index + 1,
    standard:    resolveStandardNames(item.StandardId),
    division:    resolveDivisionNames(item.StandardId),
    createdDate: item.CreatedDateFormatted
      ? `${item.CreatedDateFormatted}${item.CreatedTime ? " " + item.CreatedTime : ""}`
      : item.CreatedDate || "—",
    files:      <FilesCell files={Array.isArray(item.Files) ? item.Files : []} />,
    filesCount: Array.isArray(item.Files) ? item.Files.length : 0,
  }));

  const filteredTableData = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((row) =>
      [row.feedText, row.feedTarget, row.standard, row.division, row.createdDate]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [tableData, searchQuery]);

  /* ================= EXPORT ================= */

  const getExportOptions = () => ({
    fileName: `FeedMasterReport_${new Date().toISOString().slice(0, 10)}`,
    title: "Feed Master Report",
   subtitle: `Standard: ${
  standardOptions.find((s) => String(s.value) === String(filters.StandardId))?.label || "All"
} | Division: ${
  divisionOptions.find((d) => String(d.value) === String(filters.DivisionId))?.label || "All"
} | From: ${filters.fromDateTime || "All"} | Admission No: ${filters.admissionNo || "All"}`,
    columns: exportColumns,
    data: tableData,
    theme: "professional",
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

  /* ================= RENDER ================= */

  return (
    <div className="overflow-auto">
      <Navbar
  menus={[]}
  pageTitle="Feed Master"
  subTitle="Feed Master Report"
  rightSideActionButtons={[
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

      <div>
        {/* ── Filter Bar ── */}
        <div className="bg-white rounded-lg px-4 py-3 mb-3">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">

            {/* Standard */}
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

            {/* Division */}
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

            {/* Created Date */}
            {/* From Date */}
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
  <input
    type="date"
    value={filters.fromDateTime}
    onChange={(e) => handleFilterChange("fromDateTime", e.target.value)}
    disabled={loading}
    className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
  />
</div>

{/* Admission No */}
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">Admission No</label>
  <input
    type="text"
    value={filters.admissionNo}
    onChange={(e) => handleFilterChange("admissionNo", e.target.value)}
    placeholder="e.g. ADM008"
    disabled={loading}
    className="w-full border border-gray-300 rounded px-3 py-2 text-sm outline-none focus:border-blue-400 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
  />
</div>

            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Feed, Target, Standard..."
                  className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-sm outline-none focus:border-blue-400 bg-white"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-end gap-2 lg:col-span-2">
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

        {/* ── Summary Bar ── */}
        {/* {hasGenerated && reportData.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 mb-3 flex items-center justify-between text-sm text-blue-800">
            <span>
              Showing <strong>{(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, totalRecords)}</strong> of <strong>{totalRecords}</strong> record(s)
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
        )} */}

        {/* ── Table ── */}
        <div ref={tableRef}>
          <ContentTable
            columns={columns}
            data={filteredTableData}
            loading={filterLoading || loading}
            maxHeight="70vh"
            defaultVisibleColumns={[
              "SNo", "feedText", "feedTarget",
              "standard", "division", "createdDate", "files",
            ]}
            emptyMessage={
              !hasGenerated
                ? "Select filters and click 'Generate' to view the feed report"
                : "No feed records found for the selected criteria"
            }
          />
        </div>

      </div>
    </div>
  );
};

export default FeedMasterReport;