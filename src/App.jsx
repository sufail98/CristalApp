import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import axiosInstance from "./utils/axiosConfig";
import {
  setBranchLoading,
  setBranchData,
  setBranchError,
} from "./redux/slice/branchSlice";

import Home from "./components/Pages/Home";
import Login from "./components/Pages/Login";
import NotFound from "./components/Common/NotFound";

import Admission from "./components/Pages/Admission/Admission";
import Section from "./components/Pages/Admission/Master/Section/SectionList";
import Nationality from "./components/Pages/Admission/Master/Nationality/Nationality";
import Place from "./components/Pages/Admission/Master/Place/Place";
import Post from "./components/Pages/Admission/Master/Post/Post";
import District from "./components/Pages/Admission/Master/District/District";
import State from "./components/Pages/Admission/Master/State/State";
import Religion from "./components/Pages/Admission/Master/Religion/Religion";
import Caste from "./components/Pages/Admission/Master/Caste/Caste";
import Category from "./components/Pages/Admission/Master/Category/Category";
import Standard from "./components/Pages/Admission/Master/Standard/Standard";
import Division from "./components/Pages/Admission/Master/Division/Division";
import MadrassaStandard from "./components/Pages/Admission/Master/MadrassaStandard/MadrassaStandard";
import MadrassaDivision from "./components/Pages/Admission/Master/MadrassaDivision/MadrassaDivision";
import Language from "./components/Pages/Admission/Master/Language/Language";
import AccYear from "./components/Pages/Admission/Master/AccYear/AccYear";
import VehicleType from "./components/Pages/Admission/Master/VehicleType/VehicleType";
import VehicleRegister from "./components/Pages/Admission/Master/VehicleRegister/VehicleRegister";
import VehicleRoutes from "./components/Pages/Admission/Master/Routes/Routes";
import Employee from "./components/Pages/Admission/Master/Employee/Employee";
import EmployeeModal from "./components/Pages/Admission/Master/Employee/Employeemodal";
import BusRegister from "./components/Pages/Admission/Master/BusRegister/BusRegister";
import CurrentStatus from "./components/Pages/Admission/Master/CurrentStatus/CurrentStatus";
import StudentAttendance from "./components/Pages/Admission/Master/StudentAttendance/StudentAttendance";
import StudentAdmission from "./components/Pages/Admission/Master/StudentAdmission/StudentAdmission";
import StudentAdmissionModal from "./components/Pages/Admission/Master/StudentAdmission/StudentAdmissionModal";

import AccountDashboard from "./components/Pages/Accounts/AccountDashboard";
import Accounts from "./components/Pages/Accounts/Accounts";
import AccountGroup from "./components/Pages/Accounts/Master/AccountGroup";
import AccountLedger from "./components/Pages/Accounts/Master/AccountLedger";
import Bank from "./components/Pages/Accounts/Master/Bank/Bank";
import BankModal from "./components/Pages/Accounts/Master/Bank/BankModal";

import Designation from "./components/Pages/Designation/Designation";

import Timetable from "./components/Pages/Timetable/Timetable";
import TimetableModal from "./components/Pages/Timetable/TimetableModal";

import EmployeeCategory from "./components/Pages/EmployeeCategory/EmployeeCategory";
import Employees from "./components/Pages/Employee/Employees";
import AddEmployee from "./components/Pages/Employee/AddEmployee";

import PrivateRoute from "./components/Common/PrivateRoute";
import AdmissionDashboard from "./components/Pages/Admission/AdmissionDashboard";

import ClassPromotion from "./components/Pages/Admission/registration/ClassPromotion/ClassPromotion";
import ClassTransfer from "./components/Pages/Admission/Registration/ClassTransfer/ClassTransfer";
import SectionPromotion from "./components/Pages/Admission/Registration/SectionPromotion/SectionPromotion";
import JournalVoucherForm from "./components/Pages/Accounts/Transaction/JournalVoucher/JournalVoucherForm";
import JournalVoucherList from "./components/Pages/Accounts/Transaction/JournalVoucher/JournalVoucherList";
import ReceiptVoucherForm from "./components/Pages/Accounts/Transaction/RecieptVoucher/ReceiptVoucherForm";
import ReceiptVoucherList from "./components/Pages/Accounts/Transaction/RecieptVoucher/ReceiptVoucherList";
import PaymentVoucherForm from "./components/Pages/Accounts/Transaction/PaymentVoucher/PaymentVoucherForm";
import PaymentVoucherList from "./components/Pages/Accounts/Transaction/PaymentVoucher/PaymentVoucherList";
import StudentsDashboard from "./components/Pages/Students/StudentsDashboard";
import UnderUpdation from "./components/Common/UnderUpdation";
import StudentsReport from "./components/Pages/Students/StudentsReport";
import NoticeboardDashboard from "./components/Pages/NoticeBoard/NoticeBoardDashboard";
import CertificateDashboard from "./components/Pages/Certificate/CertificateDashboard";
import ConductCertificateList from "./components/Pages/Certificate/ConductCertificate/ConductCertificateList";
import ConductCertificateForm from "./components/Pages/Certificate/ConductCertificate/ConductCertificateForm";
import AbstractCertificateList from "./components/Pages/Certificate/AbstractCertificate/AbstractCertificateList";
import SchoolCertificateList from "./components/Pages/Certificate/SchoolCertificate/SchoolCertificateList";
import AadharEnrollmentCertificateList from "./components/Pages/Certificate/AadharEnrollmentCertificate/AadharEnrollmentCertificateList";
import TransferCertificateList from "./components/Pages/Certificate/TransferCertificate/TransferCertificateList";
import TransferCertificateCBSE from "./components/Pages/Certificate/TransferCertificate/TransferCertificateCBSE";
import ClassDiary from "./components/Pages/NoticeBoard/ClassDiary/ClassDiary";
import ClassDiaryForm from "./components/Pages/NoticeBoard/ClassDiary/ClassDiaryForm";
import FeedMaster from "./components/Pages/NoticeBoard/FeedMaster/FeedMaster";
import FeedMasterForm from "./components/Pages/NoticeBoard/FeedMaster/FeedMasterForm";
import ClassCharge from "./components/Pages/Employee/ClassCharge/ClassCharge";
import ClassChargeForm from "./components/Pages/Employee/ClassCharge/ClassChargeForm";
import ExamDashboard from "./components/Pages/Exam/ExamDashboard";
import ExamTerm from "./components/Pages/Exam/Master/ExamTerm";
import ExamType from "./components/Pages/Exam/Master/ExamType";
import ExamSubject from "./components/Pages/Exam/Master/Subject";
import ExamGradeSettingsList from "./components/Pages/Exam/Settings/ExamGradeSettings/ExamGradeSettingsList";
import ExamGradeSettingsForm from "./components/Pages/Exam/Settings/ExamGradeSettings/ExamGradeSettingsForm";
import GradePlan from "./components/Pages/Exam/Settings/GradePlan/GradePlan";
import ExamMarkEntry from "./components/Pages/Exam/MarkEntry/ExamMarkEntry";
import ExamMarkEntryForm from "./components/Pages/Exam/MarkEntry/ExamMarkentryForm";

