import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import axiosInstance from "../../../../utils/axiosConfig";
import Swal from "sweetalert2";
import { showToast } from "../../../../utils/toast";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { apps } from "../../../../utils/menuData";
import ContentTable from "../../../Common/LayOut/ContentTable";
import Navbar from "../../../Common/Navbar";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";

const BRANCH_ID = 1;

const ExamMarkEntry = () => {
  const { t } = useTranslation();
  const [markEntries, setMarkEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const selectedBranchId =  BRANCH_ID;
  const navigate = useNavigate();
  const userId = useSelector((state) => state.auth.userData?.id);

  const examApp = apps.find((app) => app.nameKey === "apps.exam");
  const menus = examApp?.menus || [];

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('markentry')

  // ── Lookup tables (id → name) ──
  const [examTermMap, setExamTermMap]   = useState({});
  const [examTypeMap, setExamTypeMap]   = useState({});
  const [standardMap, setStandardMap]   = useState({});
  const [divisionMap, setDivisionMap]   = useState({});
  const [subjectMap,  setSubjectMap]    = useState({});
  const [employeeMap, setEmployeeMap]   = useState({});

  /* ── Fetch lookup data ── */
  const fetchLookups = async () => {
    if (!selectedBranchId) return;
    try {
      const safe = (res) => {
        const d = res?.data?.data || res?.data || [];
        return Array.isArray(d) ? d : [];
      };

      const [termRes, typeRes, stdRes, divRes, subRes, empRes] = await Promise.all([
  axiosInstance.post('/ExamTerms', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/ExamTypes', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/standards', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/divisions', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/subjects',  { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
  axiosInstance.post('/employees', { branchId: selectedBranchId, userId: String(userId) }).catch(() => ({ data: [] })),
]);

      // Build id→name maps
      const buildMap = (arr, idKey, labelKey) =>
        arr.reduce((acc, item) => {
          const id = String(item[idKey] || item.id || "");
          acc[id] = item[labelKey] || item.name || id;
          return acc;
        }, {});

      setExamTermMap(buildMap(safe(termRes), "ExamTermId",  "ExamTermName"));
      setExamTypeMap(buildMap(safe(typeRes), "ExamTypeId",  "ExamTypeName"));
      setStandardMap(buildMap(safe(stdRes),  "StandardId",  "Standard"));
      setDivisionMap(buildMap(safe(divRes),  "DivisionId",  "Division"));
      setSubjectMap( buildMap(safe(subRes),  "SubjectId",   "SubjectName"));

      // Employee map needs multiple id key fallbacks
      const empData = safe(empRes);
      const empMap = {};
      empData.forEach((e) => {
        const id = String(e.id || e.employeeId || e.EmployeeId || "");
        empMap[id] = e.employeeName || e.EmployeeName || e.name || id;
      });
      setEmployeeMap(empMap);

    } catch (err) {
      console.error("Lookup fetch error:", err);
    }
  };

  /* ── Fetch mark entries ── */
  const fetchMarkEntries = async () => {
    try {
      setLoading(true);

      const res = await axiosInstance.post('/exam-mark-entry/show-all', { branchId: selectedBranchId, userId: String(userId) });
      console.log("Mark Entry Response:", res.data);
      const raw = res?.data?.data || res?.data || [];
const safeData = Array.isArray(raw) ? raw : [raw].filter(Boolean);

     if (safeData.length === 0) {
  setMarkEntries([]);
  showToast.info("No exam mark entries found");
  return;
}
setMarkEntries(safeData);

    } catch (err) {
      console.error("Fetch ExamMarkEntry ERROR:", err?.response?.data || err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedBranchId) {
      fetchLookups();
      fetchMarkEntries();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBranchId]);

  /* ── Delete ── */
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Delete this Exam Mark Entry?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      const entryId = row.MarkEntryId || row.markEntryId || row.id;
      if (!entryId) { showToast.error("Mark Entry ID not found"); return; }
      await axiosInstance.post(`/exam-mark-entry/delete/${entryId}`);
      showToast.success("Deleted Successfully");
      await fetchMarkEntries();
    } catch (err) {
      console.error("Delete ERROR:", err?.response?.data || err);
      showToast.error("Delete failed");
    } finally {
      setLoading(false);
    }
  };

  /* ── Resolve helpers ── */
  const resolve = (map, id) => map[String(id)] || String(id) || "-";

  /* ── Columns ── */
  const columns = [
    { key: "SNo",          label: "Sl",            width: "50px" },
    { key: "AccYear",      label: "Acc Year",      width: "100px" },
    { key: "ExamTermName", label: "Exam Term",     width: "150px" },
    { key: "ExamTypeName", label: "Exam Type",     width: "150px" },
    { key: "StandardName", label: "Standard",      width: "80px" },
    { key: "DivisionName", label: "Division",      width: "80px" },
    { key: "SubjectName",  label: "Subject",       width: "100px" },
    { key: "EmployeeName", label: "Employee",      width: "120px" },
    { key: "ExamDate",     label: "Exam Date",     width: "150px" },
    { key: "MaxTE",        label: "Max TE",        width: "70px" },
    { key: "MaxCE",        label: "Max CE",        width: "70px" },
    { key: "statusText",   label: "Status",        width: "80px" },
  ];

  /* ── Table data — resolve IDs to names ── */
  const tableData = markEntries.map((item, index) => ({
    ...item,
    SNo:          index + 1,
    ExamTermName: resolve(examTermMap, item.ExamTermId),
    ExamTypeName: resolve(examTypeMap, item.ExamTypeId),
    StandardName: resolve(standardMap, item.StandardId),
    DivisionName: resolve(divisionMap, item.DivisionId),
    SubjectName:  resolve(subjectMap,  item.SubjectId),
    EmployeeName: resolve(employeeMap, item.employeeId),
    ExamDate: item.ExamDate
  ? new Date(item.ExamDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-')
  : "-",
    statusText:   item.Status === true || item.Status === "true" || item.Status === 1 ? "Active" : "Inactive",
  }));

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.exam")}
        subTitle={t("menus.exam.markentry")}
        actionButtons={
          canAdd ? [{ label: t("common.actions.new") || "Add New", icon: <FaPlus size={12} />, onClick: () => navigate("/exam/mark-entry/add") }] : []
        }
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={tableData}
          defaultVisibleColumns={["SNo", "AccYear", "ExamTermName", "ExamTypeName", "StandardName", "SubjectName", "ExamDate", "statusText"]}
          actions={[
            ...(canEdit ? [{
              label: <FaEdit size={16} />,
              tooltip: "Edit",
              className: "text-yellow-600 hover:text-yellow-800",
              onClick: (row) => {
                const entryId = row.MarkEntryId || row.markEntryId || row.id;
                navigate(`/exam/mark-entry/edit/${entryId}`, { state: { markEntryData: row } });
              },
              title: "Edit",
            }] : []),
            ...(canDelete ? [{
              tooltip: "Delete",
              label: <FaTrash size={16} />,
              className: "text-red-600 hover:text-red-800",
              onClick: handleDelete,
              title: "Delete",
            }] : []),
          ]}
          loading={loading}
          emptyMessage="No Exam Mark Entries found"
        />
      </div>
    </>
  );
};

export default ExamMarkEntry;
