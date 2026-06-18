// AccYear.jsx

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector, useDispatch } from "react-redux";

import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import TextInput from "../../../../Common/LayOut/Textinput";
import Modal from "../../../../Common/Modal";
import Swal from "sweetalert2";
import { showToast } from "../../../../../utils/toast";
import { FaEdit, FaTrash } from "react-icons/fa";
import { apps } from "../../../../../utils/menuData";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

// ← Redux actions
import {
  fetchAccYears,
  saveAccYear,
  updateAccYear,
  deleteAccYear,
} from "../../../../../redux/slice/accYearSlice";

const BRANCH_ID = 1;

const AccYear = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  /* ================= REDUX STATE ================= */

  const userId = useSelector((state) => state.auth.userData.id);

  // ← Now from Redux instead of local state
  const { accYears, loading, saving } = useSelector(
  (state) => state.accYear
);

  /* ================= LOCAL STATE (UI only) ================= */

  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mode, setMode] = useState("add");
  const [selectedRow, setSelectedRow] = useState(null);

  const [formData, setFormData] = useState({
    AccYear: "",
    fromDate: "",
    toDate: "",
    status: true,
  });

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];
  const isReadOnly = mode === "view";
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('accyear')

  /* ================= FETCH ON MOUNT ================= */

useEffect(() => {
    dispatch(fetchAccYears({ branchId: BRANCH_ID, userId: Number(userId) }));
  }, [dispatch, userId]);

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode("add");
    setSelectedRow(null);
    setFormData({ AccYear: "", fromDate: "", toDate: "", status: true });
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode("edit");
    setSelectedRow(row);
    setFormData({
      AccYear: row.AccYear,
      fromDate: row.fromDate ? row.fromDate.split("T")[0] : "",
      toDate: row.toDate ? row.toDate.split("T")[0] : "",
      status: row.status === true || row.status === "true" || row.status === 1,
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

    if (!formData.AccYear.trim()) {
      newErrors.AccYear = t("common.validation.required", {
        field: t("accYearPage.form.accYear"),
      });
    }
    if (!formData.fromDate) {
      newErrors.fromDate = t("common.validation.required", {
        field: t("accYearPage.form.fromDate"),
      });
    }
    if (!formData.toDate) {
      newErrors.toDate = t("common.validation.required", {
        field: t("accYearPage.form.toDate"),
      });
    }
    if (formData.fromDate && formData.toDate) {
      if (new Date(formData.fromDate) >= new Date(formData.toDate)) {
        newErrors.toDate = t("accYearPage.validation.toDateMustBeAfterFromDate");
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ================= SAVE (Redux) ================= */

  const handleSave = async () => {
    if (saving) return;
    if (!validateForm()) return;

    try {
      if (mode === "add") {
        await dispatch(
          saveAccYear({
            AccYear: formData.AccYear,
            fromDate: formData.fromDate,
            toDate: formData.toDate,
            status: formData.status,
            branchId: BRANCH_ID,
             CreatedUser: Number(userId),
          })
        ).unwrap();
      }

      if (mode === "edit") {
        await dispatch(
          updateAccYear({
            id: selectedRow.AccYearId,
            payload: {
              AccYear: formData.AccYear,
              fromDate: formData.fromDate,
              toDate: formData.toDate,
              status: formData.status,
              branchId: BRANCH_ID,
              ModifiedUser: Number(userId),
            },
          })
        ).unwrap();
      }

      showToast.success(
        t(
          mode === "add"
            ? "common.messages.addSuccess"
            : "common.messages.updateSuccess",
          { item: t("accYearPage.title") }
        )
      );

      // Re-fetch to sync Redux state
      await dispatch(fetchAccYears({ branchId: BRANCH_ID, userId: Number(userId) }));
      closeModal();
    } catch (err) {
      console.error("Save failed:", err);
      showToast.error(t("common.messages.error"));
    }
  };

  /* ================= DELETE (Redux) ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t("common.confirm.title"),
      text: t("accYearPage.confirm.delete", { item: t("accYearPage.title") }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.close"),
    });

    if (!result.isConfirmed) return;

    try {
      await dispatch(deleteAccYear(row.AccYearId)).unwrap();

      showToast.success(
        t("common.messages.deleteSuccess", { item: t("accYearPage.title") })
      );

      // Re-fetch to ensure sync
      await dispatch(fetchAccYears({ branchId: BRANCH_ID, userId: Number(userId) }));
    } catch (err) {
      console.error("Delete failed:", err);
      showToast.error(t("common.messages.error"));
    }
  };

  /* ================= SEARCH ================= */

  const filteredAccYears = accYears.filter((item) =>
    item.AccYear?.toLowerCase().includes(search.toLowerCase())
  );

  /* ================= TABLE ================= */

  const columns = [
    { key: "SNo", label: t("common.table.slNo"), align: "left", width: "60px" },
    { key: "AccYear", label: t("accYearPage.table.accYear"), align: "left" },
    {
      key: "fromDate",
      label: t("accYearPage.table.fromDate"),
      align: "left",
     
    },
    {
      key: "toDate",
      label: t("accYearPage.table.toDate"),
      align: "left",
     
    },
    { key: "status", label: t("accYearPage.table.status"), align: "left", width: "100px" },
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

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.settings")}
        subTitle={t("accYearPage.title")}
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
          data={filteredAccYears}
          actions={actions}
          loading={loading}
          emptyMessage={t("accYearPage.empty")}
          renderCell={(key, row) => {
            if (key === "status") {
              const isActive =
                row.status === true || row.status === "true" || row.status === 1;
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
            if (key === "fromDate" || key === "toDate") {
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
        isSaving={saving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <div className="space-y-4">
          <TextInput
            label={t("accYearPage.form.accYear")}
            value={formData.AccYear}
            readOnly={isReadOnly}
            required
            error={errors.AccYear}
            onChange={(e) => {
              handleChange("AccYear", e.target.value);
              setErrors((prev) => ({ ...prev, AccYear: "" }));
            }}
          />

          <div className="grid grid-cols-2 gap-4">
  <TextInput
    label={`${t("accYearPage.form.fromDate")} *`}
    type="date"
    value={formData.fromDate}
    disabled={isReadOnly}
    error={errors.fromDate}
    onChange={(e) => {
      handleChange("fromDate", e.target.value);
      setErrors((prev) => ({ ...prev, fromDate: "" }));
    }}
  />
  <TextInput
    label={`${t("accYearPage.form.toDate")} *`}
    type="date"
    value={formData.toDate}
    disabled={isReadOnly}
    error={errors.toDate}
    onChange={(e) => {
      handleChange("toDate", e.target.value);
      setErrors((prev) => ({ ...prev, toDate: "" }));
    }}
  />
</div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="status"
              checked={formData.status}
              disabled={isReadOnly}
              onChange={(e) => handleChange("status", e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label htmlFor="status" className="ml-2 block text-sm text-gray-700">
              {t("accYearPage.form.status")}
            </label>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default AccYear;