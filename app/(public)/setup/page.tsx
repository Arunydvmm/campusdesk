'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'

export default function SetupPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string; email?: string } | null>(null)

  const createSuperAdmin = async () => {
    setLoading(true)
    setResult(null)

    try {
      const response = await fetch('/api/setup/superadmin', {
        method: 'POST',
      })

      const data = await response.json()
      setResult(data)
    } catch (error: any) {
      setResult({
        success: false,
        message: error.message || 'Failed to create super admin'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full shadow-xl">
        <CardHeader>
          <CardTitle className="text-3xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            CampusDesk Setup
          </CardTitle>
          <CardDescription>
            Initialize your super admin account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Prerequisites:</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Environment variables configured in Vercel</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>SUPER_ADMIN_EMAIL set</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>SUPER_ADMIN_PASSWORD set</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Supabase credentials configured</span>
              </li>
            </ul>
          </div>

          <Button 
            onClick={createSuperAdmin} 
            disabled={loading}
            size="lg"
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Creating Super Admin...
              </>
            ) : (
              'Create Super Admin'
            )}
          </Button>

          {result && (
            <div className={`p-4 rounded-lg border-2 ${
              result.success 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
                )}
                <div className="space-y-2">
                  <p className={`font-semibold ${
                    result.success ? 'text-green-900' : 'text-red-900'
                  }`}>
                    {result.success ? 'Success!' : 'Error'}
                  </p>
                  <p className={`text-sm ${
                    result.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {result.message}
                  </p>
                  {result.success && result.email && (
                    <div className="mt-4 space-y-2">
                      <p className="text-sm text-green-800 font-medium">
                        Login credentials:
                      </p>
                      <div className="bg-white/50 p-3 rounded border border-green-200 text-sm">
                        <p><strong>Email:</strong> {result.email}</p>
                        <p><strong>Password:</strong> (from SUPER_ADMIN_PASSWORD env variable)</p>
                        <p className="mt-2">
                          <strong>Login URL:</strong>{' '}
                          <a href="/superadmin" className="text-blue-600 hover:underline">
                            /superadmin
                          </a>
                        </p>
                      </div>
                      <Button asChild className="w-full mt-4">
                        <a href="/superadmin">Go to Super Admin Login</a>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="text-sm text-gray-500 space-y-2">
            <p><strong>Note:</strong> This setup only needs to be run once.</p>
            <p>If you've already created the super admin account, clicking the button again will just confirm it exists.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
