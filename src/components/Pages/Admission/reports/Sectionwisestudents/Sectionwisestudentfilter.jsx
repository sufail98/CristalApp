import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Dropdown from "../../../../Common/LayOut/Dropdown";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";

const BRANCH_ID = 1;

const SectionWiseStudentFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  const [classOptions, setClassOptions] = useState([{ value: "", label: "-- All --" }]);
  const [dropdownLoading, setDropdownLoading] = useState(false);

  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        const safe = (res) => {
          const d = res?.data?.data || res?.data || [];
          return Array.isArray(d) ? d : [];
        };

        const stdRes = await axiosInstance
          .get(`/standards/${BRANCH_ID}`)
          .catch(() => ({ data: [] }));

        const standards = safe(stdRes);
        setClassOptions([
          { value: "", label: "-- All --" },
          ...standards.map((item) => ({
            value: item.StandardId || item.id,
            label: item.Standard,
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

  const handleClassChange = (val) => {
    const matched = classOptions.find((opt) => String(opt.value) === String(val));
    const label = matched ? matched.label : "";
    onFilterChange("standardId", val, label);
  };

  return (
    <div className="bg-white border-b border-gray-200 p-4 rounded">
      <div className="space-y-3">
        <div className="grid grid-cols-6 gap-2">
          {/* Class */}
          <Dropdown
            label={t("common.class", "Class")}
            value={filters.standardId}
            onChange={handleClassChange}
            options={classOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          {/* Search */}
          <div className="col-span-3">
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
                placeholder="Search by section, boys, girls..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs outline-none focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          {/* Clear Filters */}
          <div className="flex items-end col-span-2">
            <button
              onClick={onClearFilters}
              disabled={isLoading}
              className="w-full px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800
                         text-xs font-medium rounded transition-colors disabled:opacity-50"
            >
              {t("common.clearFilter", "Clear Filters")}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {parentLoading && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Loading...
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default SectionWiseStudentFilter;