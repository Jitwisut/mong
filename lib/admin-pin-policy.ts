export const ADMIN_PIN_MIN_LENGTH = 6;
export const ADMIN_PIN_MAX_LENGTH = 12;

export const ADMIN_PIN_RESET_DEFAULT_TTL_MINUTES = 60;
export const ADMIN_PIN_RESET_MIN_TTL_MINUTES = 5;
export const ADMIN_PIN_RESET_MAX_TTL_MINUTES = 24 * 60;

export const ADMIN_PIN_RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

function isSequentialDigits(pin: string): boolean {
  let ascending = true;
  let descending = true;

  for (let index = 1; index < pin.length; index += 1) {
    const diff = pin.charCodeAt(index) - pin.charCodeAt(index - 1);
    if (diff !== 1) ascending = false;
    if (diff !== -1) descending = false;
  }

  return ascending || descending;
}

export function validateNewAdminPin(pin: string): { ok: true } | { ok: false; message: string } {
  if (!/^\d+$/.test(pin)) {
    return { ok: false, message: "รหัส PIN ต้องเป็นตัวเลข 0–9 เท่านั้น" };
  }

  if (pin.length < ADMIN_PIN_MIN_LENGTH || pin.length > ADMIN_PIN_MAX_LENGTH) {
    return {
      ok: false,
      message: `รหัส PIN ต้องมีความยาว ${ADMIN_PIN_MIN_LENGTH}–${ADMIN_PIN_MAX_LENGTH} หลัก`,
    };
  }

  if (/^(\d)\1+$/.test(pin) || isSequentialDigits(pin)) {
    return {
      ok: false,
      message: "กรุณาหลีกเลี่ยงตัวเลขที่เดาง่าย เช่น ตัวเลขซ้ำกันหรือเรียงลำดับ (เช่น 111111 หรือ 123456)",
    };
  }

  return { ok: true };
}

export function normalizeResetTtlMinutes(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return ADMIN_PIN_RESET_DEFAULT_TTL_MINUTES;
  }

  const rounded = Math.trunc(value);
  if (rounded < ADMIN_PIN_RESET_MIN_TTL_MINUTES) {
    return ADMIN_PIN_RESET_MIN_TTL_MINUTES;
  }
  if (rounded > ADMIN_PIN_RESET_MAX_TTL_MINUTES) {
    return ADMIN_PIN_RESET_MAX_TTL_MINUTES;
  }

  return rounded;
}
