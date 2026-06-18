import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { FaEdit, FaTrash } from "react-icons/fa";

import Navbar from "../../../../Common/Navbar";
import ContentTable from "../../../../Common/LayOut/ContentTable";
import axiosInstance from "../../../../../utils/axiosConfig";
import { showToast } from "../../../../../utils/toast";
import { apps } from "../../../../../utils/menuData";
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const Employee = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('employee')
  const [designations, setDesignations] = useState([]);

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const admissionApp = apps.find((app) => app.url === "/admission");
  const menus = admissionApp?.menus || [];

  /* ================= API ================= */

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/employees/${branchId}`);
      
      setEmployees(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Error fetching employees:", err);
      showToast.error(t("common.messages.error"));
    } finally {
      setLoading(false);
    }
  };

  // const fetchDesignations = async () => {
  //   try {
  //     const res = await axiosInstance.get(`/designations/${branchId}`);
  //     setDesignations(res.data?.data || res.data || []);
  //   } catch (err) {
  //     console.error("Error fetching designations:", err);
  //   }
  // };

  useEffect(() => {
    fetchEmployees();
   // fetchDesignations();
  }, [branchId]);

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) {
    return <NoAccess message={message.view} />
  }

  /* ================= NAVIGATION ================= */

  const handleNew = () => {
    navigate("/employee/new");
  };

  const handleEdit = (row) => {
    navigate(`/employee/edit/${row.employeeId || row.id}`);
  };

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t("common.confirm.title"),
      text: t("common.confirm.deleteMessage"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("common.actions.delete"),
      cancelButtonText: t("common.actions.cancel"),
      confirmButtonColor: "#d33",
    });

    if (!result.isConfirmed) return;

    try {
      await axiosInstance.get(`/delete-employee/${row.employeeId || row.id}`);

      showToast.success(
        t("common.messages.deleteSuccess", {
          item: t("employee.title"),
        })
      );

      fetchEmployees();
    } catch (err) {
      console.error("Delete failed:", err);
      showToast.error(t("common.messages.error"));
    }
  };

  /* ================= SEARCH ================= */

  const filteredEmployees = employees.filter((item) => {
    const employeeName = item.employeeName?.toLowerCase() || "";
    const employeeCode = item.employeeCode?.toLowerCase() || "";
    const mobileNo = item.mobileNo?.toLowerCase() || "";
    const email = item.email?.toLowerCase() || "";

    return (
      employeeName.includes(search.toLowerCase()) ||
      employeeCode.includes(search.toLowerCase()) ||
      mobileNo.includes(search.toLowerCase()) ||
      email.includes(search.toLowerCase())
    );
  });

  /* ================= TABLE ================= */

  const columns = [
    {
      key: "SNo",
      label: t("common.table.slNo"),
      width: "80px",
    },
    {
      key: "employeeName",
      label: t("employee.table.employeeName"),
    },
    {
      key: "mobileNo",
      label: t("employee.table.mobile"),
    },
    {
      key: "gender",
      label: t("employee.table.gender"),
    },
    {
      key: "email",
      label: t("employee.table.email"),
    },
    {
      key: "joiningDate",
      label: t("employee.table.joiningDate"),
    },
    {
      key: "bloodGroup",
      label: t("employee.table.bloodGroup"),
    },
    {
      key: "active",
      label: t("common.table.status"),
    },
  ];

const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: handleEdit,
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
    }] : []),
  ]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t("apps.admission")}
        subTitle={t("employee.title")}
        actionButtons={
  canAdd ? [{ label: t('common.actions.new'), onClick: handleNew }] : []
}
        search={{
          placeholder: t("common.search"),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className=" ">
        <ContentTable
          columns={columns}
          data={filteredEmployees}
          actions={actions}
          loading={loading}
          renderCell={(key, row) => {
            // Handle status display
            if (key === "active" || key === "status") {
              const active =
                row.active === true ||
                row.active === "true" ||
                row.active === 1 ||
                row.status === true ||
                row.status === "true" ||
                row.status === 1;

              return (
                <span
                  className={`px-2 py-1 rounded-full text-xs ${
                    active
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {active
                    ? t("common.status.active")
                    : t("common.status.inactive")}
                </span>
              );
            }

            // Handle date formatting
            if (key === "joiningDate" || key === "JoiningDate") {
              const date = row.joiningDate || row.JoiningDate;
              return date ? new Date(date).toLocaleDateString() : "-";
            }

            return row[key] ?? "-";
          }}
        />
      </div>
    </>
  );
};

export default Employee;