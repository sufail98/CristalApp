import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Dropdown from "../../../Common/LayOut/Dropdown";
import TextInput from "../../../Common/LayOut/Textinput";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { useSelector } from "react-redux";

const SalaryReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  const userId   = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const [categoryOptions,    setCategoryOptions]    = useState([{ value: "0", label: "-- All --" }]);
  const [designationOptions, setDesignationOptions] = useState([{ value: "0", label: "-- All --" }]);
  const [cashBankOptions,    setCashBankOptions]    = useState([{ value: "0", label: "-- All --" }]);
  const [dropdownLoading,    setDropdownLoading]    = useState(false);

  /* ─── Fetch Dropdown Data ─── */
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        const safe = (res) => {
          const d = res?.data?.data || res?.data || [];
          return Array.isArray(d) ? d : [];
        };

        const [catRes, desRes, ledgerRes] = await Promise.all([
          axiosInstance
            .post("/employeecategories", { branchId: Number(branchId), userId: null })
            .catch(() => ({ data: [] })),
          axiosInstance
            .post("/designations", { branchId: Number(branchId), userId: null })
            .catch(() => ({ data: [] })),
          axiosInstance
            .post("/account-ledgers", { group_ids: [5, 6], branchId: Number(branchId) })
            .catch(() => ({ data: [] })),
        ]);

        setCategoryOptions([
          { value: "0", label: "-- All --" },
          ...safe(catRes).map((item) => ({
            value: item.EmployeeCategoryId,
            label: item.EmployeeCategory,
          })),
        ]);

        setDesignationOptions([
          { value: "0", label: "-- All --" },
          ...safe(desRes).map((item) => ({
            value: item.designationId,
            label: item.designationName,
          })),
        ]);

        setCashBankOptions([
          { value: "0", label: "-- All --" },
          ...safe(ledgerRes).map((item) => ({
            value: item.ledgerId || item.id,
            label: item.ledgerName || item.name,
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
  }, [branchId]);

  const isLoading = dropdownLoading || parentLoading;

  return (
    <div className="bg-white border-b border-gray-200 p-4 rounded">
      <div className="space-y-3">

        {/*
          Mobile  : 2 columns
          Tablet  : 3 columns
          Desktop : 6 columns
        */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">

          {/* Month picker */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {t("salaryReport.filter.month", "Month")}
            </label>
            <input
              type="month"
              value={filters.month ? filters.month.slice(0, 7) : ""}
              onChange={(e) =>
                onFilterChange("month", e.target.value ? `${e.target.value}-01` : "")
              }
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs outline-none
                         focus:border-blue-400 bg-white disabled:opacity-50"
            />
          </div>

          {/* Category */}
          <Dropdown
            label={t("common.employeeCategory", "Employee Category")}
            value={filters.category_id}
            onChange={(val) => onFilterChange("category_id", val)}
            options={categoryOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          {/* Designation */}
          <Dropdown
            label={t("common.designation", "Designation")}
            value={filters.designation_id}
            onChange={(val) => onFilterChange("designation_id", val)}
            options={designationOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          {/* Cash / Bank */}
          <Dropdown
            label={t("salaryReport.filter.cashBank", "Cash / Bank")}
            value={filters.cash_bank_id}
            onChange={(val) => onFilterChange("cash_bank_id", val)}
            options={cashBankOptions}
            placeholder="-- All --"
            searchable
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
                placeholder="Name, Code..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs outline-none
                           focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          {/* Clear — full width on mobile */}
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

          {/* Loading indicator */}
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

        {/* Record count badge */}
        {/* {!parentLoading && typeof recordCount === "number" && (
          <p className="text-xs text-gray-500">
            Showing <span className="font-semibold text-gray-700">{recordCount}</span> record
            {recordCount !== 1 ? "s" : ""}
          </p>
        )} */}
      </div>
    </div>
  );
};

export default SalaryReportFilter;