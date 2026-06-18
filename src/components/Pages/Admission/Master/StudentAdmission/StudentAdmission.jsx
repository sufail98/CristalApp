import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { FaEdit, FaTrash } from "react-icons/fa";

import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import StudentReportFilter from "./StudentReportFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import useReportExport from "../../../../../hooks/useReportExport";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

/* ─── true when viewport < 768 px (md breakpoint) ─── */
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.innerWidth < 768
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
};

/* ─────────────────────────────────────────────
   Status badge helper (shared between table & card)
───────────────────────────────────────────── */
const statusMap = {
  "TC Not Issued": { bg: "bg-yellow-100", text: "text-yellow-800" },
  "Tc Not Issued": { bg: "bg-yellow-100", text: "text-yellow-800" },
  "Long Leave": { bg: "bg-blue-100", text: "text-blue-800" },
  "TC Issued": { bg: "bg-red-100", text: "text-red-800" },
};

const StatusBadge = ({ value }) => {
  const s = statusMap[value] ?? statusMap["TC Not Issued"];
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
      {value || "TC Not Issued"}
    </span>
  );
};

/* ─────────────────────────────────────────────
   Date formatter
───────────────────────────────────────────── */
const formatDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d)) return "-";
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "short" });
  return `${day} - ${month} - ${d.getFullYear()}`;
};

/* ─────────────────────────────────────────────
   Mobile card — shows key fields from backend
───────────────────────────────────────────── */
const StudentCard = ({ row, onEdit, onDelete, onCanEdit, onCanDelete }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
    {/* Header: Sl + Name + Status */}
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold
                         flex items-center justify-center border border-blue-100">
          {row.SNo}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 text-sm leading-tight truncate">{row.name}</p>
          <p className="text-xs text-gray-500 truncate">{row.admno}</p>
        </div>
      </div>
      <StatusBadge value={row.activestatus} />
    </div>

    {/* Detail grid */}
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Father" value={row.father} />
      <CardField label="Mobile" value={row.mobile} />
      <CardField label="Gender" value={row.gender} />
      <CardField label="Joined" value={row.doj ? formatDate(row.doj) : "—"} />
      <CardField label="Adm Std" value={row.admstandard} />
      <CardField label="Adm Div" value={row.admdivision} />
    </div>

    {/* Actions */}
    <div className="flex gap-2 pt-1 border-t border-gray-100">
      {onCanEdit && (
        <button
          onClick={() => onEdit(row)}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg
                     text-xs font-medium text-yellow-700 bg-yellow-50 hover:bg-yellow-100 transition-colors"
        >
          <FaEdit size={11} /> Edit
        </button>
      )}
      {onCanDelete && (
        <button
          onClick={() => onDelete(row)}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg
                     text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 transition-colors"
        >
          <FaTrash size={11} /> Delete
        </button>
      )}
    </div>
  </div>
);

const CardField = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-gray-400 font-medium uppercase tracking-wide" style={{ fontSize: "10px" }}>
      {label}
    </span>
    <span className="text-gray-700 font-medium truncate">{value || "—"}</span>
  </div>
);

