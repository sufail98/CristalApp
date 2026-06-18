// src/components/Common/ListFilter/index.jsx
import React, { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { FaSearch, FaTimes } from "react-icons/fa";

const ListFilter = ({
  search = "",
  onSearchChange,
  searchPlaceholder,
  fromDate = "",
  toDate = "",
  onFromDateChange,
  onToDateChange,
  onApplyFilter,
  onClearFilter,
  showSearch = true,
  showDateFilter = true,
  extraFilters,
  className = "",
}) => {
  const { t } = useTranslation();

  const hasActiveFilter = fromDate || toDate;

  const handleClear = useCallback(() => {
    onFromDateChange?.("");
    onToDateChange?.("");
    onClearFilter?.();
  }, [onFromDateChange, onToDateChange, onClearFilter]);

  const handleApply = useCallback(() => {
    onApplyFilter?.();
  }, [onApplyFilter]);

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center gap-2 flex-wrap">
        {/* Search */}
        {showSearch && (
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={searchPlaceholder || t("common.search")}
              className="w-full pl-9 pr-8 py-[7px] text-sm border border-gray-300 rounded-lg
                         focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                         bg-white"
            />
            {search && (
              <button
                onClick={() => onSearchChange?.("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400
                           hover:text-gray-600"
              >
                <FaTimes className="text-xs" />
              </button>
            )}
          </div>
        )}

        {/* From Date */}
        {showDateFilter && (
          <>
            <div className="flex items-center gap-1.5">
              <label className="text-xs text-gray-500 font-medium whitespace-nowrap">
                {t("common.fromDate", "From")}
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => onFromDateChange?.(e.target.value)}
                max={toDate || undefined}
                className="px-2.5 py-[7px] text-sm border border-gray-300 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-blue-500
                           focus:border-transparent bg-white w-[155px]"
              />
            </div>

            {/* To Date */}
            <div className="flex items-center gap-1.5">
              <label className="text-xs text-gray-500 font-medium whitespace-nowrap">
                {t("common.toDate", "To")}
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => onToDateChange?.(e.target.value)}
                min={fromDate || undefined}
                className="px-2.5 py-[7px] text-sm border border-gray-300 rounded-lg
                           focus:outline-none focus:ring-2 focus:ring-blue-500
                           focus:border-transparent bg-white w-[155px]"
              />
            </div>
          </>
        )}

        {/* Extra Filters Slot */}
        {extraFilters}

        {/* Apply */}
        {showDateFilter && (
          <button
            onClick={handleApply}
            className="px-4 py-[7px] text-sm bg-primary text-white rounded-lg
                       hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            {t("common.apply", "Show")}
          </button>
        )}

        {/* Clear */}
        {hasActiveFilter && (
          <button
            onClick={handleClear}
            className="flex items-center gap-1 px-3 py-[7px] text-sm text-red-600
                       hover:bg-red-50 rounded-lg transition-colors"
          >
            <FaTimes className="text-xs" />
            <span>{t("common.clearFilter", "Clear")}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ListFilter;