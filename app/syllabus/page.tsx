import { createServerSupabaseClient } from '@/lib/supabase/server';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

async function getSyllabi(filters: { university?: string; course?: string; semester?: string }) {
  try {
    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from('resources')
      .select(`
        *,
        resource_type:resource_types(name, icon),
        university:universities(name, short_name),
        course:courses(name, short_name),
        semester:semesters(semester_number, name),
        subject:subjects(name, code)
      `)
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (filters.university) query = query.eq('university_id', filters.university);
    if (filters.course) query = query.eq('course_id', filters.course);
    if (filters.semester) query = query.eq('semester_id', filters.semester);

    const { data, error } = await query;
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

async function getFilterOptions() {
  try {
    const supabase = await createServerSupabaseClient();
    const [universities, courses, semesters] = await Promise.allSettled([
      supabase.from('universities').select('id, name, short_name').eq('is_active', true),
      supabase.from('courses').select('id, name, short_name').eq('is_active', true),
      supabase.from('semesters').select('id, semester_number, name').order('semester_number'),
    ]);
    return {
      universities: universities.status === 'fulfilled' ? (universities.value.data || []) : [],
      courses: courses.status === 'fulfilled' ? (courses.value.data || []) : [],
      semesters: semesters.status === 'fulfilled' ? (semesters.value.data || []) : [],
    };
  } catch {
    return { universities: [], courses: [], semesters: [] };
  }
}

export default async function SyllabusPage({
  searchParams,
}: {
  searchParams: Promise<{ university?: string; course?: string; semester?: string }>;
}) {
  const sp = await searchParams;
  const [syllabi, filterOptions] = await Promise.all([
    getSyllabi(sp),
    getFilterOptions(),
  ]);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '32px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>📋 Syllabus</h1>
          <p style={{ color: '#64748b', fontSize: 15 }}>Download official syllabus for your course and semester</p>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Filters */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, marginBottom: 32, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
          <form method="get" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>University</label>
              <select name="university" defaultValue={sp.university || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Universities</option>
                {filterOptions.universities.map((uni: any) => (
                  <option key={uni.id} value={uni.id}>{uni.short_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Course</label>
              <select name="course" defaultValue={sp.course || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Courses</option>
                {filterOptions.courses.map((course: any) => (
                  <option key={course.id} value={course.id}>{course.short_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Semester</label>
              <select name="semester" defaultValue={sp.semester || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Semesters</option>
                {filterOptions.semesters.map((sem: any) => (
                  <option key={sem.id} value={sem.id}>{sem.name || `Semester ${sem.semester_number}`}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <button type="submit" style={{ flex: 1, padding: '10px 16px', borderRadius: 8, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', cursor: 'pointer' }}>
                Apply
              </button>
              <Link href="/syllabus" style={{ flex: 1, padding: '10px 16px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 14, border: 'none', textAlign: 'center', textDecoration: 'none', display: 'inline-block' }}>
                Clear
              </Link>
            </div>
          </form>
        </div>

        {/* Results */}
        {syllabi.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '64px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#374151', marginBottom: 8 }}>No syllabus found</h3>
            <p style={{ color: '#94a3b8', fontSize: 14 }}>Try different filters or check back later.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {syllabi.map((s: any) => (
              <div key={s.id} style={{ background: '#fff', borderRadius: 16, padding: 24, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    {s.university?.short_name && <span style={{ padding: '3px 10px', borderRadius: 999, background: '#eff6ff', color: '#3b82f6', fontSize: 12, fontWeight: 600 }}>{s.university.short_name}</span>}
                    {s.course?.short_name && <span style={{ padding: '3px 10px', borderRadius: 999, background: '#f0fdf4', color: '#16a34a', fontSize: 12, fontWeight: 600 }}>{s.course.short_name}</span>}
                    {s.semester?.name && <span style={{ padding: '3px 10px', borderRadius: 999, background: '#f5f3ff', color: '#7c3aed', fontSize: 12, fontWeight: 600 }}>{s.semester.name}</span>}
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>{s.title}</h3>
                  {s.description && <p style={{ fontSize: 13, color: '#64748b', marginBottom: 8, lineHeight: 1.6 }}>{s.description}</p>}
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{s.download_count || 0} downloads • {s.view_count || 0} views</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <Link href={`/resources/${s.id}`} style={{ padding: '8px 20px', borderRadius: 8, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 600, fontSize: 13, textDecoration: 'none', textAlign: 'center' }}>View</Link>
                  <a href={`/api/resources/${s.id}/download`} target="_blank" rel="noopener noreferrer" style={{ padding: '8px 20px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 13, textDecoration: 'none', textAlign: 'center' }}>Download</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
