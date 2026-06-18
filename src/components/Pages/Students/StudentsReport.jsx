import React, { useEffect, useState, useRef, useMemo } from "react";
import ContentTable from "../../Common/LayOut/ContentTable";
import Navbar from "../../Common/Navbar";
import axiosInstance from "../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import { showToast } from "../../../utils/toast";
import { FaSearch } from "react-icons/fa";
import useReportExport from "../../../hooks/useReportExport";
import Dropdown from "../../Common/LayOut/Dropdown";
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'

/* ================= SEARCHABLE SELECT COMPONENT ================= */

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



const CompactSelect = ({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  error,
  disabled,
  searchable = false,
  onClear,
  clearValue,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) {
        setIsOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && inputRef.current) inputRef.current.focus();
  }, [isOpen, searchable]);

  const selected = options.find((o) => String(o.value) === String(value));
  const showClear =
    onClear &&
    value !== undefined &&
    value !== null &&
    value !== "" &&
    String(value) !== String(clearValue);
  const filtered =
    searchable && search
      ? options.filter((o) =>
          o.label.toLowerCase().includes(search.toLowerCase()),
        )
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
              onClick={(e) => {
                e.stopPropagation();
                onClear();
                setIsOpen(false);
                setSearch("");
              }}
              className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
              title="Clear selection"
            >
              ✕
            </span>
          )}
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>
      {isOpen && (
        <div className="absolute z-[999] w-full bg-white border border-gray-300 rounded mt-1 shadow-lg">
          {searchable && (
            <div className="p-2 border-b border-gray-200">
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Search..."
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm outline-none focus:border-blue-400"
              />
            </div>
          )}
          <div className="max-h-[200px] overflow-y-auto">
            {filtered.length > 0 ? (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-50
                    ${String(opt.value) === String(value) ? "bg-blue-100 font-medium" : ""}
                    ${opt.isAll ? "font-semibold text-blue-600 border-b border-gray-100" : ""}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500">
                No options found
              </div>
            )}
          </div>
        </div>
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

/* ================= STUDENT REPORT COMPONENT ================= */

const ALL_VALUE = "ALL";

const StudentsReport = () => {
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport();
  const isMobile = useIsMobile();

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentlist')
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const tableRef = useRef(null);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId = useSelector((state) => state.auth.userData?.id);

  const [academicYears, setAcademicYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);

  const defaultVisible = [
    "SNo", "admno", "name", "gender", "father", "mother", "currentdivision", "currentstandard",
];
const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisible);

  const [filters, setFilters] = useState({
    AccYear: "",
    StandardId: ALL_VALUE,
    DivisionId: ALL_VALUE,
    Gender: ALL_VALUE,
  });

  /* ================= GENDER OPTIONS ================= */

  const genderOptions = [
    { value: ALL_VALUE, label: "All Genders", isAll: true },
    { value: "Boy", label: "Boy" },
    { value: "Girl", label: "Girl" },
    { value: "Other", label: "Other" },
  ];

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
  if (!branchId) {
    console.warn('fetchDropdowns: branchId is missing')
    return
  }
  
  try {
    setLoading(true)
    console.log('Fetching dropdowns with branchId:', branchId)
    
   const [yearRes, stdRes, divRes] = await Promise.all([
  axiosInstance.post('/accyears', { branchId, userId: String(userId) }),
  axiosInstance.post('/standards', { branchId, userId: null }),
  axiosInstance.post('/divisions', { branchId, userId: null }),
])
    
      console.log('Dropdown responses:', { yearRes, stdRes, divRes })
      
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
        standard:
          filters.StandardId === ALL_VALUE
            ? null
            : parseInt(filters.StandardId),
        division:
          filters.DivisionId === ALL_VALUE
            ? null
            : parseInt(filters.DivisionId),
        gender: filters.Gender === ALL_VALUE ? "" : filters.Gender,
        userId: String(userId),
      };

      const res = await axiosInstance.post(`student-report/by-filter`, payload);
      const data = res?.data?.data || res?.data || [];

      // ✅ Direct assignment without normalization
      setStudents(Array.isArray(data) ? data : []);

      setTimeout(() => {
        const isMobile = window.innerWidth < 768;
        if (!isMobile) {
          tableRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }
      }, 100);

      if (!data.length) {
        showToast.info("No students found for the selected criteria");
      } else {
        showToast.success(`Found ${data.length} student(s)`);
      }
    } catch (err) {
      console.error("Generate Report ERROR:", err?.response?.data || err);
      showToast.error("Failed to generate report");
      setStudents([]);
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

  /* ================= HANDLE FILTER CHANGE ================= */

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  /* ================= RESET ================= */

  const handleReset = () => {
    const latestYear =
      academicYears.find((y) => y.status === true)?.AccYear ||
      academicYears[0]?.AccYear ||
      "";
    setFilters({
      AccYear: latestYear,
      StandardId: ALL_VALUE,
      DivisionId: ALL_VALUE,
      Gender: ALL_VALUE,
    });
    setStudents([]);
    setErrors({});
  };

  /* ================= EXPORT OPTIONS & HANDLERS ================= */

  // const exportColumns = [
  //   { key: "SNo", label: "Sl No", align: "center", width: 8 },
  //   { key: "admno", label: "Admission No", align: "left", width: 14 },
  //   { key: "accyear", label: "Academic Year", align: "left", width: 12 },
  //   { key: "name", label: "Student Name", align: "left", width: 20 },
  //   { key: "father", label: "Father Name", align: "left", width: 18 },
  //   { key: "mother", label: "Mother Name", align: "left", width: 18 },
  //   { key: "gender", label: "Gender", align: "left", width: 10 },
  //   { key: "mobile", label: "Mobile No", align: "left", width: 14 },
  //   { key: "dob", label: "Date of Birth", align: "left", width: 14 },
  // ];
/* ================= EXPORT OPTIONS & HANDLERS ================= */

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
        fileName: `Student_Report_${filters.AccYear}`,
        title: "Student Report",
        subtitle: `Academic Year: ${filters.AccYear}`,
        columns: exportColumns,
        data: filteredTableData,   // respects search filter too
        theme: "professional",
    };
};

