import React, { useEffect, useState, useMemo } from "react";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaEdit, FaEye, FaPlus, FaTrash, FaSync } from "react-icons/fa";
import ContentTable from "../../../Common/LayOut/ContentTable";
import Navbar from "../../../Common/Navbar";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import Swal from "sweetalert2";
import { apps } from "../../../../utils/menuData";
import TextInput from '../../../Common/LayOut/Textinput';
import { useSelector } from "react-redux";

const StudentAttendance = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const attendanceApp = apps.find((app) => app.nameKey === "apps.attendance");
  const menus = attendanceApp?.menus || [];

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId   = useSelector((state) => state.auth.userData?.id);
  const usergroupId = useSelector((state) => state.auth.userData?.usergroupId);

  // ── Determine if user is admin (usergroupId === 1) ─────────────────
  const isAdmin = usergroupId === 1;

  // ── Standards from Redux ──────────────────────────────────────────
  const stdDiv = useSelector((state) => state.stdDiv)

  const standardList = useMemo(() => {
    if (isAdmin) {
      // admin: prefer stdDiv.standards (full list); fall back to tutorshipClasses
      if (Array.isArray(stdDiv?.standards) && stdDiv.standards.length > 0)
        return stdDiv.standards
    }
    return Array.isArray(stdDiv?.tutorshipClasses) ? stdDiv.tutorshipClasses : []
  }, [stdDiv, isAdmin])

  const { canAdd, canEdit, canDelete, canView, message,
          loading: permLoading, fetched: permFetched } = usePermission('studentattendance');

  const [allRecords, setAllRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [academicYears, setAcademicYears] = useState([]);

  const getTodayDate = () => new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    AccYear: "",
    StandardId: isAdmin ? "ALL" : "",   // admin gets ALL, teacher gets first assigned
    DivisionId: "",
    date: "", 
  });

  /* ── Fetch AccYear only ──────────────────────────────────────────── */
  const fetchDropdowns = async () => {
    if (!branchId) return;
    try {
      const res = await axiosInstance.post(`/accyears`, { branchId }).catch(() => ({ data: [] }))
      const raw = res?.data?.data || res?.data || []
      const years = Array.isArray(raw) ? raw : []
      setAcademicYears(years)

      if (years.length > 0) {
        // Issue 1 fix: try all common field name variants
        const active = years.find(
          (y) =>
            y.IsActive === true || y.IsActive === 1 ||
            y.isActive === true || y.isActive === 1 ||
            y.status   === true || y.status   === 1
        ) || years[0];

        // Try all common AccYear field variants
        const accYearValue = active?.AccYear || active?.accYear || active?.AcademicYear || active?.year || ""
        if (accYearValue) {
          setFilters((prev) => ({ ...prev, AccYear: accYearValue }))
        }
      }
    } catch (err) {
      console.error("AccYear fetch error:", err?.response?.data || err);
    }
  };

  /* ── Auto-select first standard for teachers (not admin) ─────────── */
  useEffect(() => {
    if (!isAdmin && standardList.length > 0 && !filters.StandardId) {
      const first = standardList[0]
      const firstDivision = first.Division?.[0]
      setFilters((prev) => ({
        ...prev,
        StandardId: String(first.StandardId),
        DivisionId: firstDivision ? String(firstDivision.DivisionId) : "",
      }))
    }
  }, [standardList, isAdmin])

  /* ── Fetch All Records ───────────────────────────────────────────── */
  const fetchAll = async () => {
    if (!branchId) return;
    try {
      setLoading(true);
      const res = await axiosInstance.post(`/StudentAttendanceMaster`, { branchId, userId });
      const data = res?.data?.data || res?.data || [];
      setAllRecords(Array.isArray(data) ? data : []);
      setDataLoaded(true);
    } catch (err) {
      console.error("Fetch records error:", err?.response?.data || err);
      showToast.error("Failed to fetch attendance records");
      setAllRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (branchId) fetchDropdowns() }, [branchId]);
  useEffect(() => { if (branchId) fetchAll() },       [branchId]);

  /* ── Client-side Filter ──────────────────────────────────────────── */
  /* ── Client-side Filter ──────────────────────────────────────────── */
