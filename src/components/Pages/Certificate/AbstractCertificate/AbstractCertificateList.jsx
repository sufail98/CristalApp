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


const AbstractCertificateList = () => {
  const navigate = useNavigate();
  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId) || 1;
  const { branchData } = useSelector((state) => state.branch);

  const certificateApp = apps.find((app) => app.url === "/certificate/dashboard");
  const menus = certificateApp?.menus || [];

  const { canAdd, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission("abstractcertificate");

  const [accYears, setAccYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [includeHeader, setIncludeHeader] = useState(true);
  const [filters, setFilters] = useState({
    AccYear: "",
    StandardId: "",
    DivisionId: "",
    AdmNo: "",
    Name: "",
    IssueDate: new Date().toISOString().split("T")[0],
  });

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
        const activeYear = safeYears.find((y) => y.status === true) || safeYears[0];
        setFilters((prev) => ({ ...prev, AccYear: prev.AccYear || activeYear.AccYear }));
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
      const res = await axiosInstance.post("/student-report/by-filter", payload);
      const list = res?.data?.data || res?.data || [];
      const safeList = Array.isArray(list) ? list : [];
      setStudents(safeList);

      const keys = safeList
        .map((s, i) => s.Admno || s.admission_admno || s.AdmNo || s.admno || s.admNo || `row-${i}`)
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

  const formatDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString();
  };

  const normalizedStudents = useMemo(() => {
    return students
      .map((s, i) => {
        const admNo = s.admno || s.Admno || s.admission_admno || s.AdmNo || s.admNo || "";
        const name = s.name || s.Name || s.admission_name || s.StudentName || s.studentName || "";
        const className = s.currentstandard || s.Standard || s.standard || "";
        const admissionDate = s.doj || s.Doj || s.DOJ || s.admission_doj || s.AdmissionDate || "";
        return {
          key: admNo || `row-${i}`,
          admNo,
          name,
          className,
          admissionDate,
        };
      })
      .filter((s) => s.admNo);
  }, [students]);

  const visibleStudents = useMemo(() => {
    const qAdm = filters.AdmNo.trim().toLowerCase();
    const qName = filters.Name.trim().toLowerCase();
    return normalizedStudents.filter((s) => {
      const okAdm = !qAdm || s.admNo.toLowerCase().includes(qAdm);
      const okName = !qName || s.name.toLowerCase().includes(qName);
      return okAdm && okName;
    });
  }, [normalizedStudents, filters.AdmNo, filters.Name]);

  const allSelected = visibleStudents.length > 0 && visibleStudents.every((s) => selectedKeys.has(s.key));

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

  const handleGenerate = async () => {
    if (!canAdd) {
      showToast.error(message.add || "No permission to save");
      return;
    }
    if (!filters.AccYear) {
      showToast.error("Please select Acc Year");
      return;
    }

    const selectedStudents = visibleStudents.filter((s) => selectedKeys.has(s.key));
    if (selectedStudents.length === 0) {
      showToast.error("Please select at least one student");
      return;
    }

    try {
      setSaving(true);

      // const existingRes = await axiosInstance.post("/studentabstracts", {
      //   branchId,
      //   userId: String(userId || 1),
      // });
       const existingRes = await axiosInstance.get(`/studentabstracts/${branchId}`);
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

        if (existing?.CertificateId || existing?.StudentAbstractId || existing?.id) {
          updateData.push({
            CertificateId: existing.CertificateId || existing.StudentAbstractId || existing.id,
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
        await axiosInstance.post("/save-studentabstract", { data: insertData });
      }
      if (updateData.length > 0) {
        await axiosInstance.post("/update-studentabstract", { data: updateData });
      }

      const escapeHtml = (v) =>
        String(v ?? "")
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;")
          .replaceAll("'", "&#39;");

      const cardsHtml = selectedStudents
        .map((s) => {
          const name = escapeHtml(s.name || s.admNo);
          const cls = escapeHtml(s.className || "");
          const admNo = escapeHtml(s.admNo);
          const admissionDate = escapeHtml(formatDate(s.admissionDate)); // from DOJ in by-filter response
          const issueDate = escapeHtml(formatDate(filters.IssueDate));
          const accYear = escapeHtml(filters.AccYear);

          return `
            <section class="page">
              ${
                includeHeader
                  ? `
                    <div class="head">
  <div class="school">${branchData?.branchName}</div>
  <div class="line2">${branchData?.Phone1} ${branchData?.post_Pin || ''}</div>
  <div class="line3">${branchData?.place}</div>
</div>
                  `
                  : ``
              }
              <div class="title">EXTRACT OF ADMISSION REGISTER</div>
              <table class="info">
                <tr><td>1. Admission Number</td><td>:</td><td>${admNo}</td></tr>
                <tr><td>2. Name</td><td>:</td><td>${name}</td></tr>
                <tr><td>3. Date of admission</td><td>:</td><td>${admissionDate}</td></tr>
                <tr><td>4. Standard on admission</td><td>:</td><td>${cls}</td></tr>
                <tr><td>5. Date of issue</td><td>:</td><td>${issueDate}</td></tr>
                <tr><td>6. Academic year</td><td>:</td><td>${accYear}</td></tr>
              </table>
              <div class="foot">
                <div>Place : Mulayankavu</div>
                <div>Date : ${issueDate}</div>
                <div class="sign">Principal</div>
              </div>
            </section>
          `;
        })
        .join("");

      const html = `
        <!doctype html>
        <html>
          <head>
            <title>Student Abstract Print</title>
            <style>
              @page { size: A4 portrait; margin: 14mm; }
              * { box-sizing: border-box; font-family: "Times New Roman", serif; }
              body { margin: 0; padding: 0; background: #fff; }
              .page { width: 100%; min-height: calc(297mm - 28mm); position: relative; page-break-after: always; }
              .page:last-child { page-break-after: auto; }
              .head { text-align: center; margin-top: 6mm; }
              .school { font-size: 16px; font-weight: 700; }
              .line2, .line3 { font-size: 11px; margin-top: 2px; }
              .title { text-align: center; font-size: 14px; font-weight: 700; text-decoration: underline; margin-top: ${includeHeader ? "16mm" : "38mm"}; margin-bottom: 8mm; }
              .info { width: 75%; margin: 0 auto; border-collapse: collapse; font-size: 13px; }
              .info td { padding: 3px 2px; vertical-align: top; }
              .info td:nth-child(1) { width: 62%; }
              .info td:nth-child(2) { width: 4%; text-align: center; }
              .info td:nth-child(3) { width: 34%; }
              .foot { position: absolute; left: 16mm; right: 16mm; bottom: 20mm; font-size: 13px; line-height: 1.8; }
              .sign { position: absolute; right: 0; bottom: 0; }
            </style>
          </head>
          <body>${cardsHtml}</body>
        </html>
      `;

      const printWindow = window.open("", "_blank", "width=900,height=800");
      if (!printWindow) {
        showToast.error("Popup blocked. Please allow popups for printing.");
      } else {
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 300);
      }

      showToast.success(`Generated ${selectedStudents.length} abstract certificate(s)`);
    } catch (err) {
      console.error("Generate abstract certificate error:", err?.response?.data || err);
      showToast.error("Failed to generate abstract certificates");
    } finally {
      setSaving(false);
    }
  };

  const clearSelection = () => setSelectedKeys(new Set());

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!canView) return <NoAccess message={message.view} />;

  return (
    <>
      <Navbar
  menus={menus}
  pageTitle="Certificate"
  subTitle="Student Abstract Certificate"
  appIcon={certificateApp?.icon}
/>
      <div className="p-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-3">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="text-xs text-slate-600">Acc Year</label>
              <select
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.AccYear}
                onChange={(e) => setFilters((p) => ({ ...p, AccYear: e.target.value }))}
              >
                <option value="">Select</option>
                {accYears.map((y) => (
                  <option key={y.AccYear} value={y.AccYear}>
                    {y.AccYear}
                  </option>
                ))}
              </select>
            </div>

            <TextInput
              label="Adm No"
              value={filters.AdmNo}
              onChange={(e) => setFilters((p) => ({ ...p, AdmNo: e.target.value }))}
              placeholder="Search admission no"
            />

            <TextInput
              label="Name"
              value={filters.Name}
              onChange={(e) => setFilters((p) => ({ ...p, Name: e.target.value }))}
              placeholder="Search name"
            />

            <div>
              <label className="text-xs text-slate-600">Class</label>
              <select
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.StandardId}
                onChange={(e) => setFilters((p) => ({ ...p, StandardId: e.target.value }))}
              >
                <option value="">All</option>
                {standards.map((s) => (
                  <option key={s.StandardId} value={s.StandardId}>
                    {s.Standard}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-600">Division</label>
              <select
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.DivisionId}
                onChange={(e) => setFilters((p) => ({ ...p, DivisionId: e.target.value }))}
              >
                <option value="">All</option>
                {divisions.map((d) => (
                  <option key={d.DivisionId} value={d.DivisionId}>
                    {d.Division}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-600">Issue Date</label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.IssueDate}
                onChange={(e) => setFilters((p) => ({ ...p, IssueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <input
              id="abstractHeaderPrint"
              type="checkbox"
              checked={includeHeader}
              onChange={(e) => setIncludeHeader(e.target.checked)}
            />
            <label htmlFor="abstractHeaderPrint" className="text-xs text-slate-700">
              Print with header
            </label>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
            <div className="text-sm font-semibold text-slate-700">
              {selectedKeys.size.toString().padStart(2, "0")} items selected
            </div>
            <button type="button" onClick={toggleSelectAll} className="text-xs text-blue-600 hover:underline">
              {allSelected ? "Deselect All" : "Select All"}
            </button>
          </div>

          <div className="overflow-auto max-h-[58vh]">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 sticky top-0">
                <tr className="text-slate-600">
                  <th className="text-left px-3 py-2">Adm No</th>
                  <th className="text-left px-3 py-2">Name</th>
                  <th className="text-left px-3 py-2">Admission Date</th>
                  <th className="text-left px-3 py-2">Class</th>
                  <th className="text-left px-3 py-2">Select</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                      Loading students...
                    </td>
                  </tr>
                ) : visibleStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                      No students found. Select Acc Year/Class/Division.
                    </td>
                  </tr>
                ) : (
                  visibleStudents.map((s) => (
                    <tr key={s.key} className="border-t border-slate-100">
                      <td className="px-3 py-2">{s.admNo}</td>
                      <td className="px-3 py-2">{s.name || "—"}</td>
                      <td className="px-3 py-2">{formatDate(s.admissionDate) || "—"}</td>
                      <td className="px-3 py-2">{s.className || "—"}</td>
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

          <div className="px-3 py-3 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50">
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

export default AbstractCertificateList;
