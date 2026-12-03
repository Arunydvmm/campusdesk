import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BookOpen, Download, Eye } from 'lucide-react'
import Link from 'next/link'


// Force dynamic rendering
export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Notes - CampusDesk',
  description: 'Browse and download study notes for AKTU courses',
}

export default async function NotesPage() {
  const supabase = await createClient()

  // Get Notes resource type
  const { data: notesType } = await supabase
    .from('resource_types')
    .select('id')
    .eq('slug', 'notes')
    .single()

  // Fetch published notes
  const { data: notes } = await supabase
    .from('resources')
    .select(`
      *,
      resource_types (name),
      subjects (name, code),
      courses (name, code),
      semesters (name),
      academic_years (year)
    `)
    .eq('resource_type_id', notesType?.id || '')
    .eq('is_published', true)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(20)

  // Fetch courses for filtering
  const { data: courses } = await supabase
    .from('courses')
    .select('*')
    .eq('is_active', true)
    .order('display_order')

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="rounded-lg bg-blue-100 p-3">
              <BookOpen className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Study Notes</h1>
              <p className="text-gray-600">
                Comprehensive study materials for all subjects
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Filters */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm">
              All Courses
            </Button>
            {courses?.slice(0, 5).map((course) => (
              <Button key={course.id} variant="ghost" size="sm">
                {course.code}
              </Button>
            ))}
          </div>
        </div>

        {/* Notes Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {notes && notes.length > 0 ? (
            notes.map((note) => (
              <Card key={note.id} className="transition-all hover:shadow-lg">
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="default">{(note.resource_types as any)?.name}</Badge>
                    <Badge variant="outline">{(note.academic_years as any)?.year || 'N/A'}</Badge>
                  </div>
                  <CardTitle className="line-clamp-2">{note.title}</CardTitle>
                  <CardDescription>
                    <div className="text-sm font-medium text-gray-900">
                      {(note.subjects as any)?.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {(note.subjects as any)?.code} • {(note.courses as any)?.code} • {(note.semesters as any)?.name}
                    </div>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        {note.view_count || 0}
                      </div>
                      <div className="flex items-center gap-1">
                        <Download className="h-4 w-4" />
                        {note.download_count || 0}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/resources/${note.id}`} className="flex-1">
                      <Button size="sm" className="w-full">
                        View
                      </Button>
                    </Link>
                    <Button size="sm" variant="outline">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notes available yet</h3>
              <p className="text-gray-600">Check back soon for new study materials</p>
            </div>
          )}
        </div>

        {/* Load More */}
        {notes && notes.length >= 20 && (
          <div className="mt-8 text-center">
            <Button variant="outline">Load More Notes</Button>
          </div>
        )}
      </div>
    </div>
  )
}
