import { useState, useMemo, useRef, useEffect, useLayoutEffect } from "react";
import Loading from "../Loading";

/* ─────────────────────────────────────────────
   Gear / Settings Icon
───────────────────────────────────────────── */
const GearIcon = ({ onClick }) => (
    <button
        onClick={onClick}
        className="flex items-center justify-center w-7 h-7 rounded hover:bg-gray-200 transition-colors"
        aria-label="Column settings"
    >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    </button>
);

/* ─────────────────────────────────────────────
   Chevron Icons
───────────────────────────────────────────── */
const ChevronLeft = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
);

const ChevronRight = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
);

/* ─────────────────────────────────────────────
   Inline Header Pagination
───────────────────────────────────────────── */
const InlinePagination = ({
    currentPage,
    totalPages,
    displayEnd,
    totalItems,
    onPrevious,
    onNext,
}) => {
    if (totalItems === 0) return null;

    return (
        <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-gray-500 whitespace-nowrap">
                {Math.min(displayEnd, totalItems)}/{totalItems}
            </span>
            <button
                onClick={onPrevious}
                disabled={currentPage === 1}
                className={`flex items-center justify-center w-6 h-6 rounded transition-colors
                    ${currentPage === 1
                        ? "text-gray-300 cursor-not-allowed"
                        : "text-gray-500 hover:bg-gray-200 hover:text-gray-700 cursor-pointer"
                    }`}
                aria-label="Previous page"
            >
                <ChevronLeft />
            </button>
            <button
                onClick={onNext}
                disabled={currentPage === totalPages || totalPages <= 1}
                className={`flex items-center justify-center w-6 h-6 rounded transition-colors
                    ${currentPage === totalPages || totalPages <= 1
                        ? "text-gray-300 cursor-not-allowed"
                        : "text-gray-500 hover:bg-gray-200 hover:text-gray-700 cursor-pointer"
                    }`}
                aria-label="Next page"
            >
                <ChevronRight />
            </button>
        </div>
    );
};

