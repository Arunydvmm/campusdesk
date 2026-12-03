import { notFound } from 'next/navigation';
import { createServiceClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';
import Link from 'next/link';

// Force dynamic rendering
export const dynamic = 'force-dynamic'

async function getResource(id: string) {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('resources')
      .select(`
        *,
        resource_type:resource_types(name, icon, description),
        university:universities(name, short_name),
        course:courses(name, short_name),
        semester:semesters(semester_number, name),
        subject:subjects(name, code, description),
        uploaded_by:profiles!resources_uploaded_by_fkey(full_name, email)
      `)
      .eq('id', id)
      .single();
    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}

async function checkUserBookmark(resourceId: string, userId: string | null) {
  if (!userId) return false;
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('resource_id', resourceId)
      .eq('user_id', userId)
      .single();
    return !!data;
  } catch {
    return false;
  }
}

async function incrementViewCount(resourceId: string) {
  try {
    const supabase = createServiceClient();
    await supabase.rpc('increment_view_count', { resource_id: resourceId });
  } catch { /* non-critical */ }
}

async function getRelatedResources(resource: any) {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from('resources')
      .select(`id, title, description, resource_type:resource_types(name, icon), subject:subjects(name, code), download_count, view_count`)
      .eq('status', 'approved')
      .eq('is_published', true)
      .eq('subject_id', resource.subject_id)
      .neq('id', resource.id)
      .order('view_count', { ascending: false })
      .limit(3);
    return data || [];
  } catch {
    return [];
  }
}

