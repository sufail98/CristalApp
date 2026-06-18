// components/FormInputs.jsx
import React from "react";

/* ── ROW wrapper ── */
export const Row = ({ label, required, error, children, bold = false, color }) => (
  <div className="flex items-center mb-0.5 min-h-[28px]">
    <label className={`w-[115px] min-w-[115px] ${bold ? 'font-bold' : ""} text-xs ${color ? color : 'text-gray-700'}  text-left pr-2 leading-tight flex-shrink-0`}>
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    <div className="flex-1 min-w-0">
      {children}
      {error && <p className="text-red-500 text-[10px] mt-0.5 leading-none">{error}</p>}
    </div>
  </div>
);

/* ── INPUT helper ── */
export const Inp = React.forwardRef(({ value, readOnly = false, onChange, type = "text", className = "", ...rest }, ref) => (
  <input
    ref={ref}
    type={type}
    style={{ fontSize: '10px' }}
className={`h-9 px-1.5 border border-gray-300 rounded-sm w-full bg-white outline-none ${className}`}
    value={value}
    onChange={onChange}
    readOnly={readOnly}
    {...rest}
  />
));

Inp.displayName = "Inp";

/* ── SELECT helper ── */
export const Sel = ({ value, onChange, opts, placeholder = "-- Select --", className = "" }) => (
  <select
className={`h-9 text-[12px] px-1.5 border border-gray-300 rounded-sm w-full bg-white outline-none ${className}`}
    value={value}
    onChange={onChange}
  >
    <option value="">{placeholder}</option>
    {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);

/* ── Plus button ── */
const PlusButton = ({ onClick, title = "Add new" }) => (
  <button
    type="button"
    className="w-[26px] h-9 bg-gray-200 border border-gray-300 rounded-sm cursor-pointer text-base flex items-center justify-center flex-shrink-0 hover:bg-gray-300 transition-colors"
    onClick={onClick}
    title={title}
  >
    +
  </button>
);

/* ── SELECT WITH PLUS BUTTON ── */
export const SelWithAdd = ({ value, onChange, opts, onAdd }) => (
  <div className="flex gap-1 items-center">
    <Sel value={value} onChange={onChange} opts={opts} />
    <PlusButton onClick={onAdd} />
  </div>
);

/* ── RELATION AUTOCOMPLETE ── */
const RELATION_SUGGESTIONS = [
  "Father", "Mother", "Guardian", "Uncle", "Aunt", "Other",
  "Brother", "Sister", "Grandfather", "Grandmother", "Stepfather", "Stepmother"
];

export const RelationInput = ({ value, onChange }) => {
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [filtered, setFiltered] = React.useState([]);
  const wrapperRef = React.useRef(null);

  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    onChange(val);
    if (val.trim()) {
      const matches = RELATION_SUGGESTIONS.filter(r =>
        r.toLowerCase().includes(val.toLowerCase())
      );
      setFiltered(matches);
      setShowSuggestions(true);
    } else {
      setFiltered(RELATION_SUGGESTIONS);
      setShowSuggestions(true);
    }
  };

  const handleSelect = (suggestion) => {
    onChange(suggestion);
    setShowSuggestions(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <input
        type="text"
        className="h-9 text-[12px] px-1.5 border border-gray-300 rounded-sm w-full bg-white outline-none"
        value={value}
        onChange={handleInputChange}
        onFocus={() => {
          setFiltered(
            value.trim()
              ? RELATION_SUGGESTIONS.filter(r => r.toLowerCase().includes(value.toLowerCase()))
              : RELATION_SUGGESTIONS
          );
          setShowSuggestions(true);
        }}
        placeholder="Type or select relation..."
        autoComplete="off"
      />
      {showSuggestions && filtered.length > 0 && (
        <ul className="absolute top-full left-0 right-0 bg-white border border-gray-300 border-t-0 rounded-b z-[9999] m-0 p-0 list-none max-h-40 overflow-y-auto shadow-md">
          {filtered.map(s => (
            <li
              key={s}
              onMouseDown={() => handleSelect(s)}
              className={`px-2 py-1.5 text-xs cursor-pointer hover:bg-gray-100 ${s.toLowerCase() === value.toLowerCase()
                  ? "text-blue-700 bg-blue-50"
                  : "text-gray-700"
                }`}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ── TEXTAREA helper ── */
export const TextArea = ({ value, onChange, rows = 2, placeholder = "", className = "" }) => (
  <textarea
    className={`h-auto min-h-[60px] text-[12px] px-1.5 py-1 border border-gray-300 rounded-sm w-full bg-white outline-none resize-y leading-relaxed ${className}`}
    value={value}
    onChange={onChange}
    rows={rows}
    placeholder={placeholder}
  />
);

/* ── CHECKBOX helper ── */
export const Checkbox = ({ checked, onChange, label, className = "" }) => (
  <label className={`flex items-center gap-1.5 text-xs cursor-pointer ${className}`}>
    <input
      type="checkbox"
      className="w-3.5 h-3.5"
      checked={checked}
      onChange={onChange}
    />
    {label}
  </label>
);

/* ── RADIO GROUP helper ── */
export const RadioGroup = ({ name, options, value, onChange }) => (
  <div className="flex items-center gap-3 h-[26px]">
    {options.map(opt => (
      <label key={opt.value} className="flex items-center gap-1 cursor-pointer text-xs">
        <input
          type="radio"
          name={name}
          value={opt.value}
          checked={value === opt.value}
          onChange={() => onChange(opt.value)}
          className="w-3.5 h-3.5"
        />
        {opt.label}
      </label>
    ))}
  </div>
);

/* ── SECTION HEADER ── */
export const SectionHeader = ({ title }) => (
  <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 pb-0.5 mb-1 mt-2.5">
    {title}
  </div>
);

/* ── STAT BADGE ── */
export const StatBadge = ({ label, value, color = "blue" }) => {
  const colorClasses = {
    blue: "text-blue-700 bg-blue-50 border-blue-200",
    pink: "text-pink-700 bg-pink-50 border-pink-200",
    green: "text-green-700 bg-green-50 border-green-200",
  };

  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[11px] font-semibold ${colorClasses[color]}`}>
      <span className="text-gray-500 font-normal">{label}:</span>
      <span className="text-[13px]">{value}</span>
    </div>
  );
};

/* ── READ ONLY INPUT ── */
export const ReadOnlyInput = ({ value, suffix = "", bold, color }) => (
  <div className="relative">
    <input
      readOnly
      className={`h-9 ${bold ? 'font-bold' : ""} ${color ? color : ''} text-[12px] px-1.5 border border-gray-300 rounded-sm w-full bg-gray-100 cursor-not-allowed outline-none`}
      value={value}
    />
    {/* {suffix && (
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-500 whitespace-nowrap">
        {suffix}
      </span>
    )} */}
  </div>
);