import StudentAttendanceList from "./components/Pages/Attendance/Student/StudentAttendance";
import StudentAttendanceForm from "./components/Pages/Attendance/Student/StudentAttendanceForm";
import AttendanceDashboard from "./components/Pages/Attendance/AttendanceDashboard";
import FeesDashboard from "./components/Pages/Fees/FeesDashboard";
import FeeMonth from "./components/Pages/Fees/FeeMonth/FeeMonth";
import FeeSettings from "./components/Pages/Fees/FeeSettings/FeeSettings";
import FeeSettingsForm from "./components/Pages/Fees/FeeSettings/FeeSettingsForm";
import FeeCollectionForm from "./components/Pages/Fees/FeeCollection/FeeCollectionForm";
import FeeCollectionList from "./components/Pages/Fees/FeeCollection/FeeCollectionList";
import FeeReport from "./components/Pages/Fees/Reports/FeeReport/FeeReport";
import AttentanceReport from "./components/Pages/Attendance/Reports/AttentanceReport/AttentanceReport";
import FeeCancelReport from "./components/Pages/Fees/Reports/FeeCancelReport";
import VisitorRegisterList from "./components/Pages/FrontOffice/VisitorRegister/VisitorRegisterList";
import VisitorRegisterForm from "./components/Pages/FrontOffice/VisitorRegister/VisitorRegisterForm";
import ContraVoucherForm from "./components/Pages/Accounts/Transaction/ContraVoucher/ContraVoucherForm";
import ContraVoucherList from "./components/Pages/Accounts/Transaction/ContraVoucher/ContraVoucherList";
import PayableVoucherForm from "./components/Pages/Accounts/Transaction/PayableVoucher/PayableVoucherForm";
import PayableVoucherList from "./components/Pages/Accounts/Transaction/PayableVoucher/PayableVoucherList";
import ReceivableVoucherForm from "./components/Pages/Accounts/Transaction/ReceivableVoucher/ReceivableVoucherForm";
import ReceivableVoucherList from "./components/Pages/Accounts/Transaction/ReceivableVoucher/ReceivableVoucherList";
import VisitorsReport from "./components/Pages/FrontOffice/VisitorRegister-report/VisitorsReport";
import FrontOfficeDashboard from "./components/Pages/FrontOffice/FrontOfficeDashboard";
import ComplaintRegister from "./components/Pages/FrontOffice/ComplaintRegister/ComplaintRegister";
import ComplaintRegisterFormModal from "./components/Pages/FrontOffice/ComplaintRegister/ComplaintRegisterFormModal";
import CallLogs from "./components/Pages/FrontOffice/Calllogs/Calllogs";
import CallLogsFormModal from "./components/Pages/FrontOffice/Calllogs/Calllogsformmodal";
import ComplaintRegisterReport from "./components/Pages/FrontOffice/ComplaintRegister/Complaintregisterrepor/Complaintregisterreport";
import ComplaintRegisterReportFilter from "./components/Pages/FrontOffice/ComplaintRegister/Complaintregisterrepor/ComplaintRegisterReportFilter";
import Calllogreport from "./components/Pages/FrontOffice/Calllogs/Calllogreport/Calllogreport";
import CourierRegister from "./components/Pages/FrontOffice/Courierregister/Courierregister";
import CourierRegisterForm from "./components/Pages/FrontOffice/Courierregister/Courierregisterformmodal";
import CallLogReportFilter from "./components/Pages/FrontOffice/Calllogs/Calllogreport/CallLogReportFilter";
// import CallLogReportFilter from './components/Pages/FrontOffice/Calllogs/Calllogreport/CallLogReportFilter'
import CourierRegisterReport from "./components/Pages/FrontOffice/Courierregister/report/Courierregisterreport";
import CourierRegisterReportFilter from "./components/Pages/FrontOffice/Courierregister/report/Courierregisterreportfilter";
import AppointmentRegister from "./components/Pages/FrontOffice/Appointmentregister/Appointmentregister";
import AppointmentRegisterForm from "./components/Pages/FrontOffice/Appointmentregister/Appointmentregisterformmodal";
import AppointmentsRegisterReport from "./components/Pages/FrontOffice/Appointmentregister/report/Appointmentsregisterreport";
import AppointmentsRegisterReportFilter from "./components/Pages/FrontOffice/Appointmentregister/report/Appointmentsregisterreportfilter";
import DailyLogs from "./components/Pages/FrontOffice/Dailylogs/Dailylogs";
import DailyLogsFormModal from "./components/Pages/FrontOffice/Dailylogs/Dailylogsformmodal";
import DailyLogsReport from "./components/Pages/FrontOffice/Dailylogs/reports/DailyLogsReport";
import DailyLogsReportFilter from "./components/Pages/FrontOffice/Dailylogs/reports/DailyLogsReportFilter";
import AdmissionEnquiryList from "./components/Pages/FrontOffice/AdmissionEnquiry/AdmissionEnquiryList";
import AdmissionEnquiryForm from "./components/Pages/FrontOffice/AdmissionEnquiry/AdmissionEnquiryForm";
import { fetchAccYears } from "./redux/slice/accYearSlice";
import StudentPermissionList from "./components/Pages/Admission/Registration/StudentPermission/Studentpermissionlist";
import StudentPermissionForm from "./components/Pages/Admission/Registration/StudentPermission/Studentpermissionform";
import StudentMedicareForm from "./components/Pages/Admission/Registration/StudentMedicare/StudentMedicareForm";
import StudentMedicareList from "./components/Pages/Admission/Registration/StudentMedicare/StudentMedicareList";
import StudentCertificateRecordList from "./components/Pages/Admission/Registration/Studentcertificaterecord/Studentcertificaterecordlist";
import StudentCertificateRecordForm from "./components/Pages/Admission/Registration/Studentcertificaterecord/Studentcertificaterecordform";
import FeeReminder from "./components/Pages/Fees/Feereminder/Feereminder";
import FeeReminderForm from "./components/Pages/Fees/Feereminder/Feereminderform";
import Dashboard from "./components/Pages/Dashboard/Dashboard";
import ConsessionType from "./components/Pages/Admission/Master/ConsessionType/ConsessionType";
import ExamScholasticTerms from "./components/Pages/Admission/Master/ExamScholasticTerms/ExamScholasticTerms";
import MaterialList from "./components/Pages/Admission/Master/Material/Materiallist";
import MaterialForm from "./components/Pages/Admission/Master/Material/Materialform";
import MaterialFilter from "./components/Pages/Admission/Master/Material/Materialfilter";
import ScholasticTermModal from "./components/Pages/Exam/Master/ScholasticTerms/ScholasticTermModal";
import ScholasticTerms from "./components/Pages/Exam/Master/ScholasticTerms/ScholasticTerms";
import Currency from "./components/Pages/Settings/Master/Currency/Currency";
import CurrencyFormModal from "./components/Pages/Settings/Master/Currency/Currencyformmodal";
import CurrencyConversion from "./components/Pages/Settings/Master/Currencyconversion/Currencyconversion";
import CurrencyConversionFormModal from "./components/Pages/Settings/Master/Currencyconversion/CurrencyConversionFormModal";
import GeneralReminder from "./components/Pages/Settings/Master/Generalreminder/Generalreminder";
import GeneralReminderForm from "./components/Pages/Settings/Master/Generalreminder/Generalreminderform";
import ScholasticActivities from "./components/Pages/Exam/Master/ScholasticActivities/Scholasticactivities";
import ScholasticActivitiesModal from "./components/Pages/Exam/Master/ScholasticActivities/Scholasticactivitiesmodal";
import ScholasticGradeEntryList from "./components/Pages/Exam/Master/Scholasticgradeentry/Scholasticgradeentrylist";
import ScholasticGradeEntryForm from "./components/Pages/Exam/Master/Scholasticgradeentry/Scholasticgradeentryform";
import FeeSettingStudent from "./components/Pages/Fees/Feesettingstudent/Feesettingstudent";
import FeeSettingStudentForm from "./components/Pages/Fees/Feesettingstudent/Feesettingstudentform";
import ConcessionTypeReport from "./components/Pages/Admission/reports/Concessiontypereport/Concessiontypereport";
import ConcessionTypeReportFilter from "./components/Pages/Admission/reports/Concessiontypereport/Concessiontypereportfilter";
import BoardingPointModal from "./components/Pages/Exam/Master/BoardingPoint/BoardingPointModal";
import BoardingPoints from "./components/Pages/Exam/Master/BoardingPoint/BoardingPoints";
import ClassStrengthReport from "./components/Pages/Students/ClassStrengthReport";
import SectionWiseStudentFilter from "./components/Pages/Admission/reports/Sectionwisestudents/Sectionwisestudentfilter";
import SectionWiseStudents from "./components/Pages/Admission/reports/Sectionwisestudents/Sectionwisestudents";
import SingleStudentMarklistReport from "./components/Pages/Students/Singlestudentmarklistreport";
import FeedMasterReport from "./components/Pages/NoticeBoard/ClassDiary/reports/Feedmasterreport";
import DiaryStudentReport from "./components/Pages/Students/Diarystudentreport";
import SuffixPrefix from "./components/Pages/Settings/Master/Suffixprefix/Suffixprefix";
import FinancialYear from "./components/Pages/Settings/Master/Financialyear/Financialyear";
import FeesPaidList from "./components/Pages/Fees/Reports/Feespaidlist";
import FeesPaidListFilter from "./components/Pages/Fees/Reports/FeesPaidListFilter";
import AccountGroupReport from "./components/Pages/Accounts/reports/Accountgroupreport/Accountgroupreport";
import UserGroup from "./components/Pages/Settings/Master/Usergroup/Usergroup";
import MonthlyAttendanceReport from "./components/Pages/Attendance/Reports/Monthlyattendancereport/Monthlyattendancereport";
import SchoolWiseAttendance from "./components/Pages/Attendance/Reports/Schoolwiseattendance/Schoolwiseattendance";
import TypeWiseReport from "./components/Pages/Exam/reports/Typewisereport/Typewisereport";
import ExamTermWiseReport from "./components/Pages/Exam/reports/ExamTermWiseReport/ExamTermWiseReport";

