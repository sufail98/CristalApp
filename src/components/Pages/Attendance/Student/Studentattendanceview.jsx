import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { FaTimes } from "react-icons/fa";
import Navbar from "../../../Common/Navbar";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";
import { apps } from "../../../../utils/menuData";

/* ── Read-only label+value field ── */
const ReadOnlyField = ({ label, value }) => (
  <div className="flex flex-col">
    <label className="text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide">
      {label}
    </label>
    <div className="border border-gray-200 rounded px-2 py-1.5 text-sm bg-gray-50 text-gray-800 min-h-[34px]">
      {value || <span className="text-gray-400">—</span>}
    </div>
  </div>
);

const StudentAttendanceView = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const attendanceData = location.state?.attendanceData || null;

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId = useSelector((state) => state.auth.userData?.id);

  // Redux standards
  const stdDiv = useSelector((state) => state.stdDiv);
  const standardList = Array.isArray(stdDiv?.standards)
    ? stdDiv.standards
    : Array.isArray(stdDiv?.tutorshipClasses)
    ? stdDiv.tutorshipClasses
    : [];

  const attendanceApp = apps.find((app) => app.nameKey === "apps.attendance");
  const menus = attendanceApp?.menus || [];

  const {
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("studentattendance");

  const [masterData, setMasterData] = useState(null);
  const [details, setDetails] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  /* ── Fetch ── */
  useEffect(() => {
    if (!permFetched || !canView) return; // ✅ guard inside effect

    const load = async () => {
      try {
        setIsLoading(true);
        const recordId = id || attendanceData?.StudentattendanceMasterId;

        const res = await axiosInstance.get(
          `/StudentAttendanceMaster-byid/${recordId}`
        );
        const responseData = res?.data?.data || res?.data || {};
        const master = responseData.master || responseData.Master || responseData;
        const detailsRaw = responseData.details || responseData.Details || [];

        setMasterData({
          date: master.date || master.Date || "",
          AccYear: master.AccYear || "",
          narration: master.narration || master.Narration || "",
          StandardId: String(master.StandardId || ""),
          DivisionId: String(master.DivisionId || ""),
          StandardName: master.StandardName || "",
          DivisionName: master.DivisionName || "",
          Status:
            master.Status === true || master.Status === 1 ? true : false,
        });

        // Normalize details — handle both boolean and string Status
        const mapped = Array.isArray(detailsRaw)
          ? detailsRaw.map((d, i) => {
              const rawStatus = d.Status ?? d.status;
              const isPresent =
                rawStatus === true ||
                rawStatus === 1 ||
                rawStatus === "1" ||
                rawStatus === "Present";
              return {
                SNo: i + 1,
                AdmissionNo:
                  d.AdmissionNo ||
                  d.admissionNo ||
                  d.admission_admno ||
                  d.Admno ||
                  "—",
                StudentName:
                  d.StudentName ||
                  d.studentName ||
                  d.admission_name ||
                  d.Name ||
                  "—",
                Status: isPresent ? "Present" : "Absent",
              };
            })
          : [];

        setDetails(mapped);
      } catch (err) {
        console.error("StudentAttendanceView fetch failed:", err);
        showToast.error("Failed to load attendance data");
        navigate("/attendance/student");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [id, permFetched, canView]); // ✅ added permFetched, canView to deps

  /* ── Helpers ── */
  const getStandardLabel = () => {
    if (!masterData) return "—";
    if (masterData.StandardName) return masterData.StandardName;
    const found = standardList.find(
      (s) => String(s.StandardId) === String(masterData.StandardId)
    );
    return found?.Standard || "—";
  };

  const getDivisionLabel = () => {
    if (!masterData) return "—";
    if (masterData.DivisionName) return masterData.DivisionName;
    const standard = standardList.find(
      (s) => String(s.StandardId) === String(masterData.StandardId)
    );
    const divList = Array.isArray(standard?.Division) ? standard.Division : [];
    const found = divList.find(
      (d) => String(d.DivisionId) === String(masterData.DivisionId)
    );
    return found?.Division || "—";
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const presentCount = details.filter((d) => d.Status === "Present").length;
  const absentCount = details.filter((d) => d.Status === "Absent").length;

  /* ── Permission guards ── */  // ✅ moved to AFTER all hooks
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!canView) return <NoAccess message={message.view} />;

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!masterData) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-500 text-sm">
        {t("common.noData") || "No data found"}
      </div>
    );
  }

  /* ── Render ── */
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Navbar
        menus={menus}
        pageTitle={"Attendance"}
        subTitle={"View Student Attendance"}
        actionButtons={[
          {
            label: t("common.actions.cancel") || "Cancel",
            onClick: () => navigate("/attendance/student"),
            icon: <FaTimes size={12} />,
            variant: "outline",
          },
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          {/* Card Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">
              {"View Student Attendance"}
            </h2>
            <span
              className={`px-2 py-0.5 text-xs font-semibold rounded ${
                masterData.Status
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {masterData.Status
                ? t("common.status.active") || "Active"
                : t("common.status.inactive") || "Inactive"}
            </span>
          </div>

          {/* Master Fields */}
          <div className="px-5 py-3 border-b border-gray-100 shrink-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <ReadOnlyField
                label={t("common.date") || "Date"}
                value={formatDate(masterData.date)}
              />
              <ReadOnlyField
                label={t("common.accyear") || "Academic Year"}
                value={masterData.AccYear}
              />
              <ReadOnlyField
                label={t("common.class") || "Standard"}
                value={getStandardLabel()}
              />
              <ReadOnlyField
                label={t("common.division") || "Division"}
                value={getDivisionLabel()}
              />
              <ReadOnlyField
                label={t("common.narration") || "Narration"}
                value={masterData.narration}
              />
            </div>
          </div>

          {/* Summary Bar */}
          {details.length > 0 && (
            <div className="px-5 py-2 border-b border-gray-100 bg-gray-50 shrink-0">
              <div className="flex items-center gap-6 text-sm">
                <span className="text-gray-600">
                  Total:{" "}
                  <strong className="text-gray-800">{details.length}</strong>
                </span>
                <span className="text-green-700">
                  Present: <strong>{presentCount}</strong>
                </span>
                <span className="text-red-600">
                  Absent: <strong>{absentCount}</strong>
                </span>
              </div>
            </div>
          )}

          {/* Details Table */}
          <div className="flex-1 overflow-auto px-5 py-4">
            {details.length === 0 ? (
              <p className="text-sm text-gray-400 italic">
                {t("common.noData") || "No attendance entries found"}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-12">
                        Sl No
                      </th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-36">
                        {"Adm No"}
                      </th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        {"Student Name"}
                      </th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-28">
                        {"Status"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.map((row, index) => (
                      <tr
                        key={index}
                        className={`border-b border-gray-100 ${
                          row.Status === "Absent" ? "bg-red-50" : index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                        }`}
                      >
                        <td className="px-3 py-2 text-gray-400 text-xs">
                          {row.SNo}
                        </td>
                        <td className="px-3 py-2 font-medium text-gray-800">
                          {row.AdmissionNo}
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          {row.StudentName}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold ${
                              row.Status === "Present"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                row.Status === "Present"
                                  ? "bg-green-500"
                                  : "bg-red-500"
                              }`}
                            />
                            {row.Status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-blue-50 border-t-2 border-blue-200">
                      <td
                        colSpan={2}
                        className="px-3 py-2 text-xs font-semibold text-blue-700"
                      >
                        Total: {details.length} student
                        {details.length !== 1 ? "s" : ""}
                      </td>
                      <td className="px-3 py-2 text-xs text-blue-600">
                        Present:{" "}
                        <strong className="text-green-700">{presentCount}</strong>
                      </td>
                      <td className="px-3 py-2 text-xs text-blue-600">
                        Absent:{" "}
                        <strong className="text-red-700">{absentCount}</strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default StudentAttendanceView;