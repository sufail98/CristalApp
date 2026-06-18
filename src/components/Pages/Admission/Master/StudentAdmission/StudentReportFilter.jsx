import React, { useEffect, useState, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import Dropdown from "../../../../Common/LayOut/Dropdown";
import TextInput from "../../../../Common/LayOut/Textinput";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { useDispatch, useSelector } from "react-redux";

const BRANCH_ID = 1;

const StudentReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  const [accYearOptions, setAccYearOptions] = useState([{ value: "", label: "-- All --" }]);
  const [classOptions,   setClassOptions]   = useState([{ value: "", label: "-- All --" }]);
  const [divisionOptions,setDivisionOptions]= useState([{ value: "", label: "-- All --" }]);
  const [dropdownLoading, setDropdownLoading] = useState(false);
  const userId = useSelector((state) => state.auth.userData?.id);

  /* ─── Fetch Dropdown Data ─── */
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        const safe = (res) => {
          const d = res?.data?.data || res?.data || [];
          return Array.isArray(d) ? d : [];
        };

        const [yearRes, stdRes, divRes] = await Promise.all([
          axiosInstance.post(`/accyears`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
          axiosInstance.post(`/standards`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
          axiosInstance.post(`/divisions`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
        ]);

        const years = safe(yearRes);
        setAccYearOptions([
          { value: "", label: "-- All --" },
          ...years.map((item) => ({
            value: item.AccYear || item.AccYearId,
            label: item.AccYear || item.name,
          })),
        ]);

        const activeYear = years.find((item) => item.status === true);
        if (activeYear) {
          onFilterChange("accYear", activeYear.AccYear || activeYear.AccYearId);
        }

        const standards = safe(stdRes);
        setClassOptions([
          { value: "", label: "-- All --" },
          ...standards.map((item) => ({
            value: item.StandardId || item.id,
            label: item.Standard,
          })),
        ]);

        const divisions = safe(divRes);
        setDivisionOptions([
          { value: "", label: "-- All --" },
          ...divisions.map((item) => ({
            value: item.DivisionId || item.id,
            label: item.Division || item.name || item.DivisionId,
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

        {/* ── Filter Grid ────────────────────────────────────────────────
            Mobile  : 2 columns
            Tablet  : 4 columns
            Desktop : 7 columns  ← unchanged
        ─────────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">

          <Dropdown
            label={t("common.accYear", "Acc Year")}
            value={filters.accYear}
            onChange={(val) => onFilterChange("accYear", val)}
            options={accYearOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />
          <Dropdown
            label={t("common.class", "Class")}
            value={filters.standardId}
            onChange={(val) => onFilterChange("standardId", val)}
            options={classOptions}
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
          <TextInput
            label={t("common.fromDate", "From Date")}
            type="date"
            value={filters.fromDate}
            onChange={(e) => onFilterChange("fromDate", e.target.value)}
            size="sm"
          />
          <TextInput
            label={t("common.toDate", "To Date")}
            type="date"
            value={filters.toDate}
            onChange={(e) => onFilterChange("toDate", e.target.value)}
            size="sm"
          />

          {/* Search — spans 2 cols on mobile so it gets more room */}
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <svg
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3 h-3 pointer-events-none"
                fill="currentColor" viewBox="0 0 20 20"
              >
                <path fillRule="evenodd"
                  d="M12.9 14.32a8 8 0 111.414-1.414l4.387 4.387-1.414 1.414-4.387-4.387zM8 14A6 6 0 108 2a6 6 0 000 12z"
                  clipRule="evenodd" />
              </svg>
              <input
                type="text"
                value={searchQuery || ""}
                onChange={onSearchChange}
                placeholder="Name, Adm No, Mobile..."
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
                  <circle className="opacity-25" cx="12" cy="12" r="10"
                    stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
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

export default StudentReportFilter;