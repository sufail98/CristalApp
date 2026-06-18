import React from "react";
import { useTranslation } from "react-i18next";
import TextInput from "../../../../Common/LayOut/Textinput";

const DailyLogsReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading,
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

            <input
              type="text"
              value={searchQuery || ""}
              onChange={onSearchChange}
              placeholder="Name, Phone, Activity, Status..."
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-xs outline-none focus:border-blue-400"
            />
          </div>

          {/* Clear Button */}
          <button
            onClick={onClearFilters}
            disabled={loading}
            className="px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800
                       text-xs font-medium rounded transition disabled:opacity-50"
          >
            {t("common.clearFilter", "Clear Filters")}
          </button>

          {/* Loading */}
          {loading && (
            <div className="text-xs text-blue-600">Loading...</div>
          )}
        </div>

        {/* Record Count */}
        {/* <div className="text-xs text-gray-600 pt-2 border-t">
          {t("common.showing", "Showing")}{" "}
          <span className="font-semibold">{recordCount}</span>{" "}
          {t("common.records", "records")}
        </div> */}

      </div>
    </div>
  );
};

export default DailyLogsReportFilter;