import BusRegisterReport from "./components/Pages/Admission/reports/Transportreport/BusRegisterReport";
import BusRegisterReportFilter from "./components/Pages/Admission/reports/Transportreport/BusRegisterReportFilter";

import EmployeeReport from "./components/Pages/Employee/reports/EmployeeReport";
import EmployeeReportFilter from "./components/Pages/Employee/reports/EmployeeReportFilter";

import ClassChargeReport from "./components/Pages/Employee/reports/ClassChargeReport";

import SetPrivilege from "./components/Pages/Settings/SetPrivilege";
import User from "./components/Pages/Settings/Master/User/User";
import { fetchStdDiv } from "./redux/slice/stdDivSlice";
import StudentsRelativeReport from "./components/Pages/Students/Studentsrelativereport";
import StudentCertificateReport from "./components/Pages/Students/StudentCertificateReport";
import StudentMedicareReport from "./components/Pages/Students/StudentMedicareReport";
import StudentPermissionReport from "./components/Pages/Students/StudentPermissionReport";
import TimetableView from "./components/Pages/Timetable/TimetableView";
import TaxMaster from "./components/Pages/Accounts/Master/Taxmaster";
import AdmissionEnquiryReport from "./components/Pages/FrontOffice/AdmissionEnquiry/report/Admissionenquiryreport";
import SubjectWiseExamReport from "./components/Pages/Students/Subjectwiseexamreport";
import StudentHolidayRegister from "./components/Pages/Students/Studentholidayregister";
import StaffHolidayRegister from "./components/Pages/Payroll/Staffholidayregister/Staffholidayregister";
import SalaryAdvancePayment from "./components/Pages/Payroll/Salaryadvancepayment/Salaryadvancepayment";
import SalaryAdvancePaymentForm from "./components/Pages/Payroll/Salaryadvancepayment/Salaryadvancepaymentformmodal";
import BonusDeductionForm from "./components/Pages/Payroll/BonusDeduction/BonusDeductionForm";
import BonusDeductionList from "./components/Pages/Payroll/BonusDeduction/BonusDeductionList";
import SalaryVoucherList from "./components/Pages/Payroll/SalaryVoucher/SalaryVoucherList";
import SalaryVoucherForm from "./components/Pages/Payroll/SalaryVoucher/SalaryVoucherForm";
import PayheadList from "./components/Pages/Payroll/Payhead/PayheadList";
import SalaryReport from "./components/Pages/Payroll/Salaryreport/Salaryreport";
import PayrollMonthlyAttendanceReport from "./components/Pages/Payroll/Monthlyattendancereport/PayrollMonthlyAttendanceReport";
import StaffAttentanceForm from "./components/Pages/Payroll/StaffAttntance/StaffAttentanceForm";
import StaffAttentanceList from "./components/Pages/Payroll/StaffAttntance/StaffAttentanceList";
import IndividualAttendanceReport from "./components/Pages/Payroll/Reports/InvidualAttentanceReport/IndividualAttentanceReport";
import ReceiptReport from "./components/Pages/Accounts/FinancialStatement/Receiptreport/Receiptreport";
import PaymentReport from "./components/Pages/Accounts/FinancialStatement/Paymentreport/Paymentreport";
import ContraReport from "./components/Pages/Accounts/FinancialStatement/Contrareport/Contrareport";
import JournalReport from "./components/Pages/Accounts/FinancialStatement/Journalreport/Journalreport";
import PayableVoucherReport from "./components/Pages/Accounts/FinancialStatement/Payablevoucherreport/Payablevoucherreport";
import ReceivableVoucherReport from "./components/Pages/Accounts/FinancialStatement/Receivablevoucherreport/Receivablevoucherreport";
import ClassWiseReport from "./components/Pages/Students/Classwisereport/Classwisereport";
import StudentTypeWiseReport  from "./components/Pages/Students/Typewisereport/Typewisereport";
import IndividualStudentReport from "./components/Pages/Students/Studentindividualreport/Studentindividualreport";
import StudentAttendanceByDateReport from "./components/Pages/Attendance/Reports/Studentattendancebydatereport/Studentattendancebydatereport";
import StudentAttendanceByMonthReport from "./components/Pages/Attendance/Reports/Studentattendancebymonthreport/Studentattendancebymonthreport";
import AccountLedgerReport from "./components/Pages/Accounts/reports/Accountledgerreport/AccountLedgerReport";
import DailyCollectionReport from "./components/Pages/Fees/Reports/DailyCollectionReport/DailyCollectionReport";
import SalarySettingsList from "./components/Pages/Payroll/SalarySettings/SalarySettingsList";
import SalarySettingsForm from "./components/Pages/Payroll/SalarySettings/SalarySettingsForm";
import LibraryCategory from "./components/Pages/Library/Master/Librarycategory/Librarycategory";
import LibraryAuthor from "./components/Pages/Library/Master/LibraryAuthor/LibraryAuthor";
import LibraryPublisher from "./components/Pages/Library/Master/Librarypublisher/Librarypublisher";
import LibraryPublisherForm from "./components/Pages/Library/Master/Librarypublisher/Librarypublisherform";
import LibraryBooks from "./components/Pages/Library/Master/Librarybooks/Librarybooks";
import LibraryBooksForm from "./components/Pages/Library/Master/Librarybooks/Librarybooksform";
import LibraryBookIssueStudentsForm from "./components/Pages/Library/Master/Librarybookissuestudents/Librarybookissuestudentsform";
import LibraryBookIssueStudentsList from "./components/Pages/Library/Master/Librarybookissuestudents/Librarybookissuestudentslist ";
import LibraryBookIssueStaffForm from "./components/Pages/Library/Master/Librarybookissuestaff/Librarybookissuestaffform";
import LibraryBookIssueStaffList from "./components/Pages/Library/Master/Librarybookissuestaff/Librarybookissuestafflist";
import LibraryBookReturnStudentsForm from "./components/Pages/Library/Master/Librarybookreturnstudents/Librarybookreturnstudentsform";
import LibraryBookReturnStudentsList from "./components/Pages/Library/Master/Librarybookreturnstudents/Librarybookreturnstudentslist";
import LibraryBookReturnStaffForm from "./components/Pages/Library/Master/Librarybookreturnstaff/Librarybookreturnstaffform";
import LibraryBookReturnStaffList from "./components/Pages/Library/Master/Librarybookreturnstaff/Librarybookreturnstafflist";
import StudentWiseLibraryHistory from "./components/Pages/Library/Reports/Studentwiselibraryhistory/Studentwiselibraryhistory";
import StaffWiseLibraryHistory from "./components/Pages/Library/Reports/StaffWiseLibraryHistory/StaffWiseLibraryHistory";
import OverdueBooksReport from "./components/Pages/Library/Reports/OverdueBooksReport/OverdueBooksReport";
import AvailableBooksReport from "./components/Pages/Library/Reports/AvailableBooksReport/AvailableBooksReport";
import CheckBookStatus from "./components/Pages/Library/Reports/Checkbookstatus/Checkbookstatus";
import IssuedBooksReport from "./components/Pages/Library/Reports/IssuedBooksReport/IssuedBooksReport";
import StudentAttendanceView from "./components/Pages/Attendance/Student/StudentAttendanceView";


