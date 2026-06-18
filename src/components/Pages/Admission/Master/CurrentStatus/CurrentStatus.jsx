import React, { useEffect, useState } from "react";
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import TextInput from "../../../../Common/LayOut/Textinput";
import Modal from "../../../../Common/Modal";
import { useTranslation } from "react-i18next";

import axiosInstance from "../../../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { showToast } from "../../../../../utils/toast";
import { FaEdit, FaTrash } from "react-icons/fa";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { apps } from "../../../../../utils/menuData";

const BRANCH_ID = 1;

const CurrentStatus = () => {

  const userId = useSelector((state) => state.auth.userData?.id);

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});

  const { t } = useTranslation();

  const [accYears, setAccYears] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  // const [consessionTypes, setConsessionTypes] = useState([]); // ✅ Added

  const [isModalOpen, setIsModalOpen] = useState(false);
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('master')
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  /* ===== Helper Remove Duplicate ===== */

  const uniqueByKey = (arr, key) =>
    [...new Map(arr.map(item => [item[key], item])).values()];

  /* ================= FORM ================= */

  const [formData, setFormData] = useState({
    AccYear: "",
    Admno: "",
    StandardId: "",
    DivisionId: "",
    // ConsessionTypeId: "",  // ✅ Added
    UpdateStatus: true,
    UpdateDate: "",
    AdmissionStatus: true,
    ActiveStatus: true
  });

  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  /* ================= FETCH MAIN ================= */

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/currentstatus/${BRANCH_ID}`);
      const data = res.data?.data || res.data || [];

      const mappedData = data.map(item => ({
        ...item,
        UpdateStatus: item.UpdateStatus ? "Active" : "Inactive",
        AdmissionStatus: item.AdmissionStatus ? "Active" : "Inactive",
        ActiveStatusText: item.ActiveStatus === "Active" || item.ActiveStatus === 1 ? "Active" : "Inactive"
      }));

      setList(mappedData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= FETCH DROPDOWNS ================= */

  const safeFetch = async (url, setter) => {
    try {
      const res = await axiosInstance.get(url);
      setter(res.data?.data || res.data || []);
    } catch {
      setter([]);
    }
  };

  const fetchDropdowns = async () => {
    await safeFetch(`/accyears/${BRANCH_ID}`, setAccYears);
    await safeFetch(`/standards/${BRANCH_ID}`, setStandards);
    await safeFetch(`/divisions/${BRANCH_ID}`, setDivisions);
    // await safeFetch(`/consessiontypes/${BRANCH_ID}`, setConsessionTypes); // ✅ Added
  };

  useEffect(() => {
    fetchData();
    fetchDropdowns();
  }, []);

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

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode("add");
    setErrors({});
    setSelectedRow(null);

    setFormData({
      AccYear: "",
      Admno: "",
      StandardId: "",
      DivisionId: "",
      // ConsessionTypeId: "",  // ✅ Added
      UpdateStatus: true,
      UpdateDate: "",
      AdmissionStatus: true,
      ActiveStatus: true
    });

    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode("edit");
    setSelectedRow(row);

    setFormData({
      AccYear: row.AccYear || "",
      Admno: row.Admno || "",
      StandardId: row.StandardId || "",
      DivisionId: row.DivisionId || "",
      // ConsessionTypeId: row.ConsessionTypeId || "",  // ✅ Added
      UpdateStatus: row.UpdateStatus === "Active",
      UpdateDate: row.UpdateDate || "",
      AdmissionStatus: row.AdmissionStatus === "Active",
      ActiveStatus: row.ActiveStatusText === "Active"
    });

    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.AccYear) newErrors.AccYear = "AccYear required";
    if (!formData.Admno) newErrors.Admno = "Admission No required";
    if (!formData.StandardId) newErrors.StandardId = "Standard required";
    if (!formData.DivisionId) newErrors.DivisionId = "Division required";
    // if (!formData.ConsessionTypeId) newErrors.ConsessionTypeId = "Consession Type required"; // ✅ Added

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setIsSaving(true);

      // ✅ Build record matching backend payload shape exactly
      const record = {
        AccYear: formData.AccYear,
        Admno: formData.Admno,
        StandardId: Number(formData.StandardId),
        DivisionId: Number(formData.DivisionId),
        // ConsessionTypeId: Number(formData.ConsessionTypeId),
        UpdateStatus: formData.UpdateStatus,          // boolean: true/false
        UpdateDate: formData.UpdateDate,
        AdmissionStatus: formData.AdmissionStatus,    // boolean: true/false
        ActiveStatus: formData.ActiveStatus ? "Active" : "Inactive", // ✅ string
        branchId: BRANCH_ID,
      };

      if (mode === "add") {
        await axiosInstance.post("/save-currentstatus", {
          data: [{ ...record, CreatedUser: userId || "admin" }]  // ✅ wrapped in { data: [] }
        });
      }

      if (mode === "edit") {
        await axiosInstance.post(`/update-currentstatus/${selectedRow.CSId}`, {
          data: [{ ...record, ModifiedUser: userId || "admin" }]  // ✅ wrapped in { data: [] }
        });
      }

      showToast.success("Saved successfully");
      fetchData();
      closeModal();

    } catch (err) {
      console.error("Save error:", err.response?.data);
      showToast.error(err.response?.data?.message || "Error saving");
    } finally {
      setIsSaving(false);
    }
  };

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {

    const result = await Swal.fire({
      title: "Delete?",
      icon: "warning",
      showCancelButton: true
    });

    if (!result.isConfirmed) return;

    await axiosInstance.get(`/delete-currentstatus/${row.CSId}`);
    showToast.success("Deleted");
    fetchData();
  };

  /* ================= TABLE ================= */

  const columns = [
    { key: "SNo", label: t("common.table.slNo") },
    { key: "Admno", label: t("student.admissionNo") },
    { key: "AccYear", label: t("academic.accYear") },
    { key: "StandardId", label: t("student.standard") },
    { key: "DivisionId", label: t("student.division") },
    { key: "ActiveStatusText", label: t("status.activeStatus") },
    { key: "UpdateStatus", label: t("status.updateStatus") },
    { key: "AdmissionStatus", label: t("status.admissionStatus") },
    { key: "UpdateDate", label: t("status.updateDate") }
  ];

  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: openEditModal,
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
    }] : []),
  ]

  const filteredData = list.filter(item =>
    Object.values(item).join(" ").toLowerCase().includes(search.toLowerCase())
  );

  /* ================= UI ================= */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("currentStatus.title")}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
        }
        search={{
          placeholder: t("common.search"),
          value: search,
          onChange: setSearch
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredData}
          actions={actions}
          loading={loading}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={t("currentStatus.title")}
        onClose={closeModal}
        onSave={handleSave}
        isSaving={isSaving}
        mode={mode}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Admission No */}
          <div>
            <label className="block text-sm font-semibold mb-1">
              {t("student.admissionNo")}
            </label>
            <TextInput
              value={formData.Admno}
              error={errors.Admno}
              onChange={(e) => handleChange("Admno", e.target.value)}
            />
          </div>

          {/* Academic Year */}
          <div>
            <label className="block text-sm font-semibold mb-1">
              {t("academic.selectAccYear")}
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
              value={formData.AccYear}
              onChange={(e) => handleChange("AccYear", e.target.value)}
            >
              <option value="">{t("academic.selectAccYear")}</option>
              {uniqueByKey(accYears, "AccYear").map((a, index) => (
                <option key={`${a.AccYear}-${index}`} value={a.AccYear}>
                  {a.AccYear}
                </option>
              ))}
            </select>
            {errors.AccYear && <p className="text-red-500 text-xs mt-1">{errors.AccYear}</p>}
          </div>

          {/* Standard */}
          <div>
            <label className="block text-sm font-semibold mb-1">
              {t("student.selectStandard")}
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
              value={formData.StandardId}
              onChange={(e) => handleChange("StandardId", e.target.value)}
            >
              <option value="">{t("student.selectStandard")}</option>
              {uniqueByKey(standards, "StandardId")
                .filter((s) => s.Standard && s.StandardId)
                .map((s, index) => (
                  <option key={`${s.StandardId}-${index}`} value={s.StandardId}>
                    {s.Standard}
                  </option>
                ))}
            </select>
            {errors.StandardId && <p className="text-red-500 text-xs mt-1">{errors.StandardId}</p>}
          </div>

          {/* Division */}
          <div>
            <label className="block text-sm font-semibold mb-1">
              {t("student.selectDivision")}
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
              value={formData.DivisionId}
              onChange={(e) => handleChange("DivisionId", e.target.value)}
            >
              <option value="">{t("student.selectDivision")}</option>
              {uniqueByKey(divisions, "DivisionId").map((d, index) => (
                <option key={`${d.DivisionId}-${index}`} value={d.DivisionId}>
                  {d.Division}
                </option>
              ))}
            </select>
            {errors.DivisionId && <p className="text-red-500 text-xs mt-1">{errors.DivisionId}</p>}
          </div>

          {/* ✅ Consession Type */}
          {/* <div>
            <label className="block text-sm font-semibold mb-1">
              Consession Type
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
              value={formData.ConsessionTypeId}
              onChange={(e) => handleChange("ConsessionTypeId", e.target.value)}
            >
              <option value="">Select Consession Type</option>
              {consessionTypes.map((c, index) => (
                <option key={`${c.ConsessionTypeId}-${index}`} value={c.ConsessionTypeId}>
                  {c.ConsessionType}
                </option>
              ))}
            </select>
            {errors.ConsessionTypeId && <p className="text-red-500 text-xs mt-1">{errors.ConsessionTypeId}</p>}
          </div> */}

          {/* Update Date */}
          <div>
            <label className="block text-sm font-semibold mb-1">
              {t("status.updateDate")}
            </label>
            <input
              type="date"
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
              value={formData.UpdateDate}
              onChange={(e) => handleChange("UpdateDate", e.target.value)}
            />
          </div>

        </div>

        {/* Status Section */}
        <div className="mt-6 border-t pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            {/* Update Status */}
            <label className="flex items-center gap-3 border rounded-lg px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer transition">
              <input
                type="checkbox"
                className="w-5 h-5 accent-blue-600 cursor-pointer"
                checked={formData.UpdateStatus}
                onChange={(e) => handleChange("UpdateStatus", e.target.checked)}
              />
              <span className="text-sm font-medium">
                {t("status.updateStatus")}
              </span>
            </label>

            {/* Admission Status */}
            <label className="flex items-center gap-3 border rounded-lg px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer transition">
              <input
                type="checkbox"
                className="w-5 h-5 accent-blue-600 cursor-pointer"
                checked={formData.AdmissionStatus}
                onChange={(e) => handleChange("AdmissionStatus", e.target.checked)}
              />
              <span className="text-sm font-medium">
                {t("status.admissionStatus")}
              </span>
            </label>

            {/* Active Status */}
            <label className="flex items-center gap-3 border rounded-lg px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer transition">
              <input
                type="checkbox"
                className="w-5 h-5 accent-blue-600 cursor-pointer"
                checked={formData.ActiveStatus}
                onChange={(e) => handleChange("ActiveStatus", e.target.checked)}
              />
              <span className="text-sm font-medium">
                {t("status.activeStatus")}
              </span>
            </label>

          </div>
        </div>
      </Modal>
    </>
  );
};

export default CurrentStatus;