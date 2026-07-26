// 輕量防灌水：honeypot 隱藏欄位 + 最短填寫時間。
// 一般使用者看不到 honeypot 欄位、也不可能在極短時間內填完表單，
// 機器人通常會兩者都中招，因此不需要額外的驗證服務。
export const MIN_SUBMIT_MS = 2000;

export function isLikelySpam(honeypotValue: string, formOpenedAt: number): boolean {
  if (honeypotValue.trim() !== "") return true;
  if (Date.now() - formOpenedAt < MIN_SUBMIT_MS) return true;
  return false;
}
