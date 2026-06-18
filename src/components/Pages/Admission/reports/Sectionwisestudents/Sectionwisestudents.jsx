import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import SectionWiseStudentFilter from "./SectionWiseStudentFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import useReportExport from "../../../../../hooks/useReportExport";

const SectionWiseStudents = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const admissionApp =
    apps.find((app) => app.url === "/admission") ||
    apps.find((app) => app.url === "/admission/dashboard");
  const menus = admissionApp?.menus || [];

  const [filters, setFilters] = useState({ standardId: "", standardLabel: "" });

  /* Fetch active accYear then load students */
  const fetchStudents = async () => {
    try {
      setLoading(true);

      let accYear = "all";
      try {
        const yearRes = await axiosInstance.get(`/accyears/${branchId}`);
        const years = yearRes?.data?.data || yearRes?.data || [];
        const activeYear = Array.isArray(years)
          ? years.find((item) => item.status === true)
          : null;
        if (activeYear) {
          accYear = activeYear.AccYear || activeYear.AccYearId;
        }
      } catch (_) {}

      const res = await axiosInstance.get(`/section-wise-students/${accYear}`);
      const raw = res.data?.data || res.data || [];
      const flattened = Array.isArray(raw)
        ? raw.map((item) =>
            item.student ? { ...item.student, ...item.current_status } : item
          )
        : [];
      setStudents(flattened);
    } catch (err) {
      console.error("Error fetching section-wise students:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  /* Filter Handlers */
  const handleFilterChange = (fieldName, value, label = "") => {
    setFilters((prev) => ({
      ...prev,
      [fieldName]: value,
      ...(fieldName === "standardId" ? { standardLabel: label } : {}),
    }));
  };

  const handleClearFilters = () => {
    setFilters({ standardId: "", standardLabel: "" });
    setSearchQuery("");
  };

  /* Local Filtering */
  const filteredStudents = students.filter((s) => {
   if (filters.standardId && filters.standardLabel) {
  const section = (s.Section || "").toLowerCase().replace(/\s+/g, "");
  const label = filters.standardLabel.toLowerCase().replace(/\s+/g, "");
  if (!section.startsWith(label) && !section.includes(label)) return false;
}

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        s.Section?.toLowerCase().includes(q) ||
        s.total_boys?.toString().includes(q) ||
        s.total_girls?.toString().includes(q) ||
        s.total_students?.toString().includes(q)
      );
    }

    return true;
  });

  /* Table Columns */
  const columns = [
    { key: "SNo",            label: "Sl No",          width: "80px",  align: "center" },
    { key: "Section",        label: "Section",        width: "200px" },
    { key: "total_boys",     label: "Total Boys",     width: "130px", align: "center" },
    { key: "total_girls",    label: "Total Girls",    width: "130px", align: "center" },
    { key: "total_students", label: "Total Students", width: "140px", align: "center" },
  ];

  const defaultVisibleColumns = [
    "SNo", "Section", "total_boys", "total_girls", "total_students",
  ];

  /* Export */
  const exportColumns = [
    { key: "Section",        label: "Section",        align: "left",   width: 20 },
    { key: "total_boys",     label: "Total Boys",     align: "center", width: 14 },
    { key: "total_girls",    label: "Total Girls",    align: "center", width: 14 },
    { key: "total_students", label: "Total Students", align: "center", width: 16 },
  ];

  const getExportOptions = () => ({
    fileName: "Section_Wise_Students",
    title: "Section Wise Students Report",
    subtitle: filters.standardLabel ? `Class: ${filters.standardLabel}` : "All Classes",
    columns: exportColumns,
    data: filteredStudents.map((item, index) => ({ ...item, SNo: index + 1 })),
    theme: "professional",
  });

  const handleExportExcel = () => {
    if (!filteredStudents.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };
  const handleExportPdf = () => {
    if (!filteredStudents.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };
  const handleExportCsv = () => {
    if (!filteredStudents.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle="Section Wise Students"
        actionButtons={[
          ...(filteredStudents.length > 0
            ? [
                {
                  label: "Export Report",
                  variant: "primary",
                  icon: (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),
                  dropdown: [
                    {
                      label: "Excel (.xlsx)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: "PDF (.pdf)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: "CSV (.csv)",
                      icon: (
                        <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

      <div className="p-3 relative">
        <SectionWiseStudentFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={filteredStudents.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div>
        <ContentTable
          columns={columns}
          data={filteredStudents}
          loading={loading}
          maxHeight="63vh"
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </>
  );
};

export default SectionWiseStudents;