import type { ReportFormData, ReportFormErrors } from "./types";
import { isValidEmail } from "./validate-email";

export function validateReportForm(data: ReportFormData): ReportFormErrors {
  const errors: ReportFormErrors = {};

  if (!data.store_name.trim()) {
    errors.store_name = "請填寫店家名稱";
  }

  if (!data.old_address.trim()) {
    errors.old_address = "請填寫舊地址";
  }

  if (!data.new_address.trim()) {
    errors.new_address = "請填寫新地址";
  }

  if (!data.relocated_at) {
    errors.relocated_at = "請選擇搬遷日期";
  } else {
    const date = new Date(data.relocated_at);
    if (Number.isNaN(date.getTime())) {
      errors.relocated_at = "搬遷日期格式不正確";
    } else {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (date > today) {
        errors.relocated_at = "搬遷日期不能是未來日期";
      }
    }
  }

  if (data.reporter_email.trim() && !isValidEmail(data.reporter_email)) {
    errors.reporter_email = "Email 格式不正確";
  }

  return errors;
}

export function hasValidationErrors(errors: ReportFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
