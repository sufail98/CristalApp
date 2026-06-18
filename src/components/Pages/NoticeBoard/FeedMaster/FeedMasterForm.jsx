import React, { useEffect, useRef, useState } from "react";
import usePermission from "../../../../hooks/usePermission";
import NoAccess from "../../../Common/NoAccess";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import * as tus from "tus-js-client";
import {
  FaSave,
  FaTimes,
  FaUpload,
  FaFile,
  FaImage,
  FaExternalLinkAlt,
  FaVideo,
  FaPlay, 
} from "react-icons/fa";
import Navbar from "../../../Common/Navbar";
import SearchableSelect from "../../../Common/Dropdown";
import axiosInstance from "../../../../utils/axiosConfig";
import { showToast } from "../../../../utils/toast";
import { apps } from "../../../../utils/menuData";
import Loading from "../../../Common/Loading";
import { CKEditor } from '@ckeditor/ckeditor5-react'

const {
  ClassicEditor, Bold, Italic, Underline,
  FontFamily, FontSize, FontColor, FontBackgroundColor,
  Essentials, Paragraph, Heading, List,
  BlockQuote, Link, Undo
} = window.CKEDITOR

const BRANCH_ID = 1;
const VIMEO_TOKEN = import.meta.env.VITE_VIMEO_ACCESS_TOKEN;

const FEED_TARGET_OPTIONS = [
  { value: "Teachers", label: "Teachers" },
  { value: "Parents", label: "Parents" },
  { value: "All", label: "All" },
];

const IMAGE_EXTS = ["jpg", "jpeg", "png", "gif", "webp", "svg"];

const decodeHtmlEntities = (html) => {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = html;
  return textarea.value;
};

const isImageName = (name) => {
  const safeName =
    typeof name === "string"
      ? name
      : name?.filename || name?.path || String(name ?? "");
  return IMAGE_EXTS.includes(safeName?.split(".").pop()?.toLowerCase());
};

const VIDEO_EXTS = ["mp4", "mov", "avi", "mkv", "webm", "m4v"];

const isVideoName = (name) => {
  const safeName =
    typeof name === "string"
      ? name
      : name?.filename || name?.path || String(name ?? "");
  return VIDEO_EXTS.includes(safeName?.split(".").pop()?.toLowerCase());
};

