import React, { useEffect, useState, useRef } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import * as tus from "tus-js-client";
import { FaSave, FaTimes, FaTimesCircle, FaStar, FaRegStar, FaVideo, FaUpload, FaFile, FaImage, FaExternalLinkAlt, FaPlay } from 'react-icons/fa'
import Navbar from '../../../Common/Navbar'
import SearchableSelect from '../../../Common/Dropdown'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import Loading from '../../../Common/Loading'
import TextArea from '../../../Common/LayOut/Textarea'
import { CKEditor } from '@ckeditor/ckeditor5-react'
// Remove ALL ckeditor imports from the component

const {
  ClassicEditor, Bold, Italic, Underline,
  FontFamily, FontSize, FontColor, FontBackgroundColor,
  Essentials, Paragraph, Heading, List,
  BlockQuote, Link, Undo
} = window.CKEDITOR  // ← from the CDN global

// Then use CKEditor component from @ckeditor/ckeditor5-react as normal
// but pass window.CKEDITOR.ClassicEditor as the editor prop


const BRANCH_ID = 1
const VIMEO_TOKEN = import.meta.env.VITE_VIMEO_ACCESS_TOKEN

const VIDEO_EXTS = ["mp4", "mov", "avi", "mkv", "webm", "m4v"]
const isVideoName = (name) => {
  const safeName = typeof name === "string" ? name : name?.filename || name?.path || String(name ?? "")
  return VIDEO_EXTS.includes(safeName?.split(".").pop()?.toLowerCase())
}

/* ================= DATE PARSER HELPER ================= */

const parseToDateInputFormat = (dateStr) => {
  if (!dateStr) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr
  if (dateStr.includes('T')) return dateStr.split('T')[0]
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/')
    if (parts.length === 3) {
      const [month, day, year] = parts
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }
  }
  try {
    const d = new Date(dateStr)
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear()
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      return `${yyyy}-${mm}-${dd}`
    }
  } catch (e) {
    /* ignore */
  }
  console.warn('⚠️ Could not parse date:', dateStr)
  return ''
}

