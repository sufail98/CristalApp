import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar from "../../../Common/Navbar";
import TextInput from "../../../Common/LayOut/Textinput";
import { apps } from "../../../../utils/menuData";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";

const BRANCH_ID = 1;

const ConductCertificateForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId) || BRANCH_ID;

  const certificateApp = apps.find((app) => app.url === "/certificate/dashboard");
  const menus = certificateApp?.menus || [];

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    AccYear: "",
    Admno: "",
    IssueDate: new Date().toISOString().split("T")[0],
    ConductDetails: "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isEdit) return;

    let cancelled = false;
    const fetchById = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get(`/get-conductcertificate-byId/${id}`);
        const data = res?.data?.data || res?.data;
        const row = Array.isArray(data) ? data[0] : data;
        if (!row || cancelled) return;

        const issueDateRaw = row.IssueDate || row.issueDate || "";
        const issueDate = issueDateRaw ? new Date(issueDateRaw).toISOString().split("T")[0] : "";

        setFormData({
          AccYear: row.AccYear || row.accYear || "",
          Admno: row.Admno || row.admno || "",
          IssueDate: issueDate,
          ConductDetails: row.ConductDetails || row.conductDetails || "",
        });
      } catch (err) {
        console.error("Fetch conduct certificate by id error:", err);
        showToast.error("Failed to load conduct certificate");
        navigate("/certificate/conduct");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchById();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, navigate]);

  const setValue = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.AccYear.trim()) nextErrors.AccYear = "Acc Year is required";
    if (!formData.Admno.trim()) nextErrors.Admno = "Adm No is required";
    if (!formData.IssueDate) nextErrors.IssueDate = "Issue date is required";
    if (!formData.ConductDetails.trim()) nextErrors.ConductDetails = "Conduct details are required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || loading) return;
    if (!validate()) return;

    const basePayload = {
      AccYear: formData.AccYear.trim(),
      Admno: formData.Admno.trim(),
      IssueDate: formData.IssueDate,
      ConductDetails: formData.ConductDetails.trim(),
      branchId,
    };

    try {
      setSaving(true);
      if (isEdit) {
        await axiosInstance.post(`/update-conductcertificate/${id}`, {
          ...basePayload,
          ModifiedUser: String(userId || "admin"),
        });
        showToast.success("Conduct certificate updated");
      } else {
        await axiosInstance.post("/save-conductcertificate", {
          ...basePayload,
          CreatedUser: String(userId || "admin"),
        });
        showToast.success("Conduct certificate saved");
      }
      navigate("/certificate/conduct");
    } catch (err) {
      console.error("Save conduct certificate error:", err);
      showToast.error("Failed to save conduct certificate");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar menus={menus} pageTitle={isEdit ? "Edit Conduct Certificate" : "Add Conduct Certificate"} appIcon={certificateApp?.icon} />
      <div className="p-3">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <TextInput
              label="Acc Year"
              value={formData.AccYear}
              onChange={(e) => setValue("AccYear", e.target.value)}
              placeholder="2025-2026"
              error={errors.AccYear}
            />
            <TextInput
              label="Adm No"
              value={formData.Admno}
              onChange={(e) => setValue("Admno", e.target.value)}
              placeholder="ADM001"
              error={errors.Admno}
            />
            <TextInput
              label="Issue Date"
              type="date"
              value={formData.IssueDate}
              onChange={(e) => setValue("IssueDate", e.target.value)}
              error={errors.IssueDate}
            />
            <TextInput
              label="Conduct Details"
              value={formData.ConductDetails}
              onChange={(e) => setValue("ConductDetails", e.target.value)}
              placeholder="Excellent Conduct"
              error={errors.ConductDetails}
            />
          </div>

          <div className="mt-5 flex items-center gap-2">
            <button
              type="submit"
              disabled={saving || loading}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : isEdit ? "Update" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/certificate/conduct")}
              className="bg-slate-100 text-slate-700 px-4 py-2 rounded hover:bg-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default ConductCertificateForm;
