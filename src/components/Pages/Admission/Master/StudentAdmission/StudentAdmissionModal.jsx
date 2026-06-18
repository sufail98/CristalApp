// StudentAdmissionModal.jsx
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiCamera, FiTrash2, FiPlus, FiX, FiUser } from "react-icons/fi";

import Navbar from "../../../../Common/Navbar";
import Loading from "../../../../Common/Loading";
import SearchableSelect from "../../../../Common/Dropdown";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import { fetchAccYears } from "../../../../../redux/slice/accYearSlice";
import PlaceFormModal from "../Place/PlaceFormModal";
import PostFormModal from "../Post/PostFormModal";
import DistrictFormModal from "../District/DistrictFormModal";
import StateFormModal from "../State/StateFormModal";
import NationalityFormModal from "../Nationality/NationalityFormModal";
import ReligionFormModal from "../Religion/ReligionFormModal";
import CasteFormModal from "../Caste/CasteFormModal";
import CategoryFormModal from "../Category/CategoryFormModal";
import TextInput from "../../../../Common/LayOut/Textinput";
import { FaSave, FaTimes } from "react-icons/fa";
import usePermission from "../../../../../hooks/usePermission";
import NoAccess from "../../../../Common/NoAccess";

import {
  Row,
  Inp,
  RelationInput,
  TextArea,
  Checkbox,
  RadioGroup,
  SectionHeader,
  StatBadge,
  ReadOnlyInput,
} from "./FormInputs";

/* ══════════════════════════════════════════════════
   FIELD TO TAB MAPPING
══════════════════════════════════════════════════ */
const fieldToTabMap = {
  AccYear: "personal",
  Admno: "personal",
  SectionId: "personal",
  Name: "personal",
  Gender: "personal",
  DOB: "personal",
  DOBInWords: "personal",
  PlaceofBirth: "personal",
  Father: "personal",
  Mother: "personal",
  Guardian: "personal",
  Relation: "personal",
  Occupation: "personal",
  HouseName: "personal",
  Street: "personal",
  PlaceId: "personal",
  PostId: "personal",
  DistrictId: "personal",
  StateId: "personal",
  NationalityId: "personal",
  Mobile: "personal",
  MotherMobile: "personal",
  LandPhone: "personal",
  AadharNo: "personal",
  Email: "personal",
  BloodGroup: "personal",
  ReligionId: "personal",
  CasteId: "personal",
  CategoryId: "personal",
  IdentityMark1: "personal",
  IdentityMark2: "personal",
  PassportNo: "personal",
  PassportExpiry: "personal",
  IqamaNo: "personal",
  IqamaExpiry: "personal",
  FatherIqamaNo: "personal",
  MotherIqamaNo: "personal",
  MotherPassportNumber: "personal",
  FatherPassportNumber: "personal",
  Image: "personal",
  Relatives: "personal",

  DOJ: "admission",
  StdIdonAdm: "admission",
  DivIdonAdm: "admission",
  MediumId: "admission",
  FirstLanId: "admission",
  SecondLanId: "admission",
  MotherTongueId: "admission",
  ConsessionTypeId: "admission",
  MadrassaAdmNo: "admission",
  MadrassaStdid: "admission",
  MadrassaDivId: "admission",
  BankName: "admission",
  AccountNo: "admission",
  Deformity: "admission",
  VaccinationDate: "admission",
  PreTcNo: "admission",
  PreTcDate: "admission",
  PretcSchool: "admission",
  PreviousClass: "admission",
  TcNumber: "admission",
  TcDate: "admission",
  TcStdId: "admission",
  TcDivId: "admission",

  BusStatus: "transport",
  VehicleId: "transport",
  RouteId: "transport",
  BoardingPointId: "transport",
  TransportDOJ: "transport",
  Fare: "transport",
  TransportRemark: "transport",

  ArtsSchool: "achievements",
  ArtsDistrict: "achievements",
  ArtsState: "achievements",
  ArtsNational: "achievements",
  SportsSchool: "achievements",
  SportsDistrict: "achievements",
  SportsState: "achievements",
  SportsNational: "achievements",
};