function App() {
  const dispatch = useDispatch();
  const { branchData } = useSelector((state) => state.branch);
  const { accYears } = useSelector((state) => state.accYear);
  const activeFinancialYear = accYears.find((year) => year.status);

  const { userData } = useSelector((state) => state.auth);
  
  

  useEffect(() => {
    dispatch(fetchAccYears(1));
  }, [dispatch]);

  useEffect(() => {
    dispatch(
      fetchStdDiv({
        accyear: activeFinancialYear?.AccYear,
        employeeId: userData?.employeeId,
        userId: userData?.id,
      }),
    );
  }, [accYears, userData?.employeeId, userData?.id, dispatch]);

  // ── Fetch branch data via API call here in App.jsx ──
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
        dispatch(setBranchError(error?.response?.data || error.message));
      }
    };

    loadBranchData();
  }, [dispatch, branchData]);

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />

          {/* Protected */}
          <Route element={<PrivateRoute />}>
            <Route path="/" element={<Home />} />

            {/* Admission */}
            <Route path="/admission" element={<Admission />} />
            <Route
              path="/admission/dashboard"
              element={<AdmissionDashboard />}
            />
            <Route path="/admission/master/section" element={<Section />} />
            <Route
              path="/admission/master/nationality"
              element={<Nationality />}
            />
            <Route path="/admission/master/place" element={<Place />} />
            <Route path="/admission/master/post" element={<Post />} />
            <Route path="/admission/master/district" element={<District />} />
            <Route path="/admission/master/state" element={<State />} />
            <Route path="/admission/master/religion" element={<Religion />} />
            <Route path="/admission/master/caste" element={<Caste />} />
            <Route path="/admission/master/Category" element={<Category />} />
            <Route path="/admission/master/standard" element={<Standard />} />
            <Route path="/admission/master/division" element={<Division />} />
            <Route
              path="/admission/master/madrassastandard"
              element={<MadrassaStandard />}
            />
            <Route
              path="/admission/master/madrassadivision"
              element={<MadrassaDivision />}
            />
            <Route path="/admission/master/language" element={<Language />} />
            <Route path="/admission/master/accyear" element={<AccYear />} />
            <Route
              path="/admission/master/vehicletype"
              element={<VehicleType />}
            />
            <Route
              path="/admission/master/vehicleregister"
              element={<VehicleRegister />}
            />
            <Route
              path="/admission/master/routes"
              element={<VehicleRoutes />}
            />
            <Route path="/admission/master/employee" element={<Employee />} />
            <Route path="/employee/new" element={<EmployeeModal />} />
            <Route path="/employee/edit/:id" element={<EmployeeModal />} />
            <Route
              path="/admission/master/busregister"
              element={<BusRegister />}
            />
            <Route
              path="/admission/master/currentstatus"
              element={<CurrentStatus />}
            />
            <Route
              path="/admission/master/studentattendance"
              element={<StudentAttendance />}
            />

            <Route
              path="/admission/student-admission"
              element={<StudentAdmission />}
            />
            <Route
              path="/student-admission/new"
              element={<StudentAdmissionModal />}
            />
            <Route
              path="/student-admission/edit/:id"
              element={<StudentAdmissionModal />}
            />

            <Route
              path="/students/class-strength-report"
              element={<ClassStrengthReport />}
            />

            {/* Transport Reports */}

            <Route
              path="/admission/reports/transport-report"
              element={<BusRegisterReport />}
            />

            <Route
              path="/students/students-relative-report"
              element={<StudentsRelativeReport />}
            />
            <Route
              path="/students/student-certificate-report"
              element={<StudentCertificateReport />}
            />
            <Route
              path="/students/student-medicare-report"
              element={<StudentMedicareReport />}
            />
            <Route
              path="/students/student-permission-report"
              element={<StudentPermissionReport />}
            />
            <Route path="/timetable/view/:id" element={<TimetableView />} />

            {/* Admission Reports */}
            <Route
              path="/admission/reports/concession-type-report"
              element={<ConcessionTypeReport />}
            />

            <Route
              path="/admission/reports/section-wise-students"
              element={<SectionWiseStudents />}
            />

            <Route
  path="/students/class-wise-report"
  element={<ClassWiseReport />}
