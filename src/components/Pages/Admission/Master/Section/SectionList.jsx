import React, { useEffect, useState, useCallback } from "react";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import Navbar from "../../../../Common/Navbar";
import { useTranslation } from "react-i18next";
import TextInput from "../../../../Common/LayOut/Textinput";
import axiosInstance from "../../../../../utils/axiosConfig";
import { useSelector } from "react-redux";
import { showToast } from "../../../../../utils/toast";
import Swal from "sweetalert2";
import { FaEdit, FaTrash } from "react-icons/fa";
import { apps } from "../../../../../utils/menuData";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import Modal from "../../../../Common/Modal";

const BRANCH_ID = 1; // backend requires branchId

const SectionList = () => {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});

  /* ✅ SEARCH STATE (PAGE OWNED) */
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
} = usePermission('section')
  const [mode, setMode] = useState("add"); // add | view | edit
  const [selectedRow, setSelectedRow] = useState(null);

  const [formData, setFormData] = useState({
    Section: "",
    Prefix: "",
  });

  const { t } = useTranslation();

  const admissionApp = apps.find(app => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  const isReadOnly = mode === "view";

  /* ================= API ================= */

const fetchSections = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.post('/sections', {
        branchId: Number(BRANCH_ID),
        userId: null,
      });
      setSections(res.data?.data || res.data || []);
    } catch (error) {
      console.error("Error fetching sections:", error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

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
    setFormData({ Section: "", Prefix: "" });
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode("edit");
    setSelectedRow(row);
    setFormData({
      Section: row.Section,
      Prefix: row.Prefix,
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return;

    if (!formData.Section.trim()) {
      setErrors({ Section: t("common.validation.required", { field: t("sectionPage.form.section") }) });
      return;
    }

    if (!formData.Prefix.trim()) {
      setErrors({ Prefix: t("common.validation.required", { field: t("sectionPage.form.prefix") }) });
      return;
    }

    setErrors({});

    try {
      setIsSaving(true);

      if (mode === "add") {
        await axiosInstance.post("/save-section", {
          Section: formData.Section,
          Prefix: formData.Prefix,
          branchId: BRANCH_ID,
          CreatedUser: null,
        });
      }

      if (mode === "edit") {
        await axiosInstance.post(
          `/update-section/${selectedRow.SectionId || selectedRow.id}`,
          {
            Section: formData.Section,
            Prefix: formData.Prefix,
            branchId: BRANCH_ID,
            ModifiedUser: null,
          }
        );
      }

      showToast.success(
        t(`sectionPage.toast.${mode === "add" ? "added" : "updated"}`)
      );

      await fetchSections();
      closeModal();
    } catch (err) {
      console.error("Save failed:", err.response?.data || err);
      showToast.error(t("sectionPage.toast.error"));
    } finally {
      setIsSaving(false);
    }
  };

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t("common.confirm.title"),
      text: t("sectionPage.confirm.delete"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.close"),
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await axiosInstance.get(`/delete-section/${row.SectionId || row.id}`);
      await fetchSections();
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= SEARCH FILTER ================= */

  const filteredSections = sections.filter(
    (item) =>
      item.Section?.toLowerCase().includes(search.toLowerCase()) ||
      item.Prefix?.toLowerCase().includes(search.toLowerCase())
  );

  /* ================= TABLE ================= */

  const columns = [
    {
      key: "SNo",
      label: t("common.table.slNo"),
      align: "center",
      width: "80px",
    },
    { key: "Section", label: t("sectionPage.list.columns.section") },
    { key: "Prefix", label: t("sectionPage.list.columns.prefix") },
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
        subTitle={t("sectionPage.title")}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
        }
        /* ✅ SEARCH IN NAVBAR */
        search={{
          placeholder: t("common.search"),
          value: search,
          onChange: setSearch,
        }}
      />

      <div >
        <ContentTable
          columns={columns}
          data={filteredSections}
          actions={actions}
          loading={loading}
          emptyMessage={t("sectionPage.empty")}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={t(`sectionPage.modal.${mode}`)}
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <div className="space-y-4">
          <TextInput
            label={t("sectionPage.form.section")}
            value={formData.Section}
            readOnly={isReadOnly}
            required
            error={errors.Section}
            onChange={(e) => {
              handleChange("Section", e.target.value);
              setErrors((prev) => ({ ...prev, Section: "" }));
            }}
          />

          <TextInput
            label={t("sectionPage.form.prefix")}
            value={formData.Prefix}
            readOnly={isReadOnly}
            required
            error={errors.Prefix}
            onChange={(e) => {
              handleChange("Prefix", e.target.value);
              setErrors((prev) => ({ ...prev, Prefix: "" }));
            }}
          />
        </div>
      </Modal>
    </>
  );
};

export default SectionList;