/* ═══════════════════════════════════════════
   Main component
═══════════════════════════════════════════ */
const StudentAdmission = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('admissionReport')
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const defaultVisibleColumns = [
    "SNo",
    "admstandard",
    "admno",
    "name",
    "gender",
    "father",
    "mother",
    "mobile",
    "activestatus",
  ];

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);

  const filteredStudents = useMemo(() => {
    if (!searchQuery) return students;
    const q = searchQuery.toLowerCase();
    return students.filter((s) =>
      [s.name, s.admno, s.father, s.mobile, s.admstandard, s.admdivision]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [students, searchQuery]);

  // Add SNo using index+1
  const numberedStudents = useMemo(
    () => filteredStudents.map((s, i) => ({ ...s, SNo: i + 1 })),
    [filteredStudents]
  );

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  const getTodayDate = () => new Date().toISOString().split("T")[0];

  const [filters, setFilters] = useState({
    accYear: "",
    standardId: "",
    divisionId: "",
    fromDate: getTodayDate(),
    toDate: getTodayDate(),
  });

  const buildPayload = (currentFilters) => ({
    AccYear: currentFilters.accYear || "",
    fromDate: currentFilters.fromDate || "",
    toDate: currentFilters.toDate || "",
    branchId: branchId,
    StandardId: currentFilters.standardId ? Number(currentFilters.standardId) : "",
    DivisionId: currentFilters.divisionId ? Number(currentFilters.divisionId) : "",
  });

  const fetchStudents = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const res = await axiosInstance.post(`/admission-report`, buildPayload(currentFilters));
      console.log("API Response:", res);
console.log("Response Data:", res.data);
      const raw = res.data?.data || res.data || [];
      // Transform backend response to lowercase keys
      setStudents(
        raw.map((item) => ({
          ...Object.keys(item).reduce((acc, key) => {
            acc[key.toLowerCase()] = item[key];
            return acc;
          }, {}),
        }))
      );
    } catch (err) {
      console.error("Error fetching students:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [branchId]);

  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value };
    setFilters(updatedFilters);
    fetchStudents(updatedFilters);
  };

  const handleClearFilters = () => {
    const cleared = {
      accYear: "",
      standardId: "",
      divisionId: "",
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
    };
    setFilters(cleared);
    fetchStudents(cleared);
  };

  const handleNew = () => navigate("/student-admission/new");
  const handleEdit = (row) => navigate(`/student-admission/edit/${row.admissionid || row.id}`);

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t("common.confirm.title"),
      text: t("common.confirm.deleteMessage"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.cancel"),
      confirmButtonColor: "#d33",
    });
    if (!result.isConfirmed) return;
    try {
      await axiosInstance.get(`/delete-studentadmission/${row.admissionid}`);
      showToast.success(t("common.messages.deleteSuccess", { item: t("studentAdmission.title") }));
      fetchStudents();
    } catch (err) {
      showToast.error(t("common.messages.error"));
    }
  };

  /* ── Columns in backend response order ── */
  const columns = [
    { key: "SNo", label: "Sl No", width: "80px", align: "center" },
    { key: "accyear", label: "Academic Year", width: "120px", align: "center" },
    { key: "sectionname", label: "Section", width: "110px", align: "center" },
    { key: "admstandard", label: "Adm Standard", width: "120px", align: "center" },
    { key: "admno", label: "Admission No", width: "130px" },
    { key: "name", label: "Student Name", width: "190px" },
    { key: "gender", label: "Gender", width: "90px", align: "center" },
    { key: "father", label: "Father", width: "150px" },
    { key: "fatheriqamano", label: "Father Iqama No", width: "130px" },
    { key: "fatherpassportno", label: "Father Passport No", width: "140px" },
    { key: "mother", label: "Mother", width: "150px" },
    { key: "mothermobile", label: "Mother Mobile", width: "120px" },
    { key: "motheriqamano", label: "Mother Iqama No", width: "130px" },
    { key: "motherpassportno", label: "Mother Passport No", width: "140px" },
    { key: "dob", label: "Date of Birth", width: "130px", align: "center" },
    { key: "dobinwords", label: "DOB (Words)", width: "220px" },
    { key: "age", label: "Age", width: "70px", align: "center" },
    { key: "placeofbirth", label: "Place of Birth", width: "130px" },
    { key: "guardian", label: "Guardian", width: "120px" },
    { key: "relation", label: "Relation", width: "100px" },
    { key: "occupation", label: "Occupation", width: "120px" },
    { key: "housename", label: "House Name", width: "130px" },
    { key: "place", label: "Place", width: "90px", align: "center" },
    { key: "street", label: "Street", width: "120px" },
    { key: "nationality", label: "Nationality", width: "110px", align: "center" },
    { key: "state", label: "State", width: "90px", align: "center" },
    { key: "district", label: "District", width: "100px", align: "center" },
    { key: "post", label: "Post", width: "90px", align: "center" },
    { key: "landphone", label: "Land Phone", width: "110px" },
    { key: "mobile", label: "Mobile", width: "120px" },
    { key: "email", label: "Email", width: "180px" },
    { key: "bloodgroup", label: "Blood Group", width: "100px", align: "center" },
    { key: "aadharno", label: "Aadhar No", width: "130px" },
    { key: "passportno", label: "Passport No", width: "120px" },
    { key: "passportexpiry", label: "Passport Expiry", width: "130px", align: "center" },
    { key: "iqamano", label: "Iqama No", width: "110px" },
    { key: "iqamaexpiry", label: "Iqama Expiry", width: "120px", align: "center" },
    { key: "religion", label: "Religion", width: "100px", align: "center" },
    { key: "religioncategory", label: "Religion Category", width: "120px", align: "center" },
    { key: "caste", label: "Caste", width: "90px", align: "center" },
    { key: "doj", label: "Date of Joining", width: "130px", align: "center" },
    { key: "admdivision", label: "Adm Division", width: "110px", align: "center" },
    { key: "medium", label: "Medium", width: "90px", align: "center" },
    { key: "firstlang", label: "First Language", width: "110px", align: "center" },
    { key: "secondlang", label: "Second Language", width: "120px", align: "center" },
    { key: "mothertongue", label: "Mother Tongue", width: "120px", align: "center" },
    { key: "pretcno", label: "Pre TC No", width: "100px" },
    { key: "pretcdate", label: "Pre TC Date", width: "120px", align: "center" },
    { key: "pretcschool", label: "Pre TC School", width: "140px" },
    { key: "previousclass", label: "Previous Class", width: "120px" },
    { key: "madrassaadmno", label: "Madrassa Adm No", width: "130px" },
    { key: "madrassastandard", label: "Madrassa Standard", width: "130px", align: "center" },
    { key: "madrassadivision", label: "Madrassa Division", width: "130px", align: "center" },
    { key: "deformity", label: "Deformity", width: "120px" },
    { key: "identitymark1", label: "Identity Mark 1", width: "120px" },
    { key: "identitymark2", label: "Identity Mark 2", width: "120px" },
    { key: "vaccinationdate", label: "Vaccination Date", width: "130px", align: "center" },
    { key: "bankname", label: "Bank Name", width: "130px" },
    { key: "accountno", label: "Account No", width: "130px" },
    { key: "artsschool", label: "Arts School", width: "100px", align: "center" },
    { key: "artsdistrict", label: "Arts District", width: "110px", align: "center" },
    { key: "artsstate", label: "Arts State", width: "100px", align: "center" },
    { key: "artsnational", label: "Arts National", width: "110px", align: "center" },
    { key: "sportsschool", label: "Sports School", width: "120px", align: "center" },
    { key: "sportsdistrict", label: "Sports District", width: "130px", align: "center" },
    { key: "sportsstate", label: "Sports State", width: "120px", align: "center" },
    { key: "sportsnational", label: "Sports National", width: "130px", align: "center" },
    { key: "activestatus", label: "Status", width: "160px", align: "center" },
    { key: "vehicleno", label: "Vehicle No", width: "110px" },
    { key: "route", label: "Route", width: "110px" },
    { key: "boardingpoint", label: "Boarding Point", width: "130px" },
    { key: "fare", label: "Fare", width: "90px", align: "center" },
    { key: "remark", label: "Remark", width: "150px" },
  ];

  

  /* ── renderCell (desktop) ── */
  const renderCell = (key, row) => {
    if (key === "activestatus") {
      return <StatusBadge value={row.activestatus} />;
    }

    // Date fields
    if (
      [
        "dob",
        "doj",
        "passportexpiry",
        "iqamaexpiry",
        "vaccinationdate",
        "pretcdate",
      ].includes(key)
    ) {
      return formatDate(row[key]);
    }

    // Yes/No fields
    if (["artsschool", "artsdistrict", "artsstate", "artsnational", "sportsschool", "sportsdistrict", "sportsstate", "sportsnational"].includes(key)) {
      const isYes = row[key]?.toString().toUpperCase() === "YES";
      return (
        <span className={`px-2 py-1 rounded-full text-xs ${isYes ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
          {isYes ? "Yes" : "No"}
        </span>
      );
    }

    return row[key] ?? "-";
  };

  /* ── Export Columns ── */
  // const exportColumns = [
  //   { key: "SNo", label: "Sl No", align: "center", width: 8 },
  //   { key: "admno", label: "Admission No", align: "left", width: 14 },
  //   { key: "name", label: "Student Name", align: "left", width: 20 },
  //   { key: "father", label: "Father Name", align: "left", width: 18 },
  //   { key: "admstandard", label: "Standard", align: "left", width: 12 },
  //   { key: "admdivision", label: "Division", align: "left", width: 12 },
  //   { key: "gender", label: "Gender", align: "left", width: 10 },
  //   { key: "mobile", label: "Mobile No", align: "left", width: 14 },
  //   { key: "dob", label: "Date of Birth", align: "left", width: 14 },
  // ];

  const getExportOptions = () => {
    const tableDataWithSlNo = numberedStudents.map((item) => ({
      ...item,
      SNo: item.SNo,
    }));
    return {
      fileName: `Admission_Report_${filters.accYear}`,
      title: "Student Admission Report",
      subtitle: `Academic Year: ${filters.accYear}`,
       columns: visibleColumns
        .map((key) => {
          const col = columns.find((c) => c.key === key);
          if (!col) return null;
          return {
            key: col.key,
            label: col.label,
            align: col.align ?? "left",
            width: Math.max(10, Math.round((parseInt(col.width) || 100) / 8)),
          };
        })
        .filter(Boolean),
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!students.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!students.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!students.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  const actions = [
  ...(canEdit ? [{ label: <FaEdit />, className: 'text-yellow-600', onClick: handleEdit }] : []),
  ...(canDelete ? [{ label: <FaTrash />, className: 'text-red-600', onClick: handleDelete }] : []),
]

  const tableMaxHeight = isMobile ? undefined : "calc(100vh - 230px)";

   if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("studentAdmission.title")}
        actionButtons={canAdd ? [
  { label: t('common.actions.new'), onClick: handleNew },
] : []}
        rightSideActionButtons={[
          ...(students.length > 0
            ? [
                {
                  label: "Export Report",
                  variant: "primary",
                  icon: (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),
                  dropdown: [
                    {
                      label: "Excel (.xlsx)",
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-emerald-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: "PDF (.pdf)",
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-red-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: "CSV (.csv)",
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-blue-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      ),
                      onClick: handleExportCsv,
                    },
                  ],
                },
              ]
            : []),
        ]}
      />

      {/* ── Filter ── */}
      <div className="p-3">
        <StudentReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={students.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ══════════ DESKTOP TABLE (hidden on mobile) ══════════ */}
      <div className="hidden md:block">
        <ContentTable
          columns={columns}
          data={numberedStudents}
          actions={actions}
          loading={loading}
          maxHeight={tableMaxHeight}
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={renderCell}
          onVisibleColumnsChange={setVisibleColumns}
        />
      </div>

      {/* ══════════ MOBILE CARD VIEW (hidden on desktop) ══════════ */}
      <div className="block md:hidden pb-20">
        {loading ? (
          /* Skeleton */
          <div className="px-3 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse space-y-3"
              >
                <div className="flex justify-between items-center">
                  <div className="flex gap-2 items-center">
                    <div className="w-7 h-7 rounded-full bg-gray-200" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-32 bg-gray-200 rounded" />
                      <div className="h-2.5 w-20 bg-gray-100 rounded" />
                    </div>
                  </div>
                  <div className="h-5 w-20 bg-gray-200 rounded-full" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4, 5, 6].map((m) => (
                    <div key={m} className="space-y-1">
                      <div className="h-2 w-10 bg-gray-100 rounded" />
                      <div className="h-3 w-24 bg-gray-200 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : numberedStudents.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <p className="text-sm text-gray-500 font-medium">No students found</p>
          </div>
        ) : (
          <>
            {/* Record count */}
            <div className="px-3 pt-1 pb-2">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {numberedStudents.length} student
                {numberedStudents.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Cards */}
            <div className="px-3 space-y-3">
              {numberedStudents.map((row) => (
<StudentCard
                  key={row.admissionid ?? row.SNo}
                  row={row}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onCanEdit={canEdit}
                  onCanDelete={canDelete}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StudentAdmission;