/* ─────────────────────────────────────────────
   Checkbox Component
───────────────────────────────────────────── */
const Checkbox = ({ checked, indeterminate = false, onChange, className = "" }) => {
    const ref = useRef(null);

    useEffect(() => {
        if (ref.current) {
            ref.current.indeterminate = indeterminate;
        }
    }, [indeterminate]);

    return (
        <label className={`inline-flex items-center cursor-pointer ${className}`}>
            <input
                ref={ref}
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="sr-only"
            />
            <span
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "20px",
                    height: "20px",
                    borderRadius: "6px",
                    border: checked || indeterminate ? "1.5px solid #1B5FAA" : "1.5px solid #D1D5DB",
                    backgroundColor: "transparent",
                    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                    boxSizing: "border-box",
                    flexShrink: 0,
                }}
            >
                {checked && !indeterminate && (
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M3 8L6.5 11.5L13 5" stroke="#1B5FAA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                )}
                {indeterminate && (
                    <svg width="12" height="2" viewBox="0 0 12 2" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 1H11" stroke="#1B5FAA" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                )}
            </span>
        </label>
    );
};

/* ─────────────────────────────────────────────
   Column-toggle dropdown
───────────────────────────────────────────── */
const ColumnToggleDropdown = ({ columns, visibleColumns, toggleColumn, onClose }) => {
    const ref = useRef(null);
    const columnsListRef = useRef(null);

    useEffect(() => {
        const handler = (e) => {
            if (ref.current && !ref.current.contains(e.target)) onClose();
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [onClose]);

    return (
        <div 
            ref={ref} 
            className="absolute right-0 top-full z-50 mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg p-2 h-[350px] overflow-hidden flex flex-col"
        >
            <div 
                ref={columnsListRef}
                className="overflow-y-auto flex-1"
            >
                {columns
                    .filter((col) => col.key !== "SNo")
                    .map((col) => (
                        <label
                            key={col.key}
                            className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 cursor-pointer text-sm text-gray-700 flex-shrink-0"
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            <input
                                type="checkbox"
                                checked={!!visibleColumns[col.key]}
                                onChange={() => toggleColumn(col.key)}
                                className="accent-blue-500 h-3.5 w-3.5 flex-shrink-0"
                            />
                            <span className="text-left">{col.label}</span>
                        </label>
                    ))}
            </div>
        </div>
    );
};

/* ─────────────────────────────────────────────
   Main ContentTable
───────────────────────────────────────────── */
const ContentTable = ({
    columns,
    data,
    actions,
    renderCell,
    itemsPerPage: itemsPerPageProp = 80,
    headerActions = [],
    selectable = false,
    onSelectionChange,
    selectedRowKey = "id",
    loading = false,
    maxHeight = "82vh",
    defaultVisibleColumns = [],
    footerData = null,
    serverPagination = false,
    currentPage: serverPage,
    totalPages: serverTotalPages,
    totalItems: serverTotalItems,
    onPageChange,
    onVisibleColumnsChange,
}) => {
    // ── Separate refs for desktop and mobile scroll containers ──
    const desktopScrollRef = useRef(null);
    const mobileScrollRef = useRef(null);

    // ── Saved scroll positions ──
    const scrollPosRef = useRef({ top: 0, left: 0 });

    // ── Client-side pagination state ──
    const [clientPage, setClientPage] = useState(1);

    // ── Column visibility ──
    const [visibleColumns, setVisibleColumns] = useState(() => {
        if (defaultVisibleColumns.length > 0) {
            return Object.fromEntries(
                columns.map((col) => [col.key, defaultVisibleColumns.includes(col.key)])
            );
        }
        return Object.fromEntries(columns.map((col) => [col.key, true]));
    });
    const [showColumnToggle, setShowColumnToggle] = useState(false);

    // ── Row selection ──
    const [selectedKeys, setSelectedKeys] = useState(new Set());

    // ── Update visible columns when new columns are added ──
    useEffect(() => {
        setVisibleColumns((prev) => {
            const updated = { ...prev };
            columns.forEach((col) => {
                if (updated[col.key] === undefined) {
                    updated[col.key] = true;
                }
            });
            return updated;
        });
    }, [columns]);

    // ── Restore scroll position after column toggle ──
    useLayoutEffect(() => {
        // Restore scroll position to both containers
        if (desktopScrollRef.current) {
            desktopScrollRef.current.scrollTop = scrollPosRef.current.top;
            desktopScrollRef.current.scrollLeft = scrollPosRef.current.left;
        }
        if (mobileScrollRef.current) {
            mobileScrollRef.current.scrollTop = scrollPosRef.current.top;
            mobileScrollRef.current.scrollLeft = scrollPosRef.current.left;
        }
    }, [visibleColumns]); // Run when visible columns change

    // ── Notify parent of initial visible columns ──
    useEffect(() => {
        const visibleKeys = Object.entries(visibleColumns)
            .filter(([, v]) => v)
            .map(([k]) => k);
        onVisibleColumnsChange?.(visibleKeys);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ─── Unified pagination values ─── */
    const currentPage = serverPagination ? (serverPage ?? 1) : clientPage;
    const totalItems = serverPagination ? (serverTotalItems ?? data.length) : data.length;
    const itemsPerPage = serverPagination ? (itemsPerPageProp ?? 10) : itemsPerPageProp;
    const totalPages = serverPagination
        ? (serverTotalPages ?? Math.max(1, Math.ceil(totalItems / itemsPerPage)))
        : Math.max(1, Math.ceil(data.length / itemsPerPage));

    const clientStartIndex = (clientPage - 1) * itemsPerPage;
    const clientEndIndex = clientStartIndex + itemsPerPage;

    const currentData = useMemo(() => {
        if (serverPagination) return data;
        return data.slice(clientStartIndex, clientEndIndex);
    }, [serverPagination, data, clientStartIndex, clientEndIndex]);

    /* ─── Serial number offset ─── */
    const displayStartIndex = serverPagination
        ? (currentPage - 1) * itemsPerPage
        : clientStartIndex;

    /* ─── Display range for the "X/Y" counter ─── */
    const displayEnd = serverPagination
        ? currentPage * itemsPerPage
        : clientEndIndex;

    /* ─── Active (visible) columns ─── */
    const activeColumns = useMemo(
        () => columns.filter((col) => visibleColumns[col.key]),
        [columns, visibleColumns]
    );

    /* ─── Reset client page when data shrinks ─── */
    useEffect(() => {
        if (!serverPagination && clientPage > totalPages) {
            setClientPage(1);
        }
    }, [data.length, totalPages, clientPage, serverPagination]);

    /* ─── Row key helper ─── */
    const getRowKey = (row, index) =>
        row[selectedRowKey] !== undefined
            ? String(row[selectedRowKey])
            : String(displayStartIndex + index);

    /* ─── Select-all logic (scoped to current page) ─── */
    const currentPageKeys = currentData.map((row, i) => getRowKey(row, i));
    const allCurrentSelected = currentPageKeys.length > 0 && currentPageKeys.every((k) => selectedKeys.has(k));
    const someCurrentSelected = currentPageKeys.some((k) => selectedKeys.has(k)) && !allCurrentSelected;

    const toggleSelectAll = () => {
        setSelectedKeys((prev) => {
            const next = new Set(prev);
            if (allCurrentSelected) {
                currentPageKeys.forEach((k) => next.delete(k));
            } else {
                currentPageKeys.forEach((k) => next.add(k));
            }
            const selectedRows = data.filter((row, i) => next.has(getRowKey(row, i)));
            onSelectionChange?.(selectedRows);
            return next;
        });
    };

    const toggleRow = (key) => {
        setSelectedKeys((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            const selectedRows = data.filter((r, i) => next.has(getRowKey(r, i)));
            onSelectionChange?.(selectedRows);
            return next;
        });
    };

    const selectedCount = selectedKeys.size;

    /* ─── Pagination handlers ─── */
    const handlePrevious = () => {
        if (currentPage <= 1) return;
        if (serverPagination) onPageChange?.(currentPage - 1);
        else setClientPage((p) => p - 1);
    };

    const handleNext = () => {
        if (currentPage >= totalPages) return;
        if (serverPagination) onPageChange?.(currentPage + 1);
        else setClientPage((p) => p + 1);
    };

    /* ─── Column toggle ───
       Save scroll position before toggle
    ─── */
    const toggleColumn = (key) => {
        // Save current scroll positions from both containers
        if (desktopScrollRef.current) {
            scrollPosRef.current = {
                top: desktopScrollRef.current.scrollTop,
                left: desktopScrollRef.current.scrollLeft,
            };
        } else if (mobileScrollRef.current) {
            scrollPosRef.current = {
                top: mobileScrollRef.current.scrollTop,
                left: mobileScrollRef.current.scrollLeft,
            };
        }

        // Update visible columns (triggers useLayoutEffect)
        setVisibleColumns((prev) => {
            const updated = { ...prev, [key]: !prev[key] };
            const visibleKeys = Object.entries(updated)
                .filter(([, v]) => v)
                .map(([k]) => k);
            onVisibleColumnsChange?.(visibleKeys);
            return updated;
        });
    };

    /* ─── Alignment helper ─── */
    const getAlignmentClass = (align) => {
        switch (align) {
            case "right": return "text-right";
            case "center": return "text-center";
            default: return "text-left";
        }
    };

    const totalCols = activeColumns.length + (actions?.length > 0 ? 1 : 0) + (selectable ? 1 : 0);
    const hasActions = actions?.length > 0;
    const hasFooter = footerData !== null && typeof footerData === "object";

    const resolvedMaxHeight = maxHeight
        ? typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight
        : undefined;

    /* ─── Shared pagination props ─── */
    const paginationProps = {
        currentPage,
        totalPages,
        displayEnd,
        totalItems,
        onPrevious: handlePrevious,
        onNext: handleNext,
    };

    /* ─── Header-right cell: [pagination] [gear] ─── */
    const HeaderRightContent = () => (
        <div className="flex items-center justify-end gap-1">
            <InlinePagination {...paginationProps} />
            <div className="relative">
                <GearIcon onClick={() => setShowColumnToggle((v) => !v)} />
                {showColumnToggle && (
                    <ColumnToggleDropdown
                        columns={columns}
                        visibleColumns={visibleColumns}
                        toggleColumn={toggleColumn}
                        onClose={() => setShowColumnToggle(false)}
                    />
                )}
            </div>
        </div>
    );

    /* ═══════════════════════════════════════════
       LOADING STATE
    ═══════════════════════════════════════════ */
    if (loading) {
        return <Loading />;
    }

    /* ═══════════════════════════════════════════
       RENDER
    ═══════════════════════════════════════════ */
    return (
        <div className="w-full">

            {/* ── Header Actions Bar + Footer Totals ── */}
            {headerActions.length > 0 && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-b-0 border-gray-200 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <>
                            <span className="text-sm font-semibold text-[#0F4C81]">
                                {String(selectedCount).padStart(2, "0")} Item{selectedCount !== 1 ? "s" : ""} Selected
                            </span>
                            <div className="h-5 w-px bg-gray-200 mx-1" />
                            {headerActions.map((action, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => action.onClick?.()}
                                    disabled={action.disabled}
                                    title={action.tooltip || action.label}
                                    className={`
                                        flex items-center gap-0.5 px-1 py-1 rounded text-xs font-medium transition-colors
                                        ${action.disabled
                                            ? "text-gray-300 cursor-not-allowed bg-gray-50"
                                            : "text-[#5A5A5A] hover:bg-gray-100 hover:text-gray-800 bg-white cursor-pointer"
                                        }
                                        ${action.className || ""}
                                    `}
                                >
                                    {action.icon && <span className="flex items-center">{action.icon}</span>}
                                    <span className="text-[12px]">{action.label}</span>
                                </button>
                            ))}
                        </>
                    </div>

                    {hasFooter && (
                        <div className="flex items-center gap-4 ml-auto">
                            {activeColumns
                                .filter((col) => col.key !== "SNo" && footerData[col.key] !== undefined)
                                .map((col) => (
                                    <div key={col.key} className="flex items-center gap-1.5">
                                        <span className="text-xs text-gray-500">{col.label}:</span>
                                        <span className="text-xs font-bold text-[#0F4C81]">
                                            {col.render
                                                ? col.render(footerData[col.key], footerData)
                                                : footerData[col.key]}
                                        </span>
                                    </div>
                                ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── Record Count + Totals Bar ── */}
            {totalItems > 0 && (
                <div className="flex items-center justify-between px-1 py-1.5 text-xs text-gray-600">
                    <span>
                        Showing <span className="font-semibold">{totalItems}</span> records
                    </span>
                    {hasFooter && footerData.TotalAmount !== undefined && (
                        <span className="text-gray-500">
                            Total: <span className="font-bold text-[#0F4C81]">
                                {activeColumns.find(col => col.key === "TotalAmount")?.render
                                    ? activeColumns.find(col => col.key === "TotalAmount").render(footerData.TotalAmount, footerData)
                                    : footerData.TotalAmount}
                            </span>
                        </span>
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════
                MOBILE CARD VIEW  (< md)
            ══════════════════════════════════════════════ */}
            <div className="block md:hidden">
                <div className="flex items-center justify-end gap-1 mb-2 relative">
                    <InlinePagination {...paginationProps} />
                    <div className="relative">
                        <GearIcon onClick={() => setShowColumnToggle((v) => !v)} />
                        {showColumnToggle && (
                            <ColumnToggleDropdown
                                columns={columns}
                                visibleColumns={visibleColumns}
                                toggleColumn={toggleColumn}
                                onClose={() => setShowColumnToggle(false)}
                            />
                        )}
                    </div>
                </div>

                <div
                    ref={mobileScrollRef}
                    style={resolvedMaxHeight ? { maxHeight: resolvedMaxHeight, overflowY: "auto" } : {}}
                >
                    {currentData.length > 0 ? (
                        <div className="space-y-3">
                            {currentData.map((row, rowIndex) => {
                                const rowKey = getRowKey(row, rowIndex);
                                const isSelected = selectedKeys.has(rowKey);
                                return (
                                    <div
                                        key={rowIndex}
                                        className={`border p-4 transition-colors ${
                                            isSelected
                                                ? "border-blue-300 bg-blue-50"
                                                : rowIndex % 2 === 0
                                                    ? "border-gray-200 bg-white"
                                                    : "border-gray-200 bg-gray-50"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs text-gray-400">
                                                #{displayStartIndex + rowIndex + 1}
                                            </span>
                                            {selectable && (
                                                <Checkbox
                                                    checked={isSelected}
                                                    onChange={() => toggleRow(rowKey)}
                                                />
                                            )}
                                        </div>

                                        <div className="space-y-2 mt-2">
                                            {activeColumns
                                                .filter((col) => col.key !== "SNo")
                                                .map((col) => (
                                                    <div key={col.key} className="flex items-start gap-2">
                                                        <span className="text-xs font-semibold text-gray-500 min-w-[110px]">
                                                            {col.label}
                                                        </span>
                                                        <span className={`text-xs text-gray-800 ${getAlignmentClass(col.align)}`}>
                                                            {col.render
                                                                ? col.render(row[col.key], row)
                                                                : renderCell
                                                                    ? renderCell(col.key, row)
                                                                    : (row[col.key] ?? "-")}
                                                        </span>
                                                    </div>
                                                ))}
                                        </div>

                                        {hasActions && (
                                            <div className="mt-3 pt-2 border-t border-gray-100 flex flex-wrap gap-2">
                                                {actions.map((action, idx) => (
                                                    <button
                                                        key={idx}
                                                        title={action.tooltip || action.title || action.label}
                                                        className={`${action.className || ""} border-none`}
                                                        onClick={() => action.onClick(row)}
                                                    >
                                                        {action.icon || action.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-10 border border-dashed border-blue-200 rounded-lg bg-blue-50 text-center mx-3">
                            <h3 className="text-lg font-semibold text-blue-700 mb-1">No records found</h3>
                            <p className="text-sm text-blue-600 max-w-xs">
                                There are no items to display right now. Try adjusting filters or adding new entries.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* ══════════════════════════════════════════════
                DESKTOP TABLE VIEW  (≥ md)
            ══════════════════════════════════════════════ */}
            <div className="hidden md:block w-full">
                <div
                    ref={desktopScrollRef}
                    style={{
                        border: "1px solid #e5e7eb",
                        borderTop: headerActions.length > 0 ? "none" : "1px solid #e5e7eb",
                        ...(resolvedMaxHeight && {
                            maxHeight: resolvedMaxHeight,
                            minHeight: resolvedMaxHeight,
                            overflowY: "auto",
                            overflowX: "auto",
                        }),
                        display: "block",
                        width: "100%",
                    }}
                >
                    <table className="w-full border-collapse" style={{ tableLayout: "auto", width: "100%", boxSizing: "border-box" }}>

                        {/* ── HEADER ── */}
                        {currentData.length > 0 && (
                            <thead style={resolvedMaxHeight ? { position: "sticky", top: 0, zIndex: 10 } : {}}>
                                <tr className="bg-[#F0F8FF]">
                                    {selectable && (
                                        <th className="px-3 py-2 text-center bg-[#F0F8FF]" style={{ width: "44px" }}>
                                            <Checkbox
                                                checked={allCurrentSelected}
                                                indeterminate={someCurrentSelected}
                                                onChange={toggleSelectAll}
                                            />
                                        </th>
                                    )}

                                    {activeColumns.map((col) => (
                                        <th
                                            key={col.key}
                                            style={{ width: col.width || "auto" }}
                                            className={`text-sm font-semibold text-gray-700 px-4 py-0.5 bg-[#F0F8FF] ${getAlignmentClass(col.align)}`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}

                                    <th className="px-4 py-0.5 bg-[#F0F8FF]" style={{ width: "auto" }}>
                                        <HeaderRightContent />
                                    </th>
                                </tr>
                            </thead>
                        )}

                        {/* ── BODY ── */}
                        <tbody>
                            {currentData.length > 0 ? (
                                currentData.map((row, rowIndex) => {
                                    const rowKey = getRowKey(row, rowIndex);
                                    const isSelected = selectedKeys.has(rowKey);
                                    return (
                                        <tr
                                            key={rowIndex}
                                            className="transition-colors hover:brightness-95"
                                            style={{
                                                backgroundColor: isSelected
                                                    ? "#EFF6FF"
                                                    : rowIndex % 2 === 0 ? "#ffffff" : "#f9fafb",
                                                borderBottom: "1px solid #e5e7eb",
                                            }}
                                        >
                                            {selectable && (
                                                <td className="px-3 py-0.5 text-center" style={{ width: "44px" }}>
                                                    <Checkbox
                                                        checked={isSelected}
                                                        onChange={() => toggleRow(rowKey)}
                                                    />
                                                </td>
                                            )}

                                            {activeColumns.map((col) => (
                                                <td
                                                    key={col.key}
                                                    style={{ width: col.width || "auto" }}
                                                    className={`px-4 py-2 text-xs text-gray-700 ${getAlignmentClass(col.align)}`}
                                                >
                                                    {col.key === "SNo"
                                                        ? displayStartIndex + rowIndex + 1
                                                        : col.render
                                                            ? col.render(row[col.key], row)
                                                            : renderCell
                                                                ? renderCell(col.key, row)
                                                                : (row[col.key] ?? "-")}
                                                </td>
                                            ))}

                                            <td className="px-4 py-2" style={{ width: "auto" }}>
                                                {hasActions && (
                                                    <div className="flex gap-1.5 justify-center">
                                                        {actions.map((action, idx) => (
                                                            <button
                                                                key={idx}
                                                                title={action.tooltip || action.title || action.label}
                                                                className={`${action.className || ""} border-none`}
                                                                onClick={() => action.onClick(row)}
                                                            >
                                                                {action.icon || action.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={totalCols + 1} className="px-6 py-10 bg-blue-50">
                                        <div className="flex flex-col items-center justify-center gap-1">
                                            <h3 className="text-base font-semibold text-primary">No records available</h3>
                                            <p className="text-sm text-center text-gray-600 max-w-xs">No entries match your current query. Try changing filters or create new data.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ContentTable;