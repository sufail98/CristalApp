import React, { useEffect, useState } from 'react';
// import apps from '../../utils/menuData';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageDropdown from '../Common/LanguageDropdown';
import UserIcon from '../Common/UserIcon';
import { useDispatch, useSelector } from 'react-redux';
import { setAppMenus } from '../../redux/slice/appMenusSlice';
import { FaChevronLeft } from 'react-icons/fa';
import useMenuPermission from '../../hooks/useMenuPermission';
import { setBranchData, setBranchLoading } from '../../redux/slice/branchSlice';
import axiosInstance from '../../utils/axiosConfig';

const Home = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeDropdown, setActiveDropdown] = useState(null);
  const dispatch = useDispatch();
  const { branchData } = useSelector((state) => state.branch);
  const { apps } = useMenuPermission();
  console.log("🚀 ~ file: Home.jsx:24 ~ Home ~ apps:", apps)


  const canGoBack = window.history.length > 1;
  useEffect(() => {
    const loadBranchData = async () => {
      // Skip if already loaded (persisted)
      if (branchData) return;

      try {
        dispatch(setBranchLoading());
        const response = await axiosInstance.get("branch-byid/1");
        dispatch(setBranchData(response.data));
      } catch (error) {
        console.error("Failed to fetch branch data:", error);
        // dispatch(setBranchError(error?.response?.data || error.message));
      }
    };

    loadBranchData();
  }, [dispatch, branchData]);

  const handleDropdownToggle = (dropdownName) => {
    setActiveDropdown((prev) => (prev === dropdownName ? null : dropdownName));
  };

  return (
    <div className="home-page">
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-18px) scale(1.04); }
        }

        @keyframes floatDiag {
          0%, 100% { transform: translate(0px, 0px); }
          50% { transform: translate(12px, -14px); }
        }

        @keyframes pulse-soft {
          0%, 100% { opacity: 0.18; }
          50% { opacity: 0.32; }
        }

        @keyframes driftA {
          0%   { transform: translate(0px, 0px) scale(1); }
          25%  { transform: translate(30px, -20px) scale(1.03); }
          50%  { transform: translate(15px, -40px) scale(1.06); }
          75%  { transform: translate(-20px, -20px) scale(1.03); }
          100% { transform: translate(0px, 0px) scale(1); }
        }

        @keyframes driftB {
          0%   { transform: translate(0px, 0px) scale(1); }
          30%  { transform: translate(-25px, 18px) scale(1.04); }
          60%  { transform: translate(20px, 35px) scale(1.02); }
          100% { transform: translate(0px, 0px) scale(1); }
        }

        @keyframes driftC {
          0%   { transform: translateX(-50%) translateY(0px); }
          50%  { transform: translateX(-50%) translateY(-22px); }
          100% { transform: translateX(-50%) translateY(0px); }
        }
        
        .app-card {
          animation: fadeInUp 0.6s ease-out backwards;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .app-card:hover {
          transform: translateY(-8px) scale(1.02);
        }
        
        .app-icon-wrapper {
          transition: all 0.3s ease;
        }
        
        .app-card:hover .app-icon-wrapper {
          transform: scale(1.1) rotate(5deg);
          filter: drop-shadow(0 8px 16px rgba(0,0,0,0.2));
        }
        
        .app-icon-wrapper svg {
          width: 100%;
          height: 100%;
          display: block;
        }
      `}</style>

      <div className="relative z-10">
        <main className="px-3">
          <div>
            <div className="sticky top-0 flex items-center justify-between pt-3">

              {/* ── Left: Back Button + Branch Logo/Name ── */}
              <div className="flex items-center gap-3">
                {canGoBack && (
                  <button title='GO TO PREVIOUS PAGE'>
                    <FaChevronLeft className='cursor-pointer rotate-180' onClick={() => navigate(-1)} />
                  </button>
                )}

                {branchData?.logo && (
                  <img
                    src={branchData.logo}
                    alt={branchData.branchName || 'Branch Logo'}
                    className="w-10 h-10 rounded-full object-cover border border-gray-200 shadow-sm"
                  />
                )}
                {branchData?.branchName && (
                  <span className="text-lg font-semibold text-slate-800 truncate max-w-[200px]">
                    {branchData.branchName}
                  </span>
                )}
              </div>

              <img src="/images/cristal horizonal logo pntg-01.png" className='fixed right-20 bottom-10 w-[200px]' alt="" />

              <div className="flex items-center gap-2">
                <UserIcon />
              </div>
            </div>

            <div className="max-w-4xl mx-auto mt-8">
              <div className="grid grid-cols-5 gap-0 space">
                {apps.map((app, index) => (
                  <div
                    key={index}
                    className="app-card group cursor-pointer mb-4 md:mb-8"
                    style={{ animationDelay: `${index * 0.05}s` }}
                    onClick={() => {
                      // Do nothing for inventory and calendar
                      if (app.key === 'inventory' || app.key === 'calendar') return;

                      // Open external link for website
                      if (app.key === 'website') {
                        window.open('https://www.techzera.in/', '_blank');
                        return;
                      }

                      // Default behavior
                      dispatch(setAppMenus({
                        menus: app.menus,
                        pageTitle: t(app.nameKey),
                        appKey: app.nameKey,
                      }));
                      navigate(app.url, { state: { menus: app.menus } });
                    }}
                  >
                    <div className="flex flex-col items-center gap-3 h-full">
                      <div className="app-icon-wrapper w-16 h-16 flex items-center justify-center">
                        {typeof app.icon === 'function'
                          ? React.createElement(app.icon)
                          : <span className="text-3xl">{app.icon}</span>}
                      </div>
                      <span className="text-slate-800 text-center font-medium text-sm leading-tight max-w-[80px]">
                        {t(app.nameKey, app.name)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Home;