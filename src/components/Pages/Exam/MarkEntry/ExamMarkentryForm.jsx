import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { FaSave, FaTimes } from "react-icons/fa";
import Navbar from "../../../Common/Navbar";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import Loading from "../../../Common/Loading";
import { apps } from "../../../../utils/menuData";
import TextInput from '../../../Common/LayOut/Textinput'
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";

const BRANCH_ID = 1;

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const UnderlineInput = ({ value, onChange, placeholder, type = "text", disabled, error }) => (
  <input
    type={type}
    value={value || ""}
    onChange={onChange}
    placeholder={placeholder}
    disabled={disabled}
    className={`w-full px-0 py-1.5 bg-transparent border-0 border-b 
      text-gray-900 placeholder:text-gray-400
      focus:outline-none text-sm transition-colors
      ${disabled ? "bg-gray-50 cursor-not-allowed opacity-60" : ""}
      ${error ? "border-red-500 focus:border-red-500" : "border-gray-300 focus:border-gray-900"}`}
  />
);

const SectionHeader = ({ title }) => (
  <div className="flex items-center gap-3 mb-4">
    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest whitespace-nowrap">
      {title}
    </h3>
    <div className="flex-1 h-px bg-gray-200" />
  </div>
);

const SearchableSelect = ({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  error,
  disabled,
  autoOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoOpen) setIsOpen(true);
  }, [autoOpen]);

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) { setIsOpen(false); setSearch(""); }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) inputRef.current.focus();
  }, [isOpen]);

  const selected = options.find((o) => String(o.value) === String(value));
  const filtered = search
    ? options.filter((o) => o.label?.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <div ref={ref} className="relative">
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full border-0 border-b flex justify-between items-center py-1.5 transition-colors
          ${disabled ? "bg-gray-50 cursor-not-allowed opacity-60" : "bg-transparent cursor-pointer"}
          ${error ? "border-red-500" : "border-gray-300 hover:border-gray-500"}`}
      >
        <span className={`text-sm ${selected ? "text-gray-900" : "text-gray-400"}`}>
          {selected ? selected.label : placeholder}
        </span>
        {!disabled && (
          <svg className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 flex-shrink-0 ${isOpen ? "rotate-180" : ""}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
        {disabled && (
          <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10m9.364-9.364a9 9 0 11-12.728 0" />
          </svg>
        )}
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-[999] w-full bg-white border border-gray-200 rounded-md mt-1 shadow-lg overflow-hidden">
          <div className="p-2 border-b border-gray-100">
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400 bg-gray-50"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-sm text-gray-400 italic">
                {search ? "No matches found" : "No options available"}
              </div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(""); }}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors
                    ${String(opt.value) === String(value)
                      ? "bg-blue-50 font-medium text-blue-700"
                      : "text-gray-700 hover:bg-gray-50"}`}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   Mobile Summary Bar