/* ══════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════ */
const StudentAdmissionModal = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const dispatch = useDispatch();
  const { accYears } = useSelector((state) => state.accYear);
  const admissionFirstInputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const imageInputRef = useRef(null);
  const BRANCH_ID = 1;

  /* ═══════════════════════════════════════════════
     RELATIVES STATE
  ═══════════════════════════════════════════════ */
  const [relatives, setRelatives] = useState([]);
  const [newRelativeAdmNo, setNewRelativeAdmNo] = useState("");
  const [newRelativeRelation, setNewRelativeRelation] = useState("");

  const handleAddRelative = () => {
    if (!newRelativeAdmNo || !newRelativeRelation.trim()) return;

    if (relatives.some((r) => r.RelativeAdmNo === newRelativeAdmNo)) {
      showToast.error("This student is already added as a sibling");
      return;
    }

    setRelatives((prev) => [
      ...prev,
      {
        RelativeAdmNo: newRelativeAdmNo,
        Relation: newRelativeRelation.trim(),
      },
    ]);

    setNewRelativeAdmNo("");
    setNewRelativeRelation("");

    if (errors.Relatives) {
      setErrors((prev) => ({ ...prev, Relatives: "" }));
    }
  };

  useEffect(() => {
    if (accYears.length === 0) {
      dispatch(fetchAccYears(BRANCH_ID));
    }
  }, [dispatch, accYears.length]);

  const [activeTile, setActiveTile] = useState("personal");
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [tabErrors, setTabErrors] = useState({});

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  const {
    canAdd,
    canEdit,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission("admissionRegister");

  /* ── Quick-add modal state ── */
  const [quickAdd, setQuickAdd] = useState({
    place: false,
    post: false,
    district: false,
    state: false,
    nationality: false,
    religion: false,
    caste: false,
    category: false,
  });
  const [casteIsSaving, setCasteIsSaving] = useState(false);
  const [categoryIsSaving, setCategoryIsSaving] = useState(false);

  const openQuickAdd = (key) =>
    setQuickAdd((prev) => ({ ...prev, [key]: true }));
  const closeQuickAdd = (key) =>
    setQuickAdd((prev) => ({ ...prev, [key]: false }));

  /* ═══════════════════════════════════════════════
     IMAGE STATE
  ═══════════════════════════════════════════════ */
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (!allowed.includes(file.type)) {
      showToast.error("Only JPG, PNG and WEBP images are allowed");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast.error("Image size must be less than 2 MB");
      return;
    }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    if (errors.Image) setErrors((prev) => ({ ...prev, Image: "" }));
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  /* ═══════════════════════════════════════════════
     ALL STUDENTS (for relative lookup)
  ═══════════════════════════════════════════════ */
  const [allStudents, setAllStudents] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);

  const fetchAllStudents = async () => {
    try {
      const res = await axiosInstance.post('/studentadmissions', {
            branchId: branchId,
            userId: userId,
          })
      const data = res.data?.data || res.data || [];

      const extracted = data.map((item) => {
        const s = item.student || item;
        return {
          Admno: s.Admno || "",
          Name: s.Name || "",
          Father: s.Father || "",
          StdIdonAdm: s.StdIdonAdm || "",
          ...s,
        };
      });

      setAllStudents(extracted);
      setStudentOptions(
        extracted
          .filter((s) => s.Admno)
          .map((s) => ({
            value: s.Admno,
            label: `${s.Admno} - ${s.Name}${s.Father ? ` (${s.Father})` : ""}`,
          })),
      );
    } catch (err) {
      console.error("fetchAllStudents error:", err);
      setAllStudents([]);
      setStudentOptions([]);
    }
  };

  const getStudentNameByAdmno = (admno) => {
    if (!admno) return "";
    const student = allStudents.find((s) => s.Admno === admno);
    if (!student) return "";
    return `${student.Name}${student.Father ? ` (S/O ${student.Father})` : ""}`;
  };

  /* ═══════════════════════════════════════════════
     RELATIVES HELPERS
  ═══════════════════════════════════════════════ */
  const addRelativeRow = () => {
    setRelatives((prev) => [...prev, { RelativeAdmNo: "", Relation: "" }]);
  };

  const removeRelativeRow = (index) => {
    setRelatives((prev) => prev.filter((_, i) => i !== index));
  };

  const updateRelative = (index, field, value) => {
    setRelatives((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)),
    );
  };

  /* ================= DROPDOWN STATE ================= */
  const [sections, setSections] = useState([]);
  const [nationalities, setNationalities] = useState([]);
  const [places, setPlaces] = useState([]);
  const [posts, setPosts] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [states, setStates] = useState([]);
  const [religions, setReligions] = useState([]);
  const [castes, setCastes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [madrassaStandards, setMadrassaStandards] = useState([]);
  const [madrassaDivisions, setMadrassaDivisions] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [concessionTypes, setConcessionTypes] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [boardingPoints, setBoardingPoints] = useState([]);

  /* ================= FORM DATA ================= */
  const [formData, setFormData] = useState({
    AccYear: "",
    Admno: "",
    Scode: "",
    SectionId: sections[0]?.value || "",
    Name: "",
    Gender: "Boy",
    AadharNo: "",
    DOB: "",
    DOBInWords: "",
    PlaceofBirth: "",
    Age: "",
    BloodGroup: "",
    Father: "",
    Mother: "",
    Guardian: "",
    Relation: "",
    Occupation: "",
    MotherMobile: "",
    HouseName: "",
    Street: "",
    PlaceId: "",
    PostId: "",
    DistrictId: "",
    StateId: "",
    NationalityId: "",
    LandPhone: "",
    Mobile: "",
    Email: "",
    PreTcNo: "",
    PreTcDate: "",
    PretcSchool: "",
    PreviousClass: "",
    DOJ: new Date().toISOString().split("T")[0],
    ReligionId: "",
    CategoryId: "",
    CasteId: "",
    StdIdonAdm: "",
    DivIdonAdm: "",
    BusStdId: "",
    BusDivId: "",
    MediumId: "",
    FirstLanId: "",
    SecondLanId: "",
    MotherTongueId: "",
    MadrassaAdmNo: "",
    MadrassaStdid: "",
    MadrassaDivId: "",
    Deformity: "",
    IdentityMark1: "",
    IdentityMark2: "",
    VaccinationDate: "",
    TcNumber: "",
    TcDate: "",
    TcStdId: "",
    TcDivId: "",
    ConsessionTypeId: "",
    BankName: "",
    AccountNo: "",
    ArtsSchool: "NO",
    ArtsDistrict: "NO",
    ArtsState: "NO",
    ArtsNational: "NO",
    SportsSchool: "NO",
    SportsDistrict: "NO",
    SportsState: "NO",
    SportsNational: "NO",
    RelativeStatus: false,
    BusStatus: false,
    VehicleId: "",
RouteId: "",
BoardingPointId: "",
    HostelStatus: false,
    ActiveStatus: "Tc Not Issued",
    PassportNo: "",
    PassportExpiry: "",
    IqamaNo: "",
    IqamaExpiry: "",
    FatherIqamaNo: "",
    MotherIqamaNo: "",
    MotherPassportNumber: "",
    FatherPassportNumber: "",
    UpdateStatus: true,
    AdmissionStatus: true,
  });

  useEffect(() => {
    if (!isEditMode) {
      setFormData((prev) => ({ ...prev, SectionId: sections[0]?.value }));
      fetchNextAdmno(sections[0]?.value);
    }
  }, [sections]);

  const [studentCount, setStudentCount] = useState({
    boys: 0,
    girls: 0,
    total: 0,
  });

  const fetchStudentCount = async (stdId, divId, accYear) => {
  const year = accYear || formData.AccYear;
  if (!stdId || !divId || !year) return;
  try {
    const res = await axiosInstance.post(`admission/student-count`, {
      acc_year: year,
      std_id: parseInt(stdId),
      div_id: parseInt(divId),
    });
    const d = res.data?.data || res.data;
    setStudentCount({
      boys:  d?.boys  ?? 0,
      girls: d?.girls ?? 0,
      total: d?.total ?? 0,
    });
  } catch {
    setStudentCount({ boys: 0, girls: 0, total: 0 });
  }
};

  /* ================= STATIC OPTIONS ================= */
  const genderOptions = [
    { value: "Boy", label: "Boy" },
    { value: "Girl", label: "Girl" },
  ];
  const bloodGroupOptions = [
    { value: "NA", label: "NA" },
    { value: "A+", label: "A+" },
    { value: "A-", label: "A-" },
    { value: "B+", label: "B+" },
    { value: "B-", label: "B-" },
    { value: "AB+", label: "AB+" },
    { value: "AB-", label: "AB-" },
    { value: "O+", label: "O+" },
    { value: "O-", label: "O-" },
  ];

  /* ================= HELPERS ================= */
  const toList = (res) => {
    const raw = res.data?.data || res.data || [];
    return Array.isArray(raw) ? raw : [raw];
  };

  const dateToWords = (dateStr) => {
    
    if (!dateStr) return "";
    const date = new Date(dateStr);
    if (isNaN(date)) return "";
    const day = date.getDate();
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];
    const tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];
    const numToWords = (n) => {
      if (n < 20) return ones[n];
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    };
    const year = date.getFullYear();
    const numToWordsHundreds = (n) => {
      if (n < 100) return numToWords(n);
      const h = Math.floor(n / 100);
      const r = n % 100;
      return ones[h] + " Hundred" + (r ? " and " + numToWords(r) : "");
    };
    const thousands = Math.floor(year / 1000);
    const remainder = year % 1000;
    const yearWords =
      numToWords(thousands) +
      " Thousand" +
      (remainder ? " and " + numToWordsHundreds(remainder) : "");
    return `${numToWords(day)} ${months[date.getMonth()]} ${yearWords}`;
  };

  const calculateAge = (dob) => {
  if (!dob) return "";

  const birthDate = new Date(dob);
  const today = new Date();

  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();
  let days = today.getDate() - birthDate.getDate();

  if (days < 0) {
    months--;

    const prevMonth = new Date(
      today.getFullYear(),
      today.getMonth(),
      0
    );

    days += prevMonth.getDate();
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  return `${years} years ${months} months ${days} days`;
};

  /* ================= API FETCHES ================= */
  const fetchSections = async () => {
    try {

      const res = await axiosInstance.post('/sections', {
            branchId: branchId,
            userId: null,
          })
      setSections(
        toList(res).map((i) => ({
          value: Number(i.SectionId ?? i.id),
          label: i.Section ?? i.SectionName ?? "Unknown",
        })),
      );
    } catch {
      setSections([]);
    }
  };
  const fetchNationalities = async () => {
    try {
      const res = await axiosInstance.post('/nationalities', {
            branchId: branchId,
            userId: userId,
          })
      setNationalities(
        toList(res)
          .filter((i) => i)
          .map((i) => ({
            value: Number(i.NationalityId ?? i.id ?? 0),
            label: i.NationalityName ?? i.Nationality ?? "Unknown",
          })),
      );
    } catch {
      setNationalities([]);
    }
  };
  const fetchPlaces = async () => {
    try {
      const res = await axiosInstance.post('/places', {
            branchId: branchId,
            userId: null,
          })
      setPlaces(
        toList(res).map((i) => ({
          value: Number(i.PlaceId ?? i.id),
          label: i.Place ?? i.PlaceName ?? "Unknown",
        })),
      );
    } catch {
      setPlaces([]);
    }
  };
  const fetchPosts = async () => {
    try {
      const res = await axiosInstance.post('/posts', {
            branchId: branchId,
            userId: null,
          })
      setPosts(
        toList(res).map((i) => ({
          value: Number(i.PostId ?? i.id),
          label: i.Post ?? i.PostName ?? "Unknown",
        })),
      );
    } catch {
      setPosts([]);
    }
  };
  const fetchDistricts = async () => {
    try {
      const res = await axiosInstance.post('/Districts', {
            branchId: branchId,
            userId: null,
          })
      setDistricts(
        toList(res)
          .filter((i) => i?.DistrictId)
          .map((i) => ({
            value: Number(i.DistrictId),
            label: i.District,
          })),
      );
    } catch {
      setDistricts([]);
    }
  };
  const fetchStates = async () => {
    try {

      const res = await axiosInstance.post('/states', {
            branchId: branchId,
            userId: null,
          })
      setStates(
        toList(res).map((i) => ({
          value: Number(i.StateId ?? i.id),
          label: i.State ?? i.StateName ?? "Unknown",
        })),
      );
    } catch {
      setStates([]);
    }
  };
  const fetchReligions = async () => {
    try {

      const res = await axiosInstance.post('/religions', {
            branchId: branchId,
            userId: null,
          })
      setReligions(
        toList(res).map((i) => ({
          value: Number(i.ReligionId ?? i.id),
          label: i.Religion ?? i.ReligionName ?? "Unknown",
        })),
      );
    } catch {
      setReligions([]);
    }
  };
  const fetchCastes = async () => {
    try {

      const res = await axiosInstance.post('/castes', {
            branchId: branchId,
            userId: null,
          })
      setCastes(
        toList(res).map((i) => ({
          value: Number(i.CasteId ?? i.id),
          label: i.Caste ?? i.CasteName ?? "Unknown",
        })),
      );
    } catch {
      setCastes([]);
    }
  };
  const fetchCategories = async () => {
    try {

      const res = await axiosInstance.post('/religioncategories', {
            branchId: branchId,
            userId: null,
          })
      setCategories(
        toList(res).map((i) => ({
          value: Number(i.ReligionCategoryId),
          label: i.ReligionCategory || "Unknown",
        })),
      );
    } catch {
      setCategories([]);
    }
  };
  const fetchStandards = async () => {
    try {
      const res = await axiosInstance.post('/standards', {
            branchId: branchId,
            userId: null,
          })
      setStandards(
        toList(res).map((i) => ({
          value: Number(i.StandardId ?? i.id),
          label: i.Standard ?? i.StandardName ?? "Unknown",
        })),
      );
    } catch {
      setStandards([]);
    }
  };
  const tcStatusOptions = [
    { value: "Tc Not Issued", label: "Tc Not Issued" },
    { value: "Long Leave", label: "Long Leave" },
    { value: "TC Issued", label: "TC Issued" },
  ];
  const fetchDivisions = async () => {
    try {
      const res = await axiosInstance.post('/divisions', {
            branchId: branchId,
            userId: null,
          })
      setDivisions(
        toList(res).map((i) => ({
          value: Number(i.DivisionId ?? i.id),
          label: i.Division ?? i.DivisionName ?? "Unknown",
        })),
      );
    } catch {
      setDivisions([]);
    }
  };
  const fetchMadrassaStandards = async () => {
    try {
      const res = await axiosInstance.post('/madrassastandards', {
            branchId: branchId,
            userId: null,
          })
      setMadrassaStandards(
        toList(res).map((i) => ({
          value: Number(i.StandardId ?? i.id),
          label: i.Standard ?? i.name ?? "Unknown",
        })),
      );
    } catch {
      setMadrassaStandards([]);
    }
  };
  const fetchMadrassaDivisions = async () => {
    try {
      const res = await axiosInstance.post('/madrassadivisions', {
            branchId: branchId,
            userId: null,
          })
      setMadrassaDivisions(
        toList(res).map((i) => ({
          value: Number(i.DivisionId ?? i.id),
          label: i.Division ?? i.name ?? "Unknown",
        })),
      );
    } catch {
      setMadrassaDivisions([]);
    }
  };
  const fetchMediums = async () => {
    try {
      const res = await axiosInstance.get(`/mediums`);
      const data = res.data?.data || res.data || [];
      setMediums(
        data.map((i) => ({
          value: i.MediumId || i.id,
          label: i.MediumName || i.name,
        })),
      );
    } catch {
      console.error("error");
    }
  };
  const fetchLanguages = async () => {
    try {
      const res = await axiosInstance.post('/languages', {
            branchId: branchId,
            userId: null,
          })
      setLanguages(
        toList(res).map((i) => ({
          value: Number(i.LanguageId ?? i.id),
          label: i.Language ?? i.LanguageName ?? "Unknown",
        })),
      );
    } catch {
      setLanguages([]);
    }
  };
  const fetchConcessionTypes = async () => {
    try {
      const res = await axiosInstance.post('/consession_type/get-all', {
            branchId: branchId,
            userId: null,
          })

      const data = res.data?.data || res.data || [];
      setConcessionTypes(
        data.map((i) => ({
          value: i.ConsessionTypeId || i.id,
          label: i.ConsessionType || i.name,
        })),
      );
    } catch {
      console.error("error");
    }
  };
  const fetchRoutes = async () => {
    try {
      const res = await axiosInstance.post('/route-list', {
            branchId: branchId,
            userId: null,
          })
      setRoutes(
        toList(res).map((i) => ({
          value: Number(i.RouteId),
          label: i.Route ?? "Unknown",
        })),
      );
    } catch {
      setRoutes([]);
    }
  };
  const fetchVehicles = async () => {
    try {
      const res = await axiosInstance.post('/get-vehicle-number', {
            branchId: branchId,
            userId: null,
          })
          // console.log("Vehicles response:", res);
      setVehicles(
        toList(res).map((i) => ({
          value: Number(i.VehicleId),
          label: i.VehicleNo ?? "Unknown",
        })),
      );
    } catch {
      setVehicles([]);
    }
  };
  const fetchBoardingPoints = async (routeId) => {
    if (!routeId) {
      setBoardingPoints([]);
      return;
    }
    try {
      const res = await axiosInstance.get(
        `/get-boardingpoint-list/${routeId}`,
      );
      // console.log("Boarding points response:", res);
      const data = res.data?.data || res.data || [];
      setBoardingPoints(data);
    } catch {
      setBoardingPoints([]);
    }
  };

  /* ── Fetch student by ID (edit mode) ── */
  const fetchStudentById = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/studentadmission-byid/${id}`);
      console.log('studentadmission-byid res:', JSON.stringify(res.data, null, 2));
      const raw = res.data?.data || res.data;
      const d = raw?.student_admission
        ? { ...raw.student_admission, ...raw.current_status }
        : raw;
        const bus = raw?.bus_register?.[0] || {}

      if (d) {
        setFormData({
          AccYear: d.AccYear || "",
          Admno: d.Admno || "",
          Scode: d.Scode || "",
          SectionId: d.SectionId ? Number(d.SectionId) : "",
          Name: d.Name || "",
          Gender: d.Gender || "",
          AadharNo: d.AadharNo || "",
          DOB: d.DOB || "",
          DOBInWords: d.DOBInWords || "",
          Age: d.DOB ? calculateAge(d.DOB) : "",
          PlaceofBirth: d.PlaceofBirth || "",
          BloodGroup: d.BloodGroup || "",
          Father: d.Father || "",
          Mother: d.Mother || "",
          Guardian: d.Guardian || "",
          Relation: d.Relation || "",
          Occupation: d.Occupation || "",
          MotherMobile: d.MotherMobile || "",
          HouseName: d.HouseName || "",
          Street: d.Street || "",
          PlaceId: d.PlaceId ? Number(d.PlaceId) : "",
          PostId: d.PostId ? Number(d.PostId) : "",
          DistrictId: d.DistrictId ? Number(d.DistrictId) : "",
          StateId: d.StateId ? Number(d.StateId) : "",
          NationalityId: d.NationalityId ? Number(d.NationalityId) : "",
          LandPhone: d.LandPhone || "",
          Mobile: d.Mobile || "",
          Email: d.Email || "",
          PreTcNo: d.PreTcNo || "",
          PreTcDate: d.PreTcDate || "",
          PretcSchool: d.PretcSchool || "",
          PreviousClass: d.PreviousClass || "",
          DOJ: d.DOJ || "",
          ReligionId: d.ReligionId ? Number(d.ReligionId) : "",
          CategoryId: d.CategoryId ? Number(d.CategoryId) : "",
          CasteId: d.CasteId ? Number(d.CasteId) : "",
          StdIdonAdm: d.StdIdonAdm ? Number(d.StdIdonAdm) : "",
          DivIdonAdm: d.DivIdonAdm ? Number(d.DivIdonAdm) : "",
          BusStdId: d.BusStdId ? Number(d.BusStdId) : "",
          BusDivId: d.BusDivId ? Number(d.BusDivId) : "",

          MediumId: d.MediumId ? Number(d.MediumId) : "",
          FirstLanId: d.FirstLanId ? Number(d.FirstLanId) : "",
          SecondLanId: d.SecondLanId ? Number(d.SecondLanId) : "",
          MotherTongueId: d.MotherTongueId ? Number(d.MotherTongueId) : "",
          MadrassaAdmNo: d.MadrassaAdmNo ? Number(d.MadrassaAdmNo) : "",
          MadrassaStdid: d.MadrassaStdid ? Number(d.MadrassaStdid) : "",
          MadrassaDivId: d.MadrassaDivId ? Number(d.MadrassaDivId) : "",
          Deformity: d.Deformity || "",
          IdentityMark1: d.IdentityMark1 || "",
          IdentityMark2: d.IdentityMark2 || "",
          VaccinationDate: d.VaccinationDate || "",
          TcNumber: d.TcNumber || "",
          TcDate: d.TcDate || "",
          TcStdId: d.TcStdId ? Number(d.TcStdId) : "",
          TcDivId: d.TcDivId ? Number(d.TcDivId) : "",
          ConsessionTypeId: d.ConsessionTypeId || "",
          BankName: d.BankName || "",
          AccountNo: d.AccountNo || "",
          ArtsSchool: d.ArtsSchool || "NO",
          ArtsDistrict: d.ArtsDistrict || "NO",
          ArtsState: d.ArtsState || "NO",
          ArtsNational: d.ArtsNational || "NO",
          SportsSchool: d.SportsSchool || "NO",
          SportsDistrict: d.SportsDistrict || "NO",
          SportsState: d.SportsState || "NO",
          SportsNational: d.SportsNational || "NO",
          RelativeStatus: d.RelativeStatus || false,
          BusStatus: d.BusStatus || false,
          VehicleId:       bus.VehicleId       ? Number(bus.VehicleId)       : "",
RouteId:         bus.RouteId         ? Number(bus.RouteId)         : "",
BoardingPointId: bus.BoardingPointId ? Number(bus.BoardingPointId) : "",
TransportDOJ:    bus.DOJ             || "",
Fare:            bus.Fare            || "",
TransportRemark: bus.Remark          || "",
          HostelStatus: d.HostelStatus || false,
          ActiveStatus: d.ActiveStatus || "Tc Not Issued",
          PassportNo: d.PassportNo || "",
          PassportExpiry: d.PassportExpiry || "",
          IqamaNo: d.IqamaNo || "",
          IqamaExpiry: d.IqamaExpiry || "",
          FatherIqamaNo: d.FatherIqamaNo || "",
          MotherIqamaNo: d.MotherIqamaNo || "",
          MotherPassportNumber: d.MotherPassportNumber || "",
          FatherPassportNumber: d.FatherPassportNumber || "",
          UpdateStatus: d.UpdateStatus || false,
          AdmissionStatus: d.AdmissionStatus || false,
        });
         if (d.StdIdonAdm && d.DivIdonAdm && d.AccYear) {
    fetchStudentCount(Number(d.StdIdonAdm), Number(d.DivIdonAdm), d.AccYear);
  }

        if (bus.RouteId) {
  fetchBoardingPoints(Number(bus.RouteId));
}

        if (d.Relatives && Array.isArray(d.Relatives)) {
          setRelatives(
            d.Relatives.map((r) => ({
              RelativeAdmNo: r.RelativeAdmNo || "",
              Relation: r.Relation || "",
            })),
          );
        } else if (raw?.relatives && Array.isArray(raw.relatives)) {
          setRelatives(
            raw.relatives.map((r) => ({
              RelativeAdmNo: r.RelativeAdmNo || "",
              Relation: r.Relation || "",
            })),
          );
        }

        if (d.ImageUrl || d.Image) {
          setImagePreview(d.ImageUrl || d.Image);
        }
      }
    } catch (err) {
      console.error("fetchStudentById error:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  /* ── acc years ── */
  useEffect(() => {
    if (accYears.length > 0) {
      const mapped = accYears.map((i) => ({
        value: i.AccYear,
        label: i.AccYear,
      }));
      setAcademicYears(mapped);
      if (!isEditMode) {
        const activeYear = accYears.find((i) => i.status === true);
        if (activeYear) {
          setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYear }));
        }
      }
    }
  }, [accYears]);

  /* ── Initial data load ── */
  useEffect(() => {
    if (!branchId) return;
    fetchSections();
    fetchNationalities();
    fetchPlaces();
    fetchPosts();
    fetchDistricts();
    fetchStates();
    fetchReligions();
    fetchCastes();
    fetchCategories();
    fetchStandards();
    fetchDivisions();
    fetchMadrassaStandards();
    fetchMadrassaDivisions();
    fetchMediums();
    fetchLanguages();
    fetchConcessionTypes();
    fetchRoutes();
    fetchVehicles();
    // fetchBoardingPoints();
    fetchAllStudents();
    if (id) fetchStudentById();
  }, [branchId, id]);

  /* ── Ctrl+S shortcut ── */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formData, isSaving, relatives, image]);

  /* ── Cleanup blob URL ── */
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const fetchNextAdmno = async (sectionId) => {
    if (!sectionId) return;
    try {
      const res = await axiosInstance.get(`admission/next-scode/${sectionId}`);
      const admno = res?.Admno;
      const scode = res?.nextScode;
      if (admno || scode) {
        setFormData((prev) => ({
          ...prev,
          ...(admno && { Admno: String(admno) }),
          ...(scode && { Scode: String(scode) }),
        }));
        setErrors((prev) => ({ ...prev, Admno: "" }));
      }
    } catch (err) {
      console.error("Section fetch error:", err);
      showToast.error("Failed to generate admission number");
    }
  };

const handleChange = (key, value) => {
  setFormData((prev) => {
    const updated = { ...prev, [key]: value };
    if (key === "DOB") {
      updated.DOBInWords = dateToWords(value);
      updated.Age = calculateAge(value);
    }
    if (key === "RouteId") {
      updated.BoardingPointId = "";
      fetchBoardingPoints(value);
    }
    return updated;
  });

  if (key === "StdIdonAdm") fetchStudentCount(value, formData.DivIdonAdm, formData.AccYear);
  if (key === "DivIdonAdm") fetchStudentCount(formData.StdIdonAdm, value, formData.AccYear);
  if (key === "AccYear")    fetchStudentCount(formData.StdIdonAdm, formData.DivIdonAdm, value);

  if (errors[key]) {
    setErrors((prev) => ({ ...prev, [key]: "" }));
    const newErrors = { ...errors };
    delete newErrors[key];
    updateTabErrors(newErrors);
  }
  if (key === "SectionId" && value && !isEditMode) {
    fetchNextAdmno(value);
  }
};

  const updateTabErrors = (errorObj) => {
    const tabErrorsMap = {};
    Object.keys(errorObj).forEach((field) => {
      const tab = fieldToTabMap[field];
      if (tab && errorObj[field]) {
        if (!tabErrorsMap[tab]) tabErrorsMap[tab] = [];
        tabErrorsMap[tab].push(field);
      }
    });
    setTabErrors(tabErrorsMap);
    return tabErrorsMap;
  };

  const getFirstTabWithError = (errorObj) => {
    const tabOrder = ["personal", "admission", "transport", "achievements"];
    for (const tab of tabOrder) {
      const hasError = Object.keys(errorObj).some(
        (field) => fieldToTabMap[field] === tab && errorObj[field],
      );
      if (hasError) return tab;
    }
    return null;
  };

  /* ═══════════════════════════════════════════════
     VALIDATION
  ═══════════════════════════════════════════════ */
  const buildErrors = () => {
    const e = {};
    if (!formData.AccYear)
      e.AccYear = t("common.validation.required", { field: "Acc Year" });
    if (!formData.Admno?.trim())
      e.Admno = t("common.validation.required", { field: "Admission No" });
    if (!formData.Name?.trim())
      e.Name = t("common.validation.required", { field: "Name" });
    if (!formData.Gender)
      e.Gender = t("common.validation.required", { field: "Gender" });
    if (!formData.DOB)
      e.DOB = t("common.validation.required", { field: "Date of Birth" });
    if (!formData.Father?.trim())
      e.Father = t("common.validation.required", { field: "Father" });
    if (!formData.Mobile?.trim())
      e.Mobile = t("common.validation.required", { field: "Mobile" });

    if (formData.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.Email))
      e.Email = t("studentAdmission.validation.invalidEmail");

    if (formData.RelativeStatus && relatives.length > 0) {
      const hasInvalid = relatives.some(
        (r) => !r.RelativeAdmNo?.trim() || !r.Relation?.trim(),
      );
      if (hasInvalid)
        e.Relatives = "All relative rows must have a Student and Relation";
    }

    if (!formData.DOJ)
      e.DOJ = t("common.validation.required", { field: "Date of Joining" });
    if (!formData.StdIdonAdm)
      e.StdIdonAdm = t("common.validation.required", {
        field: "Standard on Admission",
      });
    if (!formData.DivIdonAdm)
      e.DivIdonAdm = t("common.validation.required", {
        field: "Division on Admission",
      });
    return e;
  };

  const validateForm = () => {
    const e = buildErrors();
    setErrors(e);
    updateTabErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ═══════════════════════════════════════════════
     SAVE
  ═══════════════════════════════════════════════ */
  const handleSave = async () => {
    if (isSaving) return;

    if (!validateForm()) {
      const e = buildErrors();
      const tabWithError = getFirstTabWithError(e);
      if (tabWithError) setActiveTile(tabWithError);

      const tabErrorsMap = updateTabErrors(e);
      const tabNames = {
        personal: "Personal Details",
        admission: "Admission Details",
        transport: "Transport Details",
        achievements: "Achievements",
      };
      const tabsWithErrors = Object.keys(tabErrorsMap)
        .map((tab) => tabNames[tab])
        .join(", ");
      showToast.error(`Please fix errors in: ${tabsWithErrors}`);
      return;
    }

    try {
      setIsSaving(true);

      const fields = {
        AccYear: formData.AccYear,
        Admno: formData.Admno || null,
        Scode: formData.Scode ? parseInt(formData.Scode) : null,
        SectionId: formData.SectionId ? parseInt(formData.SectionId) : null,
        Name: formData.Name || null,
        Gender: formData.Gender || null,
        AadharNo: formData.AadharNo || null,
        DOB: formData.DOB || null,
        DOBInWords: formData.DOBInWords || null,
        PlaceofBirth: formData.PlaceofBirth || null,
        BloodGroup: formData.BloodGroup || null,
        Father: formData.Father || null,
        Mother: formData.Mother || null,
        Guardian: formData.Guardian || null,
        Relation: formData.Relation || null,
        Occupation: formData.Occupation || null,
        MotherMobile: formData.MotherMobile || null,
        HouseName: formData.HouseName || null,
        Street: formData.Street || null,
        PlaceId: formData.PlaceId ? parseInt(formData.PlaceId) : null,
        PostId: formData.PostId ? parseInt(formData.PostId) : null,
        DistrictId: formData.DistrictId ? parseInt(formData.DistrictId) : null,
        StateId: formData.StateId ? parseInt(formData.StateId) : null,
        NationalityId: formData.NationalityId
          ? parseInt(formData.NationalityId)
          : null,
        LandPhone: formData.LandPhone || null,
        Mobile: formData.Mobile || null,
        Email: formData.Email || null,
        PreTcNo: formData.PreTcNo ? parseInt(formData.PreTcNo) : null,
        PreTcDate: formData.PreTcDate || null,
        PretcSchool: formData.PretcSchool || null,
        PreviousClass: formData.PreviousClass || null,
        DOJ: formData.DOJ || null,
        ReligionId: formData.ReligionId ? parseInt(formData.ReligionId) : null,
        CategoryId: formData.CategoryId ? parseInt(formData.CategoryId) : null,
        CasteId: formData.CasteId ? parseInt(formData.CasteId) : null,
        StdIdonAdm: formData.StdIdonAdm ? parseInt(formData.StdIdonAdm) : null,
        DivIdonAdm: formData.DivIdonAdm ? parseInt(formData.DivIdonAdm) : null,
        BusStdId: formData.BusStdId ? parseInt(formData.BusStdId) : null,
        BusDivId: formData.BusDivId ? parseInt(formData.BusDivId) : null,
        MediumId: formData.MediumId ? parseInt(formData.MediumId) : null,
        FirstLanId: formData.FirstLanId ? parseInt(formData.FirstLanId) : null,
        SecondLanId: formData.SecondLanId
          ? parseInt(formData.SecondLanId)
          : null,
        MotherTongueId: formData.MotherTongueId
          ? parseInt(formData.MotherTongueId)
          : null,
        MadrassaAdmNo: formData.MadrassaAdmNo
          ? parseInt(formData.MadrassaAdmNo)
          : null,
        MadrassaStdid: formData.MadrassaStdid
          ? parseInt(formData.MadrassaStdid)
          : null,
        MadrassaDivId: formData.MadrassaDivId
          ? parseInt(formData.MadrassaDivId)
          : null,
        Deformity: formData.Deformity || null,
        IdentityMark1: formData.IdentityMark1 || null,
        IdentityMark2: formData.IdentityMark2 || null,
        VaccinationDate: formData.VaccinationDate || null,
        TcNumber: formData.TcNumber ? parseInt(formData.TcNumber) : null,
        TcDate: formData.TcDate || null,
        TcStdId: formData.TcStdId ? parseInt(formData.TcStdId) : null,
        TcDivId: formData.TcDivId ? parseInt(formData.TcDivId) : null,
        ConsessionTypeId: formData.ConsessionTypeId
          ? parseInt(formData.ConsessionTypeId)
          : null,
        BankName: formData.BankName || null,
        AccountNo: formData.AccountNo || null,
        ArtsSchool: formData.ArtsSchool || "NO",
        ArtsDistrict: formData.ArtsDistrict || "NO",
        ArtsState: formData.ArtsState || "NO",
        ArtsNational: formData.ArtsNational || "NO",
        SportsSchool: formData.SportsSchool || "NO",
        SportsDistrict: formData.SportsDistrict || "NO",
        SportsState: formData.SportsState || "NO",
        SportsNational: formData.SportsNational || "NO",
        RelativeStatus: formData.RelativeStatus || false,
        BusStatus: formData.BusStatus || false,
VehicleId: formData.VehicleId ? String(formData.VehicleId) : null,
route: formData.RouteId ? Number(formData.RouteId) : null,
boardingpoint: formData.BoardingPointId ? Number(formData.BoardingPointId) : null,
        HostelStatus: formData.HostelStatus || false,
        ActiveStatus: formData.ActiveStatus || "Tc Not Issued",
        PassportNo: formData.PassportNo || null,
        PassportExpiry: formData.PassportExpiry || null,
        IqamaNo: formData.IqamaNo || null,
        IqamaExpiry: formData.IqamaExpiry || null,
        FatherIqamaNo: formData.FatherIqamaNo || null,
        MotherIqamaNo: formData.MotherIqamaNo || null,
        MotherPassportNumber: formData.MotherPassportNumber || null,
        FatherPassportNumber: formData.FatherPassportNumber || null,
        UpdateStatus: formData.UpdateStatus || false,
        AdmissionStatus: formData.AdmissionStatus || false,
        branchId,
        CreatedUser: userId || "admin",
        Fare: formData.Fare ? parseFloat(formData.Fare) : null,
        Remark: formData.TransportRemark || null,
        TransportDOJ: formData.TransportDOJ || null,
      };

      const cleanRelatives = relatives.map((r) => ({
        RelativeAdmNo: r.RelativeAdmNo,
        Relation: r.Relation,
      }));

      const url = isEditMode
        ? `update-studentadmission/${id}`
        : `save-studentadmission`;

      if (image) {
        const payload = new FormData();
        Object.entries(fields).forEach(([key, val]) => {
          if (val !== null && val !== undefined) payload.append(key, val);
        });
        cleanRelatives.forEach((rel, idx) => {
          payload.append(`Relatives[${idx}][RelativeAdmNo]`, rel.RelativeAdmNo);
          payload.append(`Relatives[${idx}][Relation]`, rel.Relation);
        });
        payload.append("Image", image);
        await axiosInstance.post(url, payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await axiosInstance.post(url, { ...fields, Relatives: cleanRelatives });
      }

      showToast.success(
        t(
          isEditMode
            ? "common.messages.updateSuccess"
            : "common.messages.addSuccess",
          { item: t("studentAdmission.title") },
        ),
      );
      navigate("/admission/student-admission", { replace: true });
    } catch (err) {
      console.error("Save error:", err);
      showToast.error(err.message || t("common.messages.error"));
    } finally {
      setIsSaving(false);
    }
  };

  /* ── Caste / Category quick-save ── */
  const handleCasteSave = async ({ Caste }) => {
    try {
      setCasteIsSaving(true);
      await axiosInstance.post("/save-caste", {
        Caste,
        branchId,
        CreatedUser: String(userId || "admin"),
      });
      showToast.success("Caste added");
      await fetchCastes();
      closeQuickAdd("caste");
    } catch (err) {
      showToast.error(err?.response?.data?.message || "Failed to save caste");
    } finally {
      setCasteIsSaving(false);
    }
  };

  const handleCategorySave = async ({ ReligionCategory }) => {
    try {
      setCategoryIsSaving(true);
      await axiosInstance.post("/save-religioncategory", {
        ReligionCategory,
        branchId,
        CreatedUser: String(userId || "admin"),
      });
      showToast.success("Category added");
      await fetchCategories();
      closeQuickAdd("category");
    } catch (err) {
      showToast.error(
        err?.response?.data?.message || "Failed to save category",
      );
    } finally {
      setCategoryIsSaving(false);
    }
  };

  /* ── TABS ── */
  const tabs = [
    { key: "personal", label: "PERSONAL DETAILS" },
    { key: "admission", label: "ADMISSION DETAILS" },
    { key: "transport", label: "TRANSPORT DETAILS" },
    { key: "achievements", label: "ACHIEVEMENTS" },
    { key: "siblings", label: "SIBLINGS" },
  ];

  const F = (field) => ({
    value: formData[field],
    onChange: (e) => handleChange(field, e.target.value),
  });
  const SS = (field) => ({
    value: formData[field],
    onChange: (val) => handleChange(field, val),
  });
  const getTabErrorCount = (tabKey) => tabErrors[tabKey]?.length || 0;

  /* ═══════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════ */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!canView) return <NoAccess message={message.view} />;

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={
          isEditMode ? t("studentAdmission.edit") : t("studentAdmission.add")
        }
        actionButtons={[
          {
            label: "Close",
            onClick: () =>
              navigate("/admission/student-admission", { replace: true }),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...((isEditMode ? canEdit : canAdd)
            ? [
              {
                label: isSaving ? "Saving..." : t("common.actions.save"),
                onClick: handleSave,
                icon: <FaSave size={14} />,
                disabled: isSaving,
              },
            ]
            : []),
        ]}
      />

      {/* ══════════ QUICK-ADD MODALS ══════════ */}
      <PlaceFormModal
        isOpen={quickAdd.place}
        mode="add"
        branchId={branchId}
        onClose={() => closeQuickAdd("place")}
        onSuccess={() => fetchPlaces()}
      />
      <PostFormModal
        isOpen={quickAdd.post}
        mode="add"
        branchId={branchId}
        onClose={() => closeQuickAdd("post")}
        onSuccess={() => fetchPosts()}
      />
      <DistrictFormModal
        isOpen={quickAdd.district}
        mode="add"
        branchId={branchId}
        onClose={() => closeQuickAdd("district")}
        onSuccess={() => fetchDistricts()}
      />
      <StateFormModal
        isOpen={quickAdd.state}
        mode="add"
        initialData={null}
        onClose={() => closeQuickAdd("state")}
        onSuccess={() => fetchStates()}
      />
      <NationalityFormModal
        isOpen={quickAdd.nationality}
        mode="add"
        initialData={null}
        onClose={() => closeQuickAdd("nationality")}
        onSuccess={() => fetchNationalities()}
      />
      <ReligionFormModal
        isOpen={quickAdd.religion}
        mode="add"
        initialData={null}
        onClose={() => closeQuickAdd("religion")}
        onSuccess={() => fetchReligions()}
      />
      <CasteFormModal
        isOpen={quickAdd.caste}
        mode="add"
        initialData={null}
        isSaving={casteIsSaving}
        onClose={() => closeQuickAdd("caste")}
        onSave={handleCasteSave}
      />
      <CategoryFormModal
        isOpen={quickAdd.category}
        mode="add"
        initialData={null}
        isSaving={categoryIsSaving}
        onClose={() => closeQuickAdd("category")}
        onSave={handleCategorySave}
      />

      <div ref={scrollContainerRef} className="h-full overflow-y-auto bg-blue-50">
        {loading ? (
          <Loading />
        ) : (
          <div>
            {/* ── TAB STRIP ──
                Mobile: scrollable horizontally, buttons don't shrink
                Desktop: unchanged flex layout
            ── */}
            <div className="flex sticky top-0 border-b bg-white z-10 overflow-x-auto">
              {tabs.map((tab) => {
                const errorCount = getTabErrorCount(tab.key);
                const hasErrors = errorCount > 0;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTile(tab.key)}
                    className={`flex-shrink-0 relative text-[13px] px-3.5 py-2 pt-3 cursor-pointer outline-none transition-colors border-b-2
                      ${activeTile === tab.key
                        ? hasErrors
                          ? "bg-red-50 border-b-red-500 text-red-700 font-semibold"
                          : "bg-white border-b-blue-600 text-blue-700 font-semibold"
                        : hasErrors
                          ? "bg-transparent border-transparent text-red-600 font-normal hover:bg-red-50"
                          : "bg-transparent border-transparent text-gray-700 font-normal hover:bg-gray-50"
                      }`}
                  >
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      {tab.label}
                      {hasErrors && (
                        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full">
                          {errorCount}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ── TAB BODY ── */}
            <div className="h-full p-0 sm:p-3 bg-blue-50">
              {/* ══════════════════════════════════════
                 PERSONAL DETAILS TAB
              ══════════════════════════════════════ */}
              {activeTile === "personal" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* LEFT COLUMN */}
                  <div>
                    {/* Student Details Card */}
                    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                      <SectionHeader title="Student Details" />
                        <div className="grid grid-cols-3 gap-2">
                          <Row
                            label="Acc Year"
                            required
                            error={errors.AccYear}
                          >
                            <Inp
                              value={formData.AccYear}
                              readOnly
                              className="bg-gray-100 cursor-not-allowed"
                            />
                          </Row>
                          <Row label="Section">
                            <SearchableSelect
                              {...SS("SectionId")}
                              options={sections}
                            />
                          </Row>
                          <Row
                            label="Admission No"
                            required
                            error={errors.Admno}
                          >
                            <ReadOnlyInput
                              value={formData.Admno}
                              bold
                              color="text-red-600"
                              suffix={
                                formData.SectionId ? "" : ""
                              }
                            />
                          </Row>
                        </div>
                        <Row label="Name" required error={errors.Name}>
                          <Inp {...F("Name")} />
                        </Row>
                        <Row label="Gender" required error={errors.Gender}>
                          <RadioGroup
                            name="gender"
                            options={genderOptions}
                            value={formData.Gender}
                            onChange={(val) => handleChange("Gender", val)}
                          />
                        </Row>
                        <Row
                          label="Date of Birth"
                          required
                          error={errors.DOB}
                        >
                          <TextInput {...F("DOB")} type="date" />
                        </Row>
                        <Row label="DOB (In Words)">
                          <Inp {...F("DOBInWords")} />
                        </Row>
                        <Row label="Age">
  <Inp
    value={formData.Age || ""}
    readOnly
    className="bg-gray-100 cursor-not-allowed"
  />
</Row>  
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <Row label="Place Of Birth">
                              <Inp {...F("PlaceofBirth")} />
                            </Row>
                          </div>
                          <Row label="Blood Group">
                            <select
                              className="h-9 text-xs px-1.5 border border-gray-300 rounded-sm w-full bg-white outline-none flex-shrink-0"
                              value={formData.BloodGroup}
                              onChange={(e) =>
                                handleChange("BloodGroup", e.target.value)
                              }
                            >
                              {bloodGroupOptions.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </Row>
                        </div>
                      </div>
                   

                    {/* Parent Details Card */}
                    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
                      <SectionHeader title="Parent Details" />
                        <Row label="Father" required error={errors.Father}>
                          <Inp {...F("Father")} />
                        </Row>
                        <Row label="Father Iqama No">
                          <Inp {...F("FatherIqamaNo")} />
                        </Row>
                        <Row label="Father Passport No">
                          <Inp {...F("FatherPassportNumber")} />
                        </Row>
                        <Row label="Mother">
                          <Inp {...F("Mother")} />
                        </Row>
                        <Row label="Mother Iqama No">
                          <Inp {...F("MotherIqamaNo")} />
                        </Row>

                        <Row label="Mother Passport No">
                          <Inp {...F("MotherPassportNumber")} />
                        </Row>
                        <Row label="Guardian">
                          <Inp {...F("Guardian")} />
                        </Row>
                        <Row label="Relation">
                          <RelationInput
                            value={formData.Relation}
                            onChange={(val) => handleChange("Relation", val)}
                          />
                        </Row>
                        <Row label="Occupation">
                          <Inp {...F("Occupation")} />
                        </Row>
                    </div>
                  </div>

                  {/* RIGHT COLUMN */}
                  <div>
{/* Address Details + Photo Card */}
<div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
  {/* Top row: address fields + photo side by side */}
  <div className="flex gap-4">
    {/* Address Fields (top portion) */}
    <div className="flex-1 min-w-0">
      <SectionHeader title="Address Details" />
      <Row label="House Name">
        <Inp {...F("HouseName")} />
      </Row>
      <Row label="Street">
        <Inp {...F("Street")} />
      </Row>
      <Row label="Place">
        <SearchableSelect
          {...SS("PlaceId")}
          options={places}
          onAdd={() => openQuickAdd("place")}
        />
      </Row>
      <Row label="Post">
        <SearchableSelect
          {...SS("PostId")}
          options={posts}
          onAdd={() => openQuickAdd("post")}
        />
      </Row>
    </div>

    {/* Photo upload card */}
    <div className="flex-shrink-0 w-[130px]">
      <div className="border border-gray-300 rounded-lg overflow-hidden bg-white shadow-sm">
        <div className="relative w-full h-[140px] bg-gray-50 flex items-center justify-center">
          {imagePreview ? (
            <>
              <img
                src={imagePreview}
                alt="Student"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={removeImage}
                className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-md transition-colors"
                title="Remove photo"
              >
                <FiX size={12} />
              </button>
            </>
          ) : (
            <div className="text-center text-gray-400">
              <FiUser size={32} className="mx-auto mb-1 opacity-40" />
              <p className="text-[9px]">No photo</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50 border-t border-gray-200 transition-colors"
        >
          <FiCamera size={12} />
          {imagePreview ? "Change" : "Upload"}
        </button>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/jpg,image/webp"
          onChange={handleImageChange}
          className="hidden"
        />
      </div>
    </div>
  </div>

  {/* Full-width fields below the flex row */}
  <Row label="District">
    <SearchableSelect
      {...SS("DistrictId")}
      options={districts}
      onAdd={() => openQuickAdd("district")}
    />
  </Row>
  <Row label="State">
    <SearchableSelect
      {...SS("StateId")}
      options={states}
      onAdd={() => openQuickAdd("state")}
    />
  </Row>
  <Row label="Nationality">
    <SearchableSelect
      {...SS("NationalityId")}
      options={nationalities}
      onAdd={() => openQuickAdd("nationality")}
    />
  </Row>
</div>


                    {/* Contact Details Card */}
                    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
                      <SectionHeader title="Contact Detailes" />
                        <div className="grid grid-cols-2 gap-2">
                          <Row
                            label="Mobile No"
                            required
                            error={errors.Mobile}
                          >
                            <Inp {...F("Mobile")} />
                          </Row>
                          <Row label="Whatsapp No">
                            <Inp {...F("MotherMobile")} />
                          </Row>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Row label="Land Phone">
                            <Inp {...F("LandPhone")} />
                          </Row>
                          <Row label="Email" error={errors.Email}>
                            <Inp {...F("Email")} type="email" />
                          </Row>
                        </div>
                        <Row label="Aadhar No">
                          <Inp {...F("AadharNo")} />
                        </Row>
                        <div className="grid grid-cols-2 gap-2">
                          {" "}
                          <Row label="Passport No">
                            <Inp {...F("PassportNo")} />
                          </Row>
                          <Row label="Expiry">
                            <TextInput {...F("PassportExpiry")} type="date" />
                          </Row>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Row label="Iqama No">
                            <Inp {...F("IqamaNo")} />
                          </Row>
                          <Row label="Expiry">
                            <TextInput {...F("IqamaExpiry")} type="date" />
                          </Row>
                        </div>
                      </div>





                      <div className="grid grid-cols-3 gap-2">
                        <Row label="Religion">
                          <SearchableSelect
                            {...SS("ReligionId")}
                            options={religions}
                            onAdd={() => openQuickAdd("religion")}
                          />
                        </Row>
                        <Row label="Caste">
                          <SearchableSelect
                            {...SS("CasteId")}
                            options={castes}
                            onAdd={() => openQuickAdd("caste")}
                          />
                        </Row>
                        <Row label="Category">
                          <SearchableSelect
                            {...SS("CategoryId")}
                            options={categories}
                            onAdd={() => openQuickAdd("category")}
                          />
                        </Row>
                      </div>
                      <Row label="Identity Mark 1">
                        <Inp {...F("IdentityMark1")} />
                      </Row>
                      <Row label="Identity Mark 2">
                        <Inp {...F("IdentityMark2")} />
                      </Row>


                    </div>
                  </div>
            
              )}

              {/* ══════════════════════════════════════
                 ADMISSION DETAILS TAB
                 Mobile: 1-col, Desktop: 2-col (unchanged)
              ══════════════════════════════════════ */}
{activeTile === "admission" && (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

    {/* LEFT COLUMN */}
    <div>

      {/* Academic Details Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
        <SectionHeader title="Academic Details" />
        <Row label="Date of Joining" required error={errors.DOJ}>
          <TextInput {...F("DOJ")} type="date" ref={admissionFirstInputRef} />
        </Row>
        <Row label="Std on Admission" required error={errors.StdIdonAdm}>
          <SearchableSelect {...SS("StdIdonAdm")} options={standards} className={errors.StdIdonAdm ? "border-red-500" : ""} />
        </Row>
        <Row label="Div on Admission" required error={errors.DivIdonAdm}>
          <SearchableSelect {...SS("DivIdonAdm")} options={divisions} className={errors.DivIdonAdm ? "border-red-500" : ""} />
        </Row>
        <div className="flex gap-2 mb-1.5 ml-0 sm:ml-[115px] flex-wrap">
          <StatBadge label="Boys"  value={studentCount.boys}  color="blue"  />
          <StatBadge label="Girls" value={studentCount.girls} color="pink"  />
          <StatBadge label="Total" value={studentCount.total} color="green" />
        </div>
        <Row label="Medium">
          <SearchableSelect {...SS("MediumId")} options={mediums} />
        </Row>
        <Row label="First Language">
          <SearchableSelect {...SS("FirstLanId")} options={languages} />
        </Row>
        <Row label="Second Language">
          <SearchableSelect {...SS("SecondLanId")} options={languages} />
        </Row>
        <Row label="Mother Tongue">
          <SearchableSelect {...SS("MotherTongueId")} options={languages} />
        </Row>
        <Row label="Concession Type">
          <SearchableSelect {...SS("ConsessionTypeId")} options={concessionTypes} />
        </Row>
      </div>

      {/* Madrassa Details Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
        <SectionHeader title="Madrassa Details" />
        <Row label="Madrassa Adm No">
          <Inp {...F("MadrassaAdmNo")} type="number" />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          <Row label="Standard">
            <SearchableSelect {...SS("MadrassaStdid")} options={madrassaStandards} />
          </Row>
          <Row label="Division">
            <SearchableSelect {...SS("MadrassaDivId")} options={madrassaDivisions} />
          </Row>
        </div>
      </div>

    </div>

    {/* RIGHT COLUMN */}
    <div>

      {/* Previous School Details Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
        <SectionHeader title="Previous School Details" />
        <Row label="Pre TC No">
          <Inp {...F("PreTcNo")} type="number" />
        </Row>
        <Row label="Pre TC Date">
          <TextInput {...F("PreTcDate")} type="date" />
        </Row>
        <Row label="Pre TC School">
          <Inp {...F("PretcSchool")} />
        </Row>
        <Row label="Previous Class">
          <Inp {...F("PreviousClass")} />
        </Row>
      </div>

      {/* TC Details Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
        <SectionHeader title="TC Details" />
        <Row label="TC Status">
          <SearchableSelect {...SS("ActiveStatus")} options={tcStatusOptions} />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          <Row label="TC Number">
            <Inp {...F("TcNumber")} type="number" />
          </Row>
          <Row label="TC Date">
            <TextInput {...F("TcDate")} type="date" />
          </Row>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Row label="TC Standard">
            <SearchableSelect {...SS("TcStdId")} options={standards} />
          </Row>
          <Row label="TC Division">
            <SearchableSelect {...SS("TcDivId")} options={divisions} />
          </Row>
        </div>
      </div>

      {/* Health & Bank Details Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm mb-4">
        <SectionHeader title="Health & Bank Details" />
        <Row label="Deformity">
          <Inp {...F("Deformity")} />
        </Row>
        <Row label="Vaccination Date">
          <TextInput {...F("VaccinationDate")} type="date" />
        </Row>
        <Row label="Bank Name">
          <Inp {...F("BankName")} />
        </Row>
        <Row label="Account No">
          <Inp {...F("AccountNo")} />
        </Row>
      </div>

    </div>
  </div>
)}

              {/* ══════════ TRANSPORT ══════════
                  Mobile: 1-col stacked, Desktop: 2-col unchanged
              ══════════ */}
              {activeTile === "transport" && (
                <div>
                  <div className="mb-2.5">
                    <Checkbox
                      checked={formData.BusStatus}
                      onChange={(e) =>
                        handleChange("BusStatus", e.target.checked)
                      }
                      label="Transport Status"
                      className="font-medium"
                    />
                  </div>
                  {/*
                    Mobile:  single column
                    Desktop: left panel has max-w, right panel is flex-1
                  */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Left panel: fixed width on desktop, full-width on mobile */}
                    <div className="w-full">
                      <Row label="Acc Year">
                        <SearchableSelect
                          {...SS("AccYear")}
                          options={academicYears}
                        />
                      </Row>
                      {/* <Row label="Class on Bus">
  <SearchableSelect {...SS("BusStdId")} options={standards} />
</Row>
<Row label="Division on Bus">
  <SearchableSelect {...SS("BusDivId")} options={divisions} />
</Row> */}
                      <Row label="Vehicle No">
                        <SearchableSelect
                          value={formData.VehicleId || ""}
                          onChange={(val) => handleChange("VehicleId", val)}
                          options={vehicles}
                          onAdd={() => { }}
                        />
                      </Row>
                      <Row label="Route">
                        <SearchableSelect
                          value={formData.RouteId || ""}
                          onChange={(val) => handleChange("RouteId", val)}
                          options={routes}
                          onAdd={() => { }}
                        />
                      </Row>
                      <Row label="Boarding Point">
                        <SearchableSelect
                          value={formData.BoardingPointId || ""}
                          onChange={(val) => {
                            const selected = boardingPoints.find(
                              (bp) => Number(bp.BoardingPointId) === Number(val)
                            );
                            setFormData((prev) => ({
                              ...prev,
                              BoardingPointId: val,
                              Fare: selected ? selected.Fare : prev.Fare,
                            }));
                          }}
                          options={boardingPoints.map((bp) => ({
                            value: Number(bp.BoardingPointId),
                            label: `${bp.Place} (Fare: ${bp.Fare})`,
                          }))}
                          placeholder="Select"
                          onAdd={() => {}}
                        />
                      </Row>
                      <Row label="Date of Joining">
                        <TextInput {...F("TransportDOJ")} type="date" />
                      </Row>
                      <Row label="Fare">
                        <Inp {...F("Fare")} type="number" />
                      </Row>
                      <Row label="Remark">
                        <TextArea
                          value={formData.TransportRemark || ""}
                          onChange={(e) =>
                            handleChange("TransportRemark", e.target.value)
                          }
                        />
                      </Row>
                      <div className="mt-2">
                        <Checkbox
                          checked={formData.TransportActiveStatus ?? true}
                          onChange={(e) =>
                            handleChange(
                              "TransportActiveStatus",
                              e.target.checked,
                            )
                          }
                          label="Active Status"
                        />
                      </div>
                    </div>

                    {/* Right panel: vehicle stats */}
                    <div className="flex-1">
                      <div className="text-[11px] font-semibold text-gray-700 mb-2">
                        Vehicle Details
                      </div>
                      {[
                        {
                          label: "Total Student in Route by Vehicle",
                          field: "TotalStudentInRoute",
                        },
                        { label: "Total Boys", field: "TotalBoys" },
                        { label: "Total Girls", field: "TotalGirls" },
                        {
                          label: "Total Students in boarding Point",
                          field: "TotalStudentsBoarding",
                        },
                        { label: "Vehicle Capacity", field: "VehicleCapacity" },
                      ].map(({ label, field }) => (
                        /*
                          Mobile:  stacked (label above, input below)
                          Desktop: side-by-side with label right-aligned (unchanged)
                        */
                        <div
                          key={field}
                          className="flex flex-col xs:flex-row xs:items-center mb-2 xs:mb-1"
                        >
                          <span className="text-xs text-gray-700 xs:text-right xs:pr-2 xs:w-60 xs:min-w-[240px] mb-0.5 xs:mb-0">
                            {label}
                          </span>
                          <input
                            readOnly
                            className="h-9 text-xs px-1.5 border border-gray-300 rounded-sm w-full xs:w-[120px] bg-gray-100 cursor-not-allowed outline-none"
                            value={formData[field] || "0"}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════ HOSTEL ══════════ */}
              {activeTile === "hostel" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                  <div>
                    <Row label="Hostel">
                      <Checkbox
                        checked={formData.HostelStatus}
                        onChange={(e) =>
                          handleChange("HostelStatus", e.target.checked)
                        }
                        label="Enable Hostel"
                      />
                    </Row>
                  </div>
                </div>
              )}

              {/* ══════════ ACHIEVEMENTS ══════════
                  Mobile: 1-col, Desktop: 2-col (unchanged)
              ══════════ */}
              {activeTile === "achievements" && (
                <div>
                  <SectionHeader title="Arts Achievements" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 mb-3">
                    <div>
                      <Row label="School">
                        <TextArea
                          value={
                            formData.ArtsSchool === "NO"
                              ? ""
                              : formData.ArtsSchool
                          }
                          onChange={(e) =>
                            handleChange("ArtsSchool", e.target.value || "NO")
                          }
                          placeholder="Describe school-level arts achievements..."
                        />
                      </Row>
                      <Row label="District">
                        <TextArea
                          value={
                            formData.ArtsDistrict === "NO"
                              ? ""
                              : formData.ArtsDistrict
                          }
                          onChange={(e) =>
                            handleChange("ArtsDistrict", e.target.value || "NO")
                          }
                          placeholder="Describe district-level arts achievements..."
                        />
                      </Row>
                    </div>
                    <div>
                      <Row label="State">
                        <TextArea
                          value={
                            formData.ArtsState === "NO"
                              ? ""
                              : formData.ArtsState
                          }
                          onChange={(e) =>
                            handleChange("ArtsState", e.target.value || "NO")
                          }
                          placeholder="Describe state-level arts achievements..."
                        />
                      </Row>
                      <Row label="National">
                        <TextArea
                          value={
                            formData.ArtsNational === "NO"
                              ? ""
                              : formData.ArtsNational
                          }
                          onChange={(e) =>
                            handleChange("ArtsNational", e.target.value || "NO")
                          }
                          placeholder="Describe national-level arts achievements..."
                        />
                      </Row>
                    </div>
                  </div>

                  <SectionHeader title="Sports Achievements" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <div>
                      <Row label="School">
                        <TextArea
                          value={
                            formData.SportsSchool === "NO"
                              ? ""
                              : formData.SportsSchool
                          }
                          onChange={(e) =>
                            handleChange("SportsSchool", e.target.value || "NO")
                          }
                          placeholder="Describe school-level sports achievements..."
                        />
                      </Row>
                      <Row label="District">
                        <TextArea
                          value={
                            formData.SportsDistrict === "NO"
                              ? ""
                              : formData.SportsDistrict
                          }
                          onChange={(e) =>
                            handleChange(
                              "SportsDistrict",
                              e.target.value || "NO",
                            )
                          }
                          placeholder="Describe district-level sports achievements..."
                        />
                      </Row>
                    </div>
                    <div>
                      <Row label="State">
                        <TextArea
                          value={
                            formData.SportsState === "NO"
                              ? ""
                              : formData.SportsState
                          }
                          onChange={(e) =>
                            handleChange("SportsState", e.target.value || "NO")
                          }
                          placeholder="Describe state-level sports achievements..."
                        />
                      </Row>
                      <Row label="National">
                        <TextArea
                          value={
                            formData.SportsNational === "NO"
                              ? ""
                              : formData.SportsNational
                          }
                          onChange={(e) =>
                            handleChange(
                              "SportsNational",
                              e.target.value || "NO",
                            )
                          }
                          placeholder="Describe national-level sports achievements..."
                        />
                      </Row>
                    </div>
                  </div>
                </div>
              )}

             {activeTile === "siblings" && (
  <>
    <div className="col-span-1 mt-3 border-t pt-3">
      <div className="flex items-center gap-3 mb-2">
        <Checkbox
          checked={formData.RelativeStatus}
          onChange={(e) =>
            handleChange("RelativeStatus", e.target.checked)
          }
          label="Has Siblings / Relatives in this School"
          className="font-medium"
        />
      </div>

      {/* Always rendered, disabled when RelativeStatus is false */}
      <div
        className={`bg-gray-50 border border-gray-200 rounded-lg p-3 transition-opacity
          ${!formData.RelativeStatus ? "opacity-40 pointer-events-none select-none" : "opacity-100"}`}
      >
        {errors.Relatives && (
          <p className="text-xs text-red-500 mb-2">
            {errors.Relatives}
          </p>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <label className="text-[10px] font-medium text-gray-500 mb-0.5 block">
              Search Student
            </label>
            <SearchableSelect
              value={newRelativeAdmNo}
              onChange={(val) => setNewRelativeAdmNo(val)}
              options={studentOptions.filter(
                (opt) =>
                  opt.value !== formData.Admno &&
                  !relatives.some((r) => r.RelativeAdmNo === opt.value),
              )}
              placeholder="Search by name or Adm No..."
            />
          </div>

          <div className="flex gap-2 sm:gap-2">
            <div className="flex-1 sm:w-[140px] sm:flex-none">
              <label className="text-[10px] font-medium text-gray-500 mb-0.5 block">
                Relation
              </label>
              <input
                type="text"
                placeholder="e.g. Brother"
                value={newRelativeRelation}
                onChange={(e) => setNewRelativeRelation(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddRelative();
                  }
                }}
                className="w-full h-[34px] text-xs px-2 border border-gray-300 rounded-sm outline-none focus:border-blue-400 bg-white"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleAddRelative}
                disabled={!newRelativeAdmNo || !newRelativeRelation.trim()}
                className={`h-[34px] px-3 text-xs font-medium rounded-sm border transition-colors inline-flex items-center gap-1 whitespace-nowrap
                  ${!newRelativeAdmNo || !newRelativeRelation.trim()
                    ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                    : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700 cursor-pointer"
                  }`}
              >
                <FiPlus size={13} />
                Add
              </button>
            </div>
          </div>
        </div>

        {relatives.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-gray-300 rounded-md">
            <p className="text-xs text-gray-400">No siblings added yet</p>
          </div>
        ) : (
          <div className="border-gray-200 rounded-md overflow-hidden overflow-x-auto">
            <table className="w-full text-xs min-w-[360px]">
              <thead>
                <tr className="bg-gray-100 border-b border-gray-200">
                  <th className="text-left px-2.5 py-2 font-semibold text-gray-600 w-[40px]">#</th>
                  <th className="text-left px-2.5 py-2 font-semibold text-gray-600">Adm No</th>
                  <th className="text-left px-2.5 py-2 font-semibold text-gray-600">Student Name</th>
                  <th className="text-left px-2.5 py-2 font-semibold text-gray-600">Relation</th>
                  <th className="w-[40px]" />
                </tr>
              </thead>
              <tbody>
                {relatives.map((rel, idx) => {
                  const studentName = getStudentNameByAdmno(rel.RelativeAdmNo);
                  return (
                    <tr
                      key={idx}
                      className="border-b border-gray-100 last:border-b-0 hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="px-2.5 py-2 text-gray-400 font-mono">{idx + 1}</td>
                      <td className="px-2.5 py-2 text-gray-700 font-medium">{rel.RelativeAdmNo}</td>
                      <td className="px-2.5 py-2 text-gray-600">
                        {studentName || <span className="text-gray-400 italic">Not found</span>}
                      </td>
                      <td className="px-2.5 py-2 text-gray-700">{rel.Relation}</td>
                      <td className="px-2.5 py-2">
                        <button
                          type="button"
                          onClick={() => removeRelativeRow(idx)}
                          className="w-6 h-6 flex items-center justify-center text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Remove"
                        >
                          <FiTrash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  </>
)}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default StudentAdmissionModal;
