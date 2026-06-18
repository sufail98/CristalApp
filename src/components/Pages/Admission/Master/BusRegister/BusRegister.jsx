import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import TextInput from "../../../../Common/LayOut/Textinput";
import Modal from "../../../../Common/Modal";

import axiosInstance from "../../../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { showToast } from "../../../../../utils/toast";
import { FaEdit, FaTrash } from "react-icons/fa";
import { apps } from "../../../../../utils/menuData";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1;

const BusRegister = () => {
  const { t } = useTranslation();
  const userId = useSelector((state) => state.auth.userData?.id);

  const [busList, setBusList] = useState([]);

  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
 // const [boardingPoints, setBoardingPoints] = useState([]);//
  const [accYears, setAccYears] = useState([]);
  const [standards, setStandards] = useState([]); 
  const [divisions, setDivisions] = useState([]);

  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  const isReadOnly = mode === "view";
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('vehicleregister')

  const [formData, setFormData] = useState({
    AdmNo: "",
    VehicleId: "",
    RouteId: "",
   // BoardingPointId: "",//
    DOJ: "",
    Fare: "",
    Remark: "",
    Status: true,
    AccYear: "",
    StandardId: "",
    DivisionId: "",
  });

  /* ================= FETCH MAIN ================= */

  const fetchBusRegister = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/busregister/${BRANCH_ID}`);
      setBusList(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= FETCH DROPDOWNS SAFE ================= */

  const safeFetch = async (url, setter) => {
    try {
      const res = await axiosInstance.get(url);
      setter(res.data?.data || res.data || []);
    } catch {
      setter([]);
    }
  };

  const fetchDropdowns = async () => {
    await safeFetch(`/vehicleregisters/${BRANCH_ID}`, setVehicles);
    await safeFetch(`/routes/${BRANCH_ID}`, setRoutes);

    // fallback naming variations
   // await safeFetch(`/boardingpoints/${BRANCH_ID}`, setBoardingPoints);//
   // if (!boardingPoints.length)
   //   await safeFetch(`/boardingpoint/${BRANCH_ID}`, setBoardingPoints);//

    // Fetch AccYears with fallback
    try {
      const res = await axiosInstance.get(`/accyears/${BRANCH_ID}`);
      const accData = res.data?.data || res.data || [];
      setAccYears(accData);
      if (!accData.length) {
        const fallbackRes = await axiosInstance.get(`/accyear`);
        setAccYears(fallbackRes.data?.data || fallbackRes.data || []);
      }
    } catch {
      setAccYears([]);
    }

    // Fetch Standards with fallback
    try {
      const res = await axiosInstance.get(`/standards/${2}`);
      const stdData = res.data?.data || res.data || [];
      setStandards(stdData);
      if (!stdData.length) {
        const fallbackRes = await axiosInstance.get(`/standard`);
        setStandards(fallbackRes.data?.data || fallbackRes.data || []);
      }
    } catch {
      setStandards([]);
    }

    await safeFetch(`/divisions/${BRANCH_ID}`, setDivisions);
  };

  useEffect(() => {
    fetchBusRegister();
    fetchDropdowns();
  }, []);

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode("add");
    setSelectedRow(null);
    setErrors({});
    setFormData({
      AdmNo: "",
      VehicleId: "",
      RouteId: "",
     // BoardingPointId: "",//
      DOJ: "",
      Fare: "",
      Remark: "",
      Status: true,
      AccYear: "",
      StandardId: "",
      DivisionId: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode("edit");
    setSelectedRow(row);

    setFormData({
      AdmNo: row.AdmNo || "",
      VehicleId: row.VehicleId || "",
      RouteId: row.RouteId || "",
      //BoardingPointId: row.BoardingPointId || "",//
      DOJ: row.DOJ || "",
      Fare: row.Fare || "",
      Remark: row.Remark || "",
      Status: row.Status,
      AccYear: row.AccYear || "",
      StandardId: row.StandardId || "",
      DivisionId: row.DivisionId || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.AdmNo) newErrors.AdmNo = "Admission No required";
    if (!formData.VehicleId) newErrors.VehicleId = "Vehicle required";
    if (!formData.RouteId) newErrors.RouteId = "Route required";
   // if (!formData.BoardingPointId)//
   //   newErrors.BoardingPointId = "Boarding Point required";//
    if (!formData.AccYear) newErrors.AccYear = "AccYear required";
    if (!formData.StandardId)
    newErrors.StandardId = "Standard required";
    if (!formData.DivisionId)
      newErrors.DivisionId = "Division required";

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
        BoardingPointId: null,
        Fare: formData.Fare ? parseFloat(formData.Fare) : null,
      };

      if (mode === "add") {
        await axiosInstance.post("/save-busregister", {
          ...payload,
          CreatedUser: userId || "admin",
        });
      }

      if (mode === "edit") {
        await axiosInstance.post(
          `/update-busregister/${selectedRow.BusRegisterId}`,
          {
            ...payload,
            ModifiedUser: userId || "admin",
          }
        );
      }

      showToast.success("Saved successfully");
      fetchBusRegister();
      closeModal();
    } catch {
      showToast.error("Error saving");
    } finally {
      setIsSaving(false);
    }
  };

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete?",
      icon: "warning",
      showCancelButton: true,
    });

    if (!result.isConfirmed) return;

    await axiosInstance.get(`/delete-busregister/${row.BusRegisterId}`);
    showToast.success("Deleted");
    fetchBusRegister();
  };

  /* ================= SEARCH ================= */

  const filteredData = busList.filter((item) =>
    Object.values(item)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  /* ================= TABLE ================= */

 const columns = [
  { key: "SNo", label: t("common.table.slNo") },
  { key: "AdmNo", label: t("student.admissionNo") },
  { key: "Vehicle", label: t("transport.vehicle") },
  { key: "StandardId", label: t("student.class") },
  { key: "DivisionId", label: t("student.division") },
  { key: "Route", label: t("transport.route") },
  //  { key: "BoardingPoint", label: "Boarding Point" },//
    { key: "DOJ", label: t("common.table.doj") },
  { key: "Fare", label: t("transport.fare") },
  { key: "Remark", label: t("common.table.remark") },
];
const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: "text-yellow-600 hover:text-yellow-800",
    onClick: openEditModal,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: "text-red-600 hover:text-red-800",
    onClick: handleDelete,
  }] : []),
]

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

  /* ================= UI ================= */

  return (
    <>
      <Navbar
  menus={menus}
  pageTitle={t("apps.admission")}
  subTitle={t("busRegister.title")}
  actionButtons={canAdd ? [{ label: t("common.actions.new"), onClick: openAddModal }] : []}
  search={{
    placeholder: t("common.search"),
    value: search,
    onChange: setSearch,
  }}
/>


      <div className="">
        <ContentTable
          columns={columns}
          data={filteredData}
          actions={actions}
          loading={loading}
          renderCell={(key, row) => {
            if (key === "Vehicle") {
              const vehicle = vehicles.find((v) => v.VehicleId === row.VehicleId);
              return vehicle?.VehicleNo || "-";
            }
            if (key === "Route") {
              const route = routes.find((r) => r.RouteId === row.RouteId);
              return route?.Route || "-";
            }
            return row[key] ?? "-";
          }}
        />
      </div>

      {/* ================= MODAL ================= */}

     <Modal
  isOpen={isModalOpen}
  title={t("busRegister.title")}
  onClose={closeModal}
  onSave={handleSave}
  isSaving={isSaving}
  mode={mode}
>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

    {/* Admission No */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("student.admissionNo")}</label>
      <TextInput
        value={formData.AdmNo}
        error={errors.AdmNo}
        onChange={(e) => handleChange("AdmNo", e.target.value)}
      />
    </div>

    {/* Vehicle */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("transport.selectVehicle")}</label>
      <select
        className="border rounded px-3 py-2"
        value={formData.VehicleId}
        onChange={(e) => handleChange("VehicleId", e.target.value)}
      >
        <option value="">{t("transport.selectVehicle")}</option>
        {vehicles.map((v) => (
          <option key={v.VehicleId} value={v.VehicleId}>
            {v.VehicleNo}
          </option>
        ))}
      </select>
      {errors.VehicleId && (
        <span className="text-red-500 text-xs">{errors.VehicleId}</span>
      )}
    </div>

    {/* Route */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("transport.selectRoute")}</label>
      <select
        className="border rounded px-3 py-2"
        value={formData.RouteId}
        onChange={(e) => handleChange("RouteId", e.target.value)}
      >
        <option value="">{t("transport.selectRoute")}</option>
        {routes.map((r) => (
          <option key={r.RouteId} value={r.RouteId}>
            {r.Route}
          </option>
        ))}
      </select>
      {errors.RouteId && (
        <span className="text-red-500 text-xs">{errors.RouteId}</span>
      )}
    </div>

    {/* DOJ */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("common.doj")}</label>
      <TextInput
        type="date"
        value={formData.DOJ}
        onChange={(e) => handleChange("DOJ", e.target.value)}
      />
    </div>

    {/* Fare */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1"><label className="text-sm font-medium mb-1">
  {t("transport.fare")}
</label>
</label>
      <TextInput
        value={formData.Fare}
        onChange={(e) => handleChange("Fare", e.target.value)}
      />
    </div>

    {/* Remark */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("common.remark")}</label>
      <TextInput
        value={formData.Remark}
        onChange={(e) => handleChange("Remark", e.target.value)}
      />
    </div>

    {/* Acc Year */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("academic.accYear")}</label>
      <select
        className="border rounded px-3 py-2"
        value={formData.AccYear}
        onChange={(e) => handleChange("AccYear", e.target.value)}
      >
        <option value="">{t("academic.selectAccYear")}</option>
        {accYears.map((a, index) => (
          <option
            key={`${a.AccYear || a.id}-${index}`}
            value={a.AccYear || a.id}
          >
            {a.AccYear || a.YearName}
          </option>
        ))}
      </select>
      {errors.AccYear && (
        <span className="text-red-500 text-xs">{errors.AccYear}</span>
      )}
    </div>

    {/* Standard */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("student.standard")}</label>
      <select
        className="border rounded px-3 py-2"
        value={formData.StandardId}
        onChange={(e) => handleChange("StandardId", e.target.value)}
      >
        <option value="">{t("student.selectStandard")}</option>
        {standards
  .filter((s) => s.Standard && s.StandardId) // removes blank/null values
  .map((s) => (
    <option key={s.StandardId} value={s.StandardId}>
      {s.Standard}
    </option>
))}

      </select>
      {errors.StandardId && (
        <span className="text-red-500 text-xs">{errors.StandardId}</span>
      )}
    </div>

    {/* Division */}
    <div className="flex flex-col">
      <label className="text-sm font-medium mb-1">{t("student.division")}</label>
      <select
        className="border rounded px-3 py-2"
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
      {errors.DivisionId && (
        <span className="text-red-500 text-xs">{errors.DivisionId}</span>
      )}
    </div>

  </div>
</Modal>

    </>
  );
};

export default BusRegister;
