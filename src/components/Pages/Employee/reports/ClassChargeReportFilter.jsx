import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Dropdown from "../../../Common/LayOut/Dropdown";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { useSelector } from "react-redux";

const ClassChargeReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userId   = useSelector((state) => state.auth.userData?.id);

  const [employeeOptions,  setEmployeeOptions]  = useState([{ value: "", label: "-- All --" }]);
  const [standardOptions,  setStandardOptions]  = useState([{ value: "", label: "-- All --" }]);
  const [divisionOptions,  setDivisionOptions]  = useState([{ value: "", label: "-- All --" }]);
  const [subjectOptions,   setSubjectOptions]   = useState([{ value: "", label: "-- All --" }]);
  const [dropdownLoading,  setDropdownLoading]  = useState(false);

  const statusOptions = [
    { value: "",        label: "-- All --" },
    { value: "Active",  label: "Active"    },
    { value: "Inactive",label: "Inactive"  },
  ];

  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        const safe = (res) => {
          const d = res?.data?.data || res?.data || [];
          return Array.isArray(d) ? d : [];
        };

        const [empRes, stdRes, divRes, subRes] = await Promise.all([
          axiosInstance.post(`/employees`,  { branchId, userId }).catch(() => ({ data: [] })),
          axiosInstance.post(`/standards`,  { branchId, userId }).catch(() => ({ data: [] })),
          axiosInstance.post(`/divisions`,  { branchId, userId }).catch(() => ({ data: [] })),
          axiosInstance.post(`/subjects`,   { branchId, userId }).catch(() => ({ data: [] })),
        ]);

        const employees = safe(empRes);
        setEmployeeOptions([
          { value: "", label: "-- All --" },
          ...employees.map((item) => ({
            value: item.employeeId,
            label: item.employeeName,
          })),
        ]);

        const standards = safe(stdRes);
        setStandardOptions([
          { value: "", label: "-- All --" },
          ...standards.map((item) => ({
            value: item.StandardId,
            label: item.Standard,
          })),
        ]);

        const divisions = safe(divRes);
        setDivisionOptions([
          { value: "", label: "-- All --" },
          ...divisions.map((item) => ({
            value: item.DivisionId,
            label: item.Division,
          })),
        ]);

        const subjects = safe(subRes);
        setSubjectOptions([
          { value: "", label: "-- All --" },
          ...subjects.map((item) => ({
            value: item.SubjectId,
            label: item.SubjectName,
          })),
        ]);
      } catch (err) {
        console.error("Error loading filter dropdowns:", err);
        showToast.error("Failed to load filter options");
      } finally {
        setDropdownLoading(false);
      }
    };

    fetchDropdownData();
  }, []);

  const isLoading = dropdownLoading || parentLoading;

  return (
    <div className="bg-white border-b border-gray-200 p-4 rounded">
      <div className="space-y-3">

        {/* Row 1 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">

          <Dropdown
            label={t("common.employee", "Employee")}
            value={filters.employeeId}
            onChange={(val) => onFilterChange("employeeId", val)}
            options={employeeOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.standard", "Standard")}
            value={filters.standardId}
            onChange={(val) => onFilterChange("standardId", val)}
            options={standardOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.division", "Division")}
            value={filters.divisionId}
            onChange={(val) => onFilterChange("divisionId", val)}
            options={divisionOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.subject", "Subject")}
            value={filters.subjectId}
            onChange={(val) => onFilterChange("subjectId", val)}
            options={subjectOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.employees.status", "Status")}
            value={filters.status}
            onChange={(val) => onFilterChange("status", val)}
            options={statusOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">

          {/* From Date */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {t("common.fromDate", "From Date")}
            </label>
            <input
              type="date"
              value={filters.fromDate || ""}
              onChange={(e) => onFilterChange("fromDate", e.target.value)}
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs
                         outline-none focus:border-blue-400 bg-white disabled:opacity-50"
            />
          </div>

          {/* To Date */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {t("common.toDate", "To Date")}
            </label>
            <input
              type="date"
              value={filters.toDate || ""}
              onChange={(e) => onFilterChange("toDate", e.target.value)}
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs
                         outline-none focus:border-blue-400 bg-white disabled:opacity-50"
            />
          </div>

          {/* Acc Year */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {t("common.accYear", "Acc Year")}
            </label>
            <input
              type="text"
              value={filters.accYear || ""}
              onChange={(e) => onFilterChange("accYear", e.target.value)}
              placeholder="e.g. 2024-25"
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs
                         outline-none focus:border-blue-400 bg-white disabled:opacity-50"
            />
          </div>

          {/* Search */}
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <svg
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3 h-3 pointer-events-none"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M12.9 14.32a8 8 0 111.414-1.414l4.387 4.387-1.414 1.414-4.387-4.387zM8 14A6 6 0 108 2a6 6 0 000 12z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="text"
                value={searchQuery || ""}
                onChange={onSearchChange}
                placeholder="Search..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs
                           outline-none focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          {/* Clear */}
          <div className="flex items-end col-span-2 sm:col-span-1">
            <button
              onClick={onClearFilters}
              disabled={isLoading}
              className="w-full px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800
                         text-xs font-medium rounded transition-colors disabled:opacity-50"
            >
              {t("common.clearFilter", "Clear Filters")}
            </button>
          </div>

          {/* Loading spinner */}
          {parentLoading && (
            <div className="flex items-end pb-1">
              <span className="text-xs text-blue-600 flex items-center gap-1">
                <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25" cx="12" cy="12" r="10"
                    stroke="currentColor" strokeWidth="4"
                  />
                  <path
                    className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Loading...
              </span>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ClassChargeReportFilter;