const filtered = useMemo(() => {
  return allRecords.filter((item) => {
    if (filters.AccYear && item.AccYear !== filters.AccYear) return false;

    // ── Use StandardName instead of StandardId ──
    if (filters.StandardId && filters.StandardId !== "ALL") {
      const selectedStd = standardList.find(
        (s) => String(s.StandardId) === String(filters.StandardId)
      );
      if (selectedStd && item.StandardName !== selectedStd.Standard) return false;
    }

    // ── Use DivisionName instead of DivisionId ──
    if (filters.DivisionId && filters.DivisionId !== "ALL") {
      const selectedStd = standardList.find(
        (s) => String(s.StandardId) === String(filters.StandardId)
      );
      const selectedDiv = selectedStd?.Division?.find(
        (d) => String(d.DivisionId) === String(filters.DivisionId)
      );
      if (selectedDiv && item.DivisionName !== selectedDiv.Division) return false;
    }

    if (filters.date && item.date !== filters.date) return false;
    return true;
  });
}, [allRecords, filters, standardList]);
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    const active = academicYears.find(
      (y) => y.IsActive === true || y.IsActive === 1 ||
             y.isActive === true || y.isActive === 1 ||
             y.status   === true || y.status   === 1
    ) || academicYears[0];
    const accYearValue = active?.AccYear || active?.accYear || active?.AcademicYear || ""

    if (isAdmin) {
      setFilters({ AccYear: accYearValue, StandardId: "ALL", DivisionId: "", date: getTodayDate() })
    } else {
      const first = standardList[0]
      const firstDiv = first?.Division?.[0]
      setFilters({
        AccYear:    accYearValue,
        StandardId: first ? String(first.StandardId) : "",
        DivisionId: firstDiv ? String(firstDiv.DivisionId) : "",
        date:       getTodayDate(),
      })
    }
  };

  const handleRefresh = async () => { await fetchAll(); showToast.success("Data refreshed") };

  /* ── CRUD ────────────────────────────────────────────────────────── */
  const handleAdd    = () => navigate("/attendance/student/add");
  const handleEdit   = (row) => navigate(`/attendance/student/edit/${row.StudentattendanceMasterId}`, { state: { attendanceData: row } });
  const handleDelete = async (row) => {
    const result = await Swal.fire({ title: "Are you sure?", text: "Delete this attendance record?", icon: "warning", showCancelButton: true });
    if (!result.isConfirmed) return;
    try {
      setLoading(true);
      await axiosInstance.get(`/delete-StudentAttendanceMaster/${row.StudentattendanceMasterId}`, { userId });
      showToast.success("Deleted successfully");
      setAllRecords((prev) => prev.filter((item) => item.StudentattendanceMasterId !== row.StudentattendanceMasterId));
    } catch (err) {
      console.error("Delete error:", err?.response?.data || err);
      showToast.error("Delete failed");
    } finally {
      setLoading(false);
    }
  };

  /* ── Transform Data ──────────────────────────────────────────────── */
  const transformedData = filtered.map((item, index) => {
    return { ...item, SNo: index + 1,}
  });

  /* ── Issue 2 fix: Division options only from selected standard ────── */
  const divisionOptions = useMemo(() => {
    if (!filters.StandardId || filters.StandardId === "ALL") return []
    return standardList.find(
      (s) => String(s.StandardId) === String(filters.StandardId)
    )?.Division || []
  }, [filters.StandardId, standardList])

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }
  if (!canView) return <NoAccess message={message.view} />;

 const columns = [
  { key: "SNo",          label: "Sl No",        width: "80px"  },
  { key: "date",         label: "Date",          width: "150px" },
  { key: "AccYear",      label: "Academic Year", width: "150px" },
  { key: "StandardName", label: "Class",         width: "120px" }, // ← was StandardId
  { key: "DivisionName", label: "Division",      width: "100px" }, // ← was DivisionId
  { key: "narration",    label: "Narration",     width: "160px" },
];

 const actions = [
  ...(canView   ? [{ label: <FaEye />,   className: "text-blue-600 hover:text-blue-800",   onClick: (row) => navigate(`/attendance/student/view/${row.StudentattendanceMasterId}`, { state: { attendanceData: row } }), title: "View"   }] : []),
  ...(canEdit   ? [{ label: <FaEdit />,  className: "text-yellow-600 hover:text-yellow-800", onClick: handleEdit,   title: "Edit"   }] : []),
  ...(canDelete ? [{ label: <FaTrash />, className: "text-red-600 hover:text-red-800",       onClick: handleDelete, title: "Delete" }] : []),
];

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.attendance") || "Attendance"}
        subTitle={t("menus.attendance.student") || "Student Attendance"}
        actionButtons={canAdd ? [{ label: t("common.actions.new") || "Add New", icon: <FaPlus size={12} />, variant: "primary", onClick: handleAdd }] : []}
      />

      <div className="p-3 pt-4">
        <div className="bg-white rounded-lg shadow-md px-6 py-4 mb-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">{t("common.filters") || "Filters"}</h2>
            {/* {dataLoaded && (
              <span className="text-sm text-gray-500">
                Showing <span className="font-semibold text-blue-600">{filtered.length}</span> of{" "}
                <span className="font-semibold">{allRecords.length}</span> records
              </span>
            )} */}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">

            {/* Academic Year — locked display */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("common.accyear") || "Academic Year"}
              </label>
              <div className="w-full border border-gray-200 rounded px-3 py-2 text-sm bg-gray-50 text-gray-700 cursor-not-allowed select-none">
                {filters.AccYear || "—"}
              </div>
            </div>

            {/* Standard */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("common.class") || "Standard"}
              </label>
              <select
  value={filters.StandardId}
  onChange={(e) => {
    handleFilterChange("StandardId", e.target.value)
    handleFilterChange("DivisionId", "")
  }}
  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