/>
            <Route
  path="/students/type-wise-report"
  element={<StudentTypeWiseReport  />}
/>

<Route
  path="/students/individual-student-report"
  element={<IndividualStudentReport />}
/>


            {/* Timetable */}
            {/* NEW */}
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/timetable/add" element={<TimetableModal />} />
            <Route path="/timetable/edit/:id" element={<TimetableModal />} />
            <Route path="/timetable/view/:id" element={<TimetableModal />} />

            {/* Designation */}
            <Route path="/designation" element={<Designation />} />

            {/* Employee Category */}
            <Route path="/employee-category" element={<EmployeeCategory />} />

            {/* Employee */}
            <Route path="/employees" element={<Employees />} />
            <Route path="/employees/new" element={<AddEmployee />} />
            <Route path="/employees/edit/:id" element={<AddEmployee />} />

            {/* Employee Reports */}

            <Route
              path="/employees/reports/employee-report"
              element={<EmployeeReport />}
            />

            <Route
              path="/employees/reports/class-charge-report"
              element={<ClassChargeReport />}
            />

            <Route
              path="/students/registration/class-promotion"
              element={<ClassPromotion />}
            />
            <Route
              path="/students/registration/ClassTransfer"
              element={<ClassTransfer />}
            />
            <Route
              path="/students/registration/SectionPromotion"
              element={<SectionPromotion />}
            />
            <Route
              path="/admission/registration/class-charge"
              element={<ClassCharge />}
            />
            <Route
              path="/admission/registration/class-charge/new"
              element={<ClassChargeForm />}
            />
            <Route
              path="/admission/registration/class-charge/edit/:id"
              element={<ClassChargeForm />}
            />

            {/* Accounts */}
            <Route path="/accounts/dashboard" element={<AccountDashboard />} />
            <Route
              path="/accounts/master/accountgroup"
              element={<AccountGroup />}
            />
            <Route
              path="/accounts/master/taxmaster"
              element={<TaxMaster />}
            />
            <Route
              path="/accounts/master/accountledger"
              element={<AccountLedger />}
            />
            <Route path="/accounts/master/bank" element={<Bank />} />
            <Route path="/accounts/master/bank/new" element={<BankModal />} />
            <Route
              path="/accounts/master/bank/edit/:id"
              element={<BankModal />}
            />

            <Route
              path="/accounts/transactions/journal"
              element={<JournalVoucherForm />}
            />
            <Route
              path="/accounts/transactions/journal/edit/:journalMasterId"
              element={<JournalVoucherForm />}
            />
            <Route
              path="/accounts/transactions/journal/list"
              element={<JournalVoucherList />}
            />

            <Route
              path="/accounts/transactions/receipt"
              element={<ReceiptVoucherForm />}
            />
            <Route
              path="/accounts/transactions/receipt/edit/:receiptMasterId"
              element={<ReceiptVoucherForm />}
            />
            <Route
              path="/accounts/transactions/receipt/list"
              element={<ReceiptVoucherList />}
            />

            <Route
              path="/accounts/transactions/payment"
              element={<PaymentVoucherForm />}
            />
            <Route
              path="/accounts/transactions/payment/edit/:paymentMasterId"
              element={<PaymentVoucherForm />}
            />
            <Route
              path="/accounts/transactions/payment/list"
              element={<PaymentVoucherList />}
            />

            <Route
              path="/accounts/transactions/contra"
              element={<ContraVoucherForm />}
            />
            <Route
              path="/accounts/transactions/contra/edit/:contraMasterId"
              element={<ContraVoucherForm />}
            />
            <Route
              path="/accounts/transactions/contra/list"
              element={<ContraVoucherList />}
            />

            <Route
              path="/accounts/transactions/payable"
              element={<PayableVoucherForm />}
            />
            <Route
              path="/accounts/transactions/payable/edit/:payableMasterId"
              element={<PayableVoucherForm />}
            />
            <Route
              path="/accounts/transactions/payable/list"
              element={<PayableVoucherList />}
            />

            <Route
              path="/accounts/transactions/receivable"
              element={<ReceivableVoucherForm />}
            />
            <Route
              path="/accounts/transactions/receivable/edit/:receivableMasterId"
              element={<ReceivableVoucherForm />}
            />
            <Route
              path="/accounts/transactions/receivable/list"
              element={<ReceivableVoucherList />}
            />

            <Route
  path="/accounts/financial-statement/receipt-report"
  element={<ReceiptReport />}
