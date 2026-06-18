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
import { apps } from "../../../../../utils/menuData";

const BRANCH_ID = 1;

const StudentAttendance = () => {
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

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  /* ================= FORM ================= */

  const [formData, setFormData] = useState({
    date: "",
    AccYear: "",
    narration: "",
    StandardId: "",
    DivisionId: ""
  });

  /* ===== NEW GRID STATE ===== */

  const [attendanceRows, setAttendanceRows] = useState([
    { AdmissionNo: "", status: "Present" }
  ]);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  /* ================= GRID HANDLERS ================= */

  const handleRowChange = (index, field, value) => {
    const updated = [...attendanceRows];
    updated[index][field] = value;
    setAttendanceRows(updated);
  };

  const addRow = () => {
    setAttendanceRows([
      ...attendanceRows,
      { AdmissionNo: "", status: "Present" }
    ]);
  };

  const removeRow = (index) => {
    const updated = attendanceRows.filter((_, i) => i !== index);
    setAttendanceRows(updated);
  };

  /* ================= FETCH MAIN ================= */

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/studentmasters/${BRANCH_ID}`);

      setList(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
  };

  useEffect(() => {
    fetchData();
    fetchDropdowns();
  }, []);

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode("add");
    setErrors({});
    setSelectedRow(null);

    setFormData({
      date: new Date().toISOString().split("T")[0],
      AccYear: "",
      narration: "",
      StandardId: "",
      DivisionId: ""
    });

    setAttendanceRows([{ AdmissionNo: "", status: "Present" }]);
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode("edit");
    setSelectedRow(row);

    setFormData({
      date: row.date || "",
      AccYear: row.AccYear || "",
      narration: row.narration || "",
      StandardId: row.StandardId || "",
      DivisionId: row.DivisionId || ""
    });

    setAttendanceRows([
      {
        AdmissionNo: row.AdmissionNo || "",
        status: row.status || "Present"
      }
    ]);

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.date) newErrors.date = "Date required";
    if (!formData.AccYear) newErrors.AccYear = "Academic Year required";
    if (!formData.StandardId) newErrors.StandardId = "Standard required";
    if (!formData.DivisionId) newErrors.DivisionId = "Division required";

    if (attendanceRows.length === 0) {
      newErrors.AdmissionNo = "Add at least one student";
    }


    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setIsSaving(true);

      const payload = {
        ...formData,
        branchId: BRANCH_ID,
        CreatedUser: userId || "admin",
        StudentAttendanceDetails: attendanceRows
      };

      if (mode === "add") {
        await axiosInstance.post("/save-studentmaster-details", payload);
      }

      if (mode === "edit") {
        await axiosInstance.post(
          `/update-studentmaster/${selectedRow.StudentattendanceMasterId}`,
          { ...payload, ModifiedUser: userId || "admin" }
        );
      }

      showToast.success("Attendance saved successfully");
      fetchData();
      closeModal();
    } catch (err) {
      console.error(err);
      showToast.error("Error saving attendance");
    } finally {
      setIsSaving(false);
    }
  };

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Attendance?",
      icon: "warning",
      showCancelButton: true
    });

    if (!result.isConfirmed) return;

    try {
      await axiosInstance.get(`/delete-studentmaster/${row.StudentattendanceMasterId}`);
      showToast.success("Attendance deleted");
      fetchData();
    } catch {
      showToast.error("Error deleting attendance");
    }
  };

  /* ================= TABLE ================= */

  const columns = [
    { key: "SNo", label: t("common.table.slNo") },
    { key: "date", label: t("common.date") },
    { key: "AccYear", label: t("academic.accYear") },
    { key: "StandardId", label: t("student.standard") },
    { key: "DivisionId", label: t("student.division") },
    // { key: "AdmissionNo", label: "Admission No" },
    // { key: "status", label: "Status" },
    { key: "narration", label: t("common.narration") }
  ];

  const actions = [
    { label: <FaEdit />, className: "text-yellow-600", onClick: openEditModal },
    { label: <FaTrash />, className: "text-red-600", onClick: handleDelete }
  ];

  const filteredData = list.filter((item) =>
    Object.values(item).join(" ").toLowerCase().includes(search.toLowerCase())
  );

  /* ================= UI ================= */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("attendance.studentAttendance")}
        actionButtons={[{ label: t("common.actions.new"), onClick: openAddModal }]}
        search={{
          placeholder: t("common.search"),
          value: search,
          onChange: setSearch
        }}
      />


      <div className=" ">
        <ContentTable
          columns={columns}
          data={filteredData}
          actions={actions}
          loading={loading}
        />
      </div>

      {/* ================= MODAL ================= */}

      <Modal
        isOpen={isModalOpen}
        title={t("attendance.studentAttendance")}
        onClose={closeModal}
        onSave={handleSave}
        isSaving={isSaving}
        mode={mode}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* Date */}
          <div>
            <label>{t("common.date")}</label>
            <TextInput
              type="date"
              value={formData.date}
              error={errors.date}
              onChange={(e) => handleChange("date", e.target.value)}
            />
          </div>

          {/* Academic Details Row */}
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* Academic Year */}
            <div className="flex flex-col">
              <label className="text-sm font-medium mb-1">
                {t("academic.accYear")}
              </label>
              <select
                className={`border rounded px-3 py-2 h-[38px] ${errors.AccYear ? "border-red-500" : ""
                  }`}
                value={formData.AccYear}
                onChange={(e) => handleChange("AccYear", e.target.value)}
              >
                <option value="">{t("academic.selectAccYear")}</option>
                {accYears.map((a, index) => (
                  <option key={`${a.AccYear}-${index}`} value={a.AccYear}>
                    {a.AccYear}
                  </option>
                ))}

              </select>
            </div>

            {/* Standard */}
            <div className="flex flex-col">
              <label className="text-sm font-medium mb-1">
                {t("student.standard")}
              </label>
              <select
                className={`border rounded px-3 py-2 h-[38px] ${errors.StandardId ? "border-red-500" : ""
                  }`}
                value={formData.StandardId}
                onChange={(e) => handleChange("StandardId", e.target.value)}
              >
                <option value="">{t("student.selectStandard")}</option>
                {standards
                  .filter((s) => s.Standard && s.StandardId)
                  .map((s) => (
                    <option key={s.StandardId} value={s.StandardId}>
                      {s.Standard}
                    </option>
                  ))}
              </select>
            </div>

            {/* Division */}
            <div className="flex flex-col">
              <label className="text-sm font-medium mb-1">
                {t("student.division")}
              </label>
              <select
                className={`border rounded px-3 py-2 h-[38px] ${errors.DivisionId ? "border-red-500" : ""
                  }`}
                value={formData.DivisionId}
                onChange={(e) => handleChange("DivisionId", e.target.value)}
              >
                <option value="">{t("student.selectDivision")}</option>
                {divisions.map((d) => (
                  <option key={d.DivisionId} value={d.DivisionId}>
                    {d.Division}
                  </option>
                ))}
              </select>
            </div>

          </div>


          {/* Narration */}
          <div className="md:col-span-2">
            <label>{t("common.narration")}</label>
            <textarea
              className="border rounded px-3 py-2 w-full"
              value={formData.narration}
              onChange={(e) => handleChange("narration", e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </>
  );
};

export default StudentAttendance;
