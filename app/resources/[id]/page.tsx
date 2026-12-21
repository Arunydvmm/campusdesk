import { notFound } from 'next/navigation';
import { createServiceClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';
import Link from 'next/link';
import ReportIssueButton from '@/components/ReportIssueButton';
import { getManifest, manifestResourceById, manifestResources } from '@/lib/manifest';
import { getPreviewUrl } from '@/lib/utils';
import JsonLd from '@/components/JsonLd';
import ShareButtons from '@/components/ShareButtons';
import { AdSlot } from '@/components/AdSlot';
import type { Metadata } from 'next';

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online';

// Force dynamic rendering
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  try {
    const supabase = createServiceClient()
    const { data } = await supabase.from('resources').select('title,description').eq('id', id).single()
    if (data) {
      return {
        title: data.title,
        description: data.description || `Download ${data.title} — free study material for AKTU students.`,
        alternates: { canonical: `${BASE}/resources/${id}` },
        openGraph: {
          title: `${data.title} — CampusDeskAKTU`,
          description: data.description || `Free AKTU study material: ${data.title}`,
          type: 'article',
        },
      }
    }
    // DB fallback: catalog manifest
    const fb = manifestResourceById(await getManifest(), id)
    if (fb) {
      return {
        title: fb.title,
        description: fb.description || `Download ${fb.title} — free study material for AKTU students.`,
        alternates: { canonical: `${BASE}/resources/${id}` },
      }
    }
  } catch {}
  return {
    title: 'Resource — CampusDeskAKTU',
    description: 'Download study material for AKTU students.',
  }
}

async function getResource(id: string): Promise<any> {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('resources')
      .select(`
        *,
        resource_type:resource_types(name, icon, description, slug),
        university:universities(name, short_name),
        course:courses(name, short_name),
        semester:semesters(semester_number, name),
        subject:subjects(name, code, description),
        uploaded_by:profiles!resources_uploaded_by_fkey(full_name, email)
      `)
      .eq('id', id)
      .single();
    if (error || !data) {
      // DB unavailable → fall back to the public catalog manifest
      return manifestResourceById(await getManifest(), id);
    }
    return data;
  } catch {
    try {
      return manifestResourceById(await getManifest(), id);
    } catch {
      return null;
    }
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

// Preview URL helper lives in lib/utils (getPreviewUrl)

async function getRelatedResources(resource: any): Promise<any[]> {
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
    if (data && data.length > 0) return data;
    // DB unavailable/empty → related items from the catalog manifest
    const m = await getManifest();
    return manifestResources(m)
      .filter((r: any) => r.subject_id === resource.subject_id && r.id !== resource.id)
      .slice(0, 3) as any;
  } catch {
    try {
      const m = await getManifest();
      return manifestResources(m)
        .filter((r: any) => r.subject_id === resource.subject_id && r.id !== resource.id)
        .slice(0, 3) as any;
    } catch {
      return [];
    }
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

  const subjectName = (resource.subject as any)?.name;
  const courseName = (resource.course as any)?.name || (resource.course as any)?.short_name;
  const typeName = (resource.resource_type as any)?.name;
  const semNum = (resource.semester as any)?.semester_number;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif', padding: '32px 24px' }}>
      <JsonLd data={[
        {
          '@context': 'https://schema.org',
          '@type': 'DigitalDocument',
          name: resource.title,
          description: resource.description || `Free ${typeName || 'study'} material for AKTU students`,
          url: `${BASE}/resources/${id}`,
          inLanguage: 'en',
          isAccessibleForFree: true,
          ...(resource.file_url && !String(resource.file_url).startsWith('pending-') ? { contentUrl: resource.file_url } : {}),
          ...(resource.year ? { datePublished: resource.year } : {}),
          about: [subjectName, courseName, semNum ? `Semester ${semNum}` : null, 'AKTU', 'Dr. A.P.J. Abdul Kalam Technical University'].filter(Boolean),
          isPartOf: { '@type': 'WebSite', name: 'CampusDeskAKTU', url: BASE },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
            ...(typeName ? [{ '@type': 'ListItem' as const, position: 2, name: typeName, item: `${BASE}/${(resource.resource_type as any)?.slug || ''}` }] : []),
            { '@type': 'ListItem', position: typeName ? 3 : 2, name: resource.title, item: `${BASE}/resources/${id}` },
          ],
        },
      ]} />
      <style>{`
        @media(max-width:767px){
          .rd-grid{grid-template-columns:1fr !important}
          .rd-download{width:100% !important;min-height:56px !important;justify-content:center !important}
          .rd-h1{font-size:1.5rem !important}
        }
        @media(min-width:768px){
          .rd-grid{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}
        }
      `}</style>
      <div className="rd-grid" style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gap: 24 }}>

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
              {resource.file_url && !resource.file_url.startsWith('pending-') ? (
                <a
                  href={`/api/resources/${resource.id}/download`}
                  className="rd-download"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: '0 4px 20px rgba(37,99,235,0.3)', minHeight: 56 }}
                >
                  ⬇️ Download PDF
                </a>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: '#f1f5f9', color: '#94a3b8', fontWeight: 700, fontSize: 15 }}>
                  ⏳ File not available yet
                </span>
              )}
              {session?.user && (
                <form action={`/api/resources/${resource.id}/bookmark`} method="POST" style={{ display: 'inline' }}>
                  <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px', borderRadius: 12, background: '#fff', color: '#1e293b', fontWeight: 700, fontSize: 15, border: '1.5px solid #e2e8f0', cursor: 'pointer' }}>
                    {isBookmarked ? '🔖 Bookmarked' : '🔖 Bookmark'}
                  </button>
                </form>
              )}
            </div>

            {/* Share */}
            <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid #f1f5f9' }}>
              <ShareButtons url={`/resources/${resource.id}`} title={resource.title} />
            </div>
          </div>

          {/* PDF Preview */}
          {resource.file_url && !resource.file_url.startsWith('pending-') && getPreviewUrl(resource.file_url) && (
            <div style={{ background: '#fff', borderRadius: 20, padding: 32, border: '1.5px solid #f1f5f9', marginTop: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', margin: 0 }}>Preview</h2>
                <a href={getPreviewUrl(resource.file_url)!} target="_blank" rel="noopener noreferrer"
                  style={{ fontSize: 13, fontWeight: 700, color: '#3b82f6', textDecoration: 'none' }}>
                  Open in new tab ↗
                </a>
              </div>
              <iframe
                src={getPreviewUrl(resource.file_url)!}
                title={`Preview: ${resource.title}`}
                style={{ width: '100%', height: '75vh', minHeight: 480, border: '1.5px solid #e2e8f0', borderRadius: 12, background: '#f8fafc' }}
              />
              <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 10, textAlign: 'center' }}>
                Scroll inside the viewer to read · use Download PDF below to save the file
              </p>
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

          {/* Ad — resource_sidebar placement */}
          <AdSlot placement="resource_sidebar" maxWidth={340} />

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
            <ReportIssueButton resourceId={resource.id} resourceTitle={resource.title} />
          </div>
        </div>
      </div>

      {/* Ad — resource_bottom placement */}
      <div style={{ maxWidth: 900, margin: '32px auto 0', padding: '0 24px' }}>
        <AdSlot placement="resource_bottom" />
      </div>
    </div>
  );
}
