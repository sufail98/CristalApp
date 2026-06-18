import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { FaSave, FaTimes, FaTrash, FaPrint, FaSearch } from "react-icons/fa";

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
  ReadOnlyInput, } from "../../Admission/Master/StudentAdmission/FormInputs";



/* ════════════════════════════════════════════════════════════
   TRANSFER CERTIFICATE
═════════════════════════════════════════════════════════════ */
const TransferCertificate = () => {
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

  const initialForm = {
    tcNo: "",
    accYear: "",
    admisionNo: "",
    recognizedSchool:
      "",
    name: "",
    parentrelationship: "",
    identification: "",
    nationality: "Indian",
    religionandCommunity: "",
    belongsTo: "GENERAL",
    dateofBirth: "",
    dateofBirthInWords: "",
    standard: "",
    standardInWords: "",
    division: "",
    dateOfAdmission: "",
    higherStandard: "Yes",
    higherStandardWord: "",
    feesDue: "Yes",
    feeConcession: "No",
    lastDate: today,
    removedDate: today,
    dateofApplication: today,
    dateofIssue: today,
    reason: "",
    intendsProceeding: "",
    dateofVaccination: "",
    schoolDaysDate: "",
    schoolDaysAttended: "",
    generalConduct: "",
    place: "",
    date: today,
    MotherName: "",
    StdonAdm: "",
    Higher_Std: "",
    Higher_StdInWords: "",
    Games: "",
    Failed: "No",
    Sub1: "",
    Sub2: "",
    Sub3: "",
    Sub4: "",
    Sub5: "",
    Sub6: "",
    LastAppearExam: "",
    Remark: "",
    NCC: "No",
    IssuedAccYear: "",
    DateOfFirstAdmission: "",
    StandardFirstAdmission: "",
    Address: "",
    StdId: null,
    DivId: null,
    PassOrFail: "Pass",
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

  const formatDateDDMMYYYY = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${dd}-${mm}-${d.getFullYear()}`;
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
      parentrelationship: fatherName ? `${fatherName} (FATHER)` : "",
      MotherName: motherName,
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
     FORM CHANGE HELPERS
  ═════════════════════════════════════════════════════════════ */
  const handleChange = (key, value) => {
    setFormData((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "dateofBirth") next.dateofBirthInWords = dateInWords(value);
      return next;
    });
    if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
  };

  // Like StudentAdmissionModal helpers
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
     PRINT HTML
  ═════════════════════════════════════════════════════════════ */
  const buildPrintHtml = () => {
    const esc = (v) =>
      String(v ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    const row = (q, a) => `<tr><td class="q">${q}</td><td class="sep">:</td><td class="a">${a}</td></tr>`;

    const headerHtml = includeHeader
  ? `
  <div class="head"><div class="head-text">
    <div class="school-name">${branchData?.branchName || ''}</div>
    <div class="school-sub">${branchData?.Phone1 || ''}</div>
    <div class="school-addr">${branchData?.place || ''} ${branchData?.post_Pin || ''}</div>
  </div></div>
  <hr class="head-line" />`
  : "";

    return `
      <!doctype html><html><head><title>Transfer Certificate</title>
      <style>
        @page { size: A4 portrait; margin: 14mm; }
        * { box-sizing: border-box; font-family: "Times New Roman", serif; }
        body { margin: 0; padding: 0; background: #fff; }
        .page { width: 100%; min-height: calc(297mm - 28mm); position: relative; }
        .head { text-align: center; padding: 4mm 0 2mm; }
        .school-name { font-size: 16px; font-weight: 700; }
        .school-sub, .school-addr { font-size: 10.5px; margin-top: 2px; }
        .head-line { border: none; border-top: 1.5px solid #000; margin: 3mm 0 0; }
        .tc-title { text-align: center; font-size: 14px; font-weight: 700; font-style: italic; margin: ${includeHeader ? "4mm" : "30mm"} 0 3mm; }
        .tc-meta { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 4mm; padding: 0 2mm; font-weight: 600; }
        .info { width: 100%; border-collapse: collapse; font-size: 11.5px; }
        .info td { padding: 2.4px 2px; vertical-align: top; }
        .info .q { width: 62%; }
        .info .indent { padding-left: 24px; }
        .info .sep { width: 3%; text-align: center; }
        .info .a { width: 35%; font-weight: 600; }
        .foot { margin-top: 14mm; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11.5px; line-height: 1.8; padding: 0 2mm; }
        .sign { font-weight: 600; }
      </style></head><body>
      <section class="page">
        ${headerHtml}
        <div class="tc-title">TRANSFER CERTIFICATE</div>
        <div class="tc-meta">
          <span>TC No : ${esc(formData.tcNo)}/${esc(formData.accYear)}</span>
          <span>Admission No : ${esc(formData.admisionNo)}</span>
        </div>
        <table class="info">
          ${row("1.Name of Pupil", esc(formData.name))}
          ${row("2.Name of parent relationship of the Pupil to the parent", esc(formData.parentrelationship))}
          ${row("3.Address", esc(formData.Address))}
          ${row("4.Date of birth according to admission register", esc(formatDateDDMMYYYY(formData.dateofBirth)))}
          ${row('<span class="indent">(In words)</span>', esc(formData.dateofBirthInWords))}
          ${row("5.Nationality", esc(formData.nationality))}
          ${row("6.Religion and&nbsp; Community", esc(formData.religionandCommunity))}
          ${row("7.Whether the candidate belongs to SC / ST / OBC", esc(formData.belongsTo))}
          ${row("8.Date Of First Admission", esc(formatDateDDMMYYYY(formData.DateOfFirstAdmission)))}
          ${row("9.Standard Of First Admission", esc(formData.StandardFirstAdmission))}
          ${row("10.Standard in which the Pupil was last Studied", esc(formData.standard))}
          ${row('<span class="indent">(In words)</span>', esc(formData.standardInWords))}
          ${row("11.Date of admission or promotion to that Standard", esc(formatDateDDMMYYYY(formData.dateOfAdmission)))}
          ${row("12.Whether qualified for promotion to a higher Standard", esc(formData.higherStandard))}
          ${row('<span class="indent">If Yes to which Standard</span>', esc(formData.higherStandardWord))}
          ${row("13.Whether the Pupil has paid all the fees due to the&nbsp; school", esc(formData.feesDue))}
          ${row("14.Whether the Pupil was in a receipt of fee concession", esc(formData.feeConcession))}
          ${row("15.Date of the pupil's last attendance at the school", esc(formatDateDDMMMYYYY(formData.lastDate)))}
          ${row("16.Date on which the name was removed from rolls", esc(formatDateDDMMMYYYY(formData.removedDate)))}
          ${row("17.Date of application for certificate", esc(formatDateDDMMMYYYY(formData.dateofApplication)))}
          ${row("18.Date of issue of the certificate", esc(formatDateDDMMMYYYY(formData.dateofIssue)))}
          ${row("19.Reason for leaving", esc(formData.reason))}
          ${row("20.School to which the pupil intends proceeding", esc(formData.intendsProceeding))}
          ${row("21.Number of school days up to the date", esc(formData.schoolDaysDate))}
          ${row("22.Number of school days the pupil attended", esc(formData.schoolDaysAttended))}
          ${row("23.Identification marks,&nbsp; if any of the Pupil", esc(formData.identification))}
          ${row("24.General conduct", esc(formData.generalConduct))}
        </table>
        <div class="foot">
          <div>
            <div>Place :${esc(formData.place)}</div>
            <div>Date :${esc(formatDateDDMMMYYYY(formData.date))}</div>
          </div>
          <div class="sign">Principal</div>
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
    if (!validate()) {
      showToast.error("Please fill required fields");
      return;
    }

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
      console.error("Save TC error:", err?.response?.data || err);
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
  subTitle="Transfer Certificate"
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
                    Admno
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
                {/* School & Pupil Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="School & Pupil Details" />

                  <Row label="1. School (Govt./Aided/Recognized)">
                    <Inp {...F("recognizedSchool")} />
                  </Row>
                  <Row label="2. Name of Pupil" required error={errors.name}>
                    <Inp {...F("name")} />
                  </Row>
                  <Row label="3. Parent relationship to Pupil">
                    <Inp {...F("parentrelationship")} />
                  </Row>
                  <Row label="4. Address">
                    <TextArea
                      value={formData.Address}
                      onChange={(e) => handleChange("Address", e.target.value)}
                      rows={2}
                    />
                  </Row>
                  <Row label="5. Identification marks">
                    <Inp {...F("identification")} />
                  </Row>
                </div>

                {/* Personal Info Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Personal Information" />

                  <Row label="6. Nationality">
                    <Inp {...F("nationality")} />
                  </Row>
                  <Row label="7. Religion and Community">
                    <Inp {...F("religionandCommunity")} />
                  </Row>
                  <Row label="8. SC / ST / OBC">
                    <SearchableSelect
                      {...SS("belongsTo")}
                      options={categoryOptions}
                    />
                  </Row>
                  <Row label="9. Date of birth">
                    <TextInput {...F("dateofBirth")} type="date" />
                  </Row>
                  <Row label="(In words)">
                    <Inp {...F("dateofBirthInWords")} />
                  </Row>
                </div>

                {/* Standard Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Standard Details" />

                  <Row label="10. Standard last enrolled">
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
                  <Row label="11. Date of admission/promotion">
                    <TextInput {...F("dateOfAdmission")} type="date" />
                  </Row>
                  <Row label="12. Date Of First Admission">
                    <TextInput {...F("DateOfFirstAdmission")} type="date" />
                  </Row>
                </div>

                {/* Footer Place/Date Card */}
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
                {/* Promotion Details Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Promotion Details" />

                  <Row label="13. Standard Of First Admission">
                    <Inp {...F("StandardFirstAdmission")} />
                  </Row>
                  <Row label="14. Qualified for higher promotion">
                    <RadioGroup
                      name="higherStandard"
                      options={yesNoOptions}
                      value={formData.higherStandard}
                      onChange={(val) => handleChange("higherStandard", val)}
                    />
                  </Row>
                  <Row label="If yes, to which class">
                    <Inp {...F("higherStandardWord")} />
                  </Row>
                </div>

                {/* Fees Details Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Fees Details" />

                  <Row label="15. All fees paid">
                    <RadioGroup
                      name="feesDue"
                      options={yesNoOptions}
                      value={formData.feesDue}
                      onChange={(val) => handleChange("feesDue", val)}
                    />
                  </Row>
                  <Row label="16. Fee concession received">
                    <RadioGroup
                      name="feeConcession"
                      options={yesNoOptions}
                      value={formData.feeConcession}
                      onChange={(val) => handleChange("feeConcession", val)}
                    />
                  </Row>
                </div>

                {/* Date Details Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Important Dates" />

                  <Row label="17. Last attendance date">
                    <TextInput {...F("lastDate")} type="date" />
                  </Row>
                  <Row label="18. Date removed from rolls">
                    <TextInput {...F("removedDate")} type="date" />
                  </Row>
                  <Row label="19. Date of application">
                    <TextInput {...F("dateofApplication")} type="date" />
                  </Row>
                  <Row label="20. Date of issue">
                    <TextInput {...F("dateofIssue")} type="date" />
                  </Row>
                  <Row label="23. Date of last vaccination">
                    <TextInput {...F("dateofVaccination")} type="date" />
                  </Row>
                </div>

                {/* Other Details Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                  <SectionHeader title="Other Details" />

                  <Row label="21. Reason for leaving">
                    <Inp {...F("reason")} />
                  </Row>
                  <Row label="22. School proceeding to">
                    <Inp {...F("intendsProceeding")} />
                  </Row>
                  <Row label="24. School days up to date">
                    <Inp {...F("schoolDaysDate")} type="number" />
                  </Row>
                  <Row label="25. School days attended">
                    <Inp {...F("schoolDaysAttended")} type="number" />
                  </Row>
                  <Row label="26. General conduct">
                    <Inp {...F("generalConduct")} />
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
              >
                ×
              </button>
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
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-gray-500">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-gray-500">
                        No students found
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, idx) => (
                      <tr
                        key={s.admno || s.Admno || idx}
                        onClick={() => selectStudent(s)}
                        className="border-t border-gray-100 hover:bg-blue-50 cursor-pointer"
                      >
                        <td className="px-3 py-2 font-medium text-gray-700">
                          {s.admno || s.Admno}
                        </td>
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

export default TransferCertificate;