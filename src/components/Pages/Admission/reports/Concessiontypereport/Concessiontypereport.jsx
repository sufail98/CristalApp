import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import ConcessionTypeReportFilter from "./ConcessionTypeReportFilter";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData"
import useReportExport from "../../../../../hooks/useReportExport";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";


/* ─── Helper: current academic year ─── */
const getCurrentAcYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // Jan = 1
  return month >= 6 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
};

const ConcessionTypeReport = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport();

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('concessionTypeReport')

  const [concessions, setConcessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [filters, setFilters] = useState({
    standardId: null,
    divisionId: null,
    accYear: getCurrentAcYear(),
    concessionTypeId: null,
  });

  /* ─── App menus ─── */
  const feesApp = apps.find((a) => a.url === '/fees')
const { menus = [] } = location.state || {}

  /* ─── Filtered data (client-side search) ─── */
  const filteredConcessions = useMemo(() => {
    if (!searchQuery) return concessions;
    const q = searchQuery.toLowerCase();
    return concessions.filter((c) =>
      [c.studentName, c.admissionNo, c.standard, c.division, c.concessionType, c.feeHead]
        .some((val) => val?.toString().toLowerCase().includes(q))
    );
  }, [concessions, searchQuery]);

  /* ─── Build payload ─── */
  const buildPayload = (f) => ({
    standardId: f.standardId,
    divisionId: f.divisionId,
    accYear: f.accYear,
    consessionTypeId: f.concessionTypeId, // API uses "consession" spelling
    userId:           null,
  });

  /* ─── Fetch ─── */
  const fetchConcessions = async (currentFilters = filters) => {
    try {
      setLoading(true);
      const payload = buildPayload(currentFilters);
      console.log("📤 Payload sent:", payload);
      const res = await axiosInstance.post("/consessiontypereport", payload);
      console.log(res.data);
      
      const data = res.data?.data || res.data || [];
      const raw = Array.isArray(data) ? data : [];
      setConcessions(raw.map((item, i) => ({ ...item, SNo: i + 1 })));
    } catch (err) {
      console.error("Error fetching concession report:", err);
      showToast.error(t("common.messages.error"));
      setConcessions([]);
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   fetchConcessions();
  // }, []);

  /* ─── Filter handlers ─── */
 const handleFilterChange = useCallback((fieldName, value) => {
    setFilters((prev) => {
      const updated = { ...prev, [fieldName]: value };
      fetchConcessions(updated);
      return updated;
    });
  }, []);

  const handleClearFilters = () => {
    const cleared = {
      standardId: 0,
      divisionId: 0,
      accYear: getCurrentAcYear(),
      concessionTypeId: 0,
    };
    setFilters(cleared);
    setSearchQuery("");
    fetchConcessions(cleared);
  };

  /* ─── Columns ─── */
  const columns = [
    { key: "SNo",            label: "Sl No",           width: "70px",  align: "center" },
    { key: "admissionNo",    label: "Adm No",           width: "110px", align: "center" },
    { key: "studentName",    label: "Student Name",     width: "200px" },
    { key: "standard",       label: "Standard",         width: "110px", align: "center" },
    { key: "division",       label: "Division",         width: "90px",  align: "center" },
    { key: "concessionType", label: "Concession Type",  width: "180px" },
    { key: "feeHead",        label: "Fee Head",         width: "160px" },
    {
      key: "concessionAmount",
      label: "Concession Amount",
      width: "160px",
      align: "right",
      render: (value) =>
        value != null
          ? Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 })
          : "-",
    },
    { key: "remarks", label: "Remarks", width: "150px" },
  ];

  const defaultVisibleColumns = [
    "SNo",
    "admissionNo",
    "studentName",
    "standard",
    "division",
    "concessionType",
    "feeHead",
    "concessionAmount",
  ];

  /* ─── Export ─── */
  const exportColumns = [
    { key: "SNo",             label: "Sl No",            align: "center", width: 8  },
    { key: "admissionNo",     label: "Adm No",           align: "left",   width: 12 },
    { key: "studentName",     label: "Student Name",     align: "left",   width: 24 },
    { key: "standard",        label: "Standard",         align: "left",   width: 14 },
    { key: "division",        label: "Division",         align: "left",   width: 12 },
    { key: "concessionType",  label: "Concession Type",  align: "left",   width: 20 },
    { key: "feeHead",         label: "Fee Head",         align: "left",   width: 18 },
    { key: "concessionAmount",label: "Concession Amount",align: "right",  width: 18 },
    { key: "remarks",         label: "Remarks",          align: "left",   width: 18 },
  ];

  const getExportOptions = () => {
    const tableDataWithSlNo = concessions.map((item, index) => ({
      ...item,
      SNo: index + 1,
      concessionAmount:
        item.concessionAmount != null
          ? Number(item.concessionAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })
          : "-",
    }));

    return {
      fileName: `Concession_Type_Report_${filters.accYear}`,
      title: "Concession Type Report",
      subtitle: `Academic Year: ${filters.accYear}`,
      columns: exportColumns,
      data: tableDataWithSlNo,
      theme: "professional",
    };
  };

  const handleExportExcel = () => {
    if (!concessions.length) return showToast.error("No data to export");
    exportGenericToExcel(getExportOptions());
  };

  const handleExportPdf = () => {
    if (!concessions.length) return showToast.error("No data to export");
    exportGenericToPdf({ ...getExportOptions(), orientation: "landscape" });
  };

  const handleExportCsv = () => {
    if (!concessions.length) return showToast.error("No data to export");
    exportGenericToCsv(getExportOptions());
  };

  /* ─── Render ─── */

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
        pageTitle={t("apps.fees", "Fees")}
        subTitle="Concession Type Report"
        actionButtons={[
          ...(concessions.length > 0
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
      <div className="p-3 relative">
        <ConcessionTypeReportFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          recordCount={filteredConcessions.length}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={filteredConcessions}
          actions={[]}
          loading={loading}
          maxHeight="74vh"
          defaultVisibleColumns={defaultVisibleColumns}
          renderCell={(key, row) => {
            if (key === "concessionAmount") {
              return row[key] != null
                ? Number(row[key]).toLocaleString("en-IN", { minimumFractionDigits: 2 })
                : "-";
            }
            return row[key] ?? "-";
          }}
        />
      </div>
    </>
  );
};

export default ConcessionTypeReport;