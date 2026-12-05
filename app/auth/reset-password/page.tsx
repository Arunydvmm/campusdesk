import { redirect } from 'next/navigation'

// Legacy path — password reset emails now point to /reset-password.
// Keep this route so older links don't 404.
export default function LegacyResetPasswordPage() {
  redirect('/reset-password')
}
