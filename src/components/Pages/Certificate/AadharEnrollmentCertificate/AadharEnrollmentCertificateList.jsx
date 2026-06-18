import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar from "../../../Common/Navbar";
import TextInput from "../../../Common/LayOut/Textinput";
import { apps } from "../../../../utils/menuData";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";


const AadharEnrollmentCertificateList = () => {
  const navigate = useNavigate();
  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId =
    useSelector((state) => state.auth.userData?.branchId) || 1;

    const { branchData } = useSelector((state) => state.branch);

  const certificateApp = apps.find(
    (app) => app.url === "/certificate/dashboard"
  );
  const menus = certificateApp?.menus || [];

  const {
    canAdd,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("aadharenrollmentcertificate");

  const [accYears, setAccYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [includeHeader, setIncludeHeader] = useState(false);
  const [filters, setFilters] = useState({
    AccYear: "",
    StandardId: "",
    DivisionId: "",
    AdmNo: "",
    Name: "",
    IssueDate: new Date().toISOString().split("T")[0],
    DojFrom: "",
    DojTo: "",
  });

  // ─── Fetch dropdowns ───────────────────────────────────────────────────────
  const fetchDropdowns = async () => {
    try {
      setLoading(true);
      const [yearRes, stdRes, divRes] = await Promise.all([
        axiosInstance.post(`/accyears`, { branchId: branchId, userId:null }),
        axiosInstance.post(`/standards`, { branchId: branchId, userId:null }),
        axiosInstance.post(`/divisions`, { branchId: branchId, userId:null }),
      ]);

      const years = yearRes?.data?.data || yearRes?.data || [];
      const stds = stdRes?.data?.data || stdRes?.data || [];
      const divs = divRes?.data?.data || divRes?.data || [];

      const safeYears = Array.isArray(years) ? years : [];
      const safeStds = Array.isArray(stds) ? stds : [];
      const safeDivs = Array.isArray(divs) ? divs : [];

      setAccYears(safeYears);
      setStandards(safeStds);
      setDivisions(safeDivs);

      if (safeYears.length > 0) {
        const activeYear =
          safeYears.find((y) => y.status === true) || safeYears[0];
        setFilters((prev) => ({
          ...prev,
          AccYear: prev.AccYear || activeYear.AccYear,
        }));
      }
    } catch (err) {
      console.error("Fetch dropdowns error:", err);
      showToast.error("Failed to load filter options");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdowns();
  }, [branchId, userId]);

  // ─── Fetch students ────────────────────────────────────────────────────────
  const fetchStudents = async () => {
    if (!filters.AccYear) {
      setStudents([]);
      setSelectedKeys(new Set());
      return;
    }

    try {
      setLoading(true);
      const payload = {
        accyear: filters.AccYear,
        standard: filters.StandardId ? Number(filters.StandardId) : null,
        division: filters.DivisionId ? Number(filters.DivisionId) : null,
        gender: "",
      };
      const res = await axiosInstance.post(
        "/student-report/by-filter",
        payload
      );
      const list = res?.data?.data || res?.data || [];
      const safeList = Array.isArray(list) ? list : [];
      setStudents(safeList);

      const keys = safeList
        .map((s, i) => s.admno || `row-${i}`)
        .filter(Boolean);
      setSelectedKeys(new Set(keys));
    } catch (err) {
      console.error("Fetch students error:", err?.response?.data || err);
      showToast.error("Failed to load students");
      setStudents([]);
      setSelectedKeys(new Set());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [filters.AccYear, filters.StandardId, filters.DivisionId]);

  // ─── Helpers ───────────────────────────────────────────────────────────────
  const formatDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatIssueDateDisplay = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  // ─── Normalize students ────────────────────────────────────────────────────
  const normalizedStudents = useMemo(() => {
    return students
      .map((s, i) => {
        const admNo =
          s.admno || s.Admno || s.admission_admno || s.AdmNo || s.admNo || "";
        const name = s.name || "";
        const father = s.father || "";
        const houseName = s.housename || "";
        const street = s.street || "";
        const place = s.place || "";
        const post = s.post || "";
        const district = s.district || "";
        const state = s.state || "";
        const pinCode = s.pincode || "";
        const className = s.currentstandard || "";
        const admissionDate = s.doj || "";
        const dob = s.dob || "";
        const gender = s.gender || "";

        return {
          key: admNo || `row-${i}`,
          admNo,
          name,
          father,
          houseName,
          street,
          place,
          post,
          district,
          state,
          pinCode,
          className,
          admissionDate,
          dob,
          gender,
        };
      })
      .filter((s) => s.admNo);
  }, [students]);

  // ─── Client-side filter ────────────────────────────────────────────────────
  const visibleStudents = useMemo(() => {
    const qAdm = filters.AdmNo.trim().toLowerCase();
    const qName = filters.Name.trim().toLowerCase();
    const fromDate = filters.DojFrom ? new Date(filters.DojFrom) : null;
    const toDate = filters.DojTo ? new Date(filters.DojTo) : null;

    return normalizedStudents.filter((s) => {
      const okAdm = !qAdm || s.admNo.toLowerCase().includes(qAdm);
      const okName = !qName || s.name.toLowerCase().includes(qName);
      let okDoj = true;
      if (s.admissionDate) {
        const doj = new Date(s.admissionDate);
        if (fromDate && doj < fromDate) okDoj = false;
        if (toDate && doj > toDate) okDoj = false;
      }
      return okAdm && okName && okDoj;
    });
  }, [
    normalizedStudents,
    filters.AdmNo,
    filters.Name,
    filters.DojFrom,
    filters.DojTo,
  ]);

  const allSelected =
    visibleStudents.length > 0 &&
    visibleStudents.every((s) => selectedKeys.has(s.key));

  const toggleSelectAll = () => {
    if (allSelected) {
      const next = new Set(selectedKeys);
      visibleStudents.forEach((s) => next.delete(s.key));
      setSelectedKeys(next);
      return;
    }
    const next = new Set(selectedKeys);
    visibleStudents.forEach((s) => next.add(s.key));
    setSelectedKeys(next);
  };

  const toggleOne = (key) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // ─── Generate ──────────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!canAdd) {
      showToast.error(message.add || "No permission to save");
      return;
    }
    if (!filters.AccYear) {
      showToast.error("Please select Acc Year");
      return;
    }

    const selectedStudents = visibleStudents.filter((s) =>
      selectedKeys.has(s.key)
    );
    if (selectedStudents.length === 0) {
      showToast.error("Please select at least one student");
      return;
    }

    try {
      setSaving(true);

      // Fetch existing records
      const existingRes = await axiosInstance.get(
        `/aadharenrollmentcertificates/${branchId}`
      );
      const existingRows = existingRes?.data?.data || existingRes?.data || [];
      const existingMap = new Map(
        (Array.isArray(existingRows) ? existingRows : []).map((r) => [
          `${String(r.AccYear || "").trim()}::${String(r.Admno || "").trim()}`,
          r,
        ])
      );

      const insertData = [];
      const updateData = [];

      selectedStudents.forEach((s) => {
        const key = `${filters.AccYear}::${s.admNo}`;
        const existing = existingMap.get(key);
        const basePayload = {
          AccYear: filters.AccYear,
          Admno: s.admNo,
          IssueDate: filters.IssueDate,
          branchId,
        };

        if (
          existing?.CertificateId ||
          existing?.AadharEnrollmentCertificateId ||
          existing?.id
        ) {
          updateData.push({
            CertificateId:
              existing.CertificateId ||
              existing.AadharEnrollmentCertificateId ||
              existing.id,
            ...basePayload,
            ModifiedUser: String(userId || "admin"),
          });
        } else {
          insertData.push({
            ...basePayload,
            CreatedUser: String(userId || "admin"),
          });
        }
      });

      if (insertData.length > 0) {
        await axiosInstance.post("/save-aadharenrollmentcertificate", {
          data: insertData,
        });
      }
      if (updateData.length > 0) {
        await axiosInstance.post("/update-aadharenrollmentcertificate", {
          data: updateData,
        });
      }

      // ── Build print HTML ──────────────────────────────────────────────────
      const esc = (v) =>
        String(v ?? "")
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;")
          .replaceAll("'", "&#39;");

      const salutation = (gender) => {
        const g = String(gender || "").toLowerCase();
        return g === "female" || g === "f" ? "Miss" : "Master";
      };

      const headerHtml = includeHeader
  ? `<div class="head">
      <div class="head-inner">
        <div class="school-info">
          <div class="school">${branchData?.branchName || ''}</div>
          <div class="line2">${branchData?.Phone1 || ''}</div>
          <div class="line3">${branchData?.place || ''} ${branchData?.post_Pin || ''}</div>
        </div>
        <div class="logo-box">
          <div class="logo-placeholder"></div>
        </div>
      </div>
      <hr class="hline"/>
    </div>`
  : ``;

      const cardsHtml = selectedStudents
        .map((s) => {
          const sal = salutation(s.gender);
          const name = esc(s.name || s.admNo);
          const father = esc(s.father);
          const houseName = esc(s.houseName);
          const street = esc(s.street);
          const place = esc(s.place);
          const post = esc(s.post);
          const district = esc(s.district);
          const state = esc(s.state);
          const pinCode = esc(s.pinCode);
          const cls = esc(s.className);
          const dob = esc(formatDate(s.dob));
          const issueDate = esc(formatIssueDateDisplay(filters.IssueDate));

          // Address: HouseName, Place, Post(Po), District(Dt), State(State), Pin XXXXX
          const addrParts = [
            houseName,
            place,
            post ? `${post} (Po)` : "",
            district ? `${district} (Dt)` : "",
            state ? `${state}(State)` : "",
            pinCode ? `Pin ${pinCode}` : "",
          ].filter(Boolean);
          const address = addrParts.join(", ");

          return `
            <section class="page">
              ${headerHtml}
              <div class="title">CERTIFICATE</div>
              <p class="cert-body">
                This is to certify that ${sal} <strong>${name}</strong> S/o
                ${father} residing at ${address}, is
                studying in this school in class&nbsp;&nbsp;<strong>${cls}</strong>
                .This certificate is issued for Aadhaar Enrolment.
              </p>

              <div class="dob-row">
                <span class="dob-label">Date of Birth</span>
                <span class="dob-sep">:</span>
                <span class="dob-value"><em>${dob}</em></span>
              </div>
              <div class="school-row">
                <span class="school-label">Name of the School :</span>
                <span class="school-value">${branchData?.branchName || ''} ${branchData?.place || ''}</span>
              </div>

              <div class="photo-box">
                <div class="photo-inner"></div>
              </div>

              <div class="foot">
                <div class="foot-left">
                  <div>Date &nbsp;&nbsp;: &nbsp;${issueDate}</div>
                  <div>Place : &nbsp;${branchData?.place || ''}</div>
                </div>
                <div class="foot-right">
                  <div>Signature of the Head of the institution</div>
                  <div>Designation :</div>
                </div>
              </div>
              <hr class="foot-line"/>
            </section>`;
        })
        .join("");

      const html = `
        <!doctype html>
        <html>
          <head>
            <title>Aadhar Enrolment Certificate Print</title>
            <style>
              @page { size: A4 portrait; margin: 14mm; }
              * { box-sizing: border-box; font-family: "Times New Roman", serif; }
              body { margin: 0; padding: 0; background: #fff; }
              .page {
                width: 100%;
                min-height: calc(297mm - 28mm);
                position: relative;
                page-break-after: always;
              }
              .page:last-child { page-break-after: auto; }

              /* ── Header ── */
              .head { margin-bottom: 3mm; }
              .head-inner {
                display: flex;
                align-items: flex-start;
                justify-content: center;
                gap: 6mm;
              }
              .school-info { text-align: center; flex: 1; }
              .school { font-size: 15px; font-weight: 700; }
              .line2 { font-size: 11px; margin-top: 2px; }
              .line3 { font-size: 11px; margin-top: 1px; }
              .logo-box { flex-shrink: 0; }
              .logo-placeholder {
                width: 14mm; height: 14mm;
                border: 1px solid #555;
                background: #f5f5f5;
              }
              .hline { border: none; border-top: 1px solid #000; margin: 3mm 0; }

              /* ── Title ── */
              .title {
                text-align: center;
                font-size: 14px;
                font-weight: 700;
                text-decoration: underline;
                margin-top: ${includeHeader ? "10mm" : "38mm"};
                margin-bottom: 8mm;
              }

              /* ── Body paragraph ── */
              .cert-body {
                font-size: 13px;
                text-align: justify;
                line-height: 2;
                margin: 0 10mm 6mm 10mm;
              }

              /* ── DOB & School rows ── */
              .dob-row, .school-row {
                font-size: 13px;
                font-style: italic;
                font-weight: 600;
                margin: 3mm 10mm;
                display: flex;
                gap: 4mm;
              }
              .dob-label { min-width: 28mm; }
              .dob-sep   { min-width: 4mm; }
              .dob-value { }
              .school-label { }
              .school-value { font-weight: 600; }

              /* ── Photo placeholder ── */
              .photo-box {
                margin: 6mm auto 0 auto;
                display: flex;
                justify-content: center;
              }
              .photo-inner {
                width: 30mm;
                height: 36mm;
                border: 1px solid #555;
                background: #f5f5f5;
              }

              /* ── Footer ── */
              .foot {
                position: absolute;
                left: 10mm;
                right: 10mm;
                bottom: 20mm;
                display: flex;
                justify-content: space-between;
                align-items: flex-end;
                font-size: 12px;
                font-style: italic;
                line-height: 1.8;
              }
              .foot-right { text-align: right; }
              .foot-line {
                position: absolute;
                left: 0; right: 0; bottom: 12mm;
                border: none;
                border-top: 1px solid #000;
              }
            </style>
          </head>
          <body>${cardsHtml}</body>
        </html>`;

      const printWindow = window.open("", "_blank", "width=900,height=800");
      if (!printWindow) {
        showToast.error("Popup blocked. Please allow popups for printing.");
      } else {
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => printWindow.print(), 300);
      }

      showToast.success(
        `Generated ${selectedStudents.length} Aadhar Enrolment certificate(s)`
      );
    } catch (err) {
      console.error(
        "Generate Aadhar Enrolment certificate error:",
        err?.response?.data || err
      );
      showToast.error("Failed to generate Aadhar Enrolment certificates");
    } finally {
      setSaving(false);
    }
  };

  const clearSelection = () => setSelectedKeys(new Set());

  // ─── Permission guards ─────────────────────────────────────────────────────
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!canView) return <NoAccess message={message.view} />;

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <Navbar
  menus={menus}
  pageTitle="Certificate"
  subTitle="Aadhar Enrolment Certificate"
  appIcon={certificateApp?.icon}
