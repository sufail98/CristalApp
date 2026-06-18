import React, { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";

import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import TextInput from "../../../../Common/LayOut/Textinput";
import Dropdown from "../../../../Common/LayOut/Dropdown";
import axiosInstance from "../../../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { showToast } from "../../../../../utils/toast";
import { FaEdit, FaTrash } from "react-icons/fa";
import { apps } from "../../../../../utils/menuData";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import Modal from "../../../../Common/Modal";

const BRANCH_ID = 1;

const VehicleRegister = () => {
  const { t } = useTranslation();

  /* ================= STATE ================= */

  const [vehicles, setVehicles] = useState([]);
  const [vehicleTypes, setVehicleTypes] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [ledgers, setLedgers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState("");

  const userId = useSelector((state) => state.auth.userData?.id);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const { 
  canAdd, 
  canEdit, 
  canDelete, 
  canView, 
  message, 
  loading: permLoading, 
  fetched: permFetched 
} = usePermission('vehicleregister')
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);

  const [formData, setFormData] = useState({
    VehicleNo: "",
    VehicleTypeId: "",
    VehicleRegisterNo: "",
    LedgerId: "",
    StaffId: "",
    NoOfSeat: "",
    Status: true,
    InsuranceStart: "",
    InsuranceEnd: "",
    TaxStart: "",
    TaxEnd: "",
    PollutionStart: "",
    PollutionEnd: "",
  });

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  const isReadOnly = mode === "view";

  /* ================= DROPDOWN OPTIONS ================= */

  const vehicleTypeOptions = vehicleTypes.map((type) => ({
    label: type.VehicleType,
    value: String(type.VehicleTypeId),
  }));

  const employeeOptions = employees.map((emp) => ({
    label: emp.employeeName || emp.name,
    value: String(emp.employeeId || emp.id),
  }));

  const ledgerOptions = ledgers.map((ledger) => ({
    label: `${ledger.ledgerCode} - ${ledger.ledgerName}`,
    value: String(ledger.ledgerId),
  }));

  /* ================= API ================= */

  const fetchVehicles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.post('/vehicleregisters', {
        branchId: Number(BRANCH_ID),
        userId: null,
      });
      setVehicles(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Error fetching vehicles:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const fetchVehicleTypes = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/vehicletypes', {
        branchId: Number(BRANCH_ID),
        userId: null,
      });
      setVehicleTypes(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Error fetching vehicle types:", err);
    }
  }, [userId]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/employees', {
        branchId: Number(BRANCH_ID),
        userId: null,
      });
      setEmployees(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Error fetching employees:", err);
    }
  }, [userId]);

  const fetchLedgers = useCallback(async () => {
    try {
      const res = await axiosInstance.post("/account-ledgers", {
        group_ids: [5, 6, 28, 29],
        branchId: BRANCH_ID,
        userId: null,
      });
      setLedgers(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Error fetching ledgers:", err);
    }
  }, [userId]);

  useEffect(() => {
    fetchVehicles();
    fetchVehicleTypes();
    fetchEmployees();
    fetchLedgers();
  }, [fetchVehicles, fetchVehicleTypes, fetchEmployees, fetchLedgers]);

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
    setSelectedRow(null);
    setFormData({
      VehicleNo: "",
      VehicleTypeId: "",
      VehicleRegisterNo: "",
      LedgerId: "",
      StaffId: "",
      NoOfSeat: "",
      Status: true,
      InsuranceStart: "",
      InsuranceEnd: "",
      TaxStart: "",
      TaxEnd: "",
      PollutionStart: "",
      PollutionEnd: "",
    });
    setErrors({});
    setIsModalOpen(true);
  };

 const openEditModal = async (row) => {
  setMode("edit");
  setSelectedRow(row);
  setErrors({});
  setIsModalOpen(true);

  try {
    setLoading(true);

    // ✅ Correct endpoint — GET by ID
    const res = await axiosInstance.get(
      `/vehicleregister-byid/${row.VehicleId || row.id}`
    );
    const data = res.data?.data || res.data;

    setFormData({
      VehicleNo: data.VehicleNo || "",
      VehicleTypeId: data.VehicleTypeId ? String(data.VehicleTypeId) : "",
      VehicleRegisterNo: data.VehicleRegisterNo || "",
      LedgerId: data.LedgerId ? String(data.LedgerId) : "",
      StaffId: data.StaffId ? String(data.StaffId) : "",
      NoOfSeat: data.NoOfSeat || "",
      Status: data.Status === true || data.Status === 1,
      InsuranceStart: data.InsuranceStart ? formatDateForInput(data.InsuranceStart) : "",
      InsuranceEnd: data.InsuranceEnd ? formatDateForInput(data.InsuranceEnd) : "",
      TaxStart: data.TaxStart ? formatDateForInput(data.TaxStart) : "",
      TaxEnd: data.TaxEnd ? formatDateForInput(data.TaxEnd) : "",
      PollutionStart: data.PollutionStart ? formatDateForInput(data.PollutionStart) : "",
      PollutionEnd: data.PollutionEnd ? formatDateForInput(data.PollutionEnd) : "",
    });
  } catch (err) {
    console.error("Error fetching vehicle detail:", err);
    showToast.error(t("common.messages.error"));
  } finally {
    setLoading(false);
  }
};

  const closeModal = () => setIsModalOpen(false);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  /* ================= HELPER ================= */

  const formatDateForInput = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toISOString().split("T")[0];
  };

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.VehicleNo.trim()) {
      newErrors.VehicleNo = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.vehicleNo"),
      });
    }

    if (!formData.VehicleTypeId) {
      newErrors.VehicleTypeId = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.vehicleType"),
      });
    }

    if (!formData.VehicleRegisterNo.trim()) {
      newErrors.VehicleRegisterNo = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.vehicleRegisterNo"),
      });
    }

    if (!formData.StaffId) {
      newErrors.StaffId = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.staffId"),
      });
    }

    if (!formData.LedgerId) {
      newErrors.LedgerId = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.ledgerId"),
      });
    }

    if (!formData.NoOfSeat) {
      newErrors.NoOfSeat = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.noOfSeat"),
      });
    } else if (isNaN(formData.NoOfSeat) || Number(formData.NoOfSeat) <= 0) {
      newErrors.NoOfSeat = t("common.validation.invalidNumber");
    }

    if (!formData.InsuranceStart) {
      newErrors.InsuranceStart = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.insuranceStart"),
      });
    }

    if (!formData.InsuranceEnd) {
      newErrors.InsuranceEnd = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.insuranceEnd"),
      });
    }

    if (formData.InsuranceStart && formData.InsuranceEnd) {
      if (
        new Date(formData.InsuranceStart) >= new Date(formData.InsuranceEnd)
      ) {
        newErrors.InsuranceEnd = t("common.validation.endDateAfterStart");
      }
    }

    if (!formData.TaxStart) {
      newErrors.TaxStart = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.taxStart"),
      });
    }

    if (!formData.TaxEnd) {
      newErrors.TaxEnd = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.taxEnd"),
      });
    }

    if (formData.TaxStart && formData.TaxEnd) {
      if (new Date(formData.TaxStart) >= new Date(formData.TaxEnd)) {
        newErrors.TaxEnd = t("common.validation.endDateAfterStart");
      }
    }

    if (!formData.PollutionStart) {
      newErrors.PollutionStart = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.pollutionStart"),
      });
    }

    if (!formData.PollutionEnd) {
      newErrors.PollutionEnd = t("common.validation.required", {
        field: t("vehicleRegisterPage.form.pollutionEnd"),
      });
    }

    if (formData.PollutionStart && formData.PollutionEnd) {
      if (
        new Date(formData.PollutionStart) >= new Date(formData.PollutionEnd)
      ) {
        newErrors.PollutionEnd = t("common.validation.endDateAfterStart");
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return;

    if (!validateForm()) return;

    try {
      setIsSaving(true);

      const payload = {
        VehicleNo: formData.VehicleNo,
        VehicleTypeId: Number(formData.VehicleTypeId),
        VehicleRegisterNo: formData.VehicleRegisterNo,
        LedgerId: Number(formData.LedgerId),
        StaffId: Number(formData.StaffId),
        NoOfSeat: Number(formData.NoOfSeat),
        Status: formData.Status,
        InsuranceStart: formData.InsuranceStart,
        InsuranceEnd: formData.InsuranceEnd,
        TaxStart: formData.TaxStart,
        TaxEnd: formData.TaxEnd,
        PollutionStart: formData.PollutionStart,
        PollutionEnd: formData.PollutionEnd,
        branchId: BRANCH_ID,
      };

      if (mode === "add") {
        await axiosInstance.post("/save-vehicleregister", {
          ...payload,
          CreatedUser: null,
        });
      }

      if (mode === "edit") {
        await axiosInstance.post(
          `/update-vehicleregister/${selectedRow.VehicleId || selectedRow.id}`,
          {
            ...payload,
            ModifiedUser: null,
          }
        );
      }

      showToast.success(
        t(
          mode === "add"
            ? "common.messages.addSuccess"
            : "common.messages.updateSuccess",
          { item: t("vehicleRegisterPage.title") }
        )
      );

      await fetchVehicles();
      closeModal();
    } catch (err) {
      console.error("Save failed:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setIsSaving(false);
    }
  };

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t("common.confirm.title"),
      text: t("vehicleRegisterPage.confirm.delete", {
        item: t("vehicleRegisterPage.title"),
      }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.close"),
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await axiosInstance.get(
        `/delete-vehicleregister/${row.VehicleId || row.id}`
      );

      showToast.success(
        t("common.messages.deleteSuccess", {
          item: t("vehicleRegisterPage.title"),
        })
      );

      await fetchVehicles();
    } catch (err) {
      console.error("Delete failed:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  /* ================= SEARCH ================= */

  const filteredVehicles = vehicles.filter(
    (item) =>
      item.VehicleNo?.toLowerCase().includes(search.toLowerCase()) ||
      item.VehicleRegisterNo?.toLowerCase().includes(search.toLowerCase())
  );

  /* ================= TABLE ================= */

  const columns = [
    {
      key: "SNo",
      label: t("common.table.slNo"),
      align: "left",
      width: "60px",
    },
    {
      key: "VehicleNo",
      label: t("vehicleRegisterPage.table.vehicleNo"),
      align: "left",
    },
    {
      key: "VehicleRegisterNo",
      label: t("vehicleRegisterPage.table.registerNo"),
      align: "left",
    },
    {
      key: "NoOfSeat",
      label: t("vehicleRegisterPage.table.seats"),
      align: "center",
      width: "80px",
    },
    {
      key: "InsuranceEnd",
      label: t("vehicleRegisterPage.table.insuranceEnd"),
      align: "left",
    },
    {
      key: "TaxEnd",
      label: t("vehicleRegisterPage.table.taxEnd"),
      align: "left",
    },
    {
      key: "PollutionEnd",
      label: t("vehicleRegisterPage.table.pollutionEnd"),
      align: "left",
    },
    {
      key: "Status",
      label: t("vehicleRegisterPage.table.status"),
      align: "left",
      width: "100px",
    },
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

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("vehicleRegisterPage.title")}
actionButtons={
  canAdd ? [{ label: t("common.actions.new"), onClick: openAddModal }] : []
}
        search={{
          placeholder: t("common.search"),
          value: search,
          onChange: setSearch,
        }}
      />

      <div>
        <ContentTable
          columns={columns}
          data={filteredVehicles}
          actions={actions}
          loading={loading}
          emptyMessage={t("vehicleRegisterPage.empty")}
          renderCell={(key, row) => {
            if (key === "Status") {
              const isActive =
                row.Status === true ||
                row.Status === "true" ||
                row.Status === 1;

              return (
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    isActive
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {isActive ? "Active" : "Inactive"}
                </span>
              );
            }
            if (key === "InsuranceEnd" || key === "TaxEnd" || key === "PollutionEnd") {
  if (!row[key]) return "-";
  const date = new Date(row[key]);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  }).replace(/ /g, '-');
}
            return row[key] ?? "-";
          }}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={
          mode === "add"
            ? t("common.actions.new")
            : mode === "edit"
              ? t("common.actions.edit")
              : t("common.actions.view")
        }
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
        width="max-w-6xl"
      >
        <div
          className="overflow-y-auto px-1"
          style={{ maxHeight: "calc(95vh - 130px)" }}
        >
          <div className="space-y-1">
            {/* ── Vehicle Information ── */}
            <div className="border-b pb-2">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <TextInput
                  label={t("vehicleRegisterPage.form.vehicleNo")}
                  value={formData.VehicleNo}
                  readOnly={isReadOnly}
                  required
                  error={errors.VehicleNo}
                  placeholder="e.g., KL-07-AB-1234"
                  onChange={(e) => {
                    handleChange("VehicleNo", e.target.value);
                    setErrors((prev) => ({ ...prev, VehicleNo: "" }));
                  }}
                />

                <Dropdown
                  label={t("vehicleRegisterPage.form.vehicleType")}
                  options={vehicleTypeOptions}
                  value={formData.VehicleTypeId}
                  disabled={isReadOnly}
                  required
                  searchable
                  error={errors.VehicleTypeId}
                  placeholder="Select Vehicle Type"
                  onChange={(val) => {
                    handleChange("VehicleTypeId", val);
                    setErrors((prev) => ({ ...prev, VehicleTypeId: "" }));
                  }}
                />

                <TextInput
                  label={t("vehicleRegisterPage.form.vehicleRegisterNo")}
                  value={formData.VehicleRegisterNo}
                  readOnly={isReadOnly}
                  required
                  error={errors.VehicleRegisterNo}
                  placeholder="e.g., REG-5566"
                  onChange={(e) => {
                    handleChange("VehicleRegisterNo", e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      VehicleRegisterNo: "",
                    }));
                  }}
                />

                <Dropdown
                  label={t("vehicleRegisterPage.form.staffId")}
                  options={employeeOptions}
                  value={formData.StaffId}
                  disabled={isReadOnly}
                  searchable
                  error={errors.StaffId}
                  placeholder="Select Staff"
                  onChange={(val) => {
                    handleChange("StaffId", val);
                    setErrors((prev) => ({ ...prev, StaffId: "" }));
                  }}
                />

                <Dropdown
                  label={t("vehicleRegisterPage.form.ledgerId")}
                  options={ledgerOptions}
                  value={formData.LedgerId}
                  disabled={isReadOnly}
                  required
                  searchable
                  error={errors.LedgerId}
                  placeholder="Select Ledger"
                  onChange={(val) => {
                    handleChange("LedgerId", val);
                    setErrors((prev) => ({ ...prev, LedgerId: "" }));
                  }}
                />

                <TextInput
                  label={t("vehicleRegisterPage.form.noOfSeat")}
                  value={formData.NoOfSeat}
                  readOnly={isReadOnly}
                  required
                  type="number"
                  error={errors.NoOfSeat}
                  placeholder="e.g., 45"
                  onChange={(e) => {
                    handleChange("NoOfSeat", e.target.value);
                    setErrors((prev) => ({ ...prev, NoOfSeat: "" }));
                  }}
                />
              </div>
            </div>

            {/* ── Insurance Section ── */}
            <div className="border-b pb-2">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {t("vehicleRegisterPage.sections.insurance")}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <TextInput
                  label={t("vehicleRegisterPage.form.insuranceStart")}
                  type="date"
                  value={formData.InsuranceStart}
                  readOnly={isReadOnly}
                  required
                  error={errors.InsuranceStart}
                  onChange={(e) => {
                    handleChange("InsuranceStart", e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      InsuranceStart: "",
                    }));
                  }}
                />

                <TextInput
                  label={t("vehicleRegisterPage.form.insuranceEnd")}
                  type="date"
                  value={formData.InsuranceEnd}
                  readOnly={isReadOnly}
                  required
                  error={errors.InsuranceEnd}
                  onChange={(e) => {
                    handleChange("InsuranceEnd", e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      InsuranceEnd: "",
                    }));
                  }}
                />
              </div>
            </div>

            {/* ── Tax Section ── */}
            <div className="border-b pb-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {t("vehicleRegisterPage.sections.tax")}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TextInput
                  label={t("vehicleRegisterPage.form.taxStart")}
                  type="date"
                  value={formData.TaxStart}
                  readOnly={isReadOnly}
                  required
                  error={errors.TaxStart}
                  onChange={(e) => {
                    handleChange("TaxStart", e.target.value);
                    setErrors((prev) => ({ ...prev, TaxStart: "" }));
                  }}
                />

                <TextInput
                  label={t("vehicleRegisterPage.form.taxEnd")}
                  type="date"
                  value={formData.TaxEnd}
                  readOnly={isReadOnly}
                  required
                  error={errors.TaxEnd}
                  onChange={(e) => {
                    handleChange("TaxEnd", e.target.value);
                    setErrors((prev) => ({ ...prev, TaxEnd: "" }));
                  }}
                />
              </div>
            </div>

            {/* ── Pollution Section ── */}
            <div className="border-b pb-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {t("vehicleRegisterPage.sections.pollution")}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TextInput
                  label={t("vehicleRegisterPage.form.pollutionStart")}
                  type="date"
                  value={formData.PollutionStart}
                  readOnly={isReadOnly}
                  required
                  error={errors.PollutionStart}
                  onChange={(e) => {
                    handleChange("PollutionStart", e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      PollutionStart: "",
                    }));
                  }}
                />

                <TextInput
                  label={t("vehicleRegisterPage.form.pollutionEnd")}
                  type="date"
                  value={formData.PollutionEnd}
                  readOnly={isReadOnly}
                  required
                  error={errors.PollutionEnd}
                  onChange={(e) => {
                    handleChange("PollutionEnd", e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      PollutionEnd: "",
                    }));
                  }}
                />
              </div>
            </div>

            {/* ── Status ── */}
            <div className="flex items-center pt-2">
              <input
                type="checkbox"
                id="status"
                checked={formData.Status}
                disabled={isReadOnly}
                onChange={(e) =>
                  handleChange("Status", e.target.checked)
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
              />
              <label
                htmlFor="status"
                className="ml-2 block text-sm text-gray-700"
              >
                {t("vehicleRegisterPage.form.status")}
              </label>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default VehicleRegister;