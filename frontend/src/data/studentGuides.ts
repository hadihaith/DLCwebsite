// Study plans for each CBA major, hosted on Google Drive.
export interface StudentGuide {
  major: string
  arabic: string
  driveId: string
}

export const STUDENT_GUIDES: Record<string, StudentGuide[]> = {
  '2025': [
    { major: 'Accounting', arabic: 'المحاسبة', driveId: '1tqPPjTgJyxk_pyhx5SWHfwWTNnuSsf0g' },
    { major: 'Economics', arabic: 'الاقتصاد', driveId: '1uCxk6tg1DpTBhzWG4Dej5vGbo__SBmPZ' },
    { major: 'Finance & Financial Institutions', arabic: 'التمويل والمنشآت المالية', driveId: '1_UmQ2BwcrABtgYOIG-qVKmJxD0S099yA' },
    { major: 'Information Systems Management', arabic: 'نظم المعلومات', driveId: '1KtUsdcfd5kHnDvVrvj3S54sG_DRiekYu' },
    { major: 'Management', arabic: 'الادارة', driveId: '1iiJQGxDt609ZvtdyVS7qeRgFYQX9smfq' },
    { major: 'Marketing', arabic: 'التسويق', driveId: '1_emotOjnlXXxMMOCZXkuniinLct2SQJs' },
    { major: 'Operations Management & Supply Chain', arabic: 'ادارة العمليات وسلسلة الامدادات', driveId: '1u8e3ovjp-8KXM1m9cwER--U0WW2iGICj' },
    { major: 'Public Administration', arabic: 'الادارة العامه', driveId: '1W_D0FPwy9a08xtg5_amD__qBAusxjcZD' },
  ],
  '2024': [
    { major: 'Accounting', arabic: 'المحاسبة', driveId: '1m34Rpp1cDsVgLPqDk1h9ys66ChQ3WxYx' },
    { major: 'Economics', arabic: 'الاقتصاد', driveId: '1ydN5ZCdIA8XXwEZDC-_sikMZYU2PcFr8' },
    { major: 'Finance & Financial Institutions', arabic: 'التمويل والمنشآت المالية', driveId: '1wtArpekA6YVFJpCiMurdUgk-q1Tv0oqD' },
    { major: 'Management', arabic: 'الادارة', driveId: '1OX-YpB0ZaX1uH8NoKCCGTOHR7EErXFg2' },
    { major: 'Marketing', arabic: 'التسويق', driveId: '1fj9E_6rbGzgfFnRBdhuVx29aLdzBz5ba' },
    { major: 'Operations Management & Supply Chain', arabic: 'ادارة العمليات وسلسلة الامدادات', driveId: '1P_Xad-CX_E1ztf9EkZ_mI2la_OXyOic5' },
    { major: 'Public Administration', arabic: 'الادارة العامه', driveId: '11QoBKNF3iJz25rRKExSaGFDpDQmBL5Pw' },
  ],
  '2023': [
    { major: 'Accounting', arabic: 'المحاسبة', driveId: '1VynuiD99Oo0Hm51RE8Gwnjj7MYVxeq0w' },
    { major: 'Economics', arabic: 'الاقتصاد', driveId: '1x19PYd7PMwMOMJIpb4kCfjucRHGzmQ14' },
    { major: 'Finance & Financial Institutions', arabic: 'التمويل و المنشآت الماليه', driveId: '1ohcceBnBC48cHOfA-YLMRETWC7sVpRqb' },
    { major: 'Information Systems Management', arabic: 'نظم المعلومات الادارية', driveId: '1lakt3HdGxPv4cVSxvgOEMg6D25i2L3Zl' },
    { major: 'Management', arabic: 'الادارة', driveId: '198SS0XmI0VsJUf_2sisrCkNfEuKFeGw_' },
    { major: 'Marketing', arabic: 'التسويق', driveId: '1iTukxKgAfGcepcYi4yHpIrFEdjGOuFZn' },
    { major: 'Operations Management & Supply Chain', arabic: 'ادارة العمليات وسلسلة الامدادات', driveId: '1DtKEq9C0J3Gv2KNbQPSaZYLzsFpYAxCG' },
    { major: 'Public Administration', arabic: 'الادارة العامه', driveId: '1I675DMORINOxrUENdvo8FvKJNO2na5OS' },
  ],
}

// Drive's direct download link: the file downloads without leaving the page.
export const driveDownloadUrl = (id: string) => `https://drive.google.com/uc?export=download&id=${id}`
export const drivePreviewUrl = (id: string) => `https://drive.google.com/file/d/${id}/preview`
