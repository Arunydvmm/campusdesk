import { createClient } from '@/lib/supabase/server'
import { ResourceUploadForm } from '@/components/admin/resource-upload-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'


// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function UploadResourcePage() {
  const supabase = await createClient()

  // Fetch academic structure data
  const [
    { data: universities },
    { data: resourceTypes },
    { data: academicYears },
  ] = await Promise.all([
    supabase.from('universities').select('*').eq('is_active', true).order('display_order'),
    supabase.from('resource_types').select('*').eq('is_active', true).order('display_order'),
    supabase.from('academic_years').select('*').order('year', { ascending: false }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Upload Resource</h2>
        <p className="text-gray-600">
          Upload a new academic resource for student access
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resource Information</CardTitle>
          <CardDescription>
            Fill in the details and upload your resource file. All submissions require Super Admin approval before publishing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResourceUploadForm
            universities={universities || []}
            resourceTypes={resourceTypes || []}
            academicYears={academicYears || []}
          />
        </CardContent>
      </Card>
    </div>
  )
}
