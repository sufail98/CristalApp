import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaSave, FaTimes } from "react-icons/fa";
import Navbar from "../../../Common/Navbar";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import Loading from "../../../Common/Loading";
import { apps } from "../../../../utils/menuData";
import TextInput from '../../../Common/LayOut/Textinput';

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

const SearchableSelect = ({ value, onChange, options = [], placeholder = "Select", error, disabled }) => {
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
        <svg className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 flex-shrink-0 ${isOpen ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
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
                    ${String(opt.value) === String(value) ? "bg-blue-50 font-medium text-blue-700" : "text-gray-700 hover:bg-gray-50"}`}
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

const findActiveYear = (years) =>
  years.find(
    (y) =>
      y.IsActive === true || y.IsActive === 1 ||
      y.isActive === true || y.isActive === 1 ||
      y.status === true || y.status === 1
  ) || years[0];

const normalizeStudent = (s) => {
  const admissionNo = s.admission_admno || s.AdmissionNo || s.admissionNo || s.Admno || s.admno || s.AdmNo || s.admNo || "";
  const studentName = s.admission_name || s.StudentName || s.studentName || s.student_name || s.Name || s.name || s.FullName || "";
  return { admissionNo, studentName };
};

/* ─────────────────────────────────────────────
   Mobile Summary Bar
───────────────────────────────────────────── */
const MobileSummaryBar = ({ details }) => {
  const total = details.length;
  const present = details.filter((d) => d.Status === "Present").length;
  const absent = details.filter((d) => d.Status === "Absent").length;
  return (
    <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-3">
      <div className="text-center">
        <p className="text-lg font-bold text-blue-700">{total}</p>
        <p className="text-xs text-blue-500 font-medium">Total</p>
      </div>
      <div className="w-px h-8 bg-blue-200" />
      <div className="text-center">
        <p className="text-lg font-bold text-green-600">{present}</p>
        <p className="text-xs text-green-500 font-medium">Present</p>
      </div>
      <div className="w-px h-8 bg-blue-200" />
      <div className="text-center">
        <p className="text-lg font-bold text-red-500">{absent}</p>
        <p className="text-xs text-red-400 font-medium">Absent</p>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   Mobile Student Attendance Card
───────────────────────────────────────────── */
const StudentAttendanceCard = ({ row, index, errors, onUpdate, onRemove, showRemove }) => {
  const isPresent = row.Status === "Present";
  return (
    <div
      className={`rounded-xl border p-4 mb-3 shadow-sm transition-colors
        ${isPresent ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-xs font-semibold text-gray-500 shadow-sm flex-shrink-0">
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 leading-tight truncate">{row.StudentName || "—"}</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Adm No: <span className="font-medium text-gray-700">{row.AdmissionNo || "—"}</span>
            </p>
            {errors[`adm_${index}`] && (
              <p className="text-xs text-red-500 mt-0.5">{errors[`adm_${index}`]}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 ml-2">
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdate(index, { Status: isPresent ? "Absent" : "Present" })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1
                ${isPresent ? "bg-green-500 focus:ring-green-400" : "bg-red-500 focus:ring-red-400"}`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow-md transform transition-transform duration-300
                  ${isPresent ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
            <span className={`text-xs font-semibold ${isPresent ? "text-green-700" : "text-red-600"}`}>
              {row.Status}
            </span>
          </div>

          {showRemove && (
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="w-6 h-6 rounded-full bg-white border border-red-200 text-red-400 hover:text-red-600 hover:border-red-400 flex items-center justify-center text-base leading-none transition-colors"
              aria-label="Remove student"
            >
              ×
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const StudentAttendanceForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const { t } = useTranslation();
  const isEdit = !!id;
  console.log(isEdit);
  
  const attendanceData = location.state?.attendanceData;

  const { canAdd, canEdit, canView, message,
    loading: permLoading, fetched: permFetched } = usePermission('studentattendance');

  // ✅ from Redux instead of hardcoded BRANCH_ID = 1
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId   = useSelector((state) => state.auth.userData?.id);
  const usergroupId = useSelector((state) => state.auth.userData?.usergroupId);

  // ── Determine if user is admin (usergroupId === 1) ─────────────────
  const isAdmin = usergroupId === 1;

  // ── Standards & Divisions from Redux ──
  const stdDiv = useSelector((state) => state.stdDiv);
  
  const standardList = useMemo(() => {
    if (isAdmin) {
      // admin: prefer stdDiv.standards (full list); fall back to tutorshipClasses
      if (Array.isArray(stdDiv?.standards) && stdDiv.standards.length > 0)
        return stdDiv.standards
    }
    return Array.isArray(stdDiv?.tutorshipClasses) ? stdDiv.tutorshipClasses : []
  }, [stdDiv, isAdmin])

  const attendanceApp = apps.find((app) => app.nameKey === "apps.attendance");
  const menus = attendanceApp?.menus || [];

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isEdit && !canEdit) return <NoAccess message={message.view} />;
  if (!isEdit && !canAdd)  return <NoAccess message={message.view} />;

  const [isSaving, setIsSaving] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [studentLoading, setStudentLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    date: getTodayDate(),
    AccYear: "",
    narration: "",
    StandardId: "",
    DivisionId: "",
  });

  const [attendanceDetails, setAttendanceDetails] = useState([]);

  // ── Division options only from selected standard ────
  const divisionOptions = useMemo(() => {
    if (!formData.StandardId) return []
    return standardList.find(
      (s) => String(s.StandardId) === String(formData.StandardId)
    )?.Division || []
  }, [formData.StandardId, standardList])

  const fetchDropdowns = useCallback(async () => {
    if (!branchId) return;
    try {
      setPageLoading(true);

      const safe = (res) => {
        const d = res?.data?.data || res?.data || [];
        return Array.isArray(d) ? d : [];
      };

      // ✅ POST with branchId only - academic years are branch-level
      const [yearRes] = await Promise.all([
        axiosInstance.post(`/accyears`, { branchId }).catch(() => ({ data: [] })),
      ]);

      const years = safe(yearRes);

      if (!isEdit && years.length > 0) {
        const activeYear = findActiveYear(years);
        setFormData((prev) => ({ ...prev, AccYear: activeYear?.AccYear || "" }));
      }
    } catch (err) {
      console.error("Dropdown fetch error:", err?.response?.data || err);
    } finally {
      setPageLoading(false);
    }
  }, [branchId, isEdit]);

  useEffect(() => {
    if (branchId) fetchDropdowns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  const fetchStudentsByFilter = useCallback(async (standardId, divisionId, accYear) => {
    if (!standardId || !divisionId || !accYear) return;

    try {
      setStudentLoading(true);
      const res = await axiosInstance.post("/student-report/by-filter", {
        branchid: branchId,
        standard: parseInt(standardId),
        division: parseInt(divisionId),
        accyear: accYear || null,
      });

      const data = res?.data?.data || res?.data || [];
      const studentList = Array.isArray(data) ? data : [];

      if (studentList.length === 0) {
        showToast.info("No students found for selected filters");
        setAttendanceDetails([]);
        return;
      }

      setAttendanceDetails(
        studentList.map((s) => {
          const { admissionNo, studentName } = normalizeStudent(s);
          return {
            AdmissionNo: admissionNo,
            StudentName: studentName,
            Status: "Present",
            _key: Date.now() + Math.random(),
          };
        })
      );
    } catch (err) {
      console.error("Fetch students error:", err?.response?.data || err);
      showToast.error("Failed to load students");
    } finally {
      setStudentLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    if (
      !isEdit &&
      formData.StandardId &&
      formData.DivisionId &&
      formData.AccYear &&
      standardList.length > 0
    ) {
      fetchStudentsByFilter(formData.StandardId, formData.DivisionId, formData.AccYear);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.StandardId, formData.DivisionId, formData.AccYear, standardList]);

  const fetchById = async (entryId) => {
    try {
      setPageLoading(true);
      const res = await axiosInstance.get(`/StudentAttendanceMaster-byid/${entryId}`);
      const { master, details } = res?.data?.data || res?.data || {};

      let masterData = null;
      if (master) {
        masterData = {
          date: master.date || getTodayDate(),
          AccYear: master.AccYear || "",
          narration: master.narration || "",
          StandardId: master.StandardId || "",
          DivisionId: master.DivisionId || "",
        };
        setFormData(masterData);
      }

      if (masterData?.StandardId && masterData?.DivisionId && masterData?.AccYear) {
        try {
          setStudentLoading(true);
          const stuRes = await axiosInstance.post("/student-report/by-filter", {
            branchid: branchId,
            standard: parseInt(masterData.StandardId),
            division: parseInt(masterData.DivisionId),
            accyear: masterData.AccYear,
          });

          const studentList = stuRes?.data?.data || stuRes?.data || [];

          const detailMap = {};
          if (Array.isArray(details)) {
            details.forEach((d) => {
              const { admissionNo } = normalizeStudent(d);
              const rawStatus = d.Status ?? d.status;
              detailMap[admissionNo] = {
                Status:
                  rawStatus === true || rawStatus === 1 || rawStatus === '1' ? "Present" :
                  rawStatus === false || rawStatus === 0 || rawStatus === '0' ? "Absent" : "Present",
              };
            });
          }

          setAttendanceDetails(
            studentList.map((s) => {
              const { admissionNo, studentName } = normalizeStudent(s);
              const saved = detailMap[admissionNo] || {};
              return {
                AdmissionNo: admissionNo,
                StudentName: studentName,
                Status: saved.Status || "Present",
                _key: Math.random(),
              };
            })
          );
        } finally {
          setStudentLoading(false);
        }
      }

    } catch (err) {
      console.error("Fetch entry error:", err?.response?.data || err);
      showToast.error("Failed to load attendance details");
      navigate("/attendance/student");
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    if (!isEdit || !id) return;
    fetchById(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, id]);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const updateDetail = (index, updates) => {
    setAttendanceDetails((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        return { ...row, ...updates };
      })
    );
  };

  const removeDetailRow = (index) => {
    if (attendanceDetails.length === 1) {
      showToast.error("At least one student is required");
      return;
    }
    setAttendanceDetails((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.date) newErrors.date = "Date is required";
    if (!formData.AccYear) newErrors.AccYear = "Academic Year is required";
    if (!formData.StandardId) newErrors.StandardId = "Standard is required";
    if (!formData.DivisionId) newErrors.DivisionId = "Division is required";
    if (attendanceDetails.length === 0) newErrors.details = "Add at least one student";

    const seen = new Set();
    attendanceDetails.forEach((d, i) => {
      if (!d.AdmissionNo) {
        newErrors[`adm_${i}`] = "Admission No required";
      } else if (seen.has(d.AdmissionNo)) {
        newErrors[`adm_${i}`] = "Duplicate Admission No";
      } else {
        seen.add(d.AdmissionNo);
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (isSaving || !validateForm()) return;
    if (!branchId) { showToast.error("Branch not selected"); return; }

    try {
      setIsSaving(true);
      // eslint-disable-next-line no-unused-vars
      const cleanDetails = attendanceDetails.map(({ _key: ignore1, StudentName: ignore2, ...rest }) => rest);

      if (isEdit) {
        await axiosInstance.post(`update-StudentAttendanceMaster/${id}`, {
          ...formData,
          branchId,
          ModifiedUser: userId, // ✅ was hardcoded "admin"
          StudentAttendanceDetails: cleanDetails.map((d) => ({
            AdmissionNo: d.AdmissionNo,
            status: d.Status === "Present",
          })),
        });
        showToast.success("Attendance Updated Successfully");
      } else {
        await axiosInstance.post("/save-StudentAttendanceMaster", {
          ...formData,
          branchId,
          CreatedUser: userId, // ✅ was hardcoded "admin"
          StudentAttendanceDetails: cleanDetails.map((d) => ({
            AdmissionNo: d.AdmissionNo,
            status: d.Status === "Present",
          })),
        });
        showToast.success("Attendance Saved Successfully");
      }

      navigate("/attendance/student");
    } catch (err) {
      console.error("Save error:", err?.response?.data || err);
      showToast.error(err?.response?.data?.message || "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => navigate("/attendance/student");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); handleSave(); }
      if (e.key === "Escape") handleCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, attendanceDetails, isSaving]);

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.attendance") || "Attendance"}
        subTitle={isEdit ? "Edit Student Attendance" : "Add Student Attendance"}
        actionButtons={[
          {
            label: t("common.actions.cancel") || "Cancel",
            icon: <FaTimes size={12} />,
            variant: "secondary",
            onClick: handleCancel,
          },
          {
            label: isSaving
              ? (t("common.saving") || "Saving") + "..."
              : isEdit
              ? t("common.actions.update") || "Update"
              : t("common.actions.save") || "Save",
            icon: <FaSave size={12} />,
            variant: "primary",
            onClick: handleSave,
          },
        ]}
      />

      <div className="relative overflow-auto">
        {pageLoading && <Loading />}

        <div className="mx-auto px-0 md:px-3 py-3 pb-20 sm:pb-3">
          <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="px-6 py-5">

              {/* MASTER FIELDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 mb-6 p-4 bg-gray-50 rounded-lg border border-gray-100">

                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <TextInput
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleChange("date", e.target.value)}
                    error={errors.date}
                    size="sm"
                  />
                  {errors.date && <p className="text-xs text-red-500 mt-0.5">{errors.date}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                    Academic Year <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full px-0 py-1.5 border-0 border-b border-gray-300 text-sm text-gray-900 bg-transparent opacity-60 cursor-not-allowed select-none">
                    {formData.AccYear || "Loading..."}
                  </div>
                  {errors.AccYear && <p className="text-xs text-red-500 mt-0.5">{errors.AccYear}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                    Standard <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    value={formData.StandardId}
                    options={standardList.map((s) => ({ value: s.StandardId, label: s.Standard || '' }))}
                    placeholder="Select Standard"
                    error={errors.StandardId}
                    onChange={(val) => {
                      handleChange("StandardId", val);
                      handleChange("DivisionId", "");
                    }}
                  />
                  {errors.StandardId && <p className="text-xs text-red-500 mt-0.5">{errors.StandardId}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                    Division <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    value={formData.DivisionId}
                    options={divisionOptions.map((d) => ({ value: d.DivisionId, label: d.Division || '' }))}
                    placeholder={formData.StandardId ? "Select Division" : "Select Standard first"}
                    disabled={!formData.StandardId}
                    error={errors.DivisionId}
                    onChange={(val) => handleChange("DivisionId", val)}
                  />
                  {errors.DivisionId && <p className="text-xs text-red-500 mt-0.5">{errors.DivisionId}</p>}
                </div>

                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                    Narration
                  </label>
                  <UnderlineInput
                    type="text"
                    value={formData.narration}
                    onChange={(e) => handleChange("narration", e.target.value)}
                    placeholder="e.g., Regular Attendance"
                  />
                </div>
              </div>

              {/* ATTENDANCE DETAILS */}
              <div className="relative pt-4">
                {studentLoading && (
                  <div className="absolute inset-0 z-50 bg-white/70 backdrop-blur-sm flex justify-center pt-10 rounded-lg">
                    <Loading />
                  </div>
                )}

                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
                  Student Attendance Details
                </h3>
                {errors.details && <p className="text-xs text-red-500 mb-2">{errors.details}</p>}

                {attendanceDetails.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6">
                    {formData.StandardId && formData.DivisionId
                      ? studentLoading ? "Fetching students..." : "No students found. Select Standard & Division."
                      : "Select Standard & Division to auto-load students."}
                  </p>
                ) : (
                  <>
                    {/* ══════════ MOBILE: Cards ══════════ */}
                    <div className="block sm:hidden">
                      <MobileSummaryBar details={attendanceDetails} />
                      <div>
                        {attendanceDetails.map((row, index) => (
                          <StudentAttendanceCard
                            key={row._key}
                            row={row}
                            index={index}
                            errors={errors}
                            onUpdate={updateDetail}
                            onRemove={removeDetailRow}
                            showRemove={attendanceDetails.length > 1}
                          />
                        ))}
                      </div>
                    </div>

                    {/* ══════════ DESKTOP: Table ══════════ */}
                    <div className="hidden sm:block overflow-x-auto rounded-lg border border-gray-200">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-8">Sl</th>
                            <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-32">Adm No</th>
                            <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Student Name</th>
                            <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Status</th>
                            <th className="px-3 py-2.5 w-10"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendanceDetails.map((row, index) => (
                            <tr
                              key={row._key}
                              className={`border-b border-gray-100 transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-50/50"}
                                ${row.Status === "Absent" ? "bg-red-50" : row.Status === "Halfday" ? "bg-orange-50" : ""}`}
                            >
                              <td className="px-3 py-2 text-gray-400 text-xs">{index + 1}</td>
                              <td className="px-3 py-2">
                                <span className="text-sm font-medium text-gray-800">{row.AdmissionNo || "—"}</span>
                                {errors[`adm_${index}`] && <p className="text-xs text-red-500 mt-0.5">{errors[`adm_${index}`]}</p>}
                              </td>
                              <td className="px-3 py-2">
                                <span className="text-sm text-gray-700">{row.StudentName || "—"}</span>
                              </td>
                              <td className="px-3 py-2">
                                <button
                                  type="button"
                                  onClick={() => updateDetail(index, { Status: row.Status === "Present" ? "Absent" : "Present" })}
                                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1
                                    ${row.Status === "Present" ? "bg-green-500 focus:ring-green-400" : "bg-red-500 focus:ring-red-400"}`}
                                >
                                  <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-md transform transition-transform duration-300
                                    ${row.Status === "Present" ? "translate-x-5" : "translate-x-1"}`} />
                                </button>
                                <span className={`ml-2 text-xs font-medium ${row.Status === "Present" ? "text-green-600" : "text-red-600"}`}>
                                  {row.Status}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-center">
                                {attendanceDetails.length > 1 && (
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

                        {attendanceDetails.length > 0 && (
                          <tfoot>
                            <tr className="bg-blue-50 border-t-2 border-blue-200">
                              <td colSpan={2} className="px-3 py-2 text-xs font-semibold text-blue-700">
                                Total: {attendanceDetails.length} student{attendanceDetails.length !== 1 ? "s" : ""}
                              </td>
                              <td colSpan={2} className="px-3 py-2 text-xs text-blue-600">
                                Present: <strong className="text-green-700">{attendanceDetails.filter((d) => d.Status === "Present").length}</strong>
                              </td>
                              <td className="px-3 py-2 text-xs text-blue-600">
                                Absent: <strong className="text-red-700">{attendanceDetails.filter((d) => d.Status === "Absent").length}</strong>
                              </td>
                              <td colSpan={3}></td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default StudentAttendanceForm;