───────────────────────────────────────────── */
const MobileSummaryBar = ({ details, maxTE, maxCE }) => {
  const total = details.length;
  const present = details.filter((d) => d.Absent !== "Y").length;
  const absent = details.filter((d) => d.Absent === "Y").length;
  
  const avgTE = details.filter(d => d.TE).length > 0
    ? (details.reduce((s, d) => s + (parseFloat(d.TE) || 0), 0) / details.filter(d => d.TE).length).toFixed(1)
    : "-";
    
  const avgCE = details.filter(d => d.CE).length > 0
    ? (details.reduce((s, d) => s + (parseFloat(d.CE) || 0), 0) / details.filter(d => d.CE).length).toFixed(1)
    : "-";

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-3">
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="bg-white rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-blue-700">{total}</p>
          <p className="text-xs text-blue-500 font-medium">Total Students</p>
        </div>
        <div className="bg-white rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-green-600">{present}</p>
          <p className="text-xs text-green-500 font-medium">Present</p>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-purple-600">
            {avgTE}
            {maxTE && <span className="text-xs text-gray-400 ml-1">/{maxTE}</span>}
          </p>
          <p className="text-xs text-purple-500 font-medium">Avg TE</p>
        </div>
        <div className="bg-white rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-indigo-600">
            {avgCE}
            {maxCE && <span className="text-xs text-gray-400 ml-1">/{maxCE}</span>}
          </p>
          <p className="text-xs text-indigo-500 font-medium">Avg CE</p>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   Mobile Student Mark Card
───────────────────────────────────────────── */
const StudentMarkCard = ({ 
  row, 
  index, 
  onUpdate, 
  onRemove, 
  showRemove,
  maxTE,
  maxCE,
  isTeDisabled,
  isCeDisabled 
}) => {
  const isAbsent = row.Absent === "Y";
  
  const getGradeColor = (grade) => {
    if (!grade) return "bg-gray-100 text-gray-600";
    switch(grade) {
      case "A+": return "bg-green-100 text-green-700";
      case "A": return "bg-green-50 text-green-600";
      case "B+": return "bg-blue-100 text-blue-700";
      case "B": return "bg-blue-50 text-blue-600";
      case "C+": return "bg-yellow-100 text-yellow-700";
      case "C": return "bg-yellow-50 text-yellow-600";
      case "D": return "bg-orange-100 text-orange-600";
      case "F": return "bg-red-100 text-red-600";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className={`rounded-xl border p-4 mb-3 shadow-sm transition-colors ${
      isAbsent ? "bg-red-50 border-red-200" : "bg-white border-gray-200"
    }`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-6 h-6 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-xs font-semibold text-blue-600 shadow-sm flex-shrink-0">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-800 leading-tight truncate">
              {row.StudentName || "—"}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Adm No: <span className="font-medium text-gray-700">{row.Admno || "—"}</span>
            </p>
          </div>
        </div>

        {showRemove && (
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="w-6 h-6 rounded-full bg-white border border-red-200 text-red-400 hover:text-red-600 hover:border-red-400 flex items-center justify-center text-base leading-none transition-colors ml-2 flex-shrink-0"
            aria-label="Remove student"
          >
            ×
          </button>
        )}
      </div>

      {/* Marks Grid */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        {/* TE Input */}
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1 block">
            TE {maxTE && <span className="text-blue-500">(/{maxTE})</span>}
          </label>
          <input
            type="number"
            value={row.TE}
            onChange={(e) => onUpdate(index, "TE", e.target.value)}
            onFocus={() => { 
              if (isTeDisabled) showToast.warning("Please enter Max TE value first"); 
            }}
            placeholder={isTeDisabled ? "Set Max TE" : "0"}
            min={0}
            max={maxTE || undefined}
            disabled={isTeDisabled}
            className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none transition-colors ${
              isTeDisabled 
                ? "border-gray-200 cursor-not-allowed opacity-50 bg-gray-100" 
                : "border-gray-300 focus:border-blue-500 bg-white"
            }`}
          />
        </div>

        {/* CE Input */}
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1 block">
            CE {maxCE && <span className="text-blue-500">(/{maxCE})</span>}
          </label>
          <input
            type="number"
            value={row.CE}
            onChange={(e) => onUpdate(index, "CE", e.target.value)}
            onFocus={() => { 
              if (isCeDisabled) showToast.warning("Please enter Max CE value first"); 
            }}
            placeholder={isCeDisabled ? "Set Max CE" : "0"}
            min={0}
            max={maxCE || undefined}
            disabled={isCeDisabled}
            className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none transition-colors ${
              isCeDisabled 
                ? "border-gray-200 cursor-not-allowed opacity-50 bg-gray-100" 
                : "border-gray-300 focus:border-blue-500 bg-white"
            }`}
          />
        </div>
      </div>

      {/* Grade & Absent Toggle */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-gray-100">
        {/* Grade Badge */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Grade:</span>
          {row.GRADE ? (
            <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold ${getGradeColor(row.GRADE)}`}>
              {row.GRADE}
            </span>
          ) : (
            <span className="text-xs text-gray-300 italic">Not calculated</span>
          )}
        </div>

        {/* Absent Toggle */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Absent:</span>
          <button
            type="button"
            onClick={() => onUpdate(index, "Absent", row.Absent === "Y" ? "N" : "Y")}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1 ${
              row.Absent === "Y" 
                ? "bg-red-500 focus:ring-red-400" 
                : "bg-green-500 focus:ring-green-400"
            }`}
          >
            <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-md transform transition-transform duration-300 ${
              row.Absent === "Y" ? "translate-x-1" : "translate-x-6"
            }`} />
          </button>
          <span className={`text-xs font-semibold ${
            row.Absent === "Y" ? "text-red-600" : "text-green-600"
          }`}>
            {row.Absent === "Y" ? "Yes" : "No"}
          </span>
        </div>
      </div>

      {/* Narration */}
      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">
          Narration (Optional)
        </label>
        <input
          type="text"
          value={row.Narration}
          onChange={(e) => onUpdate(index, "Narration", e.target.value)}
          placeholder="Add notes..."
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 bg-white placeholder:text-gray-300"
        />
      </div>
    </div>
  );
};

const formatDateForInput = (dateValue) => {
  if (!dateValue) return "";
  if (typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue;
  if (typeof dateValue === "string" && dateValue.includes("T")) return dateValue.split("T")[0];
  if (typeof dateValue === "string" && dateValue.includes(" ")) return dateValue.split(" ")[0];
  try {
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) return date.toISOString().split("T")[0];
  } catch (error) {}
  return "";
};

const calculateGradeFromPlan = (te, ce, maxTE, maxCE, gradePlanRules) => {
  const teStr  = String(te  ?? "").trim();
  const ceStr  = String(ce  ?? "").trim();
  const maxTEv = parseFloat(maxTE) || 0;
  const maxCEv = parseFloat(maxCE) || 0;

  if ((teStr === "" && ceStr === "") || maxTEv + maxCEv <= 0) return "";

  const teVal    = teStr !== "" ? parseFloat(teStr) : 0;
  const ceVal    = ceStr !== "" ? parseFloat(ceStr) : 0;
  const total    = teVal + ceVal;
  const maxTotal = maxTEv + maxCEv;

  if (gradePlanRules && gradePlanRules.length > 0) {
    const pct = (total / maxTotal) * 100;
    const sorted = [...gradePlanRules].sort((a, b) =>
      parseFloat(b.PercentageMin ?? 0) - parseFloat(a.PercentageMin ?? 0)
    );
    for (const rule of sorted) {
      const min   = parseFloat(rule.PercentageMin ?? 0);
      const max   = parseFloat(rule.PercentageMax ?? 100);
      const grade = rule.GradeSettingName ?? "";
      if (pct >= min && pct <= max) return grade;
    }
    return "";
  }

  const pct = (total / maxTotal) * 100;
  if (pct >= 95) return "A+";
  if (pct >= 85) return "A";
  if (pct >= 75) return "B+";
  if (pct >= 65) return "B";
  if (pct >= 55) return "C+";
  if (pct >= 45) return "C";
  if (pct >= 35) return "D";
  return "F";
};

const emptyDetail = (admno = "", studentName = "") => ({
  Admno: admno,
  StudentName: studentName,
  TE: "",
  CE: "",
  GRADE: "",
  Absent: "N",
  Status: true,
  Narration: "",
  _key: Date.now() + Math.random(),
});

const findActiveYear = (years) =>
  years.find(
    (y) =>
      y.IsActive === true || y.IsActive === 1 ||
      y.isActive === true || y.isActive === 1 ||
      y.status   === true || y.status   === 1
  ) || years[0];

const ExamMarkEntryForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const { t } = useTranslation();

  const isEdit = !!id;
  const markEntryData = location.state?.markEntryData;

  const selectedBranchId =  BRANCH_ID;
  const userId = useSelector((state) => state.auth.userData?.id);
  const examApp = apps.find((app) => app.nameKey === "apps.exam");
  const menus = examApp?.menus || [];

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('markentry')

  const [isSaving, setIsSaving] = useState(false);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const pageLoading = loadingEntry || loadingDropdowns;

  const [errors, setErrors] = useState({});

  const [accYears, setAccYears]     = useState([]);
  const [examTerms, setExamTerms]   = useState([]);
  const [examTypes, setExamTypes]   = useState([]);
  const [standards, setStandards]   = useState([]);
  const [divisions, setDivisions]   = useState([]);
  const [subjects, setSubjects]     = useState([]);
  const [gradePlans, setGradePlans] = useState([]);
  const [gradePlanRules, setGradePlanRules] = useState([]);
  const [employees, setEmployees]   = useState([]);

  const [formData, setFormData] = useState({
    employeeId: "",
    AccYear: "",
    ExamTermId: "",
    ExamTypeId: "",
    StandardId: "",
    DivisionId: "",
    SubjectId: "",
    GradePlanId: "",
    MaxTE: "",
    MaxCE: "",
    ExamDate: getTodayDate(),
    Status: true,
  });

  const [details, setDetails] = useState([emptyDetail()]);

  const teRefs = useRef([]);
  const ceRefs = useRef([]);

  const fetchStudentsByFilter = useCallback(async (standardId, divisionId, accYear) => {
    if (!selectedBranchId || !standardId || !divisionId) return;

    try {
      setLoadingStudents(true);

      const payload = {
        branchid: selectedBranchId,
        standard: parseInt(standardId),
        division: divisionId ? parseInt(divisionId) : null,
        accyear:  accYear || null,
      };

      const res = await axiosInstance.post("/student-report/by-filter", payload);
      const data = res?.data?.data || res?.data || [];
      const students = Array.isArray(data) ? data : [];

      if (students.length === 0) {
        showToast.info("No students found for selected filters");
        setDetails([emptyDetail()]);
        return;
      }

      setDetails((prev) => {
        const existingMap = {};
        prev.forEach((row) => { if (row.Admno) existingMap[row.Admno] = row; });

        return students.map((s) => {
          const admno = s.admission_admno || s.Admno || s.admno || s.AdmNo || s.admNo || "";
          const name  = s.admission_name  || s.StudentName || s.studentName || s.Name || s.name || "";
          const existing = existingMap[admno];
          if (existing) return { ...existing, StudentName: name };
          return emptyDetail(admno, name);
        });
      });
    } catch (err) {
      console.error("Fetch students error:", err?.response?.data || err);
      showToast.error("Failed to load students");
    } finally {
      setLoadingStudents(false);
    }
  }, [selectedBranchId]);

  const fetchDropdowns = async () => {
    if (!selectedBranchId) return;
    try {
      setLoadingDropdowns(true);

      const safe = (res) => {
        const data = res?.data?.data || res?.data || [];
        return Array.isArray(data) ? data : [];
      };

      const [yearRes, termRes, typeRes, stdRes, divRes, subRes, gpRes, empRes] = await Promise.all([
  axiosInstance.post('/accyears', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/ExamTerms', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/ExamTypes', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/standards', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/divisions', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/subjects', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.get(`/exam-grade-plans/${selectedBranchId}?userId=${String(userId)}`).catch(() => ({ data: [] })),
  axiosInstance.post('/employees', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
]);

      const yearData = safe(yearRes);
      setAccYears(yearData);
      if (!isEdit && yearData.length > 0) {
        const activeYear = findActiveYear(yearData);
        if (activeYear) setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYear }));
      }

      const termData = safe(termRes);
      const mappedTerms = termData.map((item) => ({
        value: String(item.ExamTermId || item.examTermId || item.id || ""),
        label: item.ExamTermName || item.ExamTerm || item.examTerm || item.name || "Unknown",
      }));
      setExamTerms(mappedTerms);

      if (!isEdit && mappedTerms.length > 0) {
        setFormData((prev) => ({ ...prev, ExamTermId: mappedTerms[0].value }));
      }

      const typeData = safe(typeRes);
      const mappedTypes = typeData.map((item) => ({
        value: String(item.ExamTypeId || item.examTypeId || item.id || ""),
        label: item.ExamTypeName || item.ExamType || item.examType || item.name || "Unknown",
      }));
      setExamTypes(mappedTypes);

      if (!isEdit && mappedTypes.length > 0) {
        setFormData((prev) => ({ ...prev, ExamTypeId: mappedTypes[0].value }));
      }

      setStandards(
        safe(stdRes).map((item) => ({
          value: String(item.StandardId || item.id || ""),
          label: item.Standard || item.StandardName || item.standard || item.name || "Unknown",
        }))
      );

      setDivisions(
        safe(divRes).map((item) => ({
          value: String(item.DivisionId || item.id || ""),
          label: item.Division || item.DivisionName || item.division || item.name || "Unknown",
        }))
      );

      setSubjects(
        safe(subRes).map((item) => ({
          value: String(item.SubjectId || item.id || ""),
          label: item.SubjectName || item.Subject || item.subjectName || item.name || "Unknown",
        }))
      );

      const gpData = safe(gpRes);
      setGradePlans(
        gpData.map((item) => ({
          value: String(
            item.ExamGradePlanId || item.GradeSettingId || item.GradePlanId ||
            item.examGradePlanId || item.id || ""
          ),
          label:
            item.ExamGradePlanName || item.GradePlanName || item.PlanName ||
            item.GradeSettingName  || item.GradePlan     || item.name ||
            item.planName          || item.plan_name     || "Unknown",
          _raw: item,
        }))
      );

      const empData = safe(empRes);
      setEmployees(
        empData.map((e) => ({
          value: String(e.id || e.employeeId || e.EmployeeId || ""),
          label: e.employeeName || e.EmployeeName || e.name || "Unknown",
        }))
      );
    } catch (err) {
      console.error("Dropdown fetch error:", err?.response?.data || err);
    } finally {
      setLoadingDropdowns(false);
    }
  };

  useEffect(() => {
    if (selectedBranchId) fetchDropdowns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBranchId]);

  useEffect(() => {
    const planId = formData.GradePlanId;
    if (!planId) { setGradePlanRules([]); return; }

    const matchedPlan = gradePlans.find((p) => String(p.value) === String(planId));
    const raw = matchedPlan?._raw;
    if (!raw) { setGradePlanRules([]); return; }

    const rules = raw.Settings || raw.settings || [];
    setGradePlanRules(Array.isArray(rules) ? rules : []);
  }, [formData.GradePlanId, gradePlans]);

  const prevStandardRef = useRef("");
  const prevDivisionRef = useRef("");
  const prevAccYearRef  = useRef("");
  const isPopulatingRef = useRef(false);

  useEffect(() => {
    if (isPopulatingRef.current) return;
    const { StandardId, DivisionId, AccYear } = formData;

    const standardChanged = StandardId !== prevStandardRef.current;
    const divisionChanged = DivisionId !== prevDivisionRef.current;
    const accYearChanged  = AccYear    !== prevAccYearRef.current;

    if ((standardChanged || divisionChanged || accYearChanged) && StandardId && DivisionId) {
      prevStandardRef.current = StandardId;
      prevDivisionRef.current = DivisionId;
      prevAccYearRef.current  = AccYear;
      fetchStudentsByFilter(StandardId, DivisionId, AccYear);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.StandardId, formData.DivisionId, formData.AccYear]);

  const fetchEntryById = async (entryId) => {
    try {
      setLoadingEntry(true);
      const res = await axiosInstance.get(`/exam-mark-entry/show-by-id/${entryId}`);
      const data = res?.data?.data || res?.data || null;
      if (data) {
        populateForm(data);
      } else {
        showToast.error("Mark Entry not found");
        navigate("/exam/mark-entry");
      }
    } catch (err) {
      console.error("Fetch entry error:", err?.response?.data || err);
      showToast.error("Failed to load entry data");
    } finally {
      setLoadingEntry(false);
    }
  };

  const populateForm = (data) => {
    isPopulatingRef.current = true;

    const standardId = data.StandardId || "";
    const divisionId = data.DivisionId || "";
    const accYear    = data.AccYear    || "";

    setFormData({
      employeeId: data.employeeId || "",
      AccYear: accYear,
      ExamTermId: data.ExamTermId || "",
      ExamTypeId: data.ExamTypeId || "",
      StandardId: standardId,
      DivisionId: divisionId,
      SubjectId: data.SubjectId || "",
      GradePlanId: data.GradePlanId || "",
      MaxTE: data.MaxTE || "",
      MaxCE: data.MaxCE || "",
      ExamDate: formatDateForInput(data.ExamDate) || getTodayDate(),
      Status: data.Status !== undefined ? data.Status : true,
    });

    prevStandardRef.current = standardId;
    prevDivisionRef.current = divisionId;
    prevAccYearRef.current  = accYear;

    const detailsData = data.Details || data.details || [];
    const mappedDetails = Array.isArray(detailsData) && detailsData.length > 0
      ? detailsData.map((d) => ({
          Admno: d.Admno || "",
          StudentName: d.StudentName || d.studentName || "",
          TE: d.TE || "",
          CE: d.CE || "",
          GRADE: d.GRADE || "",
          Absent: d.Absent || "N",
          Status: d.Status !== undefined ? d.Status : true,
          Narration: d.Narration || "",
          _key: Math.random(),
        }))
      : [emptyDetail()];

    setDetails(mappedDetails);

    if (standardId && divisionId && selectedBranchId) {
      const payload = {
        branchid: selectedBranchId,
        standard: parseInt(standardId),
        division: parseInt(divisionId),
        accyear:  accYear || null,
      };
      axiosInstance.post("/student-report/by-filter", payload)
        .then((res) => {
          const students = Array.isArray(res?.data?.data) ? res.data.data
            : Array.isArray(res?.data) ? res.data : [];

          const nameMap = {};
          students.forEach((s) => {
            const admno = s.admission_admno || s.Admno || s.admno || "";
            const name  = s.admission_name  || s.StudentName || s.studentName || "";
            if (admno) nameMap[admno] = name;
          });

          setDetails((prev) =>
            prev.map((row) => ({
              ...row,
              StudentName: nameMap[row.Admno] || row.StudentName || "",
            }))
          );
        })
        .catch((err) => {
          console.error("Failed to fetch student names on edit:", err?.response?.data || err);
        });
    }

    setTimeout(() => { isPopulatingRef.current = false; }, 200);
  };

  useEffect(() => {
    if (!isEdit) return;
    if (markEntryData) {
      setLoadingEntry(true);
      populateForm(markEntryData);
      setLoadingEntry(false);
    } else if (id) {
      fetchEntryById(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, id, markEntryData]);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleDetailChange = (index, key, value) => {
    setDetails((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const updated = { ...row, [key]: value };

        if (key === "TE") {
          const maxTE = parseFloat(formData.MaxTE);
          if (!formData.MaxTE || isNaN(maxTE) || maxTE <= 0) {
            showToast.warning("Please enter Max TE first before entering student TE marks");
            return row;
          }
          const teVal = parseFloat(value);
          if (!isNaN(teVal) && teVal < 0) { showToast.error("TE marks cannot be negative"); return row; }
          if (!isNaN(teVal) && teVal > maxTE) { showToast.error(`TE marks (${teVal}) cannot exceed Max TE (${maxTE})`); return row; }
        }

        if (key === "CE") {
          const maxCE = parseFloat(formData.MaxCE);
          if (!formData.MaxCE || isNaN(maxCE) || maxCE <= 0) {
            showToast.warning("Please enter Max CE first before entering student CE marks");
            return row;
          }
          const ceVal = parseFloat(value);
          if (!isNaN(ceVal) && ceVal < 0) { showToast.error("CE marks cannot be negative"); return row; }
          if (!isNaN(ceVal) && ceVal > maxCE) { showToast.error(`CE marks (${ceVal}) cannot exceed Max CE (${maxCE})`); return row; }
        }

        if (key === "TE" || key === "CE") {
          const te = key === "TE" ? value : updated.TE;
          const ce = key === "CE" ? value : updated.CE;
          const autoGrade = calculateGradeFromPlan(te, ce, formData.MaxTE, formData.MaxCE, gradePlanRules);
          if (autoGrade !== "") updated.GRADE = autoGrade;
        }

        return updated;
      })
    );
  };

  useEffect(() => {
    if (!formData.MaxTE && !formData.MaxCE) return;

    const maxTE = parseFloat(formData.MaxTE) || 0;
    const maxCE = parseFloat(formData.MaxCE) || 0;
    let hasClamped = false;

    setDetails((prev) =>
      prev.map((row) => {
        let te = row.TE;
        let ce = row.CE;

        if (te !== "" && te !== null && te !== undefined) {
          const teVal = parseFloat(te);
          if (!isNaN(teVal) && maxTE > 0 && teVal > maxTE) { te = String(maxTE); hasClamped = true; }
        }
        if (ce !== "" && ce !== null && ce !== undefined) {
          const ceVal = parseFloat(ce);
          if (!isNaN(ceVal) && maxCE > 0 && ceVal > maxCE) { ce = String(maxCE); hasClamped = true; }
        }

        return {
          ...row, TE: te, CE: ce,
          GRADE: (te || ce)
            ? calculateGradeFromPlan(te, ce, formData.MaxTE, formData.MaxCE, gradePlanRules)
            : row.GRADE,
        };
      })
    );

    if (hasClamped) showToast.warning("Some student marks were adjusted to fit the new maximum values");
  }, [formData.MaxTE, formData.MaxCE, gradePlanRules]);

  const addDetailRow = () => setDetails((prev) => [...prev, emptyDetail()]);

  const removeDetailRow = (index) => {
    if (details.length === 1) { showToast.error("At least one detail row is required"); return; }
    setDetails((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTEKeyDown = (e, index) => {
    if (e.key === "Enter") { e.preventDefault(); ceRefs.current[index]?.focus(); }
  };

  const handleCEKeyDown = (e, index) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const nextIndex = index + 1;
      if (nextIndex < details.length) teRefs.current[nextIndex]?.focus();
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.AccYear)     newErrors.AccYear     = "Academic Year is required";
    if (!formData.ExamTermId)  newErrors.ExamTermId  = "Exam Term is required";
    if (!formData.ExamTypeId)  newErrors.ExamTypeId  = "Exam Type is required";
    if (!formData.GradePlanId) newErrors.GradePlanId = "Grade Plan is required";
    if (!formData.StandardId)  newErrors.StandardId  = "Standard is required";
    if (!formData.DivisionId)  newErrors.DivisionId  = "Division is required";
    if (!formData.SubjectId)   newErrors.SubjectId   = "Subject is required";
    if (!formData.ExamDate)    newErrors.ExamDate    = "Exam Date is required";
    if (!formData.MaxTE)       newErrors.MaxTE       = "Max TE is required";
    if (!formData.MaxCE)       newErrors.MaxCE       = "Max CE is required";

    const invalidRows = details.some((d) => !d.Admno?.trim());
    if (invalidRows) newErrors.details = "Some rows are missing Admission No — please re-select Standard/Division";

    const maxTE = parseFloat(formData.MaxTE) || 0;
    const maxCE = parseFloat(formData.MaxCE) || 0;
    const overLimitRows = details.filter((d) => {
      const te = parseFloat(d.TE) || 0;
      const ce = parseFloat(d.CE) || 0;
      return (maxTE > 0 && te > maxTE) || (maxCE > 0 && ce > maxCE);
    });
    if (overLimitRows.length > 0) {
      newErrors.details = `${overLimitRows.length} student(s) have marks exceeding the maximum allowed (TE: ${maxTE}, CE: ${maxCE})`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (isSaving || !validateForm()) return;

    if (!selectedBranchId) { showToast.error("Branch not selected. Please login again."); return; }

    try {
      setIsSaving(true);
      const cleanDetails = details.map(({ _key: ignore1, StudentName: ignore2, ...rest }) => rest);

      if (isEdit) {
        await axiosInstance.post(`/exam-mark-entry/update/${id}`, {
          ...formData, branchId: selectedBranchId, ModifiedUser: userId || "admin", details: cleanDetails,
        });
        showToast.success("Exam Mark Entry Updated Successfully");
      } else {
        await axiosInstance.post("/exam-mark-entry/store", {
          ...formData, branchId: selectedBranchId, CreatedUser: userId || "admin", details: cleanDetails,
        });
        showToast.success("Exam Mark Entry Added Successfully");
      }

      navigate("/exam/mark-entry");
    } catch (err) {
      console.error("Save ExamMarkEntry ERROR:", err?.response?.data || err);
      showToast.error(err?.response?.data?.message || "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => navigate("/exam/mark-entry");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); handleSave(); }
      if (e.key === "Escape") handleCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, details, isSaving]);

  const isTeDisabled = !formData.MaxTE || parseFloat(formData.MaxTE) <= 0;
  const isCeDisabled = !formData.MaxCE || parseFloat(formData.MaxCE) <= 0;

   if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.exam") || "Exam"}
        subTitle={isEdit ? "Edit Exam Mark Entry" : "Add Exam Mark Entry"}
        actionButtons={[
          {
            label: t("common.actions.cancel") || "Cancel",
            icon: <FaTimes size={12} />,
            variant: "secondary",
            onClick: handleCancel,
          },
          ...((isEdit ? canEdit : canAdd) ? [{
            label: isSaving
              ? (t("common.saving") || "Saving") + "..."
              : isEdit
              ? t("common.actions.update") || "Update"
              : t("common.actions.save") || "Save",
            icon: <FaSave size={12} />,
            variant: "primary",
            onClick: handleSave,
          }] : []),
        ]}
      />

      <div className="relative overflow-auto">
        {pageLoading && <Loading />}

        <div className="mx-auto px-0 md:px-3 py-3 pb-20 sm:pb-3">
          <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="px-6 py-5">

              <div className="mb-5">
                <SectionHeader title="Exam Information" />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-3 p-4 bg-gray-50 rounded-lg border border-gray-100 mb-3">

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Academic Year <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.AccYear}
                      placeholder="Select Acc Year"
                      options={accYears.map((a) => ({ value: a.AccYear, label: a.AccYear }))}
                      error={errors.AccYear}
                      onChange={(val) => handleChange("AccYear", val)}
                      disabled={true}
                    />
                    {errors.AccYear && <p className="text-xs text-red-500 mt-0.5">{errors.AccYear}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Exam Term <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.ExamTermId}
                      placeholder="Select Exam Term"
                      options={examTerms}
                      error={errors.ExamTermId}
                      onChange={(val) => handleChange("ExamTermId", val)}
                    />
                    {errors.ExamTermId && <p className="text-xs text-red-500 mt-0.5">{errors.ExamTermId}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Exam Type <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.ExamTypeId}
                      placeholder="Select Exam Type"
                      options={examTypes}
                      error={errors.ExamTypeId}
                      onChange={(val) => handleChange("ExamTypeId", val)}
                    />
                    {errors.ExamTypeId && <p className="text-xs text-red-500 mt-0.5">{errors.ExamTypeId}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Grade Plan <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.GradePlanId}
                      placeholder="Select Grade Plan"
                      options={gradePlans}
                      error={errors.GradePlanId}
                      onChange={(val) => handleChange("GradePlanId", val)}
                    />
                    {errors.GradePlanId && <p className="text-xs text-red-500 mt-0.5">{errors.GradePlanId}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Exam Date <span className="text-red-500">*</span>
                    </label>
                    <TextInput
                      type="date"
                      value={formData.ExamDate}
                      onChange={(e) => handleChange("ExamDate", e.target.value)}
                      error={errors.ExamDate}
                      size="sm"
                    />
                    {errors.ExamDate && <p className="text-xs text-red-500 mt-0.5">{errors.ExamDate}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-x-6 gap-y-3 p-4 bg-gray-50 rounded-lg border border-gray-100">

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Standard <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.StandardId}
                      placeholder="Select Standard"
                      options={standards}
                      error={errors.StandardId}
                      onChange={(val) => handleChange("StandardId", val)}
                    />
                    {errors.StandardId && <p className="text-xs text-red-500 mt-0.5">{errors.StandardId}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Division <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.DivisionId}
                      placeholder="Select Division"
                      options={divisions}
                      error={errors.DivisionId}
                      onChange={(val) => handleChange("DivisionId", val)}
                    />
                    {errors.DivisionId && <p className="text-xs text-red-500 mt-0.5">{errors.DivisionId}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={formData.SubjectId}
                      placeholder="Select Subject"
                      options={subjects}
                      error={errors.SubjectId}
                      onChange={(val) => handleChange("SubjectId", val)}
                    />
                    {errors.SubjectId && <p className="text-xs text-red-500 mt-0.5">{errors.SubjectId}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Max TE <span className="text-red-500">*</span>
                    </label>
                    <UnderlineInput
                      type="number"
                      value={formData.MaxTE}
                      onChange={(e) => handleChange("MaxTE", e.target.value)}
                      placeholder="e.g. 80"
                      error={errors.MaxTE}
                    />
                    {errors.MaxTE && <p className="text-xs text-red-500 mt-0.5">{errors.MaxTE}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Max CE <span className="text-red-500">*</span>
                    </label>
                    <UnderlineInput
                      type="number"
                      value={formData.MaxCE}
                      onChange={(e) => handleChange("MaxCE", e.target.value)}
                      placeholder="e.g. 20"
                      error={errors.MaxCE}
                    />
                    {errors.MaxCE && <p className="text-xs text-red-500 mt-0.5">{errors.MaxCE}</p>}
                    {(formData.MaxTE || formData.MaxCE) && (
                      <p className="text-xs text-blue-600 font-semibold mt-1">
                        Total: {(parseFloat(formData.MaxTE) || 0) + (parseFloat(formData.MaxCE) || 0)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      Employee
                    </label>
                    <SearchableSelect
                      value={formData.employeeId}
                      placeholder="Select Employee"
                      options={employees}
                      onChange={(val) => handleChange("employeeId", val)}
                    />
                  </div>
                </div>
              </div>

              <div className="relative">
                {loadingStudents && (
                  <div className="absolute inset-0 z-50 bg-white/70 backdrop-blur-sm flex justify-center pt-10 rounded-lg">
                    <Loading />
                  </div>
                )}

                <div className="flex items-center justify-between mb-3">
                  <SectionHeader title="Student Mark Details" />
                  <button
                    type="button"
                    onClick={addDetailRow}
                    className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
                  >
                    + Add Row
                  </button>
                </div>

                {(isTeDisabled || isCeDisabled) && (
                  <div className="flex items-center gap-2 mb-3 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg">
                    <svg className="w-4 h-4 text-amber-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <span className="text-sm text-amber-700 font-medium">
                      {isTeDisabled && isCeDisabled
                        ? "Please enter Max TE and Max CE values above before entering student marks."
                        : isTeDisabled
                        ? "Please enter Max TE value above before entering student TE marks."
                        : "Please enter Max CE value above before entering student CE marks."}
                    </span>
                  </div>
                )}

                {errors.details && <p className="text-xs text-red-500 mb-2">{errors.details}</p>}

                {/* ══════════ MOBILE: Cards (hidden on sm+) ══════════ */}
                <div className="block sm:hidden">
                  <MobileSummaryBar 
                    details={details} 
                    maxTE={formData.MaxTE} 
                    maxCE={formData.MaxCE} 
                  />
                  <div>
                    {details.map((row, index) => (
                      <StudentMarkCard
                        key={row._key}
                        row={row}
                        index={index}
                        onUpdate={handleDetailChange}
                        onRemove={removeDetailRow}
                        showRemove={details.length > 1}
                        maxTE={formData.MaxTE}
                        maxCE={formData.MaxCE}
                        isTeDisabled={isTeDisabled}
                        isCeDisabled={isCeDisabled}
                      />
                    ))}
                  </div>
                </div>

                {/* ══════════ DESKTOP: Table (hidden on mobile) ══════════ */}
                <div className="hidden sm:block overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-8">Sl</th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Adm No</th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Student Name</th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">
                          TE {formData.MaxTE && <span className="text-blue-500 ml-1">(/{formData.MaxTE})</span>}
                        </th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">
                          CE {formData.MaxCE && <span className="text-blue-500 ml-1">(/{formData.MaxCE})</span>}
                        </th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-28">Grade</th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Absent</th>
                        <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Narration</th>
                        <th className="px-3 py-2.5 w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.map((row, index) => (
                        <tr key={row._key}
                          className={`border-b border-gray-100 transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-50/50"} hover:bg-blue-50/30`}
                        >
                          <td className="px-3 py-2 text-gray-400 text-xs">{index + 1}</td>
                          <td className="px-3 py-2"><span className="text-sm font-medium text-gray-800">{row.Admno || "—"}</span></td>
                          <td className="px-3 py-2"><span className="text-sm text-gray-700">{row.StudentName || "—"}</span></td>

                          <td className="px-3 py-2">
                            <input
                              ref={(el) => (teRefs.current[index] = el)}
                              type="number" value={row.TE}
                              onChange={(e) => handleDetailChange(index, "TE", e.target.value)}
                              onKeyDown={(e) => handleTEKeyDown(e, index)}
                              onFocus={() => { if (isTeDisabled) showToast.warning("Please enter Max TE value first"); }}
                              placeholder={isTeDisabled ? "Set Max TE" : "0"}
                              min={0} max={formData.MaxTE || undefined} disabled={isTeDisabled}
                              className={`w-full bg-transparent border-0 border-b focus:outline-none text-sm py-1 placeholder:text-gray-300
                                ${isTeDisabled ? "border-gray-200 cursor-not-allowed opacity-50 bg-gray-100 placeholder:text-amber-400" : "border-gray-300 focus:border-blue-500 text-gray-900"}`}
                            />
                          </td>

                          <td className="px-3 py-2">
                            <input
                              ref={(el) => (ceRefs.current[index] = el)}
                              type="number" value={row.CE}
                              onChange={(e) => handleDetailChange(index, "CE", e.target.value)}
                              onKeyDown={(e) => handleCEKeyDown(e, index)}
                              onFocus={() => { if (isCeDisabled) showToast.warning("Please enter Max CE value first"); }}
                              placeholder={isCeDisabled ? "Set Max CE" : "0"}
                              min={0} max={formData.MaxCE || undefined} disabled={isCeDisabled}
                              className={`w-full bg-transparent border-0 border-b focus:outline-none text-sm py-1 placeholder:text-gray-300
                                ${isCeDisabled ? "border-gray-200 cursor-not-allowed opacity-50 bg-gray-100 placeholder:text-amber-400" : "border-gray-300 focus:border-blue-500 text-gray-900"}`}
                            />
                          </td>

                          <td className="px-3 py-2">
                            {row.GRADE ? (
                              <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold
                                ${row.GRADE === "A+" ? "bg-green-100 text-green-700" :
                                  row.GRADE === "A"  ? "bg-green-50 text-green-600" :
                                  row.GRADE === "B+" ? "bg-blue-100 text-blue-700" :
                                  row.GRADE === "B"  ? "bg-blue-50 text-blue-600" :
                                  row.GRADE === "C+" ? "bg-yellow-100 text-yellow-700" :
                                  row.GRADE === "C"  ? "bg-yellow-50 text-yellow-600" :
                                  row.GRADE === "D"  ? "bg-orange-100 text-orange-600" :
                                  row.GRADE === "F"  ? "bg-red-100 text-red-600" :
                                  "bg-gray-100 text-gray-600"}`}
                              >{row.GRADE}</span>
                            ) : (
                              <span className="text-xs text-gray-300 italic">—</span>
                            )}
                          </td>

                          <td className="px-3 py-2">
                            <button type="button"
                              onClick={() => handleDetailChange(index, "Absent", row.Absent === "Y" ? "N" : "Y")}
                              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1
                                ${row.Absent === "Y" ? "bg-red-500 focus:ring-red-400" : "bg-green-500 focus:ring-green-400"}`}
                            >
                              <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-md transform transition-transform duration-300
                                ${row.Absent === "Y" ? "translate-x-1" : "translate-x-5"}`} />
                            </button>
                          </td>

                          <td className="px-3 py-2">
                            <input type="text" value={row.Narration}
                              onChange={(e) => handleDetailChange(index, "Narration", e.target.value)}
                              placeholder="Type narration"
                              className="w-full bg-transparent border-0 border-b border-gray-300 focus:border-blue-500 focus:outline-none text-sm py-1 text-gray-900 placeholder:text-gray-300"
                            />
                          </td>

                          <td className="px-3 py-2 text-center">
                            {details.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeDetailRow(index)}
                                className="text-red-500 hover:text-red-700 text-lg"
                              >
                                ×
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>

                    {details.length > 0 && (
                      <tfoot>
                        <tr className="bg-blue-50 border-t-2 border-blue-200">
                          <td colSpan={3} className="px-3 py-2 text-xs font-semibold text-blue-700">
                            Total: {details.length} student{details.length !== 1 ? "s" : ""}
                          </td>
                          <td className="px-3 py-2 text-xs font-semibold text-blue-700">
                            Avg TE: {details.filter(d => d.TE).length > 0
                              ? (details.reduce((s, d) => s + (parseFloat(d.TE) || 0), 0) / details.filter(d => d.TE).length).toFixed(1)
                              : "-"}
                          </td>
                          <td className="px-3 py-2 text-xs font-semibold text-blue-700">
                            Avg CE: {details.filter(d => d.CE).length > 0
                              ? (details.reduce((s, d) => s + (parseFloat(d.CE) || 0), 0) / details.filter(d => d.CE).length).toFixed(1)
                              : "-"}
                          </td>
                          <td colSpan={4} className="px-3 py-2 text-xs text-blue-600">
                            Absent: {details.filter(d => d.Absent === "Y").length} | Present: {details.filter(d => d.Absent !== "Y").length}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ExamMarkEntryForm;