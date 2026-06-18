import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";

import Navbar from "../../../../Common/Navbar";
import TextInput from "../../../../Common/LayOut/Textinput";
import Dropdown from "../../../../Common/LayOut/Dropdown";
import Textarea from "../../../../Common/LayOut/Textarea";
import Loading from "../../../../Common/Loading";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";

const EmployeeModal = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  

  /* ================= DROPDOWN DATA ================= */

  const [designations, setDesignations] = useState([]);
  const [employeeCode, setemployeeCode] = useState([]);
  const [voucherNos, setVoucherNos] = useState([]);
  const [suffixPrefixes, setSuffixPrefixes] = useState([]);

  /* ================= FORM DATA ================= */

  const [formData, setFormData] = useState({
    // Basic Details
    employeeName: "",
    designationId: "null",
    dob: "",
    maritalStatus: "",
    gender: "",
    qualification: "",
    address: "",
    mobileNo: "",
    email: "",
    joiningDate: "",
    terminationDate: "",
    status: true,
    narration: "",
    bloodGroup: "",

    // System Fields
    employeeCode: "null",
    voucherNo: "null",
    suffixPrefixId: "null",
    employeeCategoryId: "",

    // Guardian Details
    Guardian: "",
    Relation: "",
    Remark: "",

    // Bank Details
    BankName: "",
    BranchName: "",
    AccountNo: "",
    IFSCCode: "",
  });

  /* ================= STATIC DROPDOWN OPTIONS ================= */

  const maritalStatusOptions = [
    { value: "Single", label: t("employee.maritalStatus.single") || "Single" },
    {
      value: "Married",
      label: t("employee.maritalStatus.married") || "Married",
    },
    {
      value: "Divorced",
      label: t("employee.maritalStatus.divorced") || "Divorced",
    },
    {
      value: "Widowed",
      label: t("employee.maritalStatus.widowed") || "Widowed",
    },
  ];

  const genderOptions = [
    { value: "Male", label: t("employee.gender.male") || "Male" },
    { value: "Female", label: t("employee.gender.female") || "Female" },
    { value: "Other", label: t("employee.gender.other") || "Other" },
  ];

  const bloodGroupOptions = [
    { value: "A+", label: "A+" },
    { value: "A-", label: "A-" },
    { value: "B+", label: "B+" },
    { value: "B-", label: "B-" },
    { value: "AB+", label: "AB+" },
    { value: "AB-", label: "AB-" },
    { value: "O+", label: "O+" },
    { value: "O-", label: "O-" },
  ];

  const relationOptions = [
    { value: "Father", label: t("employee.relation.father") || "Father" },
    { value: "Mother", label: t("employee.relation.mother") || "Mother" },
    { value: "Spouse", label: t("employee.relation.spouse") || "Spouse" },
    { value: "Sibling", label: t("employee.relation.sibling") || "Sibling" },
    { value: "Other", label: t("employee.relation.other") || "Other" },
  ];

  /* ================= API CALLS ================= */

  //   const fetchDesignations = async () => {
  //     try {
  //       const res = await axiosInstance.get(`/designations/${branchId}`);
  //       const data = res.data?.data || res.data || [];
  //       setDesignations(
  //         data.map((item) => ({
  //           value: item.DesignationId || item.id,
  //           label: item.DesignationName || item.name,
  //         }))
  //       );
  //     } catch (err) {
  //       console.error("Error fetching designations:", err);
  //     }
  //   };

  //   const fetchEmployeeCodes = async () => {
  //     try {
  //       const res = await axiosInstance.get(`/employee/${branchId}`);
  //       const data = res.data?.data || res.data || [];
  //       setEmployeeCodes(
  //         data.map((item) => ({
  //           value: item.Code || item.code,
  //           label: item.Code || item.code,
  //         }))
  //       );
  //     } catch (err) {
  //       console.error("Error fetching employee codes:", err);
  //     }
  //   };

  //   const fetchVoucherNos = async () => {
  //     try {
  //       const res = await axiosInstance.get(`/voucher-numbers/${branchId}`);
  //       const data = res.data?.data || res.data || [];
  //       setVoucherNos(
  //         data.map((item) => ({
  //           value: item.VoucherNo || item.voucherNo,
  //           label: item.VoucherNo || item.voucherNo,
  //         }))
  //       );
  //     } catch (err) {
  //       console.error("Error fetching voucher numbers:", err);
  //     }
  //   };

  //   const fetchSuffixPrefixes = async () => {
  //     try {
  //       const res = await axiosInstance.get(`/suffix-prefixes/${branchId}`);
  //       const data = res.data?.data || res.data || [];
  //       setSuffixPrefixes(
  //         data.map((item) => ({
  //           value: item.SuffixPrefixId || item.id,
  //           label: item.Name || item.name,
  //         }))
  //       );
  //     } catch (err) {
  //       console.error("Error fetching suffix prefixes:", err);
  //     }
  //   };

  const fetchEmployeeById = async () => {
    if (!isEditMode) return;

    try {
      setLoading(true);
      const res = await axiosInstance.get(`/employee-byid/${id}`);
      const data = res.data?.data || res.data;

      if (data) {
        setFormData({
          employeeName: data.employeeName || "",
          //  DesignationId: data.DesignationId || "",
          dob: data.dob || "",
          maritalStatus: data.maritalStatus || "",
          gender: data.gender || "",
          qualification: data.qualification || "",
          address: data.address || "",
          mobileNo: data.mobileNo || "",
          email: data.email || "",
          joiningDate: data.joiningDate || "",
          terminationDate: data.terminationDate || "",
          status:
            data.status === true || data.status === "true" || data.status === 1,
          narration: data.narration || "",
          bloodGroup: data.bloodGroup || "",

          // EmployeeCode: data.EmployeeCode || "",
          //   VoucherNo: data.VoucherNo || "",
          //   SuffixPrefixId: data.SuffixPrefixId || "",
             EmployeeCategoryId: data.EmployeeCategoryId || "",

          Guardian: data.Guardian || "",
          Relation: data.Relation || "",
          Remark: data.Remark || "",

          BankName: data.BankName || "",
          BranchName: data.BranchName || "",
          AccountNo: data.AccountNo || "",
          IFSCCode: data.IFSCCode || "",
        });
      }
    } catch (err) {
      console.error("Error fetching employee:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // fetchDesignations();
    // fetchEmployeeCodes();
    // fetchVoucherNos();
    // fetchSuffixPrefixes();
     fetchEmployeeById();
  }, [id]);
  /* ================= KEYBOARD SHORTCUTS ================= */

useEffect(() => {
  const handleKeyDown = (e) => {
    // Ctrl + S or Cmd + S → Save
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault(); // Stop browser save popup

      if (!isSaving) {
        handleSave();
      }
    }

    // ESC → Back to Employee page
    if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  };

  window.addEventListener("keydown", handleKeyDown);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
  };
}, [isSaving, formData]);


  /* ================= FORM HANDLERS ================= */

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));

    // Clear error for the field being changed
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {};

    // Required field validations
    if (!formData.employeeName.trim()) {
      newErrors.employeeName = t("common.validation.required", {
        field: t("employee.form.employeeName"),
      });
    }

    // if (!formData.DesignationId) {
    //   newErrors.DesignationId = t("common.validation.required", {
    //     field: t("employee.form.designation"),
    //   });
    // }

    if (!formData.gender) {
      newErrors.gender = t("common.validation.required", {
        field: t("employee.form.gender"),
      });
    }

    if (!formData.mobileNo.trim()) {
      newErrors.mobileNo = t("common.validation.required", {
        field: t("employee.form.mobile"),
      });
    } else if (!/^[0-9]{10}$/.test(formData.mobileNo)) {
      newErrors.mobileNo = t("employee.validation.invalidMobile");
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t("employee.validation.invalidEmail");
    }

    if (!formData.joiningDate) {
      newErrors.joiningDate = t("common.validation.required", {
        field: t("employee.form.joiningDate"),
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return;
    if (!validateForm()) {
      showToast.error(t("common.validation.fixErrors"));
      return;
    }

    try {
      setIsSaving(true);

      // Auto-generate EmployeeCategoryId if adding new employee
      const employeeCategoryId = isEditMode
        // ? formData.EmployeeCategoryId
        // : `EMP-CAT-${Date.now()}`;

      const payload = {
        employeeName: formData.employeeName,

        designationId:
          formData.designationId && formData.designationId !== "null"
            ? formData.designationId
            : null,

        dob: formData.dob || null,
        maritalStatus: formData.maritalStatus ,
        gender: formData.gender || null,
        qualification: formData.qualification ,
        address: formData.address || null,

        phoneNo: null, // if you add phone later map here
        mobileNo: formData.mobileNo || null,
        email: formData.email || null,

        joiningDate: formData.joiningDate || null,
        terminationDate: formData.terminationDate || null,

        active: formData.status,
        narration: formData.narration || null,
        bloodGroup: formData.bloodGroup || null,

        employeeCode:
          formData.employeeCode && formData.employeeCode !== "null"
            ? formData.employeeCode
            : null,

        voucherNo:
          formData.voucherNo && formData.voucherNo !== "null"
            ? formData.voucherNo
            : null,

        suffixPrefixId:
          formData.suffixPrefixId && formData.suffixPrefixId !== "null"
            ? formData.suffixPrefixId
            : null,

        EmployeeCategoryId:
          formData.EmployeeCategoryId && formData.EmployeeCategoryId !== "n"
            ? formData.EmployeeCategoryId
            : null,

        Guardian: formData.Guardian || null,
        Relation: formData.Relation || null,
        Remark: formData.Remark || null,

        BankName: formData.BankName || null,
        BranchName: formData.BranchName || null,
        AccountNo: formData.AccountNo || null,
        IFSCCode: formData.IFSCCode || null,

        branchId: branchId,
      };


      if (!isEditMode) {
        await axiosInstance.post(`/save-employee`, {
          ...payload,
          // employeeId: Number(id),
          updateStatus: true,
          ModifiedUser: userId || "Admin",
        });
      } else {
        await axiosInstance.post(`/update-employee/${id}`, {
          ...payload,
          updateStatus: false,
          CreatedUser: userId || "Admin",
        });
      }

      showToast.success(
        t(
          isEditMode
            ? "common.messages.updateSuccess"
            : "common.messages.addSuccess",
          { item: t("employee.title") },
        ),
      );

      navigate("/admission/master/employee", { replace: true });
    } catch (err) {
      console.error("Save failed:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setIsSaving(false);
    }
  };

  /* ================= CANCEL ================= */

  const handleCancel = () => {
    navigate("/admission/master/employee", { replace: true });
  };

  /* ================= RENDER ================= */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("employee.title")}
        actionButtons={[
          { label: t("common.actions.save"), onClick: handleSave, disabled: isSaving },
          { label: t("common.actions.cancel"), onClick: handleCancel },
        ]}
      />

      <div className=" ">
        {loading ? (
          <Loading />
        ) : (
          <div className="w-full bg-white p-6 rounded-lg shadow">


            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">

              {/* Employee Name */}
              <TextInput
                label={t("employee.form.employeeName")}
                value={formData.employeeName}
                onChange={(e) => handleChange("employeeName", e.target.value)}
                error={errors.employeeName}
                required
              />

              {/* Gender */}
              <Dropdown
                label={t("employee.form.gender")}
                options={genderOptions}
                value={formData.gender}
                onChange={(value) => handleChange("gender", value)}
                error={errors.gender}
                required
              />

              {/* Mobile No */}
              <TextInput
                label={t("employee.form.mobileNo")}
                value={formData.mobileNo}
                onChange={(e) => handleChange("mobileNo", e.target.value)}
                error={errors.mobileNo}
                required
              />

              {/* Email */}
              <TextInput
                label={t("employee.form.email")}
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                error={errors.email}
              />

              {/* Joining Date */}
              <TextInput
                label={t("employee.form.joiningDate")}
                type="date"
                value={formData.joiningDate}
                onChange={(e) => handleChange("joiningDate", e.target.value)}
                error={errors.joiningDate}
                required
              />

              {/* DOB */}
              <TextInput
                label={t("employee.form.dob")}
                type="date"
                value={formData.dob}
                onChange={(e) => handleChange("dob", e.target.value)}
              />

              {/* Marital Status */}
              <Dropdown
                label={t("employee.form.maritalStatus")}
                options={maritalStatusOptions}
                value={formData.maritalStatus}
                onChange={(value) => handleChange("maritalStatus", value)}
              />

              {/* Qualification */}
              <TextInput
                label={t("employee.form.qualification")}
                value={formData.qualification}
                onChange={(e) => handleChange("qualification", e.target.value)}
              />

              {/* Blood Group */}
              <Dropdown
                label={t("employee.form.bloodGroup")}
                options={bloodGroupOptions}
                value={formData.bloodGroup}
                onChange={(value) => handleChange("bloodGroup", value)}
              />
              {/* Termination Date */}
              <TextInput
                label={t("employee.form.terminationDate")}
                type="date"
                value={formData.terminationDate}
                onChange={(e) => handleChange("terminationDate", e.target.value)}
              />

             {/* Address */}
<div className="xl:col-span-2">
  <Textarea
    label={t("employee.form.address")}
    value={formData.address}
    onChange={(e) => handleChange("address", e.target.value)}
  />
</div>

{/* Narration */}
<div className="xl:col-span-2">
  <Textarea
    label={t("employee.form.narration")}
    value={formData.narration}
    onChange={(e) => handleChange("narration", e.target.value)}
  />
</div>


              

              {/* Status */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.status}
                  onChange={(e) => handleChange("status", e.target.checked)}
                />
                <label className="ml-2">{t("employee.form.status")}</label>
              </div>

              {/* Guardian Details */}
              <div className="col-span-full mt-6">
                <h3 className="text-lg font-semibold mb-4">{t("employee.sections.guardianDetails")}</h3>
              </div>

              <TextInput
                label={t("employee.form.guardian")}
                value={formData.Guardian}
                onChange={(e) => handleChange("Guardian", e.target.value)}
              />

              <Dropdown
                label={t("employee.form.relation")}
                options={relationOptions}
                value={formData.Relation}
                onChange={(value) => handleChange("Relation", value)}
              />

              <div className="md:col-span-5">
                <Textarea
                  label={t("employee.form.remark")}
                  value={formData.Remark}
                  onChange={(e) => handleChange("Remark", e.target.value)}
                />
              </div>

              {/* Bank Details */}
              <div className="col-span-full mt-6">
                <h3 className="text-lg font-semibold mb-4">{t("employee.sections.bankDetails")}</h3>
              </div>

              <TextInput
                label={t("employee.form.bankName")}
                value={formData.BankName}
                onChange={(e) => handleChange("BankName", e.target.value)}
              />

              <TextInput
                label={t("employee.form.branchName")}
                value={formData.BranchName}
                onChange={(e) => handleChange("BranchName", e.target.value)}
              />

              <TextInput
                label={t("employee.form.accountNo")}
                value={formData.AccountNo}
                onChange={(e) => handleChange("AccountNo", e.target.value)}
              />

              <TextInput
                label={t("employee.form.ifscCode")}
                value={formData.IFSCCode}
                onChange={(e) => handleChange("IFSCCode", e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default EmployeeModal;
