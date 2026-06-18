import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import Navbar from "../../../Common/Navbar";
import TextInput from "../../../Common/LayOut/Textinput";
import { apps } from "../../../../utils/menuData";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";


const ConductCertificateList = () => {
  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId) || 1;
  const { branchData } = useSelector((state) => state.branch);
  console.log(branchData);
  


  const certificateApp = apps.find((app) => app.url === "/certificate/dashboard");
  const menus = certificateApp?.menus || [];

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission("conduct");

  const [accYears, setAccYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [filters, setFilters] = useState({
    AccYear: "",
    StandardId: "",
    DivisionId: "",
    AdmNo: "",
    ConductDetails: "GOOD",
    IssueDate: new Date().toISOString().split("T")[0],
  });
  const [includeHeader, setIncludeHeader] = useState(true);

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

      // Auto-select all loaded students (as requested behavior).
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

  const normalizedStudents = useMemo(() => {
    return students
      .map((s, i) => {
        const admNo = s.admno || "";
        const name = s.name || "";
        const className = s.currentstandard || "";
        return {
          key: admNo || `row-${i}`,
          admNo,
          name,
          className,
        };
      })
      .filter((s) => s.admNo);
  }, [students, standards]);

  const visibleStudents = useMemo(() => {
    const q = filters.AdmNo.trim().toLowerCase();
    if (!q) return normalizedStudents;
    return normalizedStudents.filter((s) => {
      return (
        s.admNo.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
      );
    });
  }, [normalizedStudents, filters.AdmNo]);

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
      // Load existing rows so we can update existing certificates instead of inserting duplicates.
      // const existingRes = await axiosInstance.post("/conductcertificates", {
      //   branchId,
      //   userId: String(userId || 1),
      // });

      const existingRes = await axiosInstance.get(`/conductcertificates/${branchId}`);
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
          ConductDetails: filters.ConductDetails || "GOOD",
          branchId,
          Status: "issued",
        };

        if (existing?.CertificateId || existing?.ConductCertificateId || existing?.id) {
          updateData.push({
            CertificateId: existing.CertificateId || existing.ConductCertificateId || existing.id,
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
        await axiosInstance.post("/save-conductcertificate", { data: insertData });
      }
      if (updateData.length > 0) {
        await axiosInstance.post("/update-conductcertificate", { data: updateData });
      }

      // Open A4 print dialog instead of PDF download.
      const printDate = filters.IssueDate
        ? new Date(filters.IssueDate).toLocaleDateString()
        : new Date().toLocaleDateString();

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
          const cls = escapeHtml(s.className || "________");
          const conduct = escapeHtml(filters.ConductDetails || "GOOD");
          const accYear = escapeHtml(filters.AccYear);

          return `
            <section class="page">
              ${
                includeHeader
                  ? `
                <div class="head">
                  <div class="school">${branchData?.branchName}</div>
                  <div class="line2">${branchData?.Phone1} ${branchData?.post_Pin || ''}</div>
                  <div class="line3">${branchData?.place} </div>
                </div>
              `
                  : ``
              }
              <div class="title-box">CONDUCT CERTIFICATE</div>
              <div class="body">
                This is to certify that <b>${name}</b> was a student of class <b>${cls}</b> in this institution during
                the academic year <b>${accYear}</b>. His character and conduct during this period were found to be <b>${conduct}</b>.
              </div>
              <div class="foot">
                <div>Place : Mulayankavu</div>
                <div>Date : ${escapeHtml(printDate)}</div>
                <div class="sign">Signature</div>
              </div>
            </section>
          `;
        })
        .join("");

      const html = `
        <!doctype html>
        <html>
          <head>
            <title>Conduct Certificate Print</title>
            <style>
              @page { size: A4 portrait; margin: 14mm; }
              * { box-sizing: border-box; font-family: "Times New Roman", serif; }
              body { margin: 0; padding: 0; background: #fff; }
              .page { width: 100%; min-height: calc(297mm - 28mm); position: relative; page-break-after: always; }
              .page:last-child { page-break-after: auto; }
              .head { text-align: center; margin-top: 6mm; }
              .school { font-size: 16px; font-weight: 700; }
              .line2, .line3 { font-size: 11px; margin-top: 2px; }
              .title-box {
                margin: ${includeHeader ? "24mm" : "42mm"} auto 8mm auto;
                width: fit-content;
                border: 1px solid #000;
                padding: 2mm 7mm;
                font-size: 15px;
                font-weight: 700;
              }
              .body {
                width: 72%;
                margin: 0 auto;
                text-align: justify;
                line-height: 1.8;
                font-size: 14px;
              }
              .foot {
                position: absolute;
                left: 16mm;
                right: 16mm;
                bottom: 20mm;
                font-size: 13px;
                line-height: 1.8;
              }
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

      showToast.success(`Issued ${selectedStudents.length} certificate(s) and opened A4 print`);
    } catch (err) {
      console.error("Generate conduct certificate error:", err?.response?.data || err);
      showToast.error("Failed to generate conduct certificate");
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
  subTitle="Conduct Certificate"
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
              label="Adm No / Name"
              value={filters.AdmNo}
              onChange={(e) => setFilters((p) => ({ ...p, AdmNo: e.target.value }))}
              placeholder="Search student"
            />

            <div>
              <label className="text-xs text-slate-600">Issue Date</label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                value={filters.IssueDate}
                onChange={(e) => setFilters((p) => ({ ...p, IssueDate: e.target.value }))}
              />
            </div>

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

            <TextInput
              label="Conduct"
              value={filters.ConductDetails}
              onChange={(e) => setFilters((p) => ({ ...p, ConductDetails: e.target.value }))}
              placeholder="GOOD"
            />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="headerPrint"
              type="checkbox"
              checked={includeHeader}
              onChange={(e) => setIncludeHeader(e.target.checked)}
            />
            <label htmlFor="headerPrint" className="text-xs text-slate-700">
              Print with header (without-header print is always generated)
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
                  <th className="text-left px-3 py-2">Class</th>
                  <th className="text-left px-3 py-2">Conduct</th>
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
                      <td className="px-3 py-2">{s.className || "—"}</td>
                      <td className="px-3 py-2">{filters.ConductDetails || "GOOD"}</td>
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
          </div>
        </div>
      </div>
    </>
  );
};

export default ConductCertificateList;
