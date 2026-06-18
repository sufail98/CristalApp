import React, { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";

const LanguageDropdown = ({ isOpen, onToggle, isMobile = false }) => {
  const { i18n } = useTranslation();

  const [selectedLanguage, setSelectedLanguage] = useState({
    code: i18n.language || "en",
    name: i18n.language === "ar" ? "العربية - AR" : "English - EN",
    flag: i18n.language === "ar" ? "🇸🇦" : "🇺🇸",
  });

  const languages = [
    { code: "en", name: "English - EN", flag: "🇺🇸" },
    { code: "ar", name: "العربية - AR", flag: "🇸🇦" },
  ];

  const currentLanguage = localStorage.getItem("selectedLanguage") || "en";

  const handleLanguageSelect = (language) => {
    setSelectedLanguage(language);
    i18n.changeLanguage(language.code);
    localStorage.setItem("selectedLanguage", language.code);

    // Switch text direction
    document.documentElement.setAttribute(
      "dir",
      language.code === "ar" ? "rtl" : "ltr"
    );

    // ✅ Close the dropdown after selection - use setTimeout to ensure state updates
    setTimeout(() => {
      if (onToggle) {
        onToggle();
      }
    }, 100);
  };

  // Apply saved language on mount
  useEffect(() => {
    const savedLang = localStorage.getItem("selectedLanguage");
    if (savedLang && savedLang !== i18n.language) {
      i18n.changeLanguage(savedLang);
      document.documentElement.setAttribute(
        "dir",
        savedLang === "ar" ? "rtl" : "ltr"
      );
      setSelectedLanguage(
        languages.find((lang) => lang.code === savedLang) || languages[0]
      );
    } else {
      document.documentElement.setAttribute(
        "dir",
        i18n.language === "ar" ? "rtl" : "ltr"
      );
    }
  }, []);

  // Mobile version - simplified without fixed positioning
  if (isMobile) {
    return (
      <div className="w-full">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onToggle) onToggle();
          }}
          className="w-full flex items-center justify-between px-4 py-3 text-left text-black hover:bg-gray-700 rounded-lg transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">{selectedLanguage.flag}</span>
            <span className="text-sm font-medium">{selectedLanguage.name}</span>
          </div>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Mobile Dropdown Panel */}
        {isOpen && (
          <div className="mt-2 bg-gray-700 rounded-lg overflow-hidden">
            {languages.map((language) => (
              <button
                key={language.code}
                onClick={(e) => {
                  e.stopPropagation();
                  handleLanguageSelect(language);
                }}
                className={`w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-600 transition-colors duration-150 ${
                  selectedLanguage.code === language.code
                    ? "bg-gray-600"
                    : ""
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    selectedLanguage.code === language.code
                      ? "border-blue-400 bg-primary"
                      : "border-gray-400"
                  }`}
                >
                  {selectedLanguage.code === language.code && (
                    <div className="w-2 h-2 bg-white rounded-full" />
                  )}
                </div>
                <span className="text-lg">{language.flag}</span>
                <span
                  className={`text-sm ${
                    selectedLanguage.code === language.code
                      ? "text-blue-300 font-medium"
                      : "text-gray-200"
                  }`}
                >
                  {language.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Desktop version - original with fixed positioning
  return (
    <>
      {/* Background overlay */}
      {isOpen && (
        <div
          className=" inset-0 z-40"
          onClick={(e) => {
            e.stopPropagation();
            if (onToggle) onToggle();
          }}
        />
      )}

      {/* Dropdown trigger */}
      <div
        className={` ${currentLanguage === "ar" ? "left-[300px]" : "right-[100px]"} z-50 cursor-pointer`}
      >
        <div
          className="relative"
          onClick={(e) => {
            e.stopPropagation();
            if (onToggle) onToggle();
          }}
        >
          <button className="flex items-center space-x-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-700  transition-colors duration-200">
            <span className="hidden sm:inline text-black">
              {selectedLanguage.code.toUpperCase()}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 text-black ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Dropdown panel */}
          <div
            className={`absolute top-full right-0 mt-2 shadow-2xl w-50 bg-white border border-gray-200 rounded-xl  transform transition-all duration-300 ease-out ${
              isOpen
                ? "opacity-100 scale-100 translate-y-0"
                : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
            }`}
          >
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800 mb-1">
                Choose your language
              </h3>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {languages.map((language) => (
                <button
                  key={language.code}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLanguageSelect(language);
                  }}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-150 ${
                    selectedLanguage.code === language.code
                      ? "bg-primary border-r-2 border-blue-500"
                      : ""
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      selectedLanguage.code === language.code
                        ? "border-blue-500 bg-primary"
                        : "border-gray-300"
                    }`}
                  >
                    {selectedLanguage.code === language.code && (
                      <div className="w-2 h-2 bg-white rounded-full" />
                    )}
                  </div>
                  <span className="text-lg">{language.flag}</span>
                  <span
                    className={`text-sm ${
                      selectedLanguage.code === language.code
                        ? "text-blue-700 font-medium"
                        : "text-gray-700"
                    }`}
                  >
                    {language.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LanguageDropdown;