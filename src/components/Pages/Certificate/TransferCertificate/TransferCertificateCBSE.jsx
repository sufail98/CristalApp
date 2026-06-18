import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { FaSave, FaTimes, FaTrash, FaSearch } from "react-icons/fa";

import Navbar from "../../../Common/Navbar";
import SearchableSelect from "../../../Common/Dropdown";
import TextInput from "../../../Common/LayOut/Textinput";
import Loading from "../../../Common/Loading";
import NoAccess from "../../../Common/NoAccess";
import { apps } from "../../../../utils/menuData";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import usePermission from "../../../../hooks/usePermission";

import {
  Row,
  Inp,
  TextArea,
  Checkbox,
  RadioGroup,
  SectionHeader,
} from "../../Admission/Master/StudentAdmission/FormInputs";

/* ════════════════════════════════════════════════════════════
   TRANSFER CERTIFICATE CBSE
═════════════════════════════════════════════════════════════ */
const TransferCertificateCBSE = () => {
  const navigate = useNavigate();
  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId) || 1;

  const { branchData } = useSelector((state) => state.branch);

  const certificateApp = apps.find((app) => app.url === "/certificate/dashboard");
  const menus = certificateApp?.menus || [];

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("transfercertificate");

  /* ── State ── */
  const [accYears, setAccYears] = useState([]);
  const [students, setStudents] = useState([]);
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [includeHeader, setIncludeHeader] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const today = new Date().toISOString().split("T")[0];

  /* ── Form Initial State (CBSE-specific fields) ── */
  const initialForm = {
    // Core identifiers
    tcNo: "",
    accYear: "",
    IssuedAccYear: "",
    admisionNo: "",
    affiliationNo: "Affiliation No.931439",
    schoolCode: "",

    // 1. Pupil
    name: "",
    // 2. Mother
    MotherName: "",
    // 3. Father / Guardian
    parentrelationship: "",
    // 4. DOB + words
    dateofBirth: "",
    dateofBirthInWords: "",
    // 5. Nationality
    nationality: "Indian",
    // 6. SC/ST/OBC
    belongsTo: "GENERAL",
    // 7. Date of first admission
    DateOfFirstAdmission: "",
    StandardFirstAdmission: "",
    // 8. Class last studied
    standard: "",
    standardInWords: "",
    division: "",
    // 9. Annual exam result
    LastAppearExam: "",
    // 10. Failed once/twice
    Failed: "",
    // 11. Subjects
    Sub1: "",
    Sub2: "",
    Sub3: "",
    Sub4: "",
    Sub5: "",
    Sub6: "",
    // 12. Promotion
    higherStandard: "Yes",
    higherStandardClass: "",
    higherStandardWord: "",
    // 13. Month up to fees paid
    feesDue: "No",
    // 14. Concession
    feeConcession: "No",
    // 15-16. Working days
    totalWorkingDays: "",
    totalDaysPresent: "",
    // 17. NCC / Scout
    NCC: "",
    // 18. Games
    Games: "",
    // 19. General conduct
    generalConduct: "",
    // 20-21
    dateofApplication: today,
    dateofIssue: today,
    // 22. Reason
    reason: "",
    // 23. Remarks
    Remark: "",

    // Footer
    place: "Mulayankavu",
    date: today,

    // Other carry-over fields (kept for API compatibility)
    recognizedSchool:
      "Affiliated to CBSE No.931439, Constituent of Bharatheeya Vidyanikethan",
    identification: "",
    religionandCommunity: "",
    Address: "",
    dateOfAdmission: "",
    lastDate: today,
    removedDate: today,
    intendsProceeding: "",
    dateofVaccination: "",
    schoolDaysDate: "",
    schoolDaysAttended: "",
    StdId: null,
    DivId: null,
    PassOrFail: "Pass",
    StdonAdm: "",
    Higher_Std: "",
    Higher_StdInWords: "",
  };

  const [formData, setFormData] = useState(initialForm);

  /* ════════════════════════════════════════════════════════════
     DATE / WORD HELPERS
  ═════════════════════════════════════════════════════════════ */
  const formatDateDDMMMYYYY = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    const dd = String(d.getDate()).padStart(2, "0");
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${dd}-${months[d.getMonth()]}-${d.getFullYear()}`;
  };

  const dateInWords = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const days = [
      "First","Second","Third","Fourth","Fifth","Sixth","Seventh","Eighth","Ninth","Tenth",
      "Eleventh","Twelfth","Thirteenth","Fourteenth","Fifteenth","Sixteenth","Seventeenth",
      "Eighteenth","Nineteenth","Twentieth","Twenty First","Twenty Second","Twenty Third",
      "Twenty Fourth","Twenty Fifth","Twenty Sixth","Twenty Seventh","Twenty Eighth",
      "Twenty Ninth","Thirtieth","Thirty First",
    ];
    const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    const yMap = {
      2018:"Two Thousand Eighteen",2019:"Two Thousand Nineteen",2020:"Two Thousand Twenty",
      2021:"Two Thousand Twenty One",2022:"Two Thousand Twenty Two",2023:"Two Thousand Twenty Three",
      2024:"Two Thousand Twenty Four",2025:"Two Thousand Twenty Five",2026:"Two Thousand Twenty Six",
      2027:"Two Thousand Twenty Seven",2028:"Two Thousand Twenty Eight",
    };
    return `${days[d.getDate()-1] || d.getDate()} - ${months[d.getMonth()]} - ${yMap[d.getFullYear()] || d.getFullYear()}`;
  };

  /* ════════════════════════════════════════════════════════════
     FETCH ACC YEARS / NEXT TC NO
  ═════════════════════════════════════════════════════════════ */
  const fetchAccYears = async () => {
    try {
      const res = await axiosInstance.post(`/accyears`, { branchId, userId: null });
      const list = res?.data?.data || res?.data || [];
      const safe = Array.isArray(list) ? list : [];
      setAccYears(safe);
      if (safe.length > 0 && !formData.accYear) {
        const active = safe.find((y) => y.status === true) || safe[0];
        setFormData((p) => ({
          ...p,
          accYear: active.AccYear,
          IssuedAccYear: active.AccYear,
        }));
      }
    } catch (err) {
      console.error("Fetch acc years error:", err);
      showToast.error("Failed to load Acc Years");
    }
  };

  const fetchNextTcNo = async () => {
    try {
      const res = await axiosInstance.post(`/transfercertificate`, {
        branchId,
        userId: String(userId || "1"),
      });
      const list = res?.data?.data || res?.data || [];
      const arr = Array.isArray(list) ? list : [];
      const maxTc = arr.reduce((mx, r) => {
        const raw = String(r.tcNo || "").replace(/\D/g, "");
        const n = parseInt(raw, 10);
        return !isNaN(n) && n > mx ? n : mx;
      }, 0);
      setFormData((prev) => ({ ...prev, tcNo: prev.tcNo || String(maxTc + 1) }));
    } catch (err) {
      console.error("Fetch next TC error:", err);
    }
  };

  useEffect(() => { fetchAccYears(); }, [branchId]);
  useEffect(() => { if (!editingId) fetchNextTcNo(); }, [branchId, editingId]);

  /* ════════════════════════════════════════════════════════════
     STUDENT SEARCH
  ═════════════════════════════════════════════════════════════ */
  const fetchStudents = async () => {
    if (!formData.accYear) return showToast.error("Please select Acc Year first");
    try {
      setLoading(true);
      const res = await axiosInstance.post("/student-report/by-filter", {
        accyear: formData.accYear,
        standard: null,
        division: null,
        gender: "",
      });
      const list = res?.data?.data || res?.data || [];
      setStudents(Array.isArray(list) ? list : []);
      setShowStudentSearch(true);
    } catch (err) {
      console.error("Fetch students error:", err);
      showToast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const adm = String(s.admno || s.Admno || "").toLowerCase();
      const nm = String(s.name || s.Name || "").toLowerCase();
      return adm.includes(q) || nm.includes(q);
    });
  }, [students, searchQuery]);

  const selectStudent = (s) => {
    const admNo = s.admno || s.Admno || s.AdmNo || "";
    const name = s.name || s.Name || s.StudentName || "";
    const className = s.currentstandard || s.Standard || s.standard || "";
    const division = s.division || s.Division || "";
    const fatherName = s.fathername || s.FatherName || "";
    const motherName = s.mothername || s.MotherName || "";
    const dob = s.dob || s.DOB || s.Dob || "";
    const doj = s.doj || s.Doj || s.DOJ || "";
    const address = s.address || s.Address || s.permanentaddress || "";
    const religion = s.religion || s.Religion || "";
    const community = s.community || s.Community || s.caste || "";
    const nationality = s.nationality || s.Nationality || "Indian";

    setFormData((prev) => ({
      ...prev,
      admisionNo: admNo,
      name: String(name).toUpperCase(),
      MotherName: motherName,
      parentrelationship: fatherName || "",
      Address: address,
      dateofBirth: dob ? new Date(dob).toISOString().split("T")[0] : "",
      dateofBirthInWords: dateInWords(dob),
      nationality,
      religionandCommunity:
        religion && community ? `${religion} , ${community}` : religion || community,
      standard: className,
      standardInWords: className,
      division,
      StdId: s.StandardId || s.standardId || s.StdId || null,
      DivId: s.DivisionId || s.divisionId || s.DivId || null,
      dateOfAdmission: doj ? new Date(doj).toISOString().split("T")[0] : "",
      DateOfFirstAdmission: doj ? new Date(doj).toISOString().split("T")[0] : "",
      StandardFirstAdmission: className,
    }));
    setShowStudentSearch(false);
    setSearchQuery("");
  };

  /* ════════════════════════════════════════════════════════════
     FORM HANDLERS
  ═════════════════════════════════════════════════════════════ */
  const handleChange = (key, value) => {
    setFormData((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "dateofBirth") next.dateofBirthInWords = dateInWords(value);
      return next;
    });
    if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
  };

  const F = (field) => ({
    value: formData[field] ?? "",
    onChange: (e) => handleChange(field, e.target.value),
  });
  const SS = (field) => ({
    value: formData[field] ?? "",
    onChange: (val) => handleChange(field, val),
  });

  const resetForm = () => {
    setFormData({
      ...initialForm,
      accYear: formData.accYear,
      IssuedAccYear: formData.IssuedAccYear,
    });
    setEditingId(null);
    setErrors({});
    fetchNextTcNo();
  };

  /* ════════════════════════════════════════════════════════════
     STATIC OPTIONS
  ═════════════════════════════════════════════════════════════ */
  const accYearOptions = useMemo(
    () => accYears.map((y) => ({ value: y.AccYear, label: y.AccYear })),
    [accYears]
  );

  const yesNoOptions = [
    { value: "Yes", label: "Yes" },
    { value: "No", label: "No" },
  ];

  const categoryOptions = [
    { value: "GENERAL", label: "GENERAL" },
    { value: "SC", label: "SC" },
    { value: "ST", label: "ST" },
    { value: "OBC", label: "OBC" },
  ];

  /* ════════════════════════════════════════════════════════════
     PRINT HTML  (CBSE style — matches reference PDF)
  ═════════════════════════════════════════════════════════════ */
  const buildPrintHtml = () => {
    const esc = (v) =>
      String(v ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

    const row = (q, a) =>
      `<tr><td class="num">${q.num}.</td><td class="q">${q.label}</td><td class="sep">:</td><td class="a">${a}</td></tr>`;

    const headerHtml = includeHeader
  ? `
  <div class="head">
    <div class="logo logo-left"></div>
    <div class="head-text">
      <div class="school-name">${branchData?.branchName || ''}</div>
      <div class="school-sub">${branchData?.Phone1 || ''}</div>
      <div class="school-addr">${branchData?.place || ''} ${branchData?.post_Pin || ''}</div>
    </div>
    <div class="logo logo-right"></div>
  </div>
  <hr class="head-line" />`
  : "";

    return `
      <!doctype html><html><head><title>Transfer Certificate (CBSE)</title>
      <style>
        @page { size: A4 portrait; margin: 12mm; }
        * { box-sizing: border-box; font-family: "Times New Roman", serif; }
        body { margin: 0; padding: 0; background: #fff; }
        .page { width: 100%; min-height: calc(297mm - 24mm); position: relative; }
        .head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2mm 0; }
        .logo { width: 60px; height: 60px; flex-shrink: 0; }
        .head-text { flex: 1; text-align: center; }
        .school-name { font-size: 16px; font-weight: 700; color: #b00020; }
        .school-sub, .school-addr { font-size: 11px; margin-top: 2px; }
        .head-line { border: none; border-top: 1.5px solid #000; margin: 1mm 0 0; }

        .form-rule { text-align: center; font-size: 11px; margin-top: 4mm; color: #b00020; font-weight: 600; }
        .tc-title { text-align: center; font-size: 13px; font-weight: 700; margin-top: 1mm; color: #b00020; text-decoration: underline; }

        .topmeta { display: flex; justify-content: space-between; font-size: 11.5px; margin: 4mm 0 1mm; padding: 0 3mm; }
        .topmeta .left, .topmeta .right { display: flex; flex-direction: column; gap: 1mm; }
        .topmeta strong { font-weight: 700; }

        .info { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 3mm; }
        .info td { padding: 2.4px 2px; vertical-align: top; }
        .info .num { width: 5%; text-align: right; padding-right: 4px; }
        .info .q { width: 55%; }
        .info .sep { width: 3%; text-align: center; }
        .info .a { width: 37%; font-weight: 600; }

        .subjects { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 18px; }
        .subjects div { font-weight: 600; }

        .foot { position: absolute; left: 0; right: 0; bottom: 16mm; display: flex; justify-content: space-between; align-items: flex-start; font-size: 11px; padding: 0 4mm; }
        .foot .col { text-align: center; }
        .foot .label-line { font-weight: 600; }
        .foot .small { font-size: 10px; }
      </style></head><body>
      <section class="page">
        ${headerHtml}
        <div class="form-rule">FORM (See Rule VI-17(1))</div>
        <div class="tc-title">TRANSFER CERTIFICATE</div>

        <div class="topmeta">
          <div class="left">
            <div><strong>Affiliation No :</strong> &nbsp; ${esc(formData.affiliationNo)}</div>
            <div><strong>TC No.</strong> &nbsp; ${esc(formData.tcNo)}</div>
          </div>
          <div class="right">
            <div><strong>School Code :</strong> &nbsp; ${esc(formData.schoolCode)}</div>
            <div><strong>Admission No.</strong> &nbsp; ${esc(formData.admisionNo)}</div>
          </div>
        </div>

        <table class="info">
          ${row({num:1,  label:"Name of Pupil"}, esc(formData.name))}
          ${row({num:2,  label:"Mother's Name"}, esc(formData.MotherName))}
          ${row({num:3,  label:"Father's / Guardian's Name"}, esc(formData.parentrelationship))}
          ${row({num:4,  label:"Date of birth according to Admission &amp; Withdrawal Register"}, esc(formatDateDDMMMYYYY(formData.dateofBirth)))}
          ${row({num:"", label:'<span style="padding-left:18px">(In words)</span>'}, esc(formData.dateofBirthInWords))}
          ${row({num:5,  label:"Nationality"}, esc(formData.nationality))}
          ${row({num:6,  label:"Whether the candidate belongs to SC / ST / OBC"}, esc(formData.belongsTo))}
          ${row({num:7,  label:"Date of first admission in the School with class"}, `${esc(formatDateDDMMMYYYY(formData.DateOfFirstAdmission))} &nbsp; <strong>Std:</strong>${esc(formData.StandardFirstAdmission)}`)}
          ${row({num:8,  label:"Class in which the Pupil last studied (in figures)"}, esc(formData.standard))}
          ${row({num:"", label:'<span style="padding-left:18px">(In words)</span>'}, esc(formData.standardInWords))}
          ${row({num:9,  label:"School/Board Annual examination last taken with result"}, esc(formData.LastAppearExam))}
          ${row({num:10, label:"Whether failed, if so once/twice in the same class"}, esc(formData.Failed))}
          ${row({num:11, label:"Subject Studied"}, `
            <div class="subjects">
              <div>${esc(formData.Sub1)}</div><div>${esc(formData.Sub2)}</div>
              <div>${esc(formData.Sub3)}</div><div>${esc(formData.Sub4)}</div>
              <div>${esc(formData.Sub5)}</div><div>${esc(formData.Sub6)}</div>
            </div>
          `)}
          ${row({num:12, label:"Whether qualified for promotion to the higher Class"}, esc(formData.higherStandard))}
          ${row({num:"", label:'<span style="padding-left:18px">if so, to which class</span>'}, `${esc(formData.higherStandardClass)} &nbsp; <span class="small">(in words)</span> ${esc(formData.higherStandardWord)}`)}
          ${row({num:13, label:"Month up to which the pupil has paid school dues"}, esc(formData.feesDue))}
          ${row({num:14, label:"Any fee concession availed of, if so, the nature of such concession"}, esc(formData.feeConcession))}
          ${row({num:15, label:"Total No. of working days in the academic session"}, esc(formData.totalWorkingDays))}
          ${row({num:16, label:"Total No. of working days pupil present in the school"}, esc(formData.totalDaysPresent))}
          ${row({num:17, label:"Whether NCC Cadet/Boy Scout/Girl Guide (details may be given)"}, esc(formData.NCC))}
          ${row({num:18, label:"Games played or extracurricular activities in which the pupil usually took part (mention achievement level therein)"}, esc(formData.Games))}
          ${row({num:19, label:"General conduct"}, esc(formData.generalConduct))}
          ${row({num:20, label:"Date of application for certificate"}, esc(formatDateDDMMMYYYY(formData.dateofApplication)))}
          ${row({num:21, label:"Date of issue of the certificate"}, esc(formatDateDDMMMYYYY(formData.dateofIssue)))}
          ${row({num:22, label:"Reason for leaving the School"}, esc(formData.reason))}
          ${row({num:23, label:"Any other remarks"}, esc(formData.Remark))}
        </table>

        <div class="foot">
          <div class="col">
            <div style="height: 14mm;"></div>
            <div class="label-line">Class Teacher's Signature</div>
          </div>
          <div class="col">
            <div style="height: 14mm;"></div>
            <div class="label-line">Checked by</div>
            <div class="small">(with full name and designation)</div>
          </div>
          <div class="col">
            <div style="height: 14mm;"></div>
            <div class="label-line">Principal's Signature</div>
            <div class="small">School Seal</div>
          </div>
        </div>
      </section>
      </body></html>`;
  };

  const printCertificate = () => {
    const html = buildPrintHtml();
    const printWindow = window.open("", "_blank", "width=900,height=800");
    if (!printWindow) return showToast.error("Popup blocked. Please allow popups.");
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  };

  /* ════════════════════════════════════════════════════════════
     VALIDATION + SAVE
  ═════════════════════════════════════════════════════════════ */
  const validate = () => {
    const e = {};
    if (!formData.accYear) e.accYear = "Acc Year required";
    if (!formData.admisionNo?.trim()) e.admisionNo = "Admission No required";
    if (!formData.name?.trim()) e.name = "Name required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveAndPrint = async () => {
    if (isSaving) return;
    if (!editingId && !canAdd) return showToast.error(message.add || "No add permission");
    if (editingId && !canEdit) return showToast.error(message.edit || "No edit permission");
    if (!validate()) return showToast.error("Please fill required fields");

    try {
      setIsSaving(true);
      const payload = {
        ...formData,
        IssuedAccYear: formData.IssuedAccYear || formData.accYear,
        branchId,
      };

      if (editingId) {
        payload.ModifiedUser = String(userId || "admin");
        await axiosInstance.post(`/update-transfercertificate/${editingId}`, payload);
        showToast.success("Transfer Certificate updated successfully");
      } else {
        payload.CreatedUser = String(userId || "admin");
        const res = await axiosInstance.post("/save-transfercertificate", payload);
        const newId =
          res?.data?.data?.id || res?.data?.id || res?.data?.data?.CertificateId;
        if (newId) setEditingId(newId);
        showToast.success("Transfer Certificate saved successfully");
      }
      printCertificate();
    } catch (err) {
      console.error("Save TC CBSE error:", err?.response?.data || err);
      showToast.error("Failed to save transfer certificate");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId) return showToast.error("No record to delete");
    if (!canDelete) return showToast.error(message.delete || "No delete permission");
    if (!window.confirm("Are you sure you want to delete?")) return;
    try {
      await axiosInstance.get(`/delete-transfercertificate/${editingId}`);
      showToast.success("Deleted successfully");
      resetForm();
    } catch (err) {
      showToast.error("Failed to delete");
    }
  };

  /* ── Ctrl+S shortcut ── */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveAndPrint();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formData, isSaving]);

  /* ════════════════════════════════════════════════════════════
     PERMISSION GUARD
  ═════════════════════════════════════════════════════════════ */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!canView) return <NoAccess message={message.view} />;

  /* ════════════════════════════════════════════════════════════
     RENDER
  ═════════════════════════════════════════════════════════════ */
  return (
    <>
      <Navbar
  menus={menus}
  pageTitle="Certificate"
  subTitle="Transfer Certificate (CBSE)"
  appIcon={certificateApp?.icon}
  actionButtons={[
          {
            label: "Close",
            onClick: () => navigate("/certificate/dashboard"),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          {
            label: "Clear",
            onClick: resetForm,
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...(editingId && canDelete
            ? [{
                label: "Delete",
                onClick: handleDelete,
                icon: <FaTrash size={14} />,
                disabled: isSaving,
              }]
            : []),
          ...((editingId ? canEdit : canAdd)
            ? [{
                label: isSaving ? "Saving..." : "Save & Print",
                onClick: handleSaveAndPrint,
                icon: <FaSave size={14} />,
                disabled: isSaving,
              }]
            : []),
        ]}
      />

      <div className="h-full overflow-y-auto bg-blue-50">
        {loading ? (
          <Loading />
        ) : (
          <div className="p-3">
            {/* ══════════ TOP FILTER STRIP ══════════ */}
            <div className="bg-white rounded-lg border border-gray-200 p-3 shadow-sm mb-3">
              <div className="grid grid-cols-12 gap-3 items-end">
                <div className="col-span-12 md:col-span-2">
                  <label className="text-[11px] text-gray-600 font-medium mb-0.5 block">
                    Acc Year
                  </label>
                  <SearchableSelect
                    {...SS("accYear")}
                    options={accYearOptions}
                    placeholder="Select"
                  />
                </div>

                <div className="col-span-12 md:col-span-2">
                  <label className="text-[11px] text-gray-600 font-medium mb-0.5 block">
                    Admission No
                  </label>
                  <Inp {...F("admisionNo")} />
                </div>

                <div className="col-span-12 md:col-span-2">
                  <button
                    type="button"
                    onClick={fetchStudents}
                    className="w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-sm bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                  >
                    <FaSearch size={11} />
                    Student Search
                  </button>
                </div>

                <div className="col-span-12 md:col-span-3">
                  <label className="text-[11px] text-gray-600 font-medium mb-0.5 block">
                    Issued Acc Year
                  </label>
                  <SearchableSelect
                    {...SS("IssuedAccYear")}
                    options={accYearOptions}
                    placeholder="Select"
                  />
                </div>

                <div className="col-span-12 md:col-span-3">
                  <label className="text-[11px] text-gray-600 font-medium mb-0.5 block">
                    TC No
                  </label>
                  <Inp {...F("tcNo")} />
                </div>
              </div>
            </div>

            {/* ══════════ TWO-COLUMN FORM ══════════ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* LEFT COLUMN */}
              <div>
                {/* Pupil Details */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Pupil Details" />

                  <Row label="1. Name of Pupil" required error={errors.name}>
                    <Inp {...F("name")} />
                  </Row>
                  <Row label="2. Mother's Name">
                    <Inp {...F("MotherName")} />
                  </Row>
                  <Row label="3. Father's / Guardian's Name">
                    <Inp {...F("parentrelationship")} />
                  </Row>
                  <Row label="4. Date of birth (Admission Reg.)">
                    <TextInput {...F("dateofBirth")} type="date" />
                  </Row>
                  <Row label="(In words)">
                    <Inp {...F("dateofBirthInWords")} />
                  </Row>
                  <Row label="5. Nationality">
                    <Inp {...F("nationality")} />
                  </Row>
                  <Row label="6. SC / ST / OBC">
                    <SearchableSelect
                      {...SS("belongsTo")}
                      options={categoryOptions}
                    />
                  </Row>
                </div>

                {/* Admission History */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Admission History" />

                  <Row label="7. Date of first admission">
                    <TextInput {...F("DateOfFirstAdmission")} type="date" />
                  </Row>
                  <Row label="Standard">
                    <Inp {...F("StandardFirstAdmission")} />
                  </Row>
                  <Row label="8. Class last studied (in figures)">
                    <div className="flex gap-2">
                      <Inp {...F("standard")} />
                      <input
                        type="text"
                        className="h-9 text-xs px-1.5 border border-gray-300 rounded-sm w-20 bg-white outline-none"
                        value={formData.division}
                        onChange={(e) => handleChange("division", e.target.value)}
                        placeholder="Div"
                      />
                    </div>
                  </Row>
                  <Row label="(In words)">
                    <Inp {...F("standardInWords")} />
                  </Row>
                  <Row label="9. School/Board Annual exam result">
                    <Inp {...F("LastAppearExam")} />
                  </Row>
                  <Row label="10. Whether failed once/twice">
                    <Inp {...F("Failed")} />
                  </Row>
                </div>

                {/* Subjects Studied */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="11. Subjects Studied" />

                  <div className="grid grid-cols-12 gap-2 mb-2 items-center">
                    <div className="col-span-1 text-[11.5px] text-gray-700 text-right">1.</div>
                    <div className="col-span-5"><Inp {...F("Sub1")} placeholder="Subject" /></div>
                    <div className="col-span-1 text-[11.5px] text-gray-700 text-right">2.</div>
                    <div className="col-span-5"><Inp {...F("Sub2")} placeholder="Subject" /></div>
                  </div>
                  <div className="grid grid-cols-12 gap-2 mb-2 items-center">
                    <div className="col-span-1 text-[11.5px] text-gray-700 text-right">3.</div>
                    <div className="col-span-5"><Inp {...F("Sub3")} placeholder="Subject" /></div>
                    <div className="col-span-1 text-[11.5px] text-gray-700 text-right">4.</div>
                    <div className="col-span-5"><Inp {...F("Sub4")} placeholder="Subject" /></div>
                  </div>
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-1 text-[11.5px] text-gray-700 text-right">5.</div>
                    <div className="col-span-5"><Inp {...F("Sub5")} placeholder="Subject" /></div>
                    <div className="col-span-1 text-[11.5px] text-gray-700 text-right">6.</div>
                    <div className="col-span-5"><Inp {...F("Sub6")} placeholder="Subject" /></div>
                  </div>
                </div>

                {/* Place / Date */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Issuing Authority" />

                  <Row label="Place">
                    <Inp {...F("place")} />
                  </Row>
                  <Row label="Date">
                    <TextInput {...F("date")} type="date" />
                  </Row>
                  <div className="mt-2">
                    <Checkbox
                      checked={includeHeader}
                      onChange={(e) => setIncludeHeader(e.target.checked)}
                      label="Print with school header"
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div>
                {/* Promotion */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Promotion" />

                  <Row label="12. Qualified for promotion to higher class">
                    <RadioGroup
                      name="higherStandard"
                      options={yesNoOptions}
                      value={formData.higherStandard}
                      onChange={(val) => handleChange("higherStandard", val)}
                    />
                  </Row>
                  <Row label="If so, to which class">
                    <Inp {...F("higherStandardClass")} />
                  </Row>
                  <Row label="(in words)">
                    <Inp {...F("higherStandardWord")} />
                  </Row>
                </div>

                {/* Fees */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Fees" />

                  <Row label="13. Month up to which fees paid">
                    <Inp {...F("feesDue")} />
                  </Row>
                  <Row label="14. Fee concession availed of, nature">
                    <Inp {...F("feeConcession")} />
                  </Row>
                </div>

                {/* Attendance */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Attendance" />

                  <Row label="15. Total working days in academic session">
                    <Inp {...F("totalWorkingDays")} type="number" />
                  </Row>
                  <Row label="16. Total working days pupil present">
                    <Inp {...F("totalDaysPresent")} type="number" />
                  </Row>
                </div>

                {/* Activities & Conduct */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Activities & Conduct" />

                  <Row label="17. NCC Cadet / Boy Scout / Girl Guide">
                    <Inp {...F("NCC")} placeholder="Details may be given" />
                  </Row>
                  <Row label="18. Games / Extra-curricular activities">
                    <TextArea
                      value={formData.Games}
                      onChange={(e) => handleChange("Games", e.target.value)}
                      rows={2}
                      placeholder="Mention achievement level"
                    />
                  </Row>
                  <Row label="19. General conduct">
                    <Inp {...F("generalConduct")} />
                  </Row>
                </div>

                {/* Application & Issue */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Application & Issue" />

                  <Row label="20. Date of application for certificate">
                    <TextInput {...F("dateofApplication")} type="date" />
                  </Row>
                  <Row label="21. Date of issue of the certificate">
                    <TextInput {...F("dateofIssue")} type="date" />
                  </Row>
                  <Row label="22. Reason for leaving the School">
                    <Inp {...F("reason")} />
                  </Row>
                  <Row label="23. Any other remarks">
                    <TextArea
                      value={formData.Remark}
                      onChange={(e) => handleChange("Remark", e.target.value)}
                      rows={2}
                    />
                  </Row>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ══════════ STUDENT SEARCH MODAL ══════════ */}
      {showStudentSearch && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[80vh] flex flex-col">
            <div className="px-4 py-2.5 border-b border-gray-200 flex items-center justify-between bg-blue-50">
              <h3 className="text-sm font-semibold text-gray-800">Select Student</h3>
              <button
                type="button"
                onClick={() => setShowStudentSearch(false)}
                className="text-gray-500 hover:text-gray-800 text-xl leading-none px-2"
              >×</button>
            </div>
            <div className="px-4 py-2 border-b border-gray-200">
              <input
                type="text"
                autoFocus
                placeholder="Search by Adm No or Name..."
                className="w-full h-9 text-xs px-2 border border-gray-300 rounded-sm outline-none focus:border-blue-400 bg-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="overflow-auto flex-1">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr className="text-gray-600">
                    <th className="text-left px-3 py-2 font-semibold">Adm No</th>
                    <th className="text-left px-3 py-2 font-semibold">Name</th>
                    <th className="text-left px-3 py-2 font-semibold">Class</th>
                    <th className="text-left px-3 py-2 font-semibold">Division</th>
                    <th className="text-left px-3 py-2 font-semibold">Father</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">Loading...</td></tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-500">No students found</td></tr>
                  ) : (
                    filteredStudents.map((s, idx) => (
                      <tr
                        key={s.admno || s.Admno || idx}
                        onClick={() => selectStudent(s)}
                        className="border-t border-gray-100 hover:bg-blue-50 cursor-pointer"
                      >
                        <td className="px-3 py-2 font-medium text-gray-700">{s.admno || s.Admno}</td>
                        <td className="px-3 py-2">{s.name || s.Name}</td>
                        <td className="px-3 py-2">{s.currentstandard || s.Standard}</td>
                        <td className="px-3 py-2">{s.division || s.Division}</td>
                        <td className="px-3 py-2">{s.fathername || s.FatherName}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TransferCertificateCBSE;