/* ================= TODAY HELPER ================= */
const getTodayDate = () => {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/* ================= FILE CARD COMPONENTS ================= */
const NewFileCard = ({ file, onRemove }) => {
  const IMAGE_EXTS = ["jpg", "jpeg", "png", "gif", "webp", "svg"];
  const isImageName = (name) => {
    const safeName = typeof name === "string" ? name : name?.filename || name?.path || String(name ?? "");
    return IMAGE_EXTS.includes(safeName?.split(".").pop()?.toLowerCase());
  };

  const [previewUrl, setPreviewUrl] = useState(null);
  const isImg = isImageName(file.name);

  useEffect(() => {
    if (!isImg) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, isImg]);

  return (
    <div
      className="relative flex flex-col items-center bg-blue-50 border border-blue-200 rounded-lg overflow-hidden"
      style={{ width: 110 }}
    >
      {isImg && previewUrl ? (
        <div className="w-full h-20 bg-gray-100 overflow-hidden">
          <img
            src={previewUrl}
            alt={file.name}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-full h-20 flex items-center justify-center bg-gray-50">
          <FaFile className="text-gray-400" size={28} />
        </div>
      )}
      <div className="w-full px-2 py-1.5">
        <p className="text-xs text-blue-700 truncate w-full" title={file.name}>
          {file.name}
        </p>
        <p className="text-xs text-blue-400">
          {(file.size / 1024).toFixed(1)} KB
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        title="Remove"
        className="absolute top-1 right-1 bg-white rounded-full shadow p-0.5 text-gray-400 hover:text-red-500 transition-colors"
      >
        <FaTimes size={10} />
      </button>
    </div>
  );
};

const VideoFileCard = ({ file, onRemove, uploading }) => {
  const [previewUrl, setPreviewUrl] = useState(null);

  const handlePreview = () => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  return (
    <>
      <div
        className="relative flex flex-col items-center bg-purple-50 border border-purple-200 rounded-lg overflow-hidden"
        style={{ width: 110 }}
      >
        <div className="w-full h-20 flex items-center justify-center bg-purple-100">
          {uploading ? (
            <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <button
              type="button"
              onClick={handlePreview}
              className="flex flex-col items-center gap-1 group"
              title="Preview video"
            >
              <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center group-hover:bg-purple-300 transition-colors">
                <FaPlay className="text-purple-600" size={14} style={{ marginLeft: 2 }} />
              </div>
            </button>
          )}
        </div>
        <div className="w-full px-2 py-1.5">
          <p className="text-xs text-purple-700 truncate w-full" title={file.name}>
            {file.name}
          </p>
          <p className="text-xs text-purple-400">
            {uploading
              ? "Uploading..."
              : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
          </p>
        </div>
        {!uploading && (
          <button
            type="button"
            onClick={onRemove}
            className="absolute top-1 right-1 bg-white rounded-full shadow p-0.5 text-gray-400 hover:text-red-500 transition-colors"
          >
            <FaTimes size={10} />
          </button>
        )}
      </div>

      {/* ── Video Preview Modal ── */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
          onClick={closePreview}
        >
          <div
            className="relative bg-black rounded-xl overflow-hidden shadow-2xl max-w-3xl w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2 bg-gray-900">
              <span className="text-xs text-gray-300 truncate max-w-[80%]">
                {file.name}
              </span>
              <button
                type="button"
                onClick={closePreview}
                className="text-gray-400 hover:text-white transition-colors ml-2"
              >
                <FaTimes size={14} />
              </button>
            </div>
            <video
              src={previewUrl}
              controls
              autoPlay
              className="w-full max-h-[70vh]"
            />
          </div>
        </div>
      )}
    </>
  );
};

const ExistingFileCard = ({ file, onRemove }) => {
  const IMAGE_EXTS = ["jpg", "jpeg", "png", "gif", "webp", "svg"];
  const isImageName = (name) => {
    const safeName = typeof name === "string" ? name : name?.filename || name?.path || String(name ?? "");
    return IMAGE_EXTS.includes(safeName?.split(".").pop()?.toLowerCase());
  };

  const getFileUrl = (file) => {
    const raw = typeof file === "string" ? file : file?.url || file?.filename || file?.path || String(file ?? "");
    if (/^https?:\/\//i.test(raw)) return raw;
    return `/uploads/${raw}`;
  };

  const getFileName = (file) => {
    const raw = typeof file === "string" ? file : file?.url || file?.filename || file?.path || String(file ?? "");
    return raw.split("/").pop() || raw;
  };

  const fileUrl = getFileUrl(file);
  const name = getFileName(file);
  const isImg = isImageName(name);

  if (isImg) {
    return (
      <div
        className="relative flex flex-col items-center bg-gray-50 border border-gray-200 rounded-lg overflow-hidden"
        style={{ width: 110 }}
      >
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full"
        >
          <div className="w-full h-20 bg-gray-100 overflow-hidden group">
            <img
              src={fileUrl}
              alt={name}
              className="w-full h-full object-cover group-hover:opacity-80 transition-opacity"
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "flex";
              }}
            />
            <div className="w-full h-full items-center justify-center bg-gray-100 hidden">
              <FaImage className="text-gray-300" size={28} />
            </div>
          </div>
        </a>
        <div className="w-full px-2 py-1.5">
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 hover:underline truncate w-full"
            title={name}
          >
            <span className="truncate">{name}</span>
            <FaExternalLinkAlt size={9} className="flex-shrink-0" />
          </a>
        </div>
        <button
          type="button"
          onClick={onRemove}
          title="Remove"
          className="absolute top-1 right-1 bg-white rounded-full shadow p-0.5 text-gray-400 hover:text-red-500 transition-colors"
        >
          <FaTimes size={10} />
        </button>
      </div>
    );
  }


  return (
    <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded px-2.5 py-1.5 text-xs text-gray-700">
      <FaFile className="text-gray-400" size={13} />
      <a
        href={fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="max-w-[140px] truncate text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
        title={name}
      >
        <span className="truncate">{name}</span>
        <FaExternalLinkAlt size={9} className="flex-shrink-0" />
      </a>
      <button
        type="button"
        onClick={onRemove}
        className="text-gray-400 hover:text-red-500 ml-1"
      >
        <FaTimes size={10} />
      </button>
    </div>
  );
};

const ExistingVideoCard = ({ url, index, onRemove }) => {
  const [showModal, setShowModal] = useState(false);
  const iframeRef = useRef(null);

  const vimeoId = (() => {
    if (!url) return null;
    if (/^\d+$/.test(url.trim())) return url.trim();
    const unescaped = url.replace(/\\"/g, '"').replace(/&amp;/g, '&');
    const match = unescaped.match(/\/video\/(\d+)/);
    return match ? match[1] : null;
  })();

  useEffect(() => {
    if (!showModal || !vimeoId || !iframeRef.current) return;

    const script = document.createElement('script');
    script.src = 'https://player.vimeo.com/api/player.js';
    script.onload = () => {
      const player = new window.Vimeo.Player(iframeRef.current);
      player.getDuration().then((duration) => {
        player.on('timeupdate', ({ seconds }) => {
          if (seconds >= duration - 1) {
            player.pause();
            player.setCurrentTime(0);
          }
        });
      });
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, [showModal, vimeoId]);

  return (
    <div className="relative flex flex-col items-center bg-purple-50 border border-purple-200 rounded-lg overflow-hidden" style={{ width: 110 }}>
      <div className="w-full h-20 flex items-center justify-center bg-purple-100">
        <button type="button" onClick={() => setShowModal(true)} className="flex flex-col items-center gap-1 group" title="Preview video">
          <div className="w-10 h-10 rounded-full bg-purple-200 flex items-center justify-center group-hover:bg-purple-300 transition-colors">
            <FaPlay className="text-purple-600" size={14} style={{ marginLeft: 2 }} />
          </div>
        </button>
      </div>
      <div className="w-full px-2 py-1.5">
        <span className="text-xs text-purple-600 truncate block w-full">Video {index + 1}</span>
      </div>
      <button type="button" onClick={onRemove} className="absolute top-1 right-1 bg-white rounded-full shadow p-0.5 text-gray-400 hover:text-red-500 transition-colors">
        <FaTimes size={10} />
      </button>

      {showModal && vimeoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setShowModal(false)}>
          <div className="relative bg-black rounded-xl overflow-hidden shadow-2xl max-w-3xl w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-2 bg-gray-900">
              <span className="text-xs text-gray-300">Video {index + 1}</span>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white ml-2">
                <FaTimes size={14} />
              </button>
            </div>
            <div style={{ padding: "56.25% 0 0 0", position: "relative" }}>
              <iframe
                ref={iframeRef}
                src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0&dnt=1`}
                style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
                frameBorder="0"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ================= ADD / EDIT CLASS DIARY PAGE ================= */

const ClassDiaryForm = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const { canAdd, canEdit, canView, message,
    loading: permLoading, fetched: permFetched } = usePermission("classDiary")
  const isEdit = !!id
  const diaryData = location.state?.diaryData

  /* ================= STATE ================= */
  const [isSaving, setIsSaving] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [existingFiles, setExistingFiles] = useState([])
  const [reverbStatus, setReverbStatus] = useState('not-connected') // Reverb connection status

  const [accYears, setAccYears] = useState([])
  const [subjects, setSubjects] = useState([])
  const [employees, setEmployees] = useState([])
  const [videoFiles, setVideoFiles] = useState([]);
  const [existingVideos, setExistingVideos] = useState([]);
  const [uploadingVideos, setUploadingVideos] = useState(new Set());

  // Redux State
  const userId = useSelector((state) => state.auth.userData.id)
  const selectedBranchId = useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID
  const employeeId = useSelector((state) => state.auth?.userData?.employeeId)
  const userName = useSelector((state) => state.auth.userData.username)

  const fullUserData = useSelector((state) => state.auth.userData)
  console.log('🔍 Full userData:', fullUserData)
  console.log('🔍 selectedBranchId:', selectedBranchId)


  const [formData, setFormData] = useState({
    AccYear: '',
    StandardId: '',
    DivisionId: '',
    SubjectId: '',
    // EmployeeId: employeeId || '', 
    diaryType: '',
    diaryTitle: '',
    Description: '',
    diaryDate: getTodayDate(),
    dueDate: getTodayDate(),
    isActive: true,
    isFavourite: false,
    files: [],
  })



  // ── Same pattern as FeedMasterForm ──
  const { standards: reduxStandards } = useSelector((state) => state.stdDiv)
  const standardList = Array.isArray(reduxStandards)
    ? reduxStandards
    : Array.isArray(reduxStandards?.Standard)
      ? reduxStandards.Standard
      : []

  const titleRef = useRef(null)
  const wsRef = useRef(null) // WebSocket reference
  const fileInputRef = useRef(null)
  const imageDocFilesRef = useRef([])
  const { t } = useTranslation()



  // Menu Configuration
  const diaryApp = apps.find((app) => app.url === '/noticeBoard')
  const menus = diaryApp?.menus || []


  /* ================= FETCH FULL DETAILS IN EDIT MODE ================= */
  useEffect(() => {
    const fetchDiaryById = async () => {
      if (!isEdit || !id) return

      try {
        setPageLoading(true)

        const res = await axiosInstance.get(`get-classdiary/${id}`)

        let fetchedData = res?.data?.data || res?.data

        if (Array.isArray(fetchedData)) fetchedData = fetchedData[0]

        if (fetchedData) {
          setFormData({
            AccYear: fetchedData.AccYear || '',
            StandardId: fetchedData.StandardId || '',
            DivisionId: fetchedData.DivisionId || '',
            SubjectId: fetchedData.SubjectId || '',
            // EmployeeId: fetchedData.EmployeeId || employeeId || '',
            diaryType: fetchedData.diaryType || '',
            diaryTitle: fetchedData.diaryTitle || '',
            Description: fetchedData.Description || '',
            diaryDate: parseToDateInputFormat(fetchedData.diaryDate) || getTodayDate(),
            dueDate: parseToDateInputFormat(fetchedData.dueDate) || getTodayDate(),
            isActive: true,
            isFavourite:
              fetchedData.isFavourite === true ||
              fetchedData.isFavourite === 'true' ||
              fetchedData.isFavourite === 1,
            files: [],
          })
          // Load existing files from API response
          setExistingFiles(fetchedData.files || [])
          // AFTER:
          let rawVideos = fetchedData?.videoUrl ?? [];
          if (typeof rawVideos === "string") {
            try { rawVideos = JSON.parse(rawVideos); } catch { rawVideos = []; }
          }
          // Handle double-stringified case: parse again if still a string
          if (typeof rawVideos === "string") {
            try { rawVideos = JSON.parse(rawVideos); } catch { rawVideos = []; }
          }
          setExistingVideos(Array.isArray(rawVideos) ? rawVideos : []);
        }
      } catch (err) {
        console.error('❌ Failed to fetch diary:', err)
        showToast.error('Failed to load diary details')
      } finally {
        setPageLoading(false)
      }
    }

    fetchDiaryById()
  }, [isEdit, id])

  /* ================= AUTO FOCUS ================= */
  useEffect(() => {
    const t = setTimeout(() => titleRef.current?.focus(), 300)
    return () => clearTimeout(t)
  }, [])

  /* ================= FETCH DROPDOWNS ================= */
  const fetchDropdowns = async () => {
    if (!selectedBranchId) return

    try {
      setPageLoading(true)

      const endpoints = [
        axiosInstance.post(`/accyears`, { branchId: selectedBranchId }),
        axiosInstance.post(`/subjects`, { branchId: selectedBranchId, userId }),
      ]

      const responses = await Promise.all(endpoints)

      const safe = (r) => {
        const d = r?.data?.data || r?.data || []
        return Array.isArray(d) ? d : []
      }

      const years = safe(responses[0])
      setAccYears(years)

      if (!isEdit && years.length > 0) {
        const activeYear =
          years.find(
            (a) =>
              a.IsActive === true ||
              a.IsActive === 1 ||
              a.isActive === true ||
              a.isActive === 1 ||
              a.status === true ||
              a.status === 1
          ) || years[0]
        setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYearId }))
      }

      setSubjects(safe(responses[1]))

      // ── Derive flat std/div lists from Redux (same as FeedMasterForm) ──
      // standardList already set from useSelector above — no setState needed
    } catch (err) {
      console.error('Dropdown fetch error:', err)
      showToast.error('Failed to load dropdown options')
    } finally {
      setPageLoading(false)
    }
  }

  useEffect(() => {
    if (selectedBranchId) fetchDropdowns()
  }, [selectedBranchId])

  /* ================= MATCH ACCYEAR ID FROM DROPDOWN ================= */
  useEffect(() => {
    if (isEdit && accYears.length > 0 && formData.AccYear && typeof formData.AccYear === 'string') {
      const matchedYear = accYears.find((a) => a.AccYear === formData.AccYear)
      if (matchedYear && matchedYear.AccYearId) {
        setFormData((prev) => ({ ...prev, AccYear: matchedYear.AccYearId }))
      }
    }
  }, [accYears, isEdit])

  /* ================= REVERB WEBSOCKET LISTENER ================= */


  /* ================= HANDLERS ================= */
  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  /* ================= HELPER: BUILD VIMEO IFRAME ================= */
  const buildVimeoIframe = (videoId, fileName = "Video") => {
    return `<iframe src="https://player.vimeo.com/video/${videoId}?title=0&amp;byline=0&amp;portrait=0&amp;badge=0&amp;autopause=0&amp;player_id=0&amp;app_id=58479&amp;dnt=1" width="480" height="864" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" referrerpolicy="strict-origin-when-cross-origin" title="${fileName}"></iframe>`;
  };

  const uploadVideoToVimeo = (file, onProgress) => {
    return new Promise(async (resolve, reject) => {
      try {
        const createRes = await fetch("https://api.vimeo.com/me/videos", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${VIMEO_TOKEN}`,
            "Content-Type": "application/json",
            Accept: "application/vnd.vimeo.*+json;version=3.4",
          },
          body: JSON.stringify({
            name: file.name,
            upload: { approach: "tus", size: file.size },
          }),
        });
        if (!createRes.ok) {
          const err = await createRes.json();
          return reject(new Error(err?.developer_message || "Vimeo create failed"));
        }
        const createData = await createRes.json();
        const uploadLink = createData.upload.upload_link;
        const videoId = createData.uri.split("/").pop();
        const upload = new tus.Upload(file, {
          uploadUrl: uploadLink,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          metadata: { filename: file.name, filetype: file.type },
          headers: {
            Authorization: `Bearer ${VIMEO_TOKEN}`,
            Accept: "application/vnd.vimeo.*+json;version=3.4",
          },
          onProgress: (bytesUploaded, bytesTotal) => {
            onProgress?.(Math.round((bytesUploaded / bytesTotal) * 100));
          },
          onSuccess: () => resolve(buildVimeoIframe(videoId, file.name)),
          onError: (err) => reject(err),
        });
        upload.start();
      } catch (err) {
        reject(err);
      }
    });
  };

  const handleRemoveNewFile = (i) => {
    setFormData((prev) => ({ ...prev, files: prev.files.filter((_, idx) => idx !== i) }))
  }

  const handleRemoveExistingFile = (i) => {
    setExistingFiles((prev) => prev.filter((_, idx) => idx !== i))
  }

  const removeNewVideo = (index) =>
    setVideoFiles((prev) => prev.filter((_, i) => i !== index))

  /* ================= FILE UPLOAD WITH VIDEO SEPARATION ================= */
  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || [])
    const imgs = selected.filter((f) => !isVideoName(f.name))
    const vids = selected.filter((f) => isVideoName(f.name))

    setFormData((prev) => {
      const updated = { ...prev, files: [...prev.files, ...imgs] }
      imageDocFilesRef.current = updated.files
      return updated
    })

    if (vids.length > 0) {
      setVideoFiles((prev) => [...prev, ...vids.map((file) => ({ file, progress: 0 }))])
    }
    e.target.value = ""
  }

  /* ================= VALIDATION ================= */
  const validateForm = () => {
    const newErrors = {}
    const stripHtml = (html) => html.replace(/<[^>]*>/g, '').trim()
    if (!stripHtml(formData.diaryTitle)) newErrors.diaryTitle = 'Diary Title is required'
    if (!formData.AccYear) newErrors.AccYear = 'Academic Year is required'
    if (!formData.StandardId) newErrors.StandardId = 'Standard is required'
    if (!formData.DivisionId) newErrors.DivisionId = 'Division is required'
    if (!formData.diaryDate) newErrors.diaryDate = 'Diary Date is required'
    if (
      formData.diaryDate &&
      formData.dueDate &&
      new Date(formData.diaryDate) > new Date(formData.dueDate)
    ) {
      newErrors.dueDate = 'Due Date must be after Diary Date'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */
  const handleSave = async () => {
    if (isSaving || !validateForm()) return

    if (!userId) {
      showToast.error('User session expired. Please login again.')
      return
    }

    if (!selectedBranchId) {
      showToast.error('Branch not selected.')
      return
    }

    try {
      setIsSaving(true)

      // ── Upload videos to Vimeo first ──
      let vedioUrl = [];
      if (videoFiles.length > 0) {
        const results = await Promise.allSettled(
          videoFiles.map(({ file }, idx) => {
            setUploadingVideos((prev) => new Set(prev).add(idx));
            return uploadVideoToVimeo(file, (pct) => {
              setVideoFiles((prev) =>
                prev.map((v, i) => (i === idx ? { ...v, progress: pct } : v))
              )
            }).finally(() => {
              setUploadingVideos((prev) => {
                const next = new Set(prev);
                next.delete(idx);
                return next;
              });
            });
          })
        );

        const failed = results.filter((r) => r.status === "rejected");
        if (failed.length > 0) {
          showToast.error(`${failed.length} video(s) failed to upload to Vimeo.`);
          setIsSaving(false);
          return;
        }
        vedioUrl = results.map((r) => r.value);
      }

      const payload = new FormData()

      Object.keys(formData).forEach((key) => {
        if (key === 'files') return
        if (key === 'isActive' || key === 'isFavourite') {
          payload.append(key, formData[key] ? true : false)
        } else if (key === 'AccYear') {
          // Send AccYear name (e.g. "2026-2027") instead of the ID
          const matched = accYears.find((a) => String(a.AccYearId) === String(formData.AccYear))
          payload.append('AccYear', matched?.AccYear || formData.AccYear)
        } else {
          payload.append(key, formData[key])
        }
      })

      if (formData.files?.length > 0) {
        formData.files.forEach((file) => payload.append('files', file))
      }

      payload.append('branchId', selectedBranchId)
      payload.append('userId', userId)
      payload.append('EmployeeId', employeeId)

      existingFiles.forEach((file) => payload.append('existingFiles[]', file))
      // ✅ Combine all videos and send as JSON
      const allVideos = [...existingVideos, ...vedioUrl];
      payload.append('videoUrl', JSON.stringify(allVideos));

      const config = { headers: { 'Content-Type': 'multipart/form-data' } }

      if (isEdit) {
        payload.append('ModiedUser', userId)
        await axiosInstance.post(`update-classdiary/${id}`, payload, config)
        showToast.success('Class Diary updated successfully')
      } else {
        payload.append('CreatedUser', userId)
        await axiosInstance.post('save-classdiary', payload, config)
        showToast.success('Class Diary added successfully')
      }

      // Comment out navigate temporarily to test Reverb receiving in same page
      navigate('/noticeboard/class-diary')
    } catch (err) {
      console.error('Save Class Diary ERROR:', err?.response?.data || err)
      showToast.error('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => navigate('/noticeboard/class-diary')

  const getFileName = (filePath) => {
    if (!filePath || typeof filePath !== 'string') return 'Unknown file'
    return filePath.split('/').pop().split('\\').pop() || 'Unknown file'
  }

  /* ================= GET DROPDOWN OPTIONS ================= */
  // ── Flatten Redux nested structure → flat options (same source as FeedMasterForm) ──
  // standardList = [{ StandardId, Standard, Division: [{ DivisionId, Division }] }]
  const allFlatStandards = standardList.map((s) => ({
    value: String(s.StandardId),
    label: s.Standard || '',
  }))

  const allFlatDivisions = standardList
    .filter((s) => !formData.StandardId || String(s.StandardId) === String(formData.StandardId))
    .flatMap((s) => s.Division || [])
    .map((d) => ({
      value: String(d.DivisionId),
      label: d.Division || '',
    }))

  const getStandardOptions = () => allFlatStandards

  const getDivisionOptions = () => allFlatDivisions

  const getSubjectOptions = () =>
    subjects.map((s) => ({
      value: s.SubjectId,
      label: s.SubjectName || s.Subject || s.subjectName || '',
    }))

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (isEdit && !canEdit) return <NoAccess message={message.view} />
  if (!isEdit && !canAdd) return <NoAccess message={message.view} />
  /* ================= UI ================= */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.noticeboard') || 'Notice Board'}
        subTitle={t('menus.noticeboard.classDiary') || 'Class Diary'}
        actionButtons={[
          {
            label: t('common.actions.cancel') || 'Cancel',
            icon: <FaTimes size={12} />,
            variant: 'secondary',
            onClick: handleCancel,
          },
          {
            label: isSaving
              ? (t('common.saving') || 'Saving') + '...'
              : isEdit
                ? t('common.actions.update') || 'Update'
                : t('common.actions.save') || 'Save',
            icon: <FaSave size={12} />,
            variant: 'primary',
            onClick: handleSave,
          },
        ]}
      />

      {/* ── REVERB STATUS (DEBUG) ── */}
      {/* <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-xs">
          <span className="text-gray-500">Reverb Status:</span>
          <span
            className={`font-mono px-2 py-1 rounded ${
              reverbStatus.includes('subscribed')
                ? 'bg-green-100 text-green-700'
                : reverbStatus.includes('error')
                ? 'bg-red-100 text-red-700'
                : 'bg-yellow-100 text-yellow-700'
            }`}
          >
            {reverbStatus}
          </span>
        </div>
      </div> */}

      {/* ── FORM CARD ── */}
      <div className="relative overflow-auto">
        {pageLoading && <Loading />}

        <div className="mx-auto px-4 py-3">
          <div className="max-w-5xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="px-6 py-5">
              {/* ── DIARY TITLE + STAR ── */}
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  {/* ── DIARY TITLE ── */}
                  <div className="flex-1">
                    <label className="text-sm font-medium text-gray-500 mb-1 block">
                      Diary Title <span className="text-red-500">*</span>
                    </label>
                    <CKEditor
                      editor={ClassicEditor}
                      data={formData.diaryTitle}
                      config={{
                        plugins: [
                          Essentials, Bold, Italic, Underline,
                          FontFamily, FontSize, FontColor, FontBackgroundColor,
                          Paragraph, Undo
                        ],
                        toolbar: [
                          'bold', 'italic', 'underline', '|',
                          'fontFamily', 'fontSize', 'fontColor', 'fontBackgroundColor', '|',
                          'undo', 'redo'
                        ],
                        fontFamily: {
                          options: [
                            'default',
                            'Arial, Helvetica, sans-serif',
                            'Courier New, Courier, monospace',
                            'Georgia, serif',
                            'Times New Roman, Times, serif',
                            'Trebuchet MS, Helvetica, sans-serif',
                            'Verdana, Geneva, sans-serif',
                          ]
                        }
                      }}
                      onChange={(_, editor) => handleChange('diaryTitle', editor.getData())}
                    />

                    {errors.diaryTitle && (
                      <p className="text-xs text-red-500 mt-1">{errors.diaryTitle}</p>
                    )}
                  </div>
                  {/* ── FAVOURITE STAR ── */}
                  <button
                    type="button"
                    onClick={() => handleChange('isFavourite', !formData.isFavourite)}
                    className="mt-5 p-1 transition-transform hover:scale-110 focus:outline-none"
                    title={formData.isFavourite ? 'Remove from favourites' : 'Mark as favourite'}
                  >
                    {formData.isFavourite ? (
                      <FaStar size={24} className="text-yellow-400 drop-shadow-sm" />
                    ) : (
                      <FaRegStar size={24} className="text-gray-300 hover:text-yellow-300 transition-colors" />
                    )}
                  </button>
                </div>
              </div>

              {/* ── TWO COLUMN LAYOUT ── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-4">
                {/* ── LEFT ── */}
                <div className="space-y-4">
                  {/* Academic Year */}
                  <div className="grid grid-cols-[130px_1fr] items-center gap-3">
                    <label className="text-sm font-medium text-gray-700">
                      Academic Year <span className="text-red-500">*</span>
                    </label>
                    <div>
                      <SearchableSelect
                        value={formData.AccYear}
                        options={accYears.map((a) => ({ value: a.AccYearId, label: a.AccYear }))}
                        onChange={(val) => handleChange('AccYear', val)}
                        disabled={pageLoading}
                      />
                      {errors.AccYear && (
                        <p className="text-xs text-red-500 mt-1">{errors.AccYear}</p>
                      )}
                    </div>
                  </div>

                  {/* Standard */}
                  <div className="grid grid-cols-[130px_1fr] items-center gap-3">
                    <label className="text-sm font-medium text-gray-700">
                      Class <span className="text-red-500">*</span>
                    </label>
                    <div>
                      <SearchableSelect
                        value={formData.StandardId}
                        placeholder="Select Standard"
                        options={getStandardOptions()}
                        onChange={(val) => handleChange('StandardId', val)}
                      />
                      {errors.StandardId && (
                        <p className="text-xs text-red-500 mt-1">{errors.StandardId}</p>
                      )}
                    </div>
                  </div>

                  {/* Division */}
                  <div className="grid grid-cols-[130px_1fr] items-center gap-3">
                    <label className="text-sm font-medium text-gray-700">
                      Division <span className="text-red-500">*</span>
                    </label>
                    <div>
                      <SearchableSelect
                        value={formData.DivisionId}
                        placeholder={formData.StandardId ? "Select Division" : "Select Standard first"}
                        options={getDivisionOptions()}
                        onChange={(val) => handleChange('DivisionId', val)}
                        disabled={!formData.StandardId}
                      />
                      {errors.DivisionId && (
                        <p className="text-xs text-red-500 mt-1">{errors.DivisionId}</p>
                      )}
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="grid grid-cols-[130px_1fr] items-center gap-3">
                    <label className="text-sm font-medium text-gray-700">
                      Subject
                    </label>
                    <div>
                      <SearchableSelect
                        value={formData.SubjectId}
                        placeholder="Select Subject"
                        options={getSubjectOptions()}
                        onChange={(val) => handleChange('SubjectId', val)}
                      />
                      {errors.SubjectId && (
                        <p className="text-xs text-red-500 mt-1">{errors.SubjectId}</p>
                      )}
                    </div>
                  </div>

                  {/* Diary Type */}
                  {/* Diary Type */}
                  <div className="grid grid-cols-[130px_1fr] items-start gap-3">
                    <label className="text-sm font-medium text-gray-700 mt-2">Diary Type</label>
                    <div>

                      <CKEditor
                        editor={ClassicEditor}
                        data={formData.diaryType}
                        config={{
                          plugins: [
                            Essentials, Bold, Italic, Underline,
                            FontFamily, FontSize, FontColor, FontBackgroundColor,
                            Paragraph, Undo
                          ],
                          toolbar: [
                            'bold', 'italic', 'underline', '|',
                            'fontFamily', 'fontSize', 'fontColor', 'fontBackgroundColor', '|',
                            'undo', 'redo'
                          ],
                          fontFamily: {
                            options: [
                              'default',
                              'Arial, Helvetica, sans-serif',
                              'Courier New, Courier, monospace',
                              'Georgia, serif',
                              'Times New Roman, Times, serif',
                              'Trebuchet MS, Helvetica, sans-serif',
                              'Verdana, Geneva, sans-serif',
                            ]
                          }
                        }}
                        onChange={(_, editor) => handleChange('diaryType', editor.getData())}
                      />
                    </div>
                  </div>
                </div>

                {/* ── RIGHT ── */}
                <div className="space-y-4">
                  {/* Diary Date */}
                  <TextInput
                    label="Diary Date"
                    type="date"
                    value={formData.diaryDate}
                    onChange={(e) => handleChange('diaryDate', e.target.value)}
                    required
                    error={errors.diaryDate}
                  />

                  {/* Due Date */}
                  <TextInput
                    label="Due Date"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => handleChange('dueDate', e.target.value)}
                    error={errors.dueDate}
                  />
                </div>
              </div>

              {/* ── DESCRIPTION ── */}
              {/* ── DESCRIPTION ── */}
              <div className="mt-6 pt-4 border-t border-gray-100">
                <label className="text-sm font-medium text-gray-700 mb-2 block">Description</label>
                <div className="textarea-height">
                  <CKEditor
                    editor={ClassicEditor}
                    data={formData.Description}
                    config={{
                      plugins: [
                        Essentials, Bold, Italic, Underline,
                        FontFamily, FontSize, FontColor, FontBackgroundColor,
                        Paragraph, Heading, List,
                        BlockQuote, Link, Undo
                      ],
                      toolbar: [
                        'heading', '|',
                        'bold', 'italic', 'underline', '|',
                        'fontFamily', 'fontSize', 'fontColor', 'fontBackgroundColor', '|',
                        'bulletedList', 'numberedList', '|',
                        'blockQuote', 'link', '|',
                        'undo', 'redo'
                      ],
                      fontFamily: {
                        options: [
                          'default',
                          'Arial, Helvetica, sans-serif',
                          'Courier New, Courier, monospace',
                          'Georgia, serif',
                          'Times New Roman, Times, serif',
                          'Trebuchet MS, Helvetica, sans-serif',
                          'Verdana, Geneva, sans-serif',
                        ]
                      }
                    }}
                    onChange={(_, editor) => handleChange('Description', editor.getData())}

                  />
                </div>
              </div>

              {/* ── ATTACHMENTS ── */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-medium text-gray-700">
                    Attachments
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 text-xs bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded transition"
                  >
                    <FaUpload size={9} /> Upload Files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>

                {existingFiles.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs text-gray-400 mb-2">
                      Existing files:
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {existingFiles.map((file, i) => (
                        <ExistingFileCard
                          key={i}
                          file={file}
                          onRemove={() => handleRemoveExistingFile(i)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {existingVideos.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs text-gray-400 mb-2">Existing videos:</p>
                    <div className="flex flex-wrap gap-3">
                      {existingVideos.map((url, i) => (
                        <ExistingVideoCard
                          key={i}
                          url={url}
                          index={i}
                          onRemove={() => setExistingVideos((prev) => prev.filter((_, j) => j !== i))}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {formData.files.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-400 mb-2">
                      New files to upload:
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {formData.files.map((file, i) => (
                        <NewFileCard
                          key={i}
                          file={file}
                          onRemove={() => handleRemoveNewFile(i)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {videoFiles.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-400 mb-2">
                      Videos (uploads to Vimeo on save):
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {videoFiles.map(({ file: actualFile }, i) => (
                        <VideoFileCard
                          key={i}
                          file={actualFile}
                          onRemove={() => removeNewVideo(i)}
                          uploading={uploadingVideos.has(i)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {existingFiles.length === 0 &&
                  formData.files.length === 0 &&
                  videoFiles.length === 0 &&
                  existingVideos.length === 0 && (
                    <p className="text-xs text-gray-400 italic">
                      No files attached. Click "Upload Files" to add attachments.
                    </p>
                  )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default ClassDiaryForm