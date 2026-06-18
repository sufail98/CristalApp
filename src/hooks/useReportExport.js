// src/hooks/useReportExport.js
import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { exportReportToExcel, createReportConfig } from '../utils/excelExport';
import { exportReportToPdf, createPdfReportConfig } from '../utils/pdfExport';
import { exportReportToCsv, createCsvReportConfig } from '../utils/csvExport';

const useReportExport = () => {
  const branchData = useSelector((state) => state.branch.branchData);

  const getCompanyInfo = useCallback(() => ({
    name: branchData?.branchName || branchData?.companyName || '',
    address: branchData?.address || '',
    phone: branchData?.phone || branchData?.mobile || '',
    email: branchData?.email || '',
  }), [branchData]);

  // ── EXCEL ──────────────────────────────────────────────────
  const exportAccountLedgerToExcel = useCallback((options) => {
    return exportReportToExcel(
      createReportConfig.accountLedger({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  const exportAccountGroupToExcel = useCallback((options) => {
    return exportReportToExcel(
      createReportConfig.accountGroup({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  const exportGenericToExcel = useCallback((options) => {
    return exportReportToExcel(
      createReportConfig.generic({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  // ── PDF ────────────────────────────────────────────────────
  const exportAccountLedgerToPdf = useCallback((options) => {
    return exportReportToPdf(
      createPdfReportConfig.accountLedger({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  const exportAccountGroupToPdf = useCallback((options) => {
    return exportReportToPdf(
      createPdfReportConfig.accountGroup({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  const exportGenericToPdf = useCallback((options) => {
    return exportReportToPdf(
      createPdfReportConfig.generic({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  // ── CSV ────────────────────────────────────────────────────
  const exportAccountLedgerToCsv = useCallback((options) => {
    return exportReportToCsv(
      createCsvReportConfig.accountLedger({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  const exportAccountGroupToCsv = useCallback((options) => {
    return exportReportToCsv(
      createCsvReportConfig.accountGroup({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  const exportGenericToCsv = useCallback((options) => {
    return exportReportToCsv(
      createCsvReportConfig.generic({ ...options, companyInfo: options.companyInfo || getCompanyInfo() })
    );
  }, [getCompanyInfo]);

  return {
    exportAccountLedgerToExcel,
    exportAccountGroupToExcel,
    exportGenericToExcel,
    exportAccountLedgerToPdf,
    exportAccountGroupToPdf,
    exportGenericToPdf,
    exportAccountLedgerToCsv,
    exportAccountGroupToCsv,
    exportGenericToCsv,
    getCompanyInfo,
  };
};

export default useReportExport;