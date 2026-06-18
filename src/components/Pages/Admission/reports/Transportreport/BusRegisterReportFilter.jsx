import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Dropdown from "../../../../Common/LayOut/Dropdown";
import TextInput from "../../../../Common/LayOut/Textinput";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { useDispatch, useSelector } from "react-redux";

const BRANCH_ID = 1;

const BusRegisterReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  recordCount,
  loading: parentLoading,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation();

  const [accYearOptions, setAccYearOptions]         = useState([{ value: "", label: "-- All --" }]);
  const [classOptions, setClassOptions]             = useState([{ value: "", label: "-- All --" }]);
  const [divisionOptions, setDivisionOptions]       = useState([{ value: "", label: "-- All --" }]);
  const [vehicleOptions, setVehicleOptions]         = useState([{ value: "", label: "-- All --" }]);
  const [routeOptions, setRouteOptions]             = useState([{ value: "", label: "-- All --" }]);
  const [boardingPointOptions, setBoardingPointOptions] = useState([{ value: "", label: "-- All --" }]);
  const [placeOptions, setPlaceOptions]             = useState([{ value: "", label: "-- All --" }]);
  const [dropdownLoading, setDropdownLoading]       = useState(false);
  const userId = useSelector((state) => state.auth.userData?.id);

  console.log("BusRegisterReportFilter - userId:", userId);

  /* ─── Fetch Dropdown Data ─── */
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        const safe = (res) => {
          const d = res?.data?.data || res?.data || [];
          return Array.isArray(d) ? d : [];
        };

        const [yearRes, stdRes, divRes, vehicleRes, routeRes, boardingRes, placeRes] =
          await Promise.all([
            axiosInstance.post(`/accyears`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
            axiosInstance.post(`/standards`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
            axiosInstance.post(`/divisions`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
            axiosInstance.post(`/vehicleregisters`, { branchId: BRANCH_ID, userId:null }).catch(() => ({ data: [] })),
            axiosInstance.post(`/routes`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
            axiosInstance.post(`/boardingpoints`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
            axiosInstance.post(`/places`, { branchId: BRANCH_ID, userId:userId }).catch(() => ({ data: [] })),
          ]);

        /* Academic Year */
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

        /* Standards */
        const standards = safe(stdRes);
        setClassOptions([
          { value: "", label: "-- All --" },
          ...standards.map((item) => ({
            value: item.StandardId || item.id,
            label: item.Standard,
          })),
        ]);

        /* Divisions */
        const divisions = safe(divRes);
        setDivisionOptions([
          { value: "", label: "-- All --" },
          ...divisions.map((item) => ({
            value: item.DivisionId || item.id,
            label: item.Division || item.name || item.DivisionId,
          })),
        ]);

        /* Vehicles */
        const vehicles = safe(vehicleRes);
        setVehicleOptions([
          { value: "", label: "-- All --" },
          ...vehicles.map((item) => ({
            value: item.VehicleId || item.id,
            label: item.VehicleNo || item.name,
          })),
        ]);

        /* Routes */
        const routes = safe(routeRes);
        setRouteOptions([
          { value: "", label: "-- All --" },
          ...routes.map((item) => ({
            value: item.RouteId || item.id,
            label: item.Route || item.name,
          })),
        ]);

        /* Boarding Points */
        const boardingPoints = safe(boardingRes);
        setBoardingPointOptions([
          { value: "", label: "-- All --" },
          ...boardingPoints.map((item) => ({
            value: item.BoardingPointId || item.id,
            label: item.Place || '',
          })),
        ]);

        /* Places */
        const places = safe(placeRes);
        setPlaceOptions([
          { value: "", label: "-- All --" },
          ...places.map((item) => ({
            value: item.PlaceId || item.id,
            label: item.Place || item.name,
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

        {/* ── Filter Grid ──────────────────────────────────────────────
            Mobile  : 2 columns
            Tablet  : 4 columns
            Desktop : auto columns
        ─────────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-9 gap-2">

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

          <Dropdown
            label={t("common.vehicle", "Vehicle")}
            value={filters.vehicleId}
            onChange={(val) => onFilterChange("vehicleId", val)}
            options={vehicleOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.route", "Route")}
            value={filters.routeId}
            onChange={(val) => onFilterChange("routeId", val)}
            options={routeOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.boardingPoint", "Boarding Point")}
            value={filters.boardingPointId}
            onChange={(val) => onFilterChange("boardingPointId", val)}
            options={boardingPointOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <Dropdown
            label={t("common.place", "Place")}
            value={filters.placeId}
            onChange={(val) => onFilterChange("placeId", val)}
            options={placeOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          {/* Search — spans 2 cols on mobile so it gets more room */}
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
                placeholder="Name, Adm No, Vehicle..."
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
      </div>
    </div>
  );
};

export default BusRegisterReportFilter;