const getFileUrl = (file) => {
  const raw =
    typeof file === "string"
      ? file
      : file?.url || file?.filename || file?.path || String(file ?? "");
  if (/^https?:\/\//i.test(raw)) return raw;
  return `/uploads/${raw}`;
};

const getFileName = (file) => {
  const raw =
    typeof file === "string"
      ? file
      : file?.url || file?.filename || file?.path || String(file ?? "");
  return raw.split("/").pop() || raw;
};

const extractVimeoId = (str) => {
  if (!str) return null;
  // Already a plain ID (new format)
  if (/^\d+$/.test(str.trim())) return str.trim();
  // Stored as iframe string with escaped or normal quotes
  const unescaped = str.replace(/\\"/g, '"').replace(/&amp;/g, '&');
  const match = unescaped.match(/\/video\/(\d+)/);
  return match ? match[1] : null;
};

const NewFileCard = ({ file, onRemove }) => {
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

/* ─────────────────────────────────────────────────────────
   Helper: build a stable key for a standard+division pair
───────────────────────────────────────────────────────── */
const pairKey = (standardId, divisionId) => `${standardId}_${divisionId}`;

const FeedMasterForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { t } = useTranslation();
  const isEdit = !!id;

  /* ── Redux ── */
  const { standards } = useSelector((state) => state.stdDiv);

  // Normalise: API response may be { Standard: [...] } or a plain array
  const standardList = Array.isArray(standards)
    ? standards
    : Array.isArray(standards?.Standard)
      ? standards.Standard
      : [];

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || "",
  );
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID;

  /* ── Permissions ── */
  const {
    canAdd,
    canEdit,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("feedMaster");

  const feedApp = apps.find((app) => app.url === "/noticeboard");
  const menus = feedApp?.menus || [];

  /* ── Local state ── */
  const [isSaving, setIsSaving] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const fileInputRef = useRef(null);
  const imageDocFilesRef = useRef([]);
  const [imageDocFiles, setImageDocFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);
  const [uploadingVideos, setUploadingVideos] = useState(new Set());
  const [existingFiles, setExistingFiles] = useState([]);
  const [existingVideos, setExistingVideos] = useState([]);

  const [formData, setFormData] = useState({
    feedText: "",
    feedTarget: "All",
    Status: true,
  });

  /**
   * selectedPairs — a Set of "StandardId_DivisionId" strings.
   * Only checked pairs are stored; unchecked pairs are absent.
   */
  const [selectedPairs, setSelectedPairs] = useState(new Set());

  /* ─────────────────────────────────────────────────────────
     Toggle a single division checkbox
  ───────────────────────────────────────────────────────── */
  const togglePair = (standardId, divisionId) => {
    const key = pairKey(standardId, divisionId);
    setSelectedPairs((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
    // Clear the standard-level validation error when user makes a selection
    if (errors.standardDivision) {
      setErrors((prev) => ({ ...prev, standardDivision: "" }));
    }
  };

  /**
   * Toggle ALL divisions of one standard at once.
   * If every division of that standard is already checked → uncheck all.
   * Otherwise → check all.
   */
  const toggleStandard = (standard) => {
    const allKeys = standard.Division.map((d) =>
      pairKey(standard.StandardId, d.DivisionId),
    );
    const allChecked = allKeys.every((k) => selectedPairs.has(k));

    setSelectedPairs((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        allKeys.forEach((k) => next.delete(k));
      } else {
        allKeys.forEach((k) => next.add(k));
      }
      return next;
    });
    if (errors.standardDivision) {
      setErrors((prev) => ({ ...prev, standardDivision: "" }));
    }
  };

  /* ─────────────────────────────────────────────────────────
     Convert selectedPairs → array of { StandardId, DivisionId }
     for the API payload
  ───────────────────────────────────────────────────────── */
  const buildStandardPayload = () =>
    Array.from(selectedPairs).map((key) => {
      const [sId, dId] = key.split("_");
      return { StandardId: Number(sId), DivisionId: Number(dId) };
    });

  /* ─────────────────────────────────────────────────────────
     Populate selectedPairs from edit data
  ───────────────────────────────────────────────────────── */
  const populatePairsFromData = (parsedRows) => {
    const keys = parsedRows
      .filter((r) => r.StandardId && r.DivisionId)
      .map((r) => pairKey(r.StandardId, r.DivisionId));
    setSelectedPairs(new Set(keys));
  };

  /* ─────────────────────────────────────────────────────────
     Fetch for edit
  ───────────────────────────────────────────────────────── */
  const fetchFeedById = async () => {
    if (!id) return;
    try {
      setPageLoading(true);
      const res = await axiosInstance.get(`/feedmaster-byid/${id}`);
      const data = res.data;
      const feed = data?.feed || data?.data || data || {};

      setFormData({
        feedText: feed?.feedText ?? "",
        feedTarget: String(feed?.feedTarget ?? ""),
        Status: feed?.Status === true || feed?.Status === 1,
      });

      let parsedRows = [];
      if (feed?.StandardId) {
        try {
          const parsed = JSON.parse(feed.StandardId);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsedRows = parsed.map((d) => ({
              StandardId: String(d.StandardId ?? ""),
              DivisionId: String(d.DivisionId ?? ""),
            }));
          }
        } catch (e) {
          console.error("Failed to parse StandardId JSON:", e);
        }
      }
      populatePairsFromData(parsedRows);

      let rawFiles = data?.files ?? feed?.FeedMasterFiles ?? [];
      if (typeof rawFiles === "string") {
        try {
          rawFiles = JSON.parse(rawFiles);
        } catch {
          rawFiles = rawFiles ? [rawFiles] : [];
        }
      }
      setExistingFiles(Array.isArray(rawFiles) ? rawFiles : []);
      let rawVideos = data?.videoUrl ?? feed?.videoUrl ?? [];
      if (typeof rawVideos === "string") {
        try { rawVideos = JSON.parse(rawVideos); } catch { rawVideos = []; }
      }
      setExistingVideos(Array.isArray(rawVideos) ? rawVideos : []);
    } catch (err) {
      console.error("Fetch Feed Master by ID ERROR:", err);
      showToast.error(
        t("menus.feedMaster.toast.fetchError") || "Failed to load feed details",
      );
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    if (isEdit && id) {
      fetchFeedById();
    } else {
      setFormData({ feedText: "", feedTarget: "All", Status: true });
      setSelectedPairs(new Set());
      setImageDocFiles([]);
      imageDocFilesRef.current = [];
      setVideoFiles([]);
      setExistingVideos([]);
    }
  }, [id, isEdit]);

  /* ─────────────────────────────────────────────────────────
     Helper: Build iframe embed code from Vimeo video ID
  ───────────────────────────────────────────────────────── */
  const buildVimeoIframe = (videoId, fileName = "Video") => {
  return `<iframe src="https://player.vimeo.com/video/${videoId}?title=0&byline=0&portrait=0&badge=0&autopause=0&player_id=0&app_id=58479" width="480" height="864" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" referrerpolicy="strict-origin-when-cross-origin" title="${fileName}"></iframe>`
}

  /* ─────────────────────────────────────────────────────────
     Generic form field handler
  ───────────────────────────────────────────────────────── */
  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  /* ─────────────────────────────────────────────────────────
     File handlers
  ───────────────────────────────────────────────────────── */
  // Update handleFileChange
  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const imgs = selected.filter((f) => !isVideoName(f.name));
    const vids = selected.filter((f) => isVideoName(f.name));

    setImageDocFiles((prev) => {
      const updated = [...prev, ...imgs];
      imageDocFilesRef.current = updated;
      return updated;
    });
    // Wrap each video with a progress tracker
    setVideoFiles((prev) => [
      ...prev,
      ...vids.map((file) => ({ file, progress: 0 })),
    ]);
    e.target.value = "";
  };

  const removeNewVideo = (index) =>
    setVideoFiles((prev) => prev.filter((_, i) => i !== index));

  const removeNewImageDoc = (index) => {
  setImageDocFiles((prev) => {
    const updated = prev.filter((_, i) => i !== index);
    imageDocFilesRef.current = updated;
    return updated;
  });
};
  // ── Replace the old uploadVideoToVimeo ──────────────────────────────────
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
        onSuccess: () => {
  resolve(buildVimeoIframe(videoId, file.name));
},
        onError: (err) => reject(err),
      });

      upload.start();
    } catch (err) {
      reject(err);
    }
  });
};

  const removeExistingFile = (index) =>
    setExistingFiles((prev) => prev.filter((_, i) => i !== index));

  /* ─────────────────────────────────────────────────────────
     Validation
  ───────────────────────────────────────────────────────── */
  const validateForm = () => {
    const newErrors = {};
  const stripHtml = (html) => html.replace(/<[^>]*>/g, '').trim()
if (!stripHtml(formData.feedText))
      newErrors.feedText =
        t("menus.feedMaster.form.feedTextRequired") || "Feed text is required";
    if (!formData.feedTarget)
      newErrors.feedTarget =
        t("menus.feedMaster.form.feedTargetRequired") ||
        "Feed target is required";
    if (selectedPairs.size === 0)
      newErrors.standardDivision =
        t("menus.feedMaster.form.standardRequired") ||
        "Please select at least one Standard & Division";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ─────────────────────────────────────────────────────────
     Save
  ───────────────────────────────────────────────────────── */
  const handleSave = async () => {
    if (isSaving || !validateForm()) return;

    if (!userId) {
      showToast.error(
        t("common.errors.sessionExpired") ||
          "User session expired. Please login again.",
      );
      return;
    }
    if (!selectedBranchId) {
      showToast.error(
        t("common.errors.branchRequired") || "Branch not selected.",
      );
      return;
    }

    try {
      setIsSaving(true);

      // ── 1. Upload videos to Vimeo first ──────────────────────────
      let vedioUrl = [];
      if (videoFiles.length > 0) {
        const results = await Promise.allSettled(
          videoFiles.map(({ file }, idx) =>
            uploadVideoToVimeo(file, (pct) => {
              setVideoFiles((prev) =>
                prev.map((v, i) => (i === idx ? { ...v, progress: pct } : v)),
              );
            }),
          ),
        );

        const failed = results.filter((r) => r.status === "rejected");
        if (failed.length > 0) {
          showToast.error(
            `${failed.length} video(s) failed to upload to Vimeo.`,
          );
          setIsSaving(false);
          return;
        }
        vedioUrl = results.map((r) => r.value); // ["https://vimeo.com/xxx", ...]
      }

      // ── 2. Build base payload ─────────────────────────────────────
      // ── 2. Build base payload ─────────────────────────────────────
      const payload = {
        feedText: formData.feedText,
        feedTarget: formData.feedTarget,
        Status: formData.Status ? 1 : 0,
        userId,
        branchId: selectedBranchId,
        AccYear: 1,
        StandardId: JSON.stringify(buildStandardPayload()),
        ...(isEdit ? { ModifiedUser: userId } : { CreatedUser: userId }),
      };
      console.log(payload, "paylod");

      // ── 3. Build FormData (images/docs + existing files) ──────────
      const formPayload = new FormData();
      Object.keys(payload).forEach((key) =>
        formPayload.append(key, payload[key]),
      );
      imageDocFilesRef.current.forEach((file) =>
        formPayload.append(isEdit ? "feemasterfiles[]" : "FeedMasterFiles[]", file),
      );
      existingFiles.forEach((name) =>
        formPayload.append("existingFiles", name),
      );
      // ✅ Send each iframe as separate field without JSON escaping
      const allVideos = [...existingVideos, ...vedioUrl];
formPayload.append("videoUrl", JSON.stringify(allVideos));

      // ── 4. Save ───────────────────────────────────────────────────
      const headers = { "Content-Type": "multipart/form-data" };
      if (isEdit) {
        await axiosInstance.post(`/update-feedmaster/${id}`, formPayload, {
          headers,
        });
        showToast.success(
          t("menus.feedMaster.toast.updated") || "Feed updated successfully",
        );
      } else {
        await axiosInstance.post("/save-feedmaster", formPayload, { headers });
        showToast.success(
          t("menus.feedMaster.toast.added") || "Feed added successfully",
        );
      }

      navigate("/noticeboard/feedmaster");
    } catch (err) {
      console.error("Save Feed Master ERROR:", err?.response?.data || err);
      showToast.error(t("menus.feedMaster.toast.error") || "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => navigate("/noticeboard/feedmaster");

  /* ─────────────────────────────────────────────────────────
     Permission guard
  ───────────────────────────────────────────────────────── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (isEdit && !canEdit) return <NoAccess message={message.view} />;
  if (!isEdit && !canAdd) return <NoAccess message={message.view} />;

  /* ─────────────────────────────────────────────────────────
     UI
  ───────────────────────────────────────────────────────── */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.noticeboard") || "Notice Board"}
        subTitle={t("menus.feedMaster.title") || "Feed Master"}
        actionButtons={[
          {
            label: t("common.actions.cancel") || "Cancel",
            icon: <FaTimes size={12} />,
            variant: "secondary",
            onClick: handleCancel,
          },
          {
            label: isSaving
              ? (t("common.saving") || "Saving") + "..."
              : isEdit
                ? t("common.actions.update") || "Update"
                : t("common.actions.save") || "Save",
            icon: <FaSave size={12} />,
            variant: "primary",
            onClick: handleSave,
          },
        ]}
      />

      <div className="relative overflow-auto">
        {pageLoading && <Loading />}

        <div className="mx-auto px-4 py-3">
          <div className="max-w-5xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="px-6 py-5">
              {/* ── FEED TARGET ── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-4 mb-6">
                <div className="grid grid-cols-[100px_1fr] items-center gap-3">
                  <label className="text-sm font-medium text-gray-700">
                    Feed Target <span className="text-red-500">*</span>
                  </label>
                  <div>
                    <SearchableSelect
                      value={formData.feedTarget}
                      placeholder={
                        t("menus.feedMaster.form.feedTargetPlaceholder") ||
                        "Select Target"
                      }
                      options={FEED_TARGET_OPTIONS}
                      onChange={(val) => handleChange("feedTarget", val)}
                    />
                    {errors.feedTarget && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.feedTarget}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── FEED TEXT ── */}
              <div className="grid grid-cols-1 gap-y-4 mb-6">
                <div className="grid grid-cols-[100px_1fr] items-start gap-3">
                  <label className="text-sm font-medium text-gray-700 pt-1.5">
                    Feed Text <span className="text-red-500">*</span>
                  </label>
                  <div>
                 <CKEditor
  editor={ClassicEditor}
  data={formData.feedText}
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
  onChange={(_, editor) => handleChange('feedText', editor.getData())}
/>
                    {errors.feedText && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors.feedText}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── STANDARD & DIVISION CHECKBOXES ── */}
              <div className="pt-4 border-t border-gray-100 mb-6">
                <div className="flex justify-between items-center mb-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={
                        standardList.length > 0 &&
                        standardList.every((std) =>
                          std.Division.every((d) =>
                            selectedPairs.has(
                              pairKey(std.StandardId, d.DivisionId),
                            ),
                          ),
                        )
                      }
                      // ref={(el) => {
                      //   if (el) {
                      //     const total = standardList.flatMap((s) => s.Division).length;
                      //     el.indeterminate = selectedPairs.size > 0 && selectedPairs.size < total;
                      //   }
                      // }}
                      onChange={() => {
                        const allKeys = standardList.flatMap((std) =>
                          std.Division.map((d) =>
                            pairKey(std.StandardId, d.DivisionId),
                          ),
                        );
                        const allChecked = allKeys.every((k) =>
                          selectedPairs.has(k),
                        );
                        setSelectedPairs(
                          allChecked ? new Set() : new Set(allKeys),
                        );
                        if (errors.standardDivision)
                          setErrors((prev) => ({
                            ...prev,
                            standardDivision: "",
                          }));
                      }}
                      className="h-3.5 w-3.5 rounded border-gray-400 text-blue-600 focus:ring-blue-500 accent-blue-600"
                    />
                    {t("menus.feedMaster.form.standardDivision") ||
                      "Standard & Division"}
                    <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  {selectedPairs.size > 0 && (
                    <span className="text-xs text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                      {selectedPairs.size} selected
                    </span>
                  )}
                </div>

                {errors.standardDivision && (
                  <p className="text-xs text-red-500 mb-3">
                    {errors.standardDivision}
                  </p>
                )}

                {standardList.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">
                    No standards available.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {standardList.map((standard) => {
                      const divisionKeys = standard.Division.map((d) =>
                        pairKey(standard.StandardId, d.DivisionId),
                      );
                      const checkedCount = divisionKeys.filter((k) =>
                        selectedPairs.has(k),
                      ).length;
                      const allChecked =
                        checkedCount === divisionKeys.length &&
                        divisionKeys.length > 0;
                      const someChecked = checkedCount > 0 && !allChecked;

                      return (
                        <div
                          key={standard.StandardId}
                          className={`border rounded-lg overflow-hidden transition-colors
                            ${
                              checkedCount > 0
                                ? "border-blue-300 bg-blue-50/40"
                                : "border-gray-200 bg-white"
                            }`}
                        >
                          {/* Standard header row */}
                          <label className="flex items-center gap-2.5 px-3 py-2 cursor-pointer bg-gray-50 border-b border-gray-200 hover:bg-gray-100 transition-colors select-none">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              ref={(el) => {
                                if (el) el.indeterminate = someChecked;
                              }}
                              onChange={() => toggleStandard(standard)}
                              className="h-3.5 w-3.5 rounded border-gray-400 text-blue-600 focus:ring-blue-500 accent-blue-600"
                            />
                            <span className="text-sm font-semibold text-gray-800">
                              {standard.Standard}
                            </span>
                            {checkedCount > 0 && (
                              <span className="ml-auto text-xs text-blue-500 font-medium">
                                {checkedCount}/{divisionKeys.length}
                              </span>
                            )}
                          </label>

                          {/* Division checkboxes */}
                          <div className="px-3 py-2 flex flex-col gap-1.5">
                            {standard.Division.map((division) => {
                              const key = pairKey(
                                standard.StandardId,
                                division.DivisionId,
                              );
                              const isChecked = selectedPairs.has(key);
                              return (
                                <label
                                  key={division.DivisionId}
                                  className="flex items-center gap-2 cursor-pointer group select-none"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() =>
                                      togglePair(
                                        standard.StandardId,
                                        division.DivisionId,
                                      )
                                    }
                                    className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 accent-blue-600"
                                  />
                                  <span
                                    className={`text-xs transition-colors
                                      ${
                                        isChecked
                                          ? "text-blue-700 font-medium"
                                          : "text-gray-600 group-hover:text-gray-900"
                                      }`}
                                  >
                                    {division.Division}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ── FILE ATTACHMENTS ── */}
              <div className="pt-4 border-t border-gray-100 mb-6">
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
                          onRemove={() => removeExistingFile(i)}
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
                        <div
                          key={i}
                          className="relative flex flex-col items-center bg-purple-50 border border-purple-200 rounded-lg overflow-hidden"
                          style={{ width: 110 }}
                        >
                         <div className="w-full" style={{ height: 80 }}>
  <iframe
 src={`https://player.vimeo.com/video/${extractVimeoId(url)}?title=0&byline=0&portrait=0&badge=0&autopause=0&player_id=0&app_id=58479`}
  width="100%"
  height="80"
  frameBorder="0"
  allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
  referrerPolicy="strict-origin-when-cross-origin"
  title={`Video ${i + 1}`}
  style={{ display: "block" }}
/>
</div>
<div className="w-full px-2 py-1.5">
  <span className="text-xs text-purple-600 truncate block w-full">
    Video {i + 1}
  </span>
</div>
                          <button
                            type="button"
                            onClick={() => setExistingVideos((prev) => prev.filter((_, j) => j !== i))}
                            className="absolute top-1 right-1 bg-white rounded-full shadow p-0.5 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <FaTimes size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {imageDocFiles.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-400 mb-2">
                      New files to upload:
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {imageDocFiles.map((file, i) => (
                        <NewFileCard
                          key={i}
                          file={file}
                          onRemove={() => removeNewImageDoc(i)}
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
                  imageDocFiles.length === 0 &&
                  videoFiles.length === 0 && (
                    <p className="text-xs text-gray-400 italic">
                      No files attached. Click "Upload Files" to add
                      attachments.
                    </p>
                  )}
              </div>

              {/* ── STATUS ── */}
              <div className="pt-4 border-t border-gray-100">
                <div className="grid grid-cols-[100px_1fr] items-center gap-3">
                  <label className="text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1.5">
                    <input
                      type="checkbox"
                      checked={formData.Status}
                      onChange={(e) => handleChange("Status", e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-600">
                      {t("menus.feedMaster.form.active") || "Active"}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default FeedMasterForm;
