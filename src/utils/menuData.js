import {
  AdmissionIcon, AccountsIcon, FeesIcon, ExamIcon,
  FrontOfficeIcon, StudentsIcon, AttendanceIcon, PayrollIcon,
  DashboardIcon, WebsiteIcon, CalendarIcon, EmployeesIcon,
  SettingsIcon, InventoryIcon, TimeTableIcon, CertificateIcon,
  NoticeBoardIcon, LibraryIcon
} from "./SvgLogosForMenu";

export const apps = [
  {
    nameKey: 'apps.frontoffice',
    icon: FrontOfficeIcon,
    color: '#0891B2',
    gradient: 'from-cyan-500 to-blue-600',
    url: '/frontoffice/dashboard',
    menus: [
      { key: 'frontofficedashboard', labelKey: 'menus.frontoffice.dashboard', route: '/frontoffice/dashboard' },

      {
        key: 'registration',
        labelKey: 'menus.frontoffice.registration',
        route: '/frontoffice/registration',
        submenus: [
          { key: 'admissionEnquiry', labelKey: 'Admission Enquiry', route: '/admission-enquiry/new' },
          { key: 'appointments', labelKey: 'menus.frontoffice.appointments', route: '/appointment-register/new' },
          { key: 'complaints', labelKey: 'menus.frontoffice.complaints', route: '/complaint-register/new' },
          { key: 'courier', labelKey: 'menus.frontoffice.courierRegister', route: '/courier-register/new' },
          { key: 'visitorRegister', labelKey: 'menus.frontoffice.visitorRegister', route: '/visitor-register/new' },
          { key: 'calls', labelKey: 'menus.frontoffice.calls', route: '/frontoffice/calls/new' },
          { key: 'dailylog', labelKey: 'menus.frontoffice.dailylog', route: '/frontoffice/daily-logs/new' },        // ← reverted
        ]
      },

      {
        key: 'reports',
        labelKey: 'menus.reports',
        route: '/frontoffice/reports',
        submenus: [
          { key: 'admissionEnquiryReport', labelKey: 'menus.frontoffice.admissionEnquiryReport', route: '/frontoffice/admission-enquiry-report' },
          { key: 'appointmentsReport', labelKey: 'menus.frontoffice.appointments', route: '/frontoffice/appointment-register-report' },
          { key: 'complaintReport', labelKey: 'menus.frontoffice.complaintReport', route: '/frontoffice/complaint-register-report' },
          { key: 'courierReport', labelKey: 'menus.frontoffice.courierReport', route: '/frontoffice/courier-register-report' },
          { key: 'visitorsReport', labelKey: 'menus.frontoffice.visitorsReport', route: '/frontoffice/visitor-register-report' },
          { key: 'calllogReport', labelKey: 'menus.frontoffice.calllogReport', route: '/frontoffice/calllog-report' },
          { key: 'dailylogReport', labelKey: 'menus.frontoffice.dailylog', route: '/frontoffice/daily-logs/report' },
        ]
      },
    ],
  },

  {
    nameKey: 'apps.admission',
    icon: AdmissionIcon,
    color: '#1E88E5',
    gradient: 'from-blue-500 to-blue-600',
    url: '/admission/dashboard',
    menus: [
      {
        key: 'admissiondashboard',
        labelKey: 'menus.admission.dashboard',
        route: '/admission/dashboard',
        submenus: []
      },
      {
        key: 'master',
        labelKey: 'menus.admission.master',
        route: '/admission/master',
        submenuGroups: [
          {
            groupKey: 'admission',
            groupLabelKey: 'menus.admission.groups.admission',
            items: [
              { key: 'place', labelKey: 'menus.admission.place', route: '/admission/master/place' },
              { key: 'post', labelKey: 'menus.admission.post', route: '/admission/master/post' },
              { key: 'district', labelKey: 'menus.admission.district', route: '/admission/master/district' },
              { key: 'State', labelKey: 'menus.admission.state', route: '/admission/master/state' },
              { key: 'nationality', labelKey: 'menus.admission.nationality', route: '/admission/master/nationality' },
              { key: 'religion', labelKey: 'menus.admission.religion', route: '/admission/master/religion' },
              { key: 'caste', labelKey: 'menus.admission.caste', route: '/admission/master/caste' },
              { key: 'category', labelKey: 'menus.admission.category', route: '/admission/master/category' },
              { key: 'consessiontype', labelKey: 'menus.admission.consessiontype', route: '/admission/master/consession-type' },
              // { key: 'currentstatus', labelKey: 'menus.admission.currentstatus', route: '/admission/master/currentstatus' },
            ]
          },
          {
            groupKey: 'academic',
            groupLabelKey: 'menus.admission.groups.academic',
            items: [
              { key: 'standard', labelKey: 'menus.admission.standard', route: '/admission/master/standard' },
              { key: 'division', labelKey: 'menus.admission.division', route: '/admission/master/division' },
              { key: 'section', labelKey: 'menus.admission.section', route: '/admission/master/section' },
              { key: 'madrassastandard', labelKey: 'menus.admission.madrassastandard', route: '/admission/master/madrassastandard' },
              { key: 'madrassadivision', labelKey: 'menus.admission.madrassadivision', route: '/admission/master/madrassadivision' },
              { key: 'language', labelKey: 'menus.admission.language', route: '/admission/master/language' },
              // { key: 'material', labelKey: 'menus.admission.material', route: '/admission/master/material' },
            ]
          },
          {
            groupKey: 'transportation',
            groupLabelKey: 'menus.admission.groups.transportation',
            items: [
              { key: 'vehicletype', labelKey: 'menus.admission.vehicletype', route: '/admission/master/vehicletype' },
              { key: 'routes', labelKey: 'menus.admission.routes', route: '/admission/master/routes' },
              { key: 'vehicleregister', labelKey: 'menus.admission.vehicleregister', route: '/admission/master/vehicleregister' },
              { key: 'boardingpoints', labelKey: 'Boarding Points', route: '/exam/master/boarding-points' },
            ]
          },
        ]
      },
      {
        key: 'registration',
        labelKey: 'menus.admission.registration',
        route: '/student-admission/new',
        submenus: [
          { key: 'admissionRegister', labelKey: 'menus.admission.admissionRegister', route: '/student-admission/new' },
        ]
      },
      {
        key: 'reports',
        labelKey: 'menus.admission.reports',
        submenus: [
          { key: 'admissionReport', labelKey: 'menus.admission.admissionReport', route: '/admission/student-admission' },
          { key: 'transportReport', labelKey: 'menus.admission.transportReport', route: '/admission/reports/transport-report' },
        ]
      }
    ]
  },

  {
    nameKey: 'apps.students',
    icon: StudentsIcon,
    color: '#6D28D9',
    gradient: 'from-violet-600 to-purple-700',
    url: 'students/dashboard',
    menus: [
      { key: 'studentsdashboard', labelKey: 'menus.dashboard', route: '/students/dashboard' },
      // {
      //   key: 'master',
      //   labelKey: 'menus.master',
      //   route: '/students/master',
      //   submenus: [
      //     // { key: 'bloodgroup',  labelKey: 'menus.students.bloodgroup',  route: '/students/master/bloodgroup' },
      //     // { key: 'mothertounge',labelKey: 'menus.students.mothertounge',route: '/students/master/mothertounge' },
      //     // { key: 'relation',    labelKey: 'menus.students.relation',    route: '/students/master/relation' },
      //   ]
      // },
      {
        key: 'students',
        labelKey: 'menus.studentsMenu.registration',
        route: '/students/list',
        submenus: [
          { key: 'classpromotion', labelKey: 'menus.admission.classpromotion', route: '/students/registration/class-promotion' },
          { key: 'ClassTransfer', labelKey: 'menus.admission.classtransfer', route: '/students/registration/ClassTransfer' },
          { key: 'SectionPromotion', labelKey: 'SectionPromotion', route: '/students/registration/SectionPromotion' },
          { key: 'studentpermission', labelKey: 'Student Permission', route: '/students/student-permission' },
          { key: 'studentmedicare', labelKey: 'Student Medicare', route: '/students/student-medicare' },
          { key: 'studentcertificaterecord', labelKey: 'Student Certificate Record', route: '/students/student-certificate-record' },
          { key: 'material', labelKey: 'Study Material', route: '/admission/master/material' },
          { key: 'studentHolidayRegister', labelKey: 'Student Holiday Register', route: '/students/student-holiday-register' },
        ]
      },
      {
        key: 'reports', labelKey: 'menus.reports', route: '/students/reports',
        submenus: [
          { key: 'studentlist', labelKey: 'menus.studentsMenu.report', route: '/students/student-report' },
          { key: 'classStrengthReport', labelKey: 'Class Strength Report', route: '/students/class-strength-report' },
          { key: 'studentsRelativeReport', labelKey: 'Students Relative Report', route: '/students/students-relative-report' },
          { key: 'studentCertificateReport', labelKey: 'Student Certificate Report', route: '/students/student-certificate-report' },
          { key: 'studentMedicareReport', labelKey: 'Student Medicare Report', route: '/students/student-medicare-report' },
          { key: 'studentPermissionReport', labelKey: 'Student Permission Report', route: '/students/student-permission-report' },
          {
            key: 'classWiseReport',
            labelKey: 'Class Wise Report',
            route: '/students/class-wise-report'
          },
          {
            key: 'typeWiseReport',
            labelKey: 'Type Wise Report',
            route: '/students/type-wise-report'
          },
          {
            key: 'individualStudentReport',
            labelKey: 'Individual Student Report',
            route: '/students/individual-student-report'
          },

        ]
      },
    ],
  },

  {
    nameKey: 'apps.fees',
    icon: FeesIcon,
    color: '#7B1FA2',
    gradient: 'from-purple-600 to-fuchsia-600',
    url: '/fees/dashboard',
    menus: [
      { key: 'feesdashboard', labelKey: 'menus.dashboard', route: '/fees/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.master',
        route: '/fees/master',
        submenus: [
          { key: 'feemonth', labelKey: 'menus.fees.feemonth', route: '/fees/master/feemonth' },
          { key: 'feesettings', labelKey: 'menus.fees.feesettings', route: '/fees/master/fee-settings' },
          {
            key: 'individualfeesettings',
            labelKey: 'menus.fees.individualfeesettings',
            route: '/fees/master/individual-fee-settings/add'
          },
          { key: 'feereminder', labelKey: 'menus.fees.feereminder', route: '/fees/fee-reminder' },
        ]
      },
      // feemonth,feesetting,individualfeesettings
      {
        key: 'registration',
        labelKey: 'menus.fees.registration',
        route: '/fees/registration',
        submenus: [
          { key: 'feestype', labelKey: 'menus.fees.feesCollection', route: '/fees/registration/fees-collection' },
        ]
      },
      {
        key: 'reports', labelKey: 'menus.reports', route: '/fees/reports',
        submenus: [
          { key: 'feePaymentReport', labelKey: 'menus.fees.feePaymentReport', route: '/fees/report/fee-payment-report' },
          { key: 'feeReport', labelKey: 'menus.fees.feeReport', route: '/fees/report/fee-report' },
          { key: 'feeCancelReport', labelKey: 'menus.fees.feeCancelReport', route: '/fees/report/fee-cancel-report' },
          { key: 'concessionTypeReport', labelKey: 'Concession Type Report', route: '/admission/reports/concession-type-report' },
          { key: 'feesPaidList', labelKey: 'Fees Paid List', route: '/fees/report/fees-paid-list' },
          { key: 'dailyCollectionReport', labelKey: 'Daily Collection Report', route: '/fees/report/daily-collection-report' },
        ]
      },
    ],
  },

  {
    nameKey: 'apps.accounts',
    icon: AccountsIcon,
    color: '#00897B',
    gradient: 'from-teal-600 to-emerald-600',
    url: '/accounts/dashboard',
    menus: [
      { key: 'accountsdashboard', labelKey: 'menus.dashboard', route: '/accounts/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.accounts.master',
        route: '/accounts/master',
        submenus: [
          { key: 'accountgroup', labelKey: 'menus.accounts.accountgroup', route: '/accounts/master/accountgroup' },
          { key: 'accountledger', labelKey: 'menus.accounts.accountledger', route: '/accounts/master/accountledger' },
          { key: 'taxmaster', labelKey: 'Tax Master', route: '/accounts/master/taxmaster' },
          { key: 'bankaccount', labelKey: 'menus.accounts.bank', route: '/accounts/master/bank' },
        ]
      },
      {
        key: 'transactions',
        labelKey: 'menus.accounts.transactions',
        route: '/accounts/transactions',
        submenus: [
          { key: 'receipt', labelKey: 'menus.accounts.receipt', route: '/accounts/transactions/receipt' },
          { key: 'payment', labelKey: 'menus.accounts.payment', route: '/accounts/transactions/payment' },
          { key: 'journal', labelKey: 'menus.accounts.journal', route: '/accounts/transactions/journal' },
          { key: 'contra', labelKey: 'menus.accounts.contra', route: '/accounts/transactions/contra' },
          { key: 'payable', labelKey: 'menus.accounts.payable', route: '/accounts/transactions/payable' },
          { key: 'receivable', labelKey: 'menus.accounts.receivable', route: '/accounts/transactions/receivable' },

        ]
      },
      {
        key: 'reports',
        labelKey: 'menus.accounts.reports',
        route: '/accounts/reports',
        submenus: [
          { key: 'receipt', labelKey: 'menus.accounts.receipt', route: '/accounts/transactions/receipt/list' },
          { key: 'payment', labelKey: 'menus.accounts.payment', route: '/accounts/transactions/payment/list' },
          { key: 'journal', labelKey: 'menus.accounts.journal', route: '/accounts/transactions/journal/list' },
          { key: 'contra', labelKey: 'menus.accounts.contra', route: '/accounts/transactions/contra/list' },
          { key: 'payable', labelKey: 'menus.accounts.payable', route: '/accounts/transactions/payable/list' },
          { key: 'receivable', labelKey: 'menus.accounts.receivable', route: '/accounts/transactions/receivable/list' },
          { key: 'accountGroupReport', labelKey: 'Account Group Report', route: '/accounts/reports/account-group-report' },
          { key: 'accountLedgerReport', labelKey: 'Account Ledger Report', route: '/accounts/reports/account-ledger-report' },
        ]
      },
      {
        key: 'financialStatement',
        labelKey: 'Financial Statement',
        route: '/accounts/financial-statement',
        submenuGroups: [
          {
            groupKey: 'Account Summary',
            groupLabelKey: 'Account Summary',
            items: [
              {
                key: 'receiptReport',
                labelKey: 'Receipt Report',
                route: '/accounts/financial-statement/receipt-report',
              },
              {
                key: 'paymentReport',
                labelKey: 'Payment Report',
                route: '/accounts/financial-statement/payment-report',
              },
              {
                key: 'contraReport',
                labelKey: 'Contra Report',
                route: '/accounts/financial-statement/contra-report',
              },
              { key: 'journalReport', labelKey: 'Journal Report', route: '/accounts/financial-statement/journal-report', },
              {
                key: 'PayableVoucherReport',
                labelKey: 'PayableVoucher Report',
                route: '/accounts/financial-statement/payable-voucher-report',
              },
              {
                key: 'ReceivableVoucherReport',
                labelKey: 'ReceivableVoucher Report',
                route: '/accounts/financial-statement/receivable-voucher-report',
              },

            ],
          },
        ],
      },

    ],
  },

  {
    nameKey: 'apps.exam',
    icon: ExamIcon,
    color: '#F57C00',
    gradient: 'from-orange-500 to-amber-600',
    url: '/exam/dashboard',
    menus: [
      { key: 'examdashboard', labelKey: 'menus.dashboard', route: '/exam/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.master',
        route: '/exam/master',
        submenus: [
          { key: 'examterm', labelKey: 'menus.exam.examterm', route: '/exam/master/examterm' },
          { key: 'examtype', labelKey: 'menus.exam.examtype', route: '/exam/master/examtype' },
          { key: 'subject', labelKey: 'menus.exam.subject', route: '/exam/master/subject' },
          { key: 'gradeplan', labelKey: 'menus.exam.gradeplan', route: '/exam/settings/grade-plan' },
          { key: 'gradesettings', labelKey: 'menus.exam.gradesettings', route: '/exam/settings/grade-settings' },
          { key: 'scholasticterms', labelKey: 'menus.exam.scholasticterms', route: '/exam/master/scholastic-terms' },
          { key: 'scholasticactivities', labelKey: 'Scholastic Activities', route: '/exam/master/scholastic-activities' },
          { key: 'scholasticgradeentry', labelKey: 'Scholastic Grade Entry', route: '/exam/master/scholastic-grade-entry' },

          { key: 'examscholasticterms', labelKey: 'menus.admission.examscholasticterms', route: '/admission/master/exam-scholastic-terms' },
        ]
      },
      {
        key: 'registration',
        labelKey: 'menus.exam.registration',
        route: '/exam/settings',
        submenus: [
          {
            key: 'markentry',
            labelKey: 'menus.exam.markentry',
            route: '/exam/mark-entry',
          },
        ]
      },
      {
        key: 'reports', labelKey: 'menus.reports',
        submenus: [
          { key: 'typeWiseReport', labelKey: 'Type Wise Report', route: '/exam/reports/type-wise-report' },
          { key: 'examTermWiseReport', labelKey: 'Exam Term Wise Report', route: '/exam/reports/exam-term-wise-report' },
          { key: 'singleStudentMarklist', labelKey: 'Single Student Marklist', route: '/students/single-student-marklist-report' },
          { key: 'Subjectwiseexamreport ', labelKey: 'Subject wise Exam ', route: '/students/subject-wise-exam-report' }
        ]
      }

    ],
  },

  {
    nameKey: 'apps.attendance',
    icon: AttendanceIcon,
    color: '#059669',
    gradient: 'from-emerald-500 to-green-700',
    url: '/attendance/dashboard',
    menus: [
      { key: 'attendancedashboard', labelKey: 'menus.dashboard', route: '/attendance/dashboard' },
      {
        key: 'registration',
        labelKey: 'menus.attendance.registration',  // or any labelKey you use for "Registration"
        route: '/attendance/registration',
        submenus: [
          { key: 'studentattendance', labelKey: 'menus.attendance.student', route: '/attendance/student' },
        ]
      },
      {
        key: 'reports', labelKey: 'menus.reports', route: '/attendance/reports',
        submenus: [
          { key: 'studentattendanceReport', labelKey: 'menus.attendance.attentanceReport', route: '/attendance/report/student-attendance-report' },
          { key: 'monthlyAttendanceReport', labelKey: 'Monthly Attendance Report', route: '/attendance/report/monthly-attendance-report' },
          { key: 'schoolWiseAttendance', labelKey: 'School Wise Attendance', route: '/attendance/report/school-wise-attendance' },
          {
            key: 'studentAttendanceByDateReport',
            labelKey: 'Student Attendance By Date',
            route: '/attendance/report/student-attendance-bydate-report'
          },
          { key: 'studentAttendanceByMonthReport', labelKey: 'Student Attendance By Month', route: '/attendance/report/student-attendance-bymonth-report' },
        ]
      },
    ],
  },

  {
    nameKey: 'apps.payroll',
    icon: PayrollIcon,
    color: '#D97706',
    gradient: 'from-yellow-500 to-amber-700',
    url: '/payroll/master/staff-holiday-register',
    menus: [
      { key: 'payrolldashboard', labelKey: 'menus.dashboard', route: '/payroll/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.master',
        route: '/payroll/master',
        submenus: [
          { key: 'bonusDeduction', labelKey: 'menus.payroll.bonusDeduction', route: '/payroll/master/bonus-deduction' },
          { key: 'staffHolidayRegister', labelKey: 'menus.payroll.staffHolidayRegister', route: '/payroll/master/staff-holiday-register' },
          { key: 'salaryAdvancePayment', labelKey: 'menus.payroll.salaryAdvancePayment', route: '/payroll/master/salary-advance-payment' },
          { key: 'salaryVoucher', labelKey: 'menus.payroll.salaryMaster', route: '/payroll/salary-process' },
          { key: 'payhead', labelKey: 'menus.payroll.payhead', route: '/payroll/master/payhead' },
          { key: 'salarySettings', labelKey: 'Salary Settings', route: '/payroll/salary-settings' },
        ]
      },
      {
        key: 'registration',
        labelKey: 'menus.registration',
        route: '/payroll/registration',
        submenus: [
          { key: 'attentancePayroll', labelKey: 'menus.payroll.attentancePayroll', route: '/payroll/registration/staff-attentance' },
        ]
      },
      {
        key: 'reports',
        labelKey: 'menus.reports',
        route: '/payroll/reports',
        submenus: [
          { key: 'salaryReport', labelKey: 'Salary Report', route: '/payroll/salary-report' },
          { key: 'individualAttendanceReport', labelKey: 'menus.payroll.individualAttendanceReport', route: '/payroll/reports/individual-attendance' },
          { key: 'PayrollMonthlyAttendanceReport', labelKey: 'Monthly Attendance Report', route: '/payroll/monthly-attendance-report' }
        ]
      },

    ],
  },

  {
    nameKey: 'apps.dashboard',
    icon: DashboardIcon,
    color: '#DC2626',
    gradient: 'from-red-500 to-red-700',
    url: '/dashboard',
    // menus: [
    //   { key: 'overview', labelKey: 'menus.dashboard.overview', route: '/dashboard/overview' },
    //   { key: 'analytics', labelKey: 'menus.dashboard.analytics', route: '/dashboard/analytics' },
    //   { key: 'statistics', labelKey: 'menus.dashboard.statistics', route: '/dashboard/statistics' },
    // ],
  },

  {
    key: 'website',
    nameKey: 'apps.website',
    icon: WebsiteIcon,
    color: '#0284C7',
    gradient: 'from-sky-500 to-blue-700',
    url: '/inprogress',
    menus: [
      { key: 'websitedashboard', labelKey: 'menus.dashboard', route: '/website/dashboard' },
      { key: 'pages', labelKey: 'menus.website.pages', route: '/website/pages' },
      { key: 'news', labelKey: 'menus.website.news', route: '/website/news' },
      { key: 'gallery', labelKey: 'menus.website.gallery', route: '/website/gallery' },
      { key: 'events', labelKey: 'menus.website.events', route: '/website/events' },
      { key: 'settings', labelKey: 'menus.settings', route: '/website/settings' },
    ],
  },

  {
    key: 'calendar',
    nameKey: 'apps.calendar',
    icon: CalendarIcon,
    color: '#0F766E',
    gradient: 'from-teal-500 to-teal-700',
    url: '/inprogress',
    menus: [
      { key: 'calendardashboard', labelKey: 'menus.dashboard', route: '/calendar/dashboard' },
      { key: 'events', labelKey: 'menus.calendar.events', route: '/calendar/events' },
      { key: 'holiday', labelKey: 'menus.calendar.holiday', route: '/calendar/holiday' },
      { key: 'reminder', labelKey: 'menus.calendar.reminder', route: '/calendar/reminder' },
    ],
  },

  {
    nameKey: 'apps.employees',
    icon: EmployeesIcon,
    color: '#15803D',
    gradient: 'from-green-600 to-green-800',
    url: '/employees',
    menus: [
      {
        key: 'master',
        labelKey: 'menus.master',
        route: null,
        submenus: [
          { key: 'designation', labelKey: 'menus.designation.title', route: '/designation' },
          { key: 'employeecategory', labelKey: 'menus.employeeCategory.title', route: '/employee-category' },
        ]
      },
      {
        key: 'register',
        labelKey: 'menus.register',
        route: null,
        submenus: [
          { key: 'employee', labelKey: 'menus.employees.title', route: '/employees' },
          { key: 'classCharge', labelKey: 'menus.employees.classCharge', route: '/admission/registration/class-charge' },
        ]
      },
      {
        key: 'reports',
        labelKey: 'menus.employees.reports',
        submenus: [
          { key: 'employeeReport', labelKey: 'menus.employees.employeeReport', route: '/employees/reports/employee-report' },
          { key: 'classChargeReport', labelKey: 'menus.employees.classChargeReport', route: '/employees/reports/class-charge-report' },
        ]
      }
    ]
  },

  {
    nameKey: 'apps.settings',
    icon: SettingsIcon,
    color: '#BE123C',
    gradient: 'from-rose-500 to-rose-800',
    url: '/settings/master/currency',
    menus: [
      { key: 'settingsdashboard', labelKey: 'menus.dashboard', route: '/settings/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.master',
        route: '/settings/master',
        submenus: [
          { key: 'currency', labelKey: 'menus.settings.currency', route: '/settings/master/currency' },
          { key: 'currencyconvertion', labelKey: 'menus.settings.currencyconvertion', route: '/settings/master/currencyconvertion' },
          { key: 'financialYear', labelKey: 'menus.settings.financialYear', route: '/settings/master/financial-year' },
          { key: 'generalReminder', labelKey: 'menus.settings.generalReminder', route: '/settings/general-reminder' },
          { key: 'suffixprefix', labelKey: 'Suffix Prefix', route: '/settings/master/suffix-prefix' },
          { key: 'usergroup', labelKey: 'menus.settings.usergroup', route: '/settings/master/user-group' },
          { key: 'user', labelKey: 'User', route: '/settings/master/user' },
          { key: 'accyear', labelKey: 'menus.admission.accyear', route: '/admission/master/accyear' },
        ],
      },
    ],
  },

  {
    key: 'inventory',
    nameKey: 'apps.inventory',
    icon: InventoryIcon,
    color: '#C2410C',
    gradient: 'from-orange-600 to-orange-900',
    url: '/inprogress',
    menus: [
      { key: 'inventorydashboard', labelKey: 'menus.dashboard', route: '/inventory/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.master',
        route: '/inventory/master',
        submenus: [
          { key: 'category', labelKey: 'menus.inventory.category', route: '/inventory/master/category' },
          { key: 'store', labelKey: 'menus.inventory.store', route: '/inventory/master/store' },
          { key: 'supplier', labelKey: 'menus.inventory.supplier', route: '/inventory/master/supplier' },
          { key: 'item', labelKey: 'menus.inventory.item', route: '/inventory/master/item' },
        ]
      },
      { key: 'purchase', labelKey: 'menus.inventory.purchase', route: '/inventory/purchase' },
      { key: 'issue', labelKey: 'menus.inventory.issue', route: '/inventory/issue' },
      { key: 'stock', labelKey: 'menus.inventory.stock', route: '/inventory/stock' },
      { key: 'reports', labelKey: 'menus.reports', route: '/inventory/reports' },
    ],
  },

  {
    nameKey: 'apps.timetable',
    icon: TimeTableIcon,
    color: '#6D28D9',
    gradient: 'from-violet-600 to-violet-900',
    url: '/timetable',
    // menus: [
    //   { key: 'dashboard',    labelKey: 'menus.dashboard',              route: '/timetable/dashboard' },
    //   { key: 'classperiod',  labelKey: 'menus.timetable.classperiod',  route: '/timetable/class-period' },
    //   { key: 'classtimetable',labelKey: 'menus.timetable.classtimetable',route: '/timetable/class-timetable' },
    //   { key: 'stafftimetable',labelKey: 'menus.timetable.stafftimetable',route: '/timetable/staff-timetable' },
    //   { key: 'reports',      labelKey: 'menus.reports',                route: '/timetable/reports' },
    // ],
  },

  {
    nameKey: 'apps.certificate',
    icon: CertificateIcon,
    color: '#1D4ED8',
    gradient: 'from-blue-600 to-blue-900',
    url: '/certificate/dashboard',
    menus: [
      { key: 'certificatedashboard', labelKey: 'menus.dashboard', route: '/certificate/dashboard' },
      {
        key: 'registration',
        labelKey: 'menus.admission.registration',
        route: '/certificate/registration',
        submenus: [
          { key: 'conduct', labelKey: 'menus.certificate.conductcertificate', route: '/certificate/conduct' },
          { key: 'abstractcertificate', labelKey: 'Abstract Certificate', route: '/certificate/abstract' },
          { key: 'schoolcertificate', labelKey: 'School Certificate', route: '/certificate/school' },
          { key: 'aadharEnrollment', labelKey: 'Aadhar Enrollment Certificate', route: '/certificate/aadhar-enrollment' },
          { key: 'transferCertificate', labelKey: 'Transfer Certificate', route: '/certificate/transfer-certificate' },
          { key: 'transferCertificateCBSE', labelKey: 'Transfer Certificate CBSE', route: '/certificate/transfer-certificate/cbse' },
        ],
      },
    ],
  },

  {
    nameKey: 'apps.noticeboard',
    icon: NoticeBoardIcon,
    color: '#9F1239',
    gradient: 'from-rose-600 to-rose-900',
    url: '/noticeboard/dashboard',
    menus: [
      { key: 'noticeboarddashboard', labelKey: 'menus.dashboard', route: '/noticeboard/dashboard' },
      {
        key: 'registration',
        labelKey: 'menus.noticeboard.registration',  // match your i18n key pattern
        route: '/noticeboard/registration',
        submenus: [
          { key: 'classDiary', labelKey: 'menus.noticeboard.classDiary', route: '/noticeboard/class-diary' },
          { key: 'feedMaster', labelKey: 'menus.noticeboard.feedMaster', route: '/noticeboard/feedmaster' },
        ]
      },
      {
        key: 'reports',
        labelKey: 'menus.reports',
        route: '/noticeboard/reports',
        submenus: [
          { key: 'feedmasterreport', labelKey: 'menus.noticeboard.feedmasterreport', route: '/noticeboard/reports/feedmasterreport' },
          { key: 'diaryStudentReport', labelKey: 'Diary Student Report', route: '/students/diary-student-report' },
        ]
      },
    ],
  },

  {
    nameKey: 'apps.library',
    icon: LibraryIcon,
    color: '#065F46',
    gradient: 'from-emerald-600 to-emerald-900',
    url: '/library/master/library-category',
    menus: [
      { key: 'librarydashboard', labelKey: 'menus.dashboard', route: '/library/dashboard' },
      {
        key: 'master',
        labelKey: 'menus.master',
        route: '/library/master',
        submenus: [
          { key: 'librarycategory', labelKey: 'Book Category', route: '/library/master/library-category' },
          {
            key: 'libraryauthor',
            labelKey: 'Library Author',
            route: '/library/master/library-author'
          },
          { key: 'librarypublisher', labelKey: 'Library Publisher', route: '/library/master/library-publisher' },
          { key: 'librarybooks', labelKey: 'Library Books', route: '/library/books' },
          {
            key: 'librarybookissuestudents',
            labelKey: 'Book Issue — Students',
            route: '/library/book-issue-students',
          },
          {
            key: 'librarybookissuestaff',
            labelKey: 'Book Issue — Staff',
            route: '/library/book-issue-staff',
          },
          {
            key: 'librarybookreturnstuents',
            labelKey: 'Book Return — Students',
            route: '/library/book-return-students',
          },
          {
            key: 'librarybookreturnstaff',
            labelKey: 'Book Return — Staff',
            route: '/library/book-return-staff',
          },
        ]
      },
      {
        key: 'reports',
        labelKey: 'menus.reports',
        route: '/library/reports',
        submenus: [
          {
            key: 'studentWiseLibraryHistory',
            labelKey: 'Student Wise Library History',
            route: '/library/reports/student-wise-library-history',
          },
          {
            key: 'stafftWiseLibraryHistory',
            labelKey: 'Staff Wise Library History',
            route: '/library/reports/staff-wise-library-history',
          },
          {
            key: 'overduereport',
            labelKey: 'Overdue Books Report',
            route: '/library/reports/overdue-books-report',
          },
          {
            key: 'availablebooksreport',
            labelKey: 'Available Books Report',
            route: '/library/reports/available-books-report',
          },
          {
            key: 'checkbookstatus',
            labelKey: 'Check Book Status',
            route: '/library/reports/check-book-status',
          },
          {
            key: 'issuedBooksReport',
            labelKey: 'Issued Books Report',
            route: '/library/reports/issued-books-report',
          },
        ],
      },
    ],
  },
];

export default apps;