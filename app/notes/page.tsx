import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Notes - CampusDesk',
  description: 'Browse and download study notes for AKTU courses',
}

export default async function NotesPage() {
  let notes: any[] = []
  let courses: any[] = []

  try {
    const supabase = await createClient()

    // Get Notes resource type
    const { data: notesType } = await supabase
      .from('resource_types')
      .select('id')
      .eq('slug', 'notes')
      .single()

    // Fetch published notes
    if (notesType?.id) {
      const { data } = await supabase
        .from('resources')
        .select(`
          *,
          resource_types (name),
          subjects (name, code),
          courses (name, code),
          semesters (name),
          academic_years (year)
        `)
        .eq('resource_type_id', notesType.id)
        .eq('is_published', true)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(20)
      notes = data || []
    }

    // Fetch courses for filtering
    const { data: coursesData } = await supabase
      .from('courses')
      .select('*')
      .eq('is_active', true)
      .order('display_order')
    courses = coursesData || []
  } catch {
    // DB unavailable — render empty state
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '32px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'linear-gradient(135deg,#60a5fa,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>
            📖
          </div>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>Study Notes</h1>
            <p style={{ color: '#64748b', fontSize: 15 }}>Comprehensive study materials for all subjects</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Filters */}
        {courses.length > 0 && (
          <div style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button style={{ padding: '6px 16px', borderRadius: 8, background: '#fff', border: '1.5px solid #e2e8f0', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
              All Courses
            </button>
            {courses.slice(0, 5).map((course) => (
              <button key={course.id} style={{ padding: '6px 16px', borderRadius: 8, background: 'transparent', border: '1.5px solid transparent', fontSize: 13, fontWeight: 600, color: '#64748b', cursor: 'pointer' }}>
                {course.code}
              </button>
            ))}
          </div>
        )}

        {/* Notes Grid */}
        {notes.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '64px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📖</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#374151', marginBottom: 8 }}>No notes available yet</h3>
            <p style={{ color: '#94a3b8', fontSize: 14 }}>Check back soon for new study materials</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {notes.map((note) => (
              <div key={note.id} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
                <div style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <span style={{ padding: '4px 12px', borderRadius: 999, background: '#eff6ff', color: '#3b82f6', fontSize: 12, fontWeight: 600 }}>
                      {(note.resource_types as any)?.name || 'Notes'}
                    </span>
                    <span style={{ padding: '4px 12px', borderRadius: 999, background: '#f1f5f9', color: '#64748b', fontSize: 12, fontWeight: 600 }}>
                      {(note.academic_years as any)?.year || 'N/A'}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 8, lineHeight: 1.4 }}>{note.title}</h3>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>
                    {(note.subjects as any)?.name || 'Subject'}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
                    {(note.subjects as any)?.code} • {(note.courses as any)?.code} • {(note.semesters as any)?.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>
                    <span>👁️ {note.view_count || 0}</span>
                    <span>⬇️ {note.download_count || 0}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Link href={`/resources/${note.id}`} style={{ flex: 1, padding: '8px 16px', borderRadius: 8, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 600, fontSize: 13, textDecoration: 'none', textAlign: 'center' }}>
                      View
                    </Link>
                    <a href={`/api/resources/${note.id}/download`} target="_blank" rel="noopener noreferrer" style={{ padding: '8px 16px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 13, textDecoration: 'none', textAlign: 'center' }}>
                      ⬇️
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Load More */}
        {notes.length >= 20 && (
          <div style={{ marginTop: 32, textAlign: 'center' }}>
            <button style={{ padding: '10px 24px', borderRadius: 8, background: '#fff', border: '1.5px solid #e2e8f0', fontSize: 14, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
              Load More Notes
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
