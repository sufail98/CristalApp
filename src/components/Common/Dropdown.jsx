import { useEffect, useRef, useState } from "react";

const SearchableSelect = ({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  error,
  disabled,
  label,
  required,
  searchable = true,
  triggerRef,
  openOnFocus = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref             = useRef(null);
  const inputRef        = useRef(null);
  const isMouseFocusRef = useRef(false);

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) {
        setIsOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) inputRef.current.focus();
  }, [isOpen]);

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.stopPropagation();
      if (filtered.length > 0) {
        onChange(filtered[0].value);
        setIsOpen(false);
        setSearch("");
        setTimeout(() => ref.current?.querySelector("[tabindex='0']")?.focus(), 50);
      }
    }
    if (e.key === "Escape") {
      setIsOpen(false);
      setSearch("");
    }
  };

  const selected = options.find((o) => String(o.value) === String(value));
  const filtered = search
    ? options.filter((o) => o.label?.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <div ref={ref} className="relative w-full">

      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Trigger — full box border */}
      <div
        ref={triggerRef}
        tabIndex={disabled ? -1 : 0}
        onMouseDown={() => { isMouseFocusRef.current = true; }}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onFocus={() => {
          if (!disabled && openOnFocus && !isMouseFocusRef.current) setIsOpen(true);
          isMouseFocusRef.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            if (!disabled) setIsOpen(true);
          }
        }}
        className={`w-full h-9 border flex justify-between items-center px-2.5 transition-colors outline-none
          ${disabled ? "bg-gray-50 cursor-not-allowed opacity-60" : "bg-white cursor-pointer"}
          ${error
            ? "border-red-400"
            : isOpen
              ? "border-blue-400"
              : "border-gray-300 hover:border-gray-400"
          }`}
      >
        <span className={`text-xs truncate ${selected ? "text-gray-900" : "text-gray-400"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          className={`w-3 h-3 text-gray-400 transition-transform duration-200 flex-shrink-0 ml-1 ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-[999] w-full bg-white border border-gray-200 rounded-sm mt-0.5 shadow-md overflow-hidden">
          {searchable && (
            <div className="p-1.5 border-b border-gray-100">
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search..."
                className="w-full px-2 py-1 text-xs border border-gray-200 rounded-sm focus:outline-none focus:border-blue-400 bg-gray-50"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
          <div className="max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-gray-400 italic">
                {search ? "No matches found" : "No options available"}
              </div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(""); }}
                  className={`px-3 py-1.5 text-xs cursor-pointer transition-colors
                    ${String(opt.value) === String(value)
                      ? "bg-blue-50 font-medium text-blue-700"
                      : "text-gray-700 hover:bg-gray-50"}`}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default SearchableSelect;