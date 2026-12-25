// What the two forms check themselves. There is no account behind them: these samples stand for the answer of a server.
export const SAMPLE_PHONE = '0900000123';
export const SAMPLE_CODE = '123456';
export const CODE_LENGTH = 6;
export const PASSWORD_LENGTH = 8;

/** `0900000123` from `0900 000 123` or `+84 900 000 123`; `undefined` when it is no Vietnamese mobile number. */
export function mobileNumber(text: string): string | undefined {
  const number = text.replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');
  return /^0[35789]\d{8}$/.test(number) ? number : undefined;
}

export function writtenNumber(number: string): string {
  return number.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
}