/>
      <div className="p-3 overflow-auto">
        {/* ── Filters ── */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-3">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Acc Year */}
            <div>
              <label className="text-xs text-slate-600">Acc Year</label>
              <select
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.AccYear}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, AccYear: e.target.value }))
                }
              >
                <option value="">Select</option>
                {accYears.map((y) => (
                  <option key={y.AccYear} value={y.AccYear}>
                    {y.AccYear}
                  </option>
                ))}
              </select>
            </div>

            {/* Adm No */}
            <TextInput
              label="Adm No"
              value={filters.AdmNo}
              onChange={(e) =>
                setFilters((p) => ({ ...p, AdmNo: e.target.value }))
              }
              placeholder="Search admission no"
            />

            {/* Name */}
            <TextInput
              label="Name"
              value={filters.Name}
              onChange={(e) =>
                setFilters((p) => ({ ...p, Name: e.target.value }))
              }
              placeholder="Search name"
            />

            {/* Class */}
            <div>
              <label className="text-xs text-slate-600">Class</label>
              <select
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.StandardId}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, StandardId: e.target.value }))
                }
              >
                <option value="">All</option>
                {standards.map((s) => (
                  <option key={s.StandardId} value={s.StandardId}>
                    {s.Standard}
                  </option>
                ))}
              </select>
            </div>

            {/* Division */}
            <div>
              <label className="text-xs text-slate-600">Division</label>
              <select
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.DivisionId}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, DivisionId: e.target.value }))
                }
              >
                <option value="">All</option>
                {divisions.map((d) => (
                  <option key={d.DivisionId} value={d.DivisionId}>
                    {d.Division}
                  </option>
                ))}
              </select>
            </div>

            {/* Issue Date */}
            <div>
              <label className="text-xs text-slate-600">Issue Date</label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.IssueDate}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, IssueDate: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Date of Admission range */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-3">
            <div>
              <label className="text-xs text-slate-600">
                Date of Admission From
              </label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.DojFrom}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, DojFrom: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">To</label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.DojTo}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, DojTo: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Header checkbox */}
          <div className="mt-2 flex items-center gap-2">
            <input
              id="aadharHeaderPrint"
              type="checkbox"
              checked={includeHeader}
              onChange={(e) => setIncludeHeader(e.target.checked)}
            />
            <label
              htmlFor="aadharHeaderPrint"
              className="text-xs text-slate-700"
            >
              Print with header
            </label>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
            <div className="text-sm font-semibold text-slate-700">
              {selectedKeys.size.toString().padStart(2, "0")} items selected
            </div>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-xs text-blue-600 hover:underline"
            >
              {allSelected ? "Deselect All" : "Select All"}
            </button>
          </div>

          <div className="overflow-auto max-h-[52vh]">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 sticky top-0">
                <tr className="text-slate-600 whitespace-nowrap">
                  <th className="text-left px-3 py-2">Adm No</th>
                  <th className="text-left px-3 py-2">Name</th>
                  <th className="text-left px-3 py-2">Father</th>
                  <th className="text-left px-3 py-2">House Name</th>
                  <th className="text-left px-3 py-2">Street</th>
                  <th className="text-left px-3 py-2">Place</th>
                  <th className="text-left px-3 py-2">Post</th>
                  <th className="text-left px-3 py-2">District</th>
                  <th className="text-left px-3 py-2">State</th>
                  <th className="text-left px-3 py-2">PinCode</th>
                  <th className="text-left px-3 py-2">Standard</th>
                  <th className="text-left px-3 py-2">Date of Birth</th>
                  <th className="text-left px-3 py-2">Select</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={13}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      Loading students...
                    </td>
                  </tr>
                ) : visibleStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={13}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      No students found. Select Acc Year/Class/Division.
                    </td>
                  </tr>
                ) : (
                  visibleStudents.map((s) => (
                    <tr
                      key={s.key}
                      className="border-t border-slate-100 whitespace-nowrap"
                    >
                      <td className="px-3 py-2">{s.admNo}</td>
                      <td className="px-3 py-2">{s.name || "—"}</td>
                      <td className="px-3 py-2">{s.father || "—"}</td>
                      <td className="px-3 py-2">{s.houseName || "—"}</td>
                      <td className="px-3 py-2">{s.street || "—"}</td>
                      <td className="px-3 py-2">{s.place || "—"}</td>
                      <td className="px-3 py-2">{s.post || "—"}</td>
                      <td className="px-3 py-2">{s.district || "—"}</td>
                      <td className="px-3 py-2">{s.state || "—"}</td>
                      <td className="px-3 py-2">{s.pinCode || "—"}</td>
                      <td className="px-3 py-2">{s.className || "—"}</td>
                      <td className="px-3 py-2">
                        {formatDate(s.dob) || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selectedKeys.has(s.key)}
                          onChange={() => toggleOne(s.key)}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ── Footer bar ── */}
          <div className="px-3 py-3 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50 flex-wrap">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={saving || loading || selectedKeys.size === 0}
              className="px-4 py-2 rounded bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600 disabled:opacity-60"
            >
              {saving ? "Generating..." : "Generate"}
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="px-4 py-2 rounded bg-sky-400 text-white text-sm font-semibold hover:bg-sky-500"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => navigate("/certificate/dashboard")}
              className="px-4 py-2 rounded bg-slate-500 text-white text-sm font-semibold hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AadharEnrollmentCertificateList;