export default async function ResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const resource = await getResource(id);

  if (!resource) {
    notFound();
  }

  let session: any = null;
  try { session = await getSession(); } catch { /* session unavailable */ }

  const isBookmarked = await checkUserBookmark(id, session?.user?.id || null);
  const relatedResources = await getRelatedResources(resource);

  // Increment view count (fire and forget)
  incrementViewCount(id);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 24 }}>

        {/* Main Content */}
        <div>
          <div style={{ background: '#fff', borderRadius: 20, padding: 32, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
            {/* Header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                {resource.resource_type?.name && (
                  <span style={{ padding: '4px 12px', borderRadius: 999, background: '#eff6ff', color: '#3b82f6', fontSize: 12, fontWeight: 700 }}>
                    {resource.resource_type.name}
                  </span>
                )}
                {resource.year && (
                  <span style={{ padding: '4px 12px', borderRadius: 999, background: '#f1f5f9', color: '#64748b', fontSize: 12, fontWeight: 700 }}>
                    Year {resource.year}
                  </span>
                )}
              </div>
              <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', marginBottom: 8, lineHeight: 1.3 }}>{resource.title}</h1>
              <p style={{ color: '#64748b', fontSize: 15 }}>
                {resource.subject?.name} {resource.subject?.code ? `(${resource.subject.code})` : ''}
              </p>
            </div>

            {/* Meta */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: 13, color: '#94a3b8', marginBottom: 24 }}>
              <span>📅 {new Date(resource.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              <span>⬇️ {resource.download_count || 0} downloads</span>
              <span>👁️ {resource.view_count || 0} views</span>
              {resource.uploaded_by?.full_name && <span>👤 {resource.uploaded_by.full_name}</span>}
            </div>

            {/* Description */}
            {resource.description && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Description</h2>
                <p style={{ color: '#64748b', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{resource.description}</p>
              </div>
            )}

            {/* Tags */}
            {resource.tags && resource.tags.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Tags</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {resource.tags.map((tag: string) => (
                    <span key={tag} style={{ padding: '4px 12px', borderRadius: 999, background: '#f1f5f9', color: '#475569', fontSize: 13, fontWeight: 600 }}>{tag}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              {resource.file_url && resource.file_url.startsWith('https://drive.google.com/uc?export=download') ? (
                <a
                  href={resource.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: '0 4px 20px rgba(37,99,235,0.3)' }}
                >
                  ⬇️ Download PDF
                </a>
              ) : resource.file_url && resource.file_url.startsWith('https://drive.google.com/file/d/') ? (
                <a
                  href={resource.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: '0 4px 20px rgba(37,99,235,0.3)' }}
                >
                  👁️ View PDF
                </a>
              ) : resource.file_url && resource.file_url.startsWith('https://drive.google.com') ? (
                <>
                  <a
                    href={resource.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: '#fff', color: '#1e293b', fontWeight: 700, fontSize: 15, textDecoration: 'none', border: '1.5px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
                  >
                    👁️ View PDF
                  </a>
                  <a
                    href={resource.file_url.replace('/view', '').replace('https://drive.google.com/file/d/', 'https://drive.google.com/uc?export=download&id=')}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: '0 4px 20px rgba(37,99,235,0.3)' }}
                  >
                    ⬇️ Download PDF
                  </a>
                </>
              ) : (
                <a
                  href={`/api/resources/${resource.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: '0 4px 20px rgba(37,99,235,0.3)' }}
                >
                  ⬇️ Download
                </a>
              )}
              {session?.user && (
                <form action={`/api/resources/${resource.id}/bookmark`} method="POST" style={{ display: 'inline' }}>
                  <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: '#fff', color: '#1e293b', fontWeight: 700, fontSize: 15, border: '1.5px solid #e2e8f0', cursor: 'pointer' }}>
                    {isBookmarked ? '🔖 Bookmarked' : '🔖 Bookmark'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* PDF Preview placeholder */}
          {resource.file_url && (
            <div style={{ background: '#fff', borderRadius: 20, padding: 32, border: '1.5px solid #f1f5f9', marginTop: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>Preview</h2>
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: '48px 24px', textAlign: 'center', border: '1.5px dashed #e2e8f0' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📄</div>
                <p style={{ color: '#64748b', fontSize: 14 }}>Click Preview above to open the full document</p>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Resource Info */}
          <div style={{ background: '#fff', borderRadius: 20, padding: 24, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>Resource Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              {resource.university?.name && (
                <div><span style={{ color: '#94a3b8' }}>University</span><p style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>{resource.university.name}</p></div>
              )}
              {resource.course?.name && (
                <div><span style={{ color: '#94a3b8' }}>Course</span><p style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>{resource.course.name}</p></div>
              )}
              {resource.semester?.name && (
                <div><span style={{ color: '#94a3b8' }}>Semester</span><p style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>{resource.semester.name}</p></div>
              )}
              {resource.subject?.name && (
                <div><span style={{ color: '#94a3b8' }}>Subject</span><p style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>{resource.subject.name} {resource.subject.code ? `(${resource.subject.code})` : ''}</p></div>
              )}
              {resource.file_size && (
                <div><span style={{ color: '#94a3b8' }}>File Size</span><p style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>{(resource.file_size / 1024 / 1024).toFixed(2)} MB</p></div>
              )}
            </div>
          </div>

          {/* Related Resources */}
          {relatedResources.length > 0 && (
            <div style={{ background: '#fff', borderRadius: 20, padding: 24, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>Related Resources</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {relatedResources.map((related: any) => (
                  <Link key={related.id} href={`/resources/${related.id}`} style={{ display: 'block', padding: 12, borderRadius: 10, background: '#f8fafc', textDecoration: 'none', border: '1px solid #f1f5f9' }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', marginBottom: 4, lineHeight: 1.4 }}>{related.title}</h4>
                    <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>{related.subject?.name}</p>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#94a3b8' }}>
                      <span>⬇️ {related.download_count || 0}</span>
                      <span>👁️ {related.view_count || 0}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Report */}
          <div style={{ background: '#fff', borderRadius: 20, padding: 24, border: '1.5px solid #f1f5f9' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Report an Issue</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16, lineHeight: 1.5 }}>Found a problem with this resource? Let us know.</p>
            <button style={{ width: '100%', padding: '10px 16px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 13, border: '1.5px solid #e2e8f0', cursor: 'pointer' }}>
              Report Issue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