>
  {isAdmin && <option value="ALL">All Standards</option>}  {/* ← ADD */}
  {standardList.map((s) => (
    <option key={s.StandardId} value={s.StandardId}>{s.Standard}</option>
  ))}
</select>
            </div>

            {/* Division — Issue 2: disabled until standard selected */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("common.division") || "Division"}
              </label>
              <select
  value={filters.DivisionId}
  onChange={(e) => handleFilterChange("DivisionId", e.target.value)}
  disabled={!filters.StandardId || filters.StandardId === "ALL"}
  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 disabled:bg-gray-100 disabled:cursor-not-allowed"
>
  {isAdmin && <option value="">All Divisions</option>}  {/* ← ADD */}
  {divisionOptions.map((d) => (
    <option key={d.DivisionId} value={d.DivisionId}>{d.Division}</option>
  ))}
</select>
            </div>

            {/* Date */}
            {/* <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("common.date") || "Date"}
              </label>
              <TextInput
                type="date"
                value={filters.date}
                onChange={(e) => handleFilterChange("date", e.target.value)}
                size="sm"
              />
            </div> */}

            {/* Buttons */}
            <div className="flex items-end gap-2">
              <button onClick={handleRefresh} disabled={loading}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center gap-2 font-medium">
                <FaSync size={13} className={loading ? "animate-spin" : ""} />
                {loading ? "Loading..." : "Refresh"}
              </button>
              <button onClick={handleReset} disabled={loading}
                className="flex-1 bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium">
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <ContentTable
            columns={columns}
            data={transformedData}
            actions={actions}
            loading={loading}
            emptyMessage={
              !dataLoaded ? "Click Refresh to load attendance records"
                : filtered.length === 0 ? "No records match the selected filters" : ""
            }
            defaultVisibleColumns={["SNo", "date", "AccYear", "StandardName", "DivisionName", "narration"]}
            renderCell={(key, row) => {
  if (key === "date") {
    if (!row[key]) return "-";
    return new Date(row[key]).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    }).replace(/ /g, '-');
  }
  return row[key] ?? "-";
}}
          />
        </div>
      </div>
    </>
  );
};

export default StudentAttendance;