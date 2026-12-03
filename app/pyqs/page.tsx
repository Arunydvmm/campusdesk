import { createServerSupabaseClient } from '@/lib/supabase/server';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

async function getPYQs(filters: { university?: string; course?: string; semester?: string; subject?: string }) {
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
    if (filters.subject) query = query.eq('subject_id', filters.subject);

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
    const [universities, courses, semesters, subjects] = await Promise.allSettled([
      supabase.from('universities').select('id, name, short_name').eq('is_active', true),
      supabase.from('courses').select('id, name, short_name').eq('is_active', true),
      supabase.from('semesters').select('id, semester_number, name').order('semester_number'),
      supabase.from('subjects').select('id, name, code').eq('is_active', true).order('name'),
    ]);
    return {
      universities: universities.status === 'fulfilled' ? (universities.value.data || []) : [],
      courses: courses.status === 'fulfilled' ? (courses.value.data || []) : [],
      semesters: semesters.status === 'fulfilled' ? (semesters.value.data || []) : [],
      subjects: subjects.status === 'fulfilled' ? (subjects.value.data || []) : [],
    };
  } catch {
    return { universities: [], courses: [], semesters: [], subjects: [] };
  }
}

export default async function PYQsPage({
  searchParams,
}: {
  searchParams: Promise<{ university?: string; course?: string; semester?: string; subject?: string }>;
}) {
  const sp = await searchParams;
  const [pyqs, filterOptions] = await Promise.all([
    getPYQs(sp),
    getFilterOptions(),
  ]);

  const gradients = [
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#2563eb,#4f46e5)',
    'linear-gradient(135deg,#059669,#0d9488)',
    'linear-gradient(135deg,#f97316,#ef4444)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '32px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>❓ Previous Year Questions</h1>
          <p style={{ color: '#64748b', fontSize: 15 }}>Access last 10 years exam papers to ace your exams</p>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Filters */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, marginBottom: 32, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
          <form method="get" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>University</label>
              <select name="university" defaultValue={sp.university || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Universities</option>
                {filterOptions.universities.map((u: any) => <option key={u.id} value={u.id}>{u.short_name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Course</label>
              <select name="course" defaultValue={sp.course || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Courses</option>
                {filterOptions.courses.map((c: any) => <option key={c.id} value={c.id}>{c.short_name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Semester</label>
              <select name="semester" defaultValue={sp.semester || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Semesters</option>
                {filterOptions.semesters.map((s: any) => <option key={s.id} value={s.id}>{s.name || `Semester ${s.semester_number}`}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Subject</label>
              <select name="subject" defaultValue={sp.subject || ''} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 14, color: '#374151' }}>
                <option value="">All Subjects</option>
                {filterOptions.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <button type="submit" style={{ flex: 1, padding: '10px 16px', borderRadius: 8, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', cursor: 'pointer' }}>Apply</button>
              <Link href="/pyqs" style={{ flex: 1, padding: '10px 16px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 14, textDecoration: 'none', textAlign: 'center', display: 'inline-block' }}>Clear</Link>
            </div>
          </form>
        </div>

        {/* Results */}
        {pyqs.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '64px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>❓</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#374151', marginBottom: 8 }}>No PYQs found</h3>
            <p style={{ color: '#94a3b8', fontSize: 14 }}>Try different filters or check back later.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {pyqs.map((pyq: any, i: number) => (
              <div key={pyq.id} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
                <div style={{ height: 4, background: gradients[i % gradients.length] }} />
                <div style={{ padding: 20 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                    {pyq.course?.short_name && <span style={{ padding: '3px 10px', borderRadius: 999, background: '#eff6ff', color: '#3b82f6', fontSize: 12, fontWeight: 600 }}>{pyq.course.short_name}</span>}
                    {pyq.semester?.name && <span style={{ padding: '3px 10px', borderRadius: 999, background: '#f5f3ff', color: '#7c3aed', fontSize: 12, fontWeight: 600 }}>{pyq.semester.name}</span>}
                    {pyq.year && <span style={{ padding: '3px 10px', borderRadius: 999, background: '#fef9c3', color: '#a16207', fontSize: 12, fontWeight: 600 }}>{pyq.year}</span>}
                  </div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 6, lineHeight: 1.4 }}>{pyq.title}</h3>
                  {pyq.subject && <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>{pyq.subject.name} ({pyq.subject.code})</p>}
                  {pyq.description && <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12, lineHeight: 1.5 }}>{pyq.description}</p>}
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                    <Link href={`/resources/${pyq.id}`} style={{ flex: 1, padding: '8px 16px', borderRadius: 8, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 600, fontSize: 13, textDecoration: 'none', textAlign: 'center' }}>View</Link>
                    <a href={`/api/resources/${pyq.id}/download`} target="_blank" rel="noopener noreferrer" style={{ flex: 1, padding: '8px 16px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 13, textDecoration: 'none', textAlign: 'center' }}>Download</a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