/>

<Route path="/accounts/financial-statement/payment-report" element={<PaymentReport />} />

<Route path="/accounts/financial-statement/contra-report" element={<ContraReport />} />

<Route path="/accounts/financial-statement/journal-report" element={<JournalReport />} />

<Route
  path="/accounts/financial-statement/payable-voucher-report"
  element={<PayableVoucherReport />}
/>

<Route
  path="/accounts/financial-statement/receivable-voucher-report"
  element={<ReceivableVoucherReport />}
/>

<Route path="/accounts/reports/account-ledger-report" element={<AccountLedgerReport />} />

            {/* Students */}
            <Route path="/students/dashboard" element={<StudentsDashboard />} />
            <Route
              path="/students/student-report"
              element={<StudentsReport />}
            />
            <Route
              path="/students/student-holiday-register"
              element={<StudentHolidayRegister />}
            />
            <Route
              path="/payroll/master/staff-holiday-register"
              element={<StaffHolidayRegister />}
            />

            <Route
              path="/payroll/master/salary-advance-payment"
              element={<SalaryAdvancePayment />}
            />

            <Route
              path="/payroll/salary-advance-payment/new"
              element={<SalaryAdvancePaymentForm />}
            />

            <Route
              path="/payroll/salary-advance-payment/edit/:advanceId"
              element={<SalaryAdvancePaymentForm />}
            />
            <Route path="/payroll/master/bonus-deduction" element={<BonusDeductionList />} />
            <Route path="/payroll/bonus-deduction/new" element={<BonusDeductionForm />} />
            <Route path="/payroll/bonus-deduction/edit/:masterId" element={<BonusDeductionForm />} />

            <Route path="/payroll/salary-process" element={<SalaryVoucherList />} />
            <Route path="/payroll/salary-voucher/new" element={<SalaryVoucherForm />} />
            <Route path="/payroll/salary-voucher/edit/:salaryMasterId" element={<SalaryVoucherForm />} />
            <Route path="/payroll/registration/staff-attentance" element={<StaffAttentanceForm />} />
            <Route path="/payroll/registration/staff-attentance/edit/:attendanceMasterId" element={<StaffAttentanceForm />} />
            <Route path="/payroll/registration/staff-attentance/list" element={<StaffAttentanceList />} />
            <Route path="/payroll/reports/individual-attendance" element={<IndividualAttendanceReport />} />

            <Route path="/payroll/master/payhead" element={<PayheadList />} />

<Route path="/payroll/salary-report" element={<SalaryReport/>}/>

<Route path="/payroll/monthly-attendance-report" element={<PayrollMonthlyAttendanceReport />} />

<Route path="/payroll/salary-settings" element={<SalarySettingsList />} />
<Route path="/payroll/salary-settings/new" element={<SalarySettingsForm />} />
<Route path="/payroll/salary-settings/edit/:id" element={<SalarySettingsForm />} />

            <Route
              path="/students/single-student-marklist-report"
              element={<SingleStudentMarklistReport />}
            />
            <Route
              path="/students/subject-wise-exam-report"
              element={<SubjectWiseExamReport />}
            />
            <Route
              path="/students/diary-student-report"
              element={<DiaryStudentReport />}
            />

            {/* Certificate */}
            <Route
              path="/certificate/dashboard"
              element={<CertificateDashboard />}
            />
            <Route
              path="/certificate/conduct"
              element={<ConductCertificateList />}
            />
            <Route
              path="/certificate/abstract"
              element={<AbstractCertificateList />}
            />
            <Route
              path="/certificate/school"
              element={<SchoolCertificateList />}
            />
            <Route
              path="/certificate/aadhar-enrollment"
              element={<AadharEnrollmentCertificateList />}
            />
            <Route
              path="/certificate/transfer-certificate"
              element={<TransferCertificateList />}
            />
            <Route
              path="/certificate/transfer-certificate/cbse"
              element={<TransferCertificateCBSE />}
            />
            <Route
              path="/certificate/conduct/new"
              element={<ConductCertificateForm />}
            />
            <Route
              path="/certificate/conduct/edit/:id"
              element={<ConductCertificateForm />}
            />

            {/* Notice Board */}
            <Route
              path="/noticeboard/dashboard"
              element={<NoticeboardDashboard />}
            />
            <Route path="/noticeboard/class-diary" element={<ClassDiary />} />
            <Route
              path="/noticeboard/class-diary/add"
              element={<ClassDiaryForm />}
            />
            <Route
              path="/noticeboard/class-diary/edit/:id"
              element={<ClassDiaryForm />}
            />
            <Route path="/noticeboard/feedmaster" element={<FeedMaster />} />
            <Route
              path="/noticeboard/feedmaster/add"
              element={<FeedMasterForm />}
            />
            <Route
              path="/noticeboard/feedmaster/edit/:id"
              element={<FeedMasterForm />}
            />
            <Route
              path="/noticeboard/reports/feedmasterreport"
              element={<FeedMasterReport />}
            />

            {/* Exam */}
            <Route path="/exam/dashboard" element={<ExamDashboard />} />
            <Route path="/exam/master/examterm" element={<ExamTerm />} />
            <Route path="/exam/master/examtype" element={<ExamType />} />
            <Route path="/exam/master/subject" element={<ExamSubject />} />
            <Route
              path="/exam/master/scholastic-terms"
              element={<ScholasticTerms />}
            />
            <Route
              path="/exam/master/scholastic-activities"
              element={<ScholasticActivities />}
            />

            <Route
              path="/exam/master/scholastic-grade-entry"
              element={<ScholasticGradeEntryList />}
            />
            <Route
              path="/exam/master/scholastic-grade-entry/add"
              element={<ScholasticGradeEntryForm />}
            />
            <Route
              path="/exam/master/scholastic-grade-entry/edit/:id"
              element={<ScholasticGradeEntryForm />}
            />

            <Route path="/exam/settings/grade-plan" element={<GradePlan />} />
            <Route
              path="/exam/settings/grade-settings"
              element={<ExamGradeSettingsList />}
            />
            <Route
              path="/exam/settings/grade-settings/add"
              element={<ExamGradeSettingsForm mode="add" />}
            />
            <Route
              path="/exam/settings/grade-settings/edit/:id"
              element={<ExamGradeSettingsForm mode="edit" />}
            />
            <Route path="/exam/mark-entry" element={<ExamMarkEntry />} />
            <Route
              path="/exam/mark-entry/add"
              element={<ExamMarkEntryForm />}
            />
            <Route
              path="/exam/mark-entry/edit/:id"
              element={<ExamMarkEntryForm />}
            />

            <Route
              path="/exam/master/boarding-points"
              element={<BoardingPoints />}
            />

            {/* Attendance */}
            <Route
              path="/attendance/dashboard"
              element={<AttendanceDashboard />}
            />
            <Route
              path="/attendance/student"
              element={<StudentAttendanceList />}
            />
            <Route
              path="/attendance/student/add"
              element={<StudentAttendanceForm />}
            />
            <Route
              path="/attendance/student/edit/:id"
              element={<StudentAttendanceForm />}
            />
            <Route
  path="/attendance/student/view/:id"
  element={<StudentAttendanceView />}
