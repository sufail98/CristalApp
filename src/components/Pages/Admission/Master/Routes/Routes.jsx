import React, { useEffect, useState, useCallback } from 'react'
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

const VehicleRoutes = () => {
  const { t } = useTranslation();

  const [routes, setRoutes] = useState([]);
  const [vehicles, setVehicles] = useState([]);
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
} = usePermission('routes')
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);
  

  const [formData, setFormData] = useState({
    VehicleId: "",
    Route: "",
    Status: false,
  });

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  const isReadOnly = mode === "view";

  /* ================= API ================= */

  const fetchRoutes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.post('/routes', {
        branchId: Number(BRANCH_ID),
        userId: null,
      });
       console.log("Routes API Response:", res);
    console.log("Routes Data:", res.data);
      setRoutes(res.data || []);
    } catch (err) {
      console.error("Error fetching routes:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const fetchVehicles = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/vehicleregisters', {
        branchId: Number(BRANCH_ID),
        userId: null,
      });
      setVehicles(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Error fetching vehicles:", err);
    }
  }, [userId]);

  useEffect(() => {
    fetchRoutes();
    fetchVehicles();
  }, [fetchRoutes, fetchVehicles]);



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
      VehicleId: "",
      Route: "",
      Status: false,
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode("edit");
    setSelectedRow(row);

    setFormData({
      VehicleId: row.VehicleId || "",
      Route: row.Route || "",
      Status:
        row.Status === true ||
        row.Status === "true" ||
        row.Status === 1,
    });

    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.VehicleId) {
      newErrors.VehicleId = t("common.validation.required", {
        field: t("vehicleRoutes.form.vehicle"),
      });
    }

    if (!formData.Route.trim()) {
      newErrors.Route = t("common.validation.required", {
        field: t("vehicleRoutes.form.route"),
      });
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
        VehicleId: Number(formData.VehicleId),
        Route: formData.Route,
        Status: formData.Status,
        branchId: BRANCH_ID,
      };
      console.log("Save Route Payload:", {
  ...payload,
  CreatedUser: null,
});           

      if (mode === "add") {
        const res = await axiosInstance.post("/save-route", {
          ...payload,
          CreatedUser: null,
        });
        console.log("Save Route Response:", res);
        console.log("Save Route Response Data:", res.data);
      }

      if (mode === "edit") {
        await axiosInstance.post(
          `/update-route/${selectedRow.RouteId || selectedRow.id}`,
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
          { item: t("vehicleRoutes.title") }
        )
      );

      await fetchRoutes();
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
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.close"),
    });

    if (!result.isConfirmed) return;

    try {
      await axiosInstance.get(`/delete-route/${row.RouteId || row.id}`);

      showToast.success(
        t("common.messages.deleteSuccess", {
          item: t("vehicleRoutes.title"),
        })
      );

      fetchRoutes();
    } catch (err) {
      showToast.error(t("common.messages.error"));
    }
  };

  /* ================= SEARCH ================= */

  const filteredRoutes = routes.filter((item) => {
    const vehicle = vehicles.find(
      (v) => v.VehicleId === item.VehicleId
    );

    const vehicleNo = vehicle?.VehicleNo?.toLowerCase() || "";
    const routeName = item.Route?.toLowerCase() || "";

    return (
      vehicleNo.includes(search.toLowerCase()) ||
      routeName.includes(search.toLowerCase())
    );
  });

  /* ================= TABLE ================= */

  const columns = [
    { key: "SNo", label: t("common.table.slNo"), width: "60px" },
    { key: "VehicleNo", label: t("vehicleRoutes.table.vehicle") },
    { key: "Route", label: t("vehicleRoutes.table.route") },
    { key: "Status", label: t("common.table.status") },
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

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("vehicleRoutes.title")}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
        }
        search={{
          placeholder: t("common.search"),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className=" ">
        <ContentTable
          columns={columns}
          data={filteredRoutes}
          actions={actions}
          loading={loading}
          renderCell={(key, row) => {
            if (key === "VehicleNo") {
              const vehicle = vehicles.find(
                (v) => v.VehicleId === row.VehicleId
              );
              return vehicle?.VehicleNo || "-";
            }

            if (key === "Status") {
              const active =
                row.Status === true ||
                row.Status === "true" ||
                row.Status === 1;

              return (
                <span
                  className={`px-2 py-1 rounded-full text-xs ${
                    active
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {active
                    ? t("common.status.active")
                    : t("common.status.inactive")}
                </span>
              );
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
            : t("common.actions.edit")
        }
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">
              {t("vehicleRoutes.form.vehicle")} *
            </label>

            <select
              value={formData.VehicleId}
              disabled={isReadOnly}
              onChange={(e) => {
                handleChange("VehicleId", e.target.value);
                setErrors((p) => ({ ...p, VehicleId: "" }));
              }}
              className={`w-full px-3 py-2 border rounded-md ${
                errors.VehicleId ? "border-red-500" : ""
              }`}
            >
              <option value="">
                {t("common.select")} {t("vehicleRoutes.form.vehicle")}
              </option>

              {vehicles.map((v) => (
                <option key={v.VehicleId} value={v.VehicleId}>
                  {v.VehicleNo}
                </option>
              ))}
            </select>

            {errors.VehicleId && (
              <p className="text-red-500 text-sm">
                {errors.VehicleId}
              </p>
            )}
          </div>

          <TextInput
            label={t("vehicleRoutes.form.route")}
            value={formData.Route}
            readOnly={isReadOnly}
            required
            error={errors.Route}
            onChange={(e) => {
              handleChange("Route", e.target.value);
              setErrors((p) => ({ ...p, Route: "" }));
            }}
          />

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={formData.Status}
              disabled={isReadOnly}
              onChange={(e) =>
                handleChange("Status", e.target.checked)
              }
            />
            <label className="ml-2 text-sm">
              {t("common.table.status")}
            </label>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default VehicleRoutes;
