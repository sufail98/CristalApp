import React, { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../redux/slice/auth/authSlice';

const UserIcon = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const auth = useSelector((state) => state.auth);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const handleLogout = () => {
        dispatch(logout());
        setIsDropdownOpen(false);
        navigate('/login');
    };

    return (
        <div className='relative'>
            <div
                className='flex items-center gap-2 cursor-pointer hover:opacity-80'
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
                <span className='text-black font-medium'>{auth.userData?.name}</span>
                <div className='w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white font-semibold text-lg'>
                    {auth.userData?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
            </div>

            {isDropdownOpen && (
                <div className='absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-1 z-10'>
                    <button
                        onClick={handleLogout}
                        className='w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 flex items-center gap-2'
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                            />
                        </svg>
                        Logout
                    </button>
                </div>
            )}
        </div>
    )
}

export default UserIcon