/>
            <Route
              path="/attendance/report/student-attendance-report"
              element={<AttentanceReport />}
            />

            <Route
              path="/attendance/report/monthly-attendance-report"
              element={<MonthlyAttendanceReport />}
            />
            <Route
  path="/attendance/report/student-attendance-bydate-report"
  element={<StudentAttendanceByDateReport />}
/>
<Route
  path="/attendance/report/student-attendance-bymonth-report"
  element={<StudentAttendanceByMonthReport />}
/>

            {/* Fees */}
            <Route path="/fees/dashboard" element={<FeesDashboard />} />
            <Route path="/fees/master/feemonth" element={<FeeMonth />} />
            <Route path="/fees/master/fee-settings" element={<FeeSettings />} />
            <Route
              path="/fees/master/fee-settings/add"
              element={<FeeSettingsForm />}
            />
            <Route
              path="/fees/master/fee-settings/edit/:id"
              element={<FeeSettingsForm />}
            />
            <Route
              path="/fees/registration/fees-collection"
              element={<FeeCollectionForm />}
            />
            <Route
              path="/fees/registration/fees-collection/edit/:FeePaymentMasterId"
              element={<FeeCollectionForm />}
            />
            <Route
              path="/fees/report/fee-payment-report"
              element={<FeeCollectionList />}
            />
            <Route path="/fees/report/fee-report" element={<FeeReport />} />
            <Route
              path="/fees/report/fee-cancel-report"
              element={<FeeCancelReport />}
            />
            <Route
              path="/fees/report/fees-paid-list"
              element={<FeesPaidList />}
            />
            <Route
  path="/fees/report/daily-collection-report"
  element={<DailyCollectionReport />}
