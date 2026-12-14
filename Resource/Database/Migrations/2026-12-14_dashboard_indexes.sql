-- Indexes for the dashboard (shown right after login) and the appointment lists.
-- Each query filters by company and a date range; without these SQL Server scans
-- the whole table. Safe to run more than once. Run in off-peak hours on large tables.

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_emr_appointment_mf_CompanyId_AppointmentDate' AND object_id = OBJECT_ID('dbo.emr_appointment_mf'))
    CREATE NONCLUSTERED INDEX IX_emr_appointment_mf_CompanyId_AppointmentDate
        ON dbo.emr_appointment_mf (CompanyId, AppointmentDate) INCLUDE (PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_emr_appointment_mf_CompanyId_PatientId' AND object_id = OBJECT_ID('dbo.emr_appointment_mf'))
    CREATE NONCLUSTERED INDEX IX_emr_appointment_mf_CompanyId_PatientId
        ON dbo.emr_appointment_mf (CompanyId, PatientId) INCLUDE (AppointmentDate);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_emr_patient_bill_CompanyId_BillDate' AND object_id = OBJECT_ID('dbo.emr_patient_bill'))
    CREATE NONCLUSTERED INDEX IX_emr_patient_bill_CompanyId_BillDate
        ON dbo.emr_patient_bill (CompanyId, BillDate);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_emr_income_CompanyId_Date' AND object_id = OBJECT_ID('dbo.emr_income'))
    CREATE NONCLUSTERED INDEX IX_emr_income_CompanyId_Date
        ON dbo.emr_income (CompanyId, [Date]);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_emr_expense_CompanyId_Date' AND object_id = OBJECT_ID('dbo.emr_expense'))
    CREATE NONCLUSTERED INDEX IX_emr_expense_CompanyId_Date
        ON dbo.emr_expense (CompanyId, [Date]);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_pur_sale_mf_CompanyID_Date' AND object_id = OBJECT_ID('dbo.pur_sale_mf'))
    CREATE NONCLUSTERED INDEX IX_pur_sale_mf_CompanyID_Date
        ON dbo.pur_sale_mf (CompanyID, [Date]);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ipd_payment_CompanyId_PaymentDate' AND object_id = OBJECT_ID('dbo.ipd_payment'))
    CREATE NONCLUSTERED INDEX IX_ipd_payment_CompanyId_PaymentDate
        ON dbo.ipd_payment (CompanyId, PaymentDate);
GO
