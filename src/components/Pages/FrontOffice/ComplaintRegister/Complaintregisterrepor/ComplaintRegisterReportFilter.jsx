import React from "react";
import { useTranslation } from "react-i18next";
// import TextInput from "../../../Common/LayOut/Textinput";
import TextInput from "../../../../Common/LayOut/Textinput";

const ComplaintRegisterReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="bg-white border-b border-gray-200 p-4 rounded">
      <div className="space-y-3">
        {/* Filter Row */}
        <div className="grid grid-cols-5 gap-2 items-end">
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

          {/* Search */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Search
            </label>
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
                placeholder="Name, Phone, Type, Status..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs outline-none focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          {/* Clear Button */}
          <button
            onClick={onClearFilters}
            disabled={parentLoading}
            className="px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800
                       text-xs font-medium rounded transition-colors disabled:opacity-50"
          >
            {t("common.clearFilter", "Clear Filters")}
          </button>

          {/* Loading Spinner */}
          {parentLoading && (
            <div className="flex items-center justify-center">
              <span className="text-xs text-blue-600 flex items-center gap-1">
                <svg
                  className="w-3 h-3 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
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

        {/* Record Count */}
        {/* <div className="text-xs text-gray-600 pt-2 border-t border-gray-200">
          {t("common.showing", "Showing")}{" "}
          <span className="font-semibold">{recordCount}</span>{" "}
          {t("common.records", "records")}
        </div> */}
      </div>
    </div>
  );
};

export default ComplaintRegisterReportFilter;