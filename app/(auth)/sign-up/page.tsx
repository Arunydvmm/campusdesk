import { Metadata } from 'next'
import Link from 'next/link'
import { SignUpForm } from '@/components/auth/sign-up-form'
import { GraduationCap } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Sign Up - CampusDesk',
  description: 'Create a CampusDesk account',
}

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        {/* Logo and Header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center justify-center gap-2 text-blue-600">
            <GraduationCap className="h-12 w-12" />
            <span className="text-2xl font-bold">CampusDesk</span>
          </Link>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Already have an account?{' '}
            <Link href="/sign-in" className="font-medium text-blue-600 hover:text-blue-500">
              Sign in
            </Link>
          </p>
        </div>

        {/* Sign Up Form */}
        <div className="mt-8 rounded-lg bg-white px-4 py-8 shadow sm:px-10">
          <SignUpForm />
        </div>

        {/* Footer Links */}
        <div className="text-center text-sm text-gray-600">
          <Link href="/" className="hover:text-blue-600">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}
