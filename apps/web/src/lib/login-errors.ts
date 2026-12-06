export const loginErrors = {
  invalid:
    'Invalid email or password. Please check your credentials and try again.',
  limited: 'Too many sign-in attempts. Please wait before trying again.',
  origin:
    'This site address is not allowed to sign in. Open the configured website address or ask your administrator to allow this address.',
  unavailable: 'Sign-in is temporarily unavailable. Please try again.',
} as const;
export function loginError(code?: string) {
  return code && Object.hasOwn(loginErrors, code)
    ? loginErrors[code as keyof typeof loginErrors]
    : '';
}