const handleExportExcel = () => {
    if (!students.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
};

const handleExportPdf = () => {
    if (!students.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
};

const handleExportCsv = () => {
    if (!students.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
};
  /* ================= TABLE ================= */

  const tableData = students.map((item, index) => ({
    ...item,
    SNo: index + 1,
  }));

  const [searchQuery, setSearchQuery] = useState("");

  const filteredTableData = useMemo(() => {
    if (!searchQuery) return tableData;
    const q = searchQuery.toLowerCase();
    return tableData.filter((s) =>
      [s.name, s.admno, s.father, s.mother, s.mobile, s.gender].some((val) =>
        val?.toString().toLowerCase().includes(q),
      ),
    );
  }, [tableData, searchQuery]);

  const columns = [
  { key: "SNo", label: "Sl No", width: "80px" },
  { key: "accyear", label: "Academic Year", width: "110px" },
  { key: "sectionname", label: "Section", width: "100px" },
  { key: "admno", label: "Admission No", width: "120px" },
  { key: "name", label: "Student Name", width: "180px" },
  { key: "gender", label: "Gender", width: "100px" },
  { key: "father", label: "Father Name", width: "180px" },
  { key: "fatheriqamano", label: "Father Iqama No", width: "130px" },
  { key: "fatherpassportno", label: "Father Passport No", width: "140px" },
  { key: "mother", label: "Mother Name", width: "180px" },
  { key: "mothermobile", label: "Mother Mobile", width: "110px" },
  { key: "motheriqamano", label: "Mother Iqama No", width: "130px" },
  { key: "motherpassportno", label: "Mother Passport No", width: "140px" },
  { key: "dob", label: "Date of Birth", width: "110px" },
  { key: "dobinwords", label: "DOB in Words", width: "200px" },
  { key: "age", label: "Age", width: "80px" },
  { key: "placeofbirth", label: "Place of Birth", width: "120px" },
  { key: "guardian", label: "Guardian Name", width: "130px" },
  { key: "relation", label: "Relation", width: "100px" },
  { key: "occupation", label: "Occupation", width: "110px" },
  { key: "housename", label: "House Name", width: "120px" },
  { key: "place", label: "Place", width: "100px" },
  { key: "street", label: "Street", width: "100px" },
  { key: "nationality", label: "Nationality", width: "100px" },
  { key: "state", label: "State", width: "100px" },
  { key: "district", label: "District", width: "100px" },
  { key: "post", label: "Post", width: "100px" },
  { key: "landphone", label: "Land Phone", width: "110px" },
  { key: "mobile", label: "Mobile No", width: "110px" },
  { key: "email", label: "Email", width: "150px" },
  { key: "bloodgroup", label: "Blood Group", width: "100px" },
  { key: "aadharno", label: "Aadhar No", width: "130px" },
  { key: "passportno", label: "Passport No", width: "120px" },
  { key: "passportexpiry", label: "Passport Expiry", width: "130px" },
  { key: "iqamano", label: "Iqama No", width: "110px" },
  { key: "iqamaexpiry", label: "Iqama Expiry", width: "120px" },
  { key: "currentstandard", label: "Current Standard", width: "140px" },
  { key: "currentdivision", label: "Current Division", width: "140px" },
  { key: "religion", label: "Religion", width: "100px" },
  { key: "religioncategory", label: "Category", width: "100px" },
  { key: "caste", label: "Caste", width: "100px" },
  { key: "doj", label: "Date of Joining", width: "130px" },
  { key: "admstandard", label: "Adm Standard", width: "130px" },
  { key: "admdivision", label: "Adm Division", width: "120px" },
  { key: "medium", label: "Medium", width: "100px" },
  { key: "firstlang", label: "First Language", width: "120px" },
  { key: "secondlang", label: "Second Language", width: "130px" },
  { key: "mothertongue", label: "Mother Tongue", width: "120px" },
  { key: "pretcno", label: "Previous TC No", width: "120px" },
  { key: "pretcdate", label: "Previous TC Date", width: "130px" },
  { key: "pretcschool", label: "Previous School", width: "140px" },
  { key: "previousclass", label: "Previous Class", width: "120px" },
  { key: "madrassaadmno", label: "Madrassa Adm No", width: "130px" },
  { key: "madrassastandard", label: "Madrassa Class", width: "120px" },
  { key: "madrassadivision", label: "Madrassa Division", width: "130px" },
  { key: "deformity", label: "Physical Condition", width: "140px" },
  { key: "identitymark1", label: "Identity Mark 1", width: "130px" },
  { key: "identitymark2", label: "Identity Mark 2", width: "130px" },
  { key: "consessiontype", label: "Concession Type", width: "130px" },
  { key: "vaccinationdate", label: "Vaccination Date", width: "130px" },
  { key: "bankname", label: "Bank Name", width: "120px" },
  { key: "accountno", label: "Account No", width: "120px" },
  { key: "artsschool", label: "Arts School Level", width: "130px" },
  { key: "artsdistrict", label: "Arts District Level", width: "140px" },
  { key: "artsstate", label: "Arts State Level", width: "130px" },
  { key: "artsnational", label: "Arts National Level", width: "140px" },
  { key: "sportsschool", label: "Sports School Level", width: "140px" },
  { key: "sportsdistrict", label: "Sports District Level", width: "150px" },
  { key: "sportsstate", label: "Sports State Level", width: "140px" },
  { key: "sportsnational", label: "Sports National Level", width: "150px" },
  { key: "activestatus", label: "Active Status", width: "120px" },
  { key: "vehicleno", label: "Vehicle No", width: "110px" },
  { key: "route", label: "Route", width: "100px" },
  { key: "boardingpoint", label: "Boarding Point", width: "130px" },
  { key: "fare", label: "Fare", width: "90px" },
  { key: "remark", label: "Remark", width: "120px" },
];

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
      <div className="sticky top-0 z-20">
        <Navbar
          menus={[]}
          pageTitle="Students"
          subTitle="Student Report"
          rightSideActionButtons={[
            ...(students.length > 0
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

        <div>
          <div className="bg-white rounded-lg px-4 py-3 mb-3 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {/* Academic Year — required */}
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

              {/* Standard — optional */}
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

              {/* Division — optional */}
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

              {/* Gender — optional */}
              <div>
                
                <Dropdown
                  value={filters.Gender}
                  onChange={(v) => handleFilterChange("Gender", v)}
                  options={genderOptions}
                  placeholder="All Genders"
                  searchable
                  disabled={loading}
                  onClear={() => handleFilterChange("Gender", ALL_VALUE)}
                  clearValue={ALL_VALUE}
                  label="Gender"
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

        <div ref={tableRef}>
          <ContentTable
            columns={columns}
            data={filteredTableData}
            loading={filterLoading || loading}
            maxHeight={tableMaxHeight}
            onVisibleColumnsChange={setVisibleColumnKeys}
            defaultVisibleColumns={[
              "SNo",
              "admno",
              "name",
              "gender",
              "father",
              "mother",
              "currentdivision",
              "currentstandard",
            ]}
            emptyMessage={
              students.length === 0
                ? "Click 'Generate' to view student report"
                : "No students found"
            }
          />
        </div>
      </div>
    </div>
  );
};

export default StudentsReport;