/>

            {/* Front Office */}
            <Route
              path="/frontoffice/dashboard"
              element={<FrontOfficeDashboard />}
            />
            <Route
              path="/frontoffice/visitor-register"
              element={<VisitorRegisterList />}
            />
            <Route
              path="/frontoffice/admission-enquiry"
              element={<AdmissionEnquiryList />}
            />
            <Route
              path="/admission-enquiry/new"
              element={<AdmissionEnquiryForm />}
            />
            <Route
              path="/admission-enquiry/edit/:id"
              element={<AdmissionEnquiryForm />}
            />
            <Route
              path="/visitor-register/new"
              element={<VisitorRegisterForm />}
            />
            <Route
              path="/visitor-register/edit/:visitorId"
              element={<VisitorRegisterForm />}
            />
            <Route
              path="/frontoffice/complaint-register"
              element={<ComplaintRegister />}
            />
            <Route
              path="/complaint-register/new"
              element={<ComplaintRegisterFormModal />}
            />
            <Route
              path="/complaint-register/edit/:complaintId"
              element={<ComplaintRegisterFormModal />}
            />
            <Route
              path="/complaint-register/view/:complaintId"
              element={<ComplaintRegisterFormModal mode="view" />}
            />
            <Route path="/frontoffice/calls" element={<CallLogs />} />
            <Route
              path="/frontoffice/calls/new"
              element={<CallLogsFormModal />}
            />
            <Route
              path="/frontoffice/calls/edit/:callLogId"
              element={<CallLogsFormModal />}
            />
            <Route
              path="/frontoffice/visitor-register-report"
              element={<VisitorsReport />}
            />
            <Route
              path="/frontoffice/complaint-register-report"
              element={<ComplaintRegisterReport />}
            />
            <Route
              path="/frontoffice/complaint-register-report/filter"
              element={<ComplaintRegisterReportFilter />}
            />
            <Route
              path="/frontoffice/calllog-report"
              element={<Calllogreport />}
            />
            <Route
              path="/frontoffice/calllog-report/filter"
              element={<CallLogReportFilter />}
            />
            <Route
              path="/frontoffice/courier-register"
              element={<CourierRegister />}
            />
            <Route
              path="/courier-register/new"
              element={<CourierRegisterForm />}
            />
            <Route
              path="/courier-register/edit/:courierId"
              element={<CourierRegisterForm />}
            />
            <Route
              path="/courier-register/view/:courierId"
              element={<CourierRegisterForm mode="view" />}
            />
            <Route
              path="/frontoffice/courier-register-report"
              element={<CourierRegisterReport />}
            />
            <Route
              path="/frontoffice/courier-register-report/filter"
              element={<CourierRegisterReportFilter />}
            />
            <Route
              path="/frontoffice/appointment-register"
              element={<AppointmentRegister />}
            />
            <Route
              path="/appointment-register/new"
              element={<AppointmentRegisterForm />}
            />
            <Route
              path="/appointment-register/edit/:appointmentId"
              element={<AppointmentRegisterForm />}
            />
            <Route
              path="/appointment-register/view/:appointmentId"
              element={<AppointmentRegisterForm mode="view" />}
            />
            <Route
              path="/frontoffice/appointment-register-report"
              element={<AppointmentsRegisterReport />}
            />
            <Route
              path="/frontoffice/appointment-register-report/filter"
              element={<AppointmentsRegisterReportFilter />}
            />
            <Route path="/frontoffice/daily-logs" element={<DailyLogs />} />
            <Route
              path="/frontoffice/daily-logs/new"
              element={<DailyLogsFormModal />}
            />
            <Route
              path="/frontoffice/daily-logs/edit/:dailyLogId"
              element={<DailyLogsFormModal />}
            />
            <Route
              path="/frontoffice/daily-logs/report"
              element={<DailyLogsReport />}
            />
            <Route
              path="/frontoffice/daily-logs/report/filter"
              element={<DailyLogsReportFilter />}
            />
            <Route
              path="/students/student-permission"
              element={<StudentPermissionList />}
            />
            <Route
              path="/student-permission/new"
              element={<StudentPermissionForm />}
            />
            <Route
              path="/student-permission/edit/:id"
              element={<StudentPermissionForm />}
            />
            <Route
              path="/student-permission/view/:id"
              element={<StudentPermissionForm mode="view" />}
            />
            <Route
              path="/students/student-medicare"
              element={<StudentMedicareList />}
            />
            <Route
              path="/student-medicare/new"
              element={<StudentMedicareForm />}
            />
            <Route
              path="/student-medicare/edit/:id"
              element={<StudentMedicareForm />}
            />
            <Route
              path="/student-medicare/view/:id"
              element={<StudentMedicareForm mode="view" />}
            />
            <Route
              path="/frontoffice/admission-enquiry-report"
              element={<AdmissionEnquiryReport />}
            />
            <Route
              path="/students/student-certificate-record"
              element={<StudentCertificateRecordList />}
            />
            <Route
              path="/student-certificate-record/new"
              element={<StudentCertificateRecordForm />}
            />
            <Route
              path="/student-certificate-record/edit/:id"
              element={<StudentCertificateRecordForm />}
            />
            <Route
              path="/student-certificate-record/view/:id"
              element={<StudentCertificateRecordForm mode="view" />}
            />
            <Route path="/fees/fee-reminder" element={<FeeReminder />} />
            <Route
              path="/fees/fee-reminder/add"
              element={<FeeReminderForm />}
            />
            <Route
              path="/fees/fee-reminder/edit/:id"
              element={<FeeReminderForm />}
            />
            <Route
              path="/fees/fee-reminder/view/:id"
              element={<FeeReminderForm mode="view" />}
            />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard/:slug" element={<Dashboard />} />
            <Route
              path="/admission/master/consession-type"
              element={<ConsessionType />}
            />
            <Route
              path="/admission/master/exam-scholastic-terms"
              element={<ExamScholasticTerms />}
            />
            <Route
              path="/admission/master/material"
              element={<MaterialList />}
            />
            <Route
              path="/admission/master/material/add"
              element={<MaterialForm />}
            />
            <Route
              path="/admission/master/material/edit/:id"
              element={<MaterialForm />}
            />
            <Route
              path="/admission/master/material/view/:id"
              element={<MaterialForm mode="view" />}
            />

            <Route
              path="/settings/master/suffix-prefix"
              element={<SuffixPrefix />}
            />
            <Route path="/settings/master/currency" element={<Currency />} />
            <Route
              path="/settings/master/currencyconvertion"
              element={<CurrencyConversion />}
            />
            <Route
              path="/settings/master/financial-year"
              element={<FinancialYear />}
            />
            <Route
              path="/settings/general-reminder"
              element={<GeneralReminder />}
            />
            <Route
              path="/settings/general-reminder/add"
              element={<GeneralReminderForm />}
            />
            <Route
              path="/settings/general-reminder/edit/:id"
              element={<GeneralReminderForm />}
            />

            <Route
              path="/fees/master/individual-fee-settings"
              element={<FeeSettingStudent />}
            />
            <Route
              path="/fees/master/individual-fee-settings/add"
              element={<FeeSettingStudentForm />}
            />
            <Route
              path="/fees/master/individual-fee-settings/edit/:id"
              element={<FeeSettingStudentForm />}
            />
            <Route
              path="/fees/master/individual-fee-settings/view/:id"
              element={<FeeSettingStudentForm />}
            />
            <Route
              path="/accounts/reports/account-group-report"
              element={<AccountGroupReport />}
            />
            <Route path="/settings/master/user-group" element={<UserGroup />} />
            <Route
              path="/attendance/report/school-wise-attendance"
              element={<SchoolWiseAttendance />}
            />
            <Route
              path="/exam/reports/type-wise-report"
              element={<TypeWiseReport />}
            />
            <Route
              path="/exam/reports/exam-term-wise-report"
              element={<ExamTermWiseReport />}
            />
            <Route
              path="/settings/master/user-group/:userGroupId/privileges"
              element={<SetPrivilege />}
            />
            <Route path="/settings/master/user" element={<User />} />

            <Route
  path="/library/master/library-category"
  element={<LibraryCategory />}
/>

<Route
  path="/library/master/library-author"
  element={<LibraryAuthor />}
/>
<Route path="/library/master/library-publisher" element={<LibraryPublisher />} />
<Route path="/library/master/library-publisher/add" element={<LibraryPublisherForm />} />
<Route path="/library/master/library-publisher/edit/:id" element={<LibraryPublisherForm />} />

<Route path="/library/books" element={<LibraryBooks />} />
<Route path="/library/books/add" element={<LibraryBooksForm />} />
<Route path="/library/books/edit/:id" element={<LibraryBooksForm />} />*

<Route path="/library/book-issue-students"          element={<LibraryBookIssueStudentsList />} />
<Route path="/library/book-issue-students/add"       element={<LibraryBookIssueStudentsForm />} />
<Route path="/library/book-issue-students/edit/:id"  element={<LibraryBookIssueStudentsForm />} />

<Route path="/library/book-issue-staff"          element={<LibraryBookIssueStaffList />} />
<Route path="/library/book-issue-staff/add"       element={<LibraryBookIssueStaffForm />} />
<Route path="/library/book-issue-staff/edit/:id"  element={<LibraryBookIssueStaffForm />} />

<Route path="/library/book-return-students"         element={<LibraryBookReturnStudentsList />} />
<Route path="/library/book-return-students/add"      element={<LibraryBookReturnStudentsForm />} />
<Route path="/library/book-return-students/edit/:id" element={<LibraryBookReturnStudentsForm />} />

<Route path="/library/book-return-staff"         element={<LibraryBookReturnStaffList />} />
<Route path="/library/book-return-staff/add"      element={<LibraryBookReturnStaffForm />} />
<Route path="/library/book-return-staff/edit/:id" element={<LibraryBookReturnStaffForm />} />

<Route
  path="/library/reports/student-wise-library-history"
  element={<StudentWiseLibraryHistory />}
/>
<Route
  path="/library/reports/staff-wise-library-history"
  element={<StaffWiseLibraryHistory />}
/>
<Route
  path="/library/reports/overdue-books-report"
  element={<OverdueBooksReport />}
/>
<Route
  path="/library/reports/available-books-report"
  element={<AvailableBooksReport />}
/>
<Route
  path="/library/reports/check-book-status"
  element={<CheckBookStatus />}
/>

<Route
  path="/library/reports/issued-books-report"
  element={<IssuedBooksReport />}
/>


          </Route>
          

          {/* Fallback */}
          <Route path="/inprogress" element={<UnderUpdation />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
