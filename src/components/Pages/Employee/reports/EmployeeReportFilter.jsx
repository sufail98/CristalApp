import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Dropdown from "../../../Common/LayOut/Dropdown";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { useSelector } from 'react-redux';

const branchId = 1;

const EmployeeReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  const [categoryOptions,    setCategoryOptions]    = useState([{ value: "", label: "-- All --" }]);
  const [designationOptions, setDesignationOptions] = useState([{ value: "", label: "-- All --" }]);
  const [dropdownLoading, setDropdownLoading]       = useState(false);

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  /* ─── Fetch Dropdown Data ─── */
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        const safe = (res) => {
          const d = res?.data?.data || res?.data || [];
          return Array.isArray(d) ? d : [];
        };

        const [catRes, desRes] = await Promise.all([
          axiosInstance.post(`/employeecategories`, { branchId: branchId, userId:null }).catch(() => ({ data: [] })),
          axiosInstance.post(`/designations`, { branchId: branchId, userId:null }).catch(() => ({ data: [] })),
        ]);

        const categories = safe(catRes);
        setCategoryOptions([
          { value: "", label: "-- All --" },
          ...categories.map((item) => ({
            value: item.EmployeeCategoryId,
            label: item.EmployeeCategory,
          })),
        ]);

        const designations = safe(desRes);
        setDesignationOptions([
          { value: "", label: "-- All --" },
          ...designations.map((item) => ({
            value: item.designationId,
            label: item.designationName,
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

        {/* ── Filter Grid ────────────────────────────────────────────
            Mobile  : 2 columns
            Tablet  : 3 columns
            Desktop : 5 columns
        ──────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">

          <Dropdown
            label={t("common.employeeCategory", "Employee Category")}
            value={filters.employeeCategory}
            onChange={(val) => onFilterChange("employeeCategory", val)}
            options={categoryOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.designation", "Designation")}
            value={filters.designationName}
            onChange={(val) => onFilterChange("designationName", val)}
            options={designationOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          {/* Search — spans 2 cols on mobile */}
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
                placeholder="Name, Code, Mobile..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs outline-none focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          {/* Clear — full width on mobile */}
          <div className="flex items-end col-span-2 sm:col-span-1 lg:col-span-1">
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
                    className="opacity-25"
                    cx="12" cy="12" r="10"
                    stroke="currentColor" strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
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

export default EmployeeReportFilter;
