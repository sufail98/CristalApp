import React from "react";
import { useTranslation } from "react-i18next";
import { FaSearch } from "react-icons/fa";
import Dropdown from "../../../../Common/LayOut/Dropdown";
import TextInput from "../../../../Common/LayOut/Textinput";

const AdmissionEnquiryReportFilter = ({
  filters,
  errors = {},
  onFilterChange,
  onGenerateReport,
  onReset,
  recordCount,
  loading,
  filterLoading,
  searchQuery,
  onSearchChange,
  accYearOptions = [],
  classOptions   = [],
  placeOptions   = [],
  userId, 
}) => {
  const { t } = useTranslation();


  const statusOptions = [
  { value: "ALL",   label: "All Status", isAll: true },
  { value: "true",  label: "Joined" },
  { value: "false", label: "Pending" },
];

  return (
    <div className="bg-white rounded-lg px-4 py-3 mb-3 shadow-sm overflow-visible">
      <div className="space-y-3 overflow-visible">

        {/* ── Row 1: Dropdowns + Dates ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">

          {/* Academic Year */}
          <Dropdown
            label={t("common.accYear", "Academic Year")}
            value={filters.accyear}
            onChange={(v) => onFilterChange("accyear", v)}
            options={accYearOptions.map((y) => ({ value: y.AccYear, label: y.AccYear }))}
            placeholder="Select Year"
            searchable
            disabled={loading}
            error={errors.accyear}
          />

          {/* Class / Standard */}
        <Dropdown
  label={t("common.class", "Class")}
  value={filters.class}
  onChange={(v) => onFilterChange("class", v)}
  options={[
    { value: "ALL", label: "All Classes", isAll: true },
    ...classOptions.map((c) => ({ value: c.StandardId, label: c.Standard })),
  ]}
  placeholder="All Classes"
  searchable
  disabled={loading}
  onClear={() => onFilterChange("class", "ALL")}
  clearValue="ALL"
/>

          {/* Place */}
          <Dropdown
            label={t("common.place", "Place")}
            value={filters.place}
            onChange={(v) => onFilterChange("place", v)}
            options={[
              { value: "ALL", label: "All Places", isAll: true },
              ...placeOptions.map((p) => ({ value: String(p.PlaceId), label: p.Place })),
            ]}
            placeholder="All Places"
            searchable
            disabled={loading}
            onClear={() => onFilterChange("place", "ALL")}
            clearValue="ALL"
          />

          {/* Status */}
          <Dropdown
            label="Status"
            value={filters.status}
            onChange={(v) => onFilterChange("status", v)}
            options={statusOptions}
            placeholder="All Status"
            disabled={loading}
            onClear={() => onFilterChange("status", "ALL")}
            clearValue="ALL"
          />

          {/* From Date */}
          <TextInput
            label={t("common.fromDate", "From Date")}
            type="date"
            value={filters.fromDate}
            onChange={(e) => onFilterChange("fromDate", e.target.value)}
            size="sm"
            error={errors.fromDate}
          />

          {/* To Date */}
          <TextInput
            label={t("common.toDate", "To Date")}
            type="date"
            value={filters.toDate}
            onChange={(e) => onFilterChange("toDate", e.target.value)}
            size="sm"
            error={errors.toDate}
          />
        </div>

        {/* ── Row 2: Name + Search + Buttons ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">

          {/* Name */}
          <TextInput
            label={t("common.name", "Name")}
            type="text"
            value={filters.name}
            onChange={(e) => onFilterChange("name", e.target.value)}
            placeholder="Search by name..."
            size="sm"
          />

          {/* Global Search */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <FaSearch
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                size={12}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={onSearchChange}
                placeholder="Name, Reg No, Father, Phone, Mobile..."
                className="w-full border border-gray-300 rounded pl-7 pr-3 py-1.5 text-xs
                           outline-none focus:border-blue-400 bg-white"
              />
            </div>
          </div>

          {/* Show + Reset */}
          <div className="flex items-end gap-2 lg:col-span-2">
            <button
              onClick={onGenerateReport}
              disabled={filterLoading || loading}
              className="flex-1 bg-[#0a1f44] text-white py-1.5 px-4 rounded
                         hover:bg-[#081933] disabled:bg-gray-400
                         flex items-center justify-center gap-2 text-sm font-medium"
            >
              {filterLoading ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Loading...
                </>
              ) : (
                <><FaSearch size={12} /> Show</>
              )}
            </button>
            <button
              onClick={onReset}
              disabled={filterLoading || loading}
              className="flex-1 bg-gray-500 text-white py-1.5 px-4 rounded
                         hover:bg-gray-600 disabled:bg-gray-400 text-sm font-medium"
            >
              Reset
            </button>
          </div>
        </div>

        {/* ── Record Count ── */}
        {/* <div className="text-xs text-gray-600 pt-2 border-t border-gray-200">
          {t("common.showing", "Showing")}{" "}
          <span className="font-semibold">{recordCount}</span>{" "}
          {t("common.records", "records")}
        </div> */}

      </div>
    </div>
  );
};

export default AdmissionEnquiryReportFilter;