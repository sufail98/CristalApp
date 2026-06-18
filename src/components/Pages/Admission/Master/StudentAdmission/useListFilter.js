// useListFilter.js
import { useState, useMemo } from "react";

const useListFilter = ({
  data = [],
  searchKeys = [],
  dateKey = "",
  defaultFromDate = "",  // ← ADD
  defaultToDate = "",    // ← ADD
}) => {
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState(defaultFromDate);   // ← USE DEFAULT
  const [toDate, setToDate] = useState(defaultToDate);         // ← USE DEFAULT

  const filteredData = useMemo(() => {
    let result = [...data];

    // Search filter
    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter((item) =>
        searchKeys.some((key) =>
          String(item[key] || "").toLowerCase().includes(term)
        )
      );
    }

    // Date range filter
    if (dateKey && (fromDate || toDate)) {
      result = result.filter((item) => {
        const itemDate = item[dateKey] ? new Date(item[dateKey]) : null;
        if (!itemDate) return false;

        const from = fromDate ? new Date(fromDate + "T00:00:00") : null;
        const to = toDate ? new Date(toDate + "T23:59:59") : null;

        if (from && itemDate < from) return false;
        if (to && itemDate > to) return false;
        return true;
      });
    }

    return result;
  }, [data, search, fromDate, toDate, searchKeys, dateKey]);

  const clearFilter = () => {
    setFromDate("");
    setToDate("");
  };

  return {
    search,
    setSearch,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    clearFilter,
    filteredData,
  };
};

export default useListFilter;