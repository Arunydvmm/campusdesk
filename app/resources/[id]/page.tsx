import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import {

// Force dynamic rendering
export const dynamic = 'force-dynamic'

  Download,
  Eye,
  Bookmark,
  BookmarkCheck,
  Share2,
  Calendar,
  User,
  FileText,
} from 'lucide-react';

async function getResource(id: string) {
  const supabase = await createServerSupabaseClient();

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
    .eq('status', 'published')
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

async function checkUserBookmark(resourceId: string, userId: string | null) {
  if (!userId) return false;

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from('bookmarks')
    .select('id')
    .eq('resource_id', resourceId)
    .eq('user_id', userId)
    .single();

  return !!data;
}

async function incrementViewCount(resourceId: string) {
  const supabase = await createServerSupabaseClient();
  await supabase.rpc('increment_view_count', { resource_id: resourceId });
}

async function getRelatedResources(resource: any) {
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from('resources')
    .select(`
      id,
      title,
      description,
      resource_type:resource_types(name, icon),
      subject:subjects(name, code),
      download_count,
      view_count
    `)
    .eq('status', 'published')
    .eq('subject_id', resource.subject_id)
    .neq('id', resource.id)
    .order('view_count', { ascending: false })
    .limit(3);

  return data || [];
}

export default async function ResourceDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const resource = await getResource(params.id);

  if (!resource) {
    notFound();
  }

  const session = await getSession();
  const isBookmarked = await checkUserBookmark(params.id, session?.user?.id || null);
  const relatedResources = await getRelatedResources(resource);

  // Increment view count (async, don't await)
  incrementViewCount(params.id);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Card className="p-8">
            {/* Header */}
            <div className="mb-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge>{resource.resource_type?.name}</Badge>
                    {resource.year && <Badge variant="outline">Year {resource.year}</Badge>}
                  </div>
                  <h1 className="text-3xl font-bold mb-2">{resource.title}</h1>
                  <p className="text-muted-foreground">
                    {resource.subject?.name} ({resource.subject?.code})
                  </p>
                </div>
              </div>

              {/* Metadata */}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {new Date(resource.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  <span>{resource.download_count || 0} downloads</span>
                </div>
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  <span>{resource.view_count || 0} views</span>
                </div>
                {resource.uploaded_by && (
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    <span>{resource.uploaded_by.full_name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            {resource.description && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-3">Description</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {resource.description}
                </p>
              </div>
            )}

            {/* Tags */}
            {resource.tags && resource.tags.length > 0 && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-3">Tags</h2>
                <div className="flex flex-wrap gap-2">
                  {resource.tags.map((tag: string) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <a
                  href={`/api/resources/${resource.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download className="w-5 h-5 mr-2" />
                  Download
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a
                  href={resource.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Eye className="w-5 h-5 mr-2" />
                  Preview
                </a>
              </Button>
              {session?.user && (
                <form action={`/api/resources/${resource.id}/bookmark`} method="POST">
                  <Button size="lg" variant="outline" type="submit">
                    {isBookmarked ? (
                      <BookmarkCheck className="w-5 h-5 mr-2" />
                    ) : (
                      <Bookmark className="w-5 h-5 mr-2" />
                    )}
                    {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                  </Button>
                </form>
              )}
              <Button size="lg" variant="outline">
                <Share2 className="w-5 h-5 mr-2" />
                Share
              </Button>
            </div>
          </Card>

          {/* PDF Preview Placeholder */}
          {resource.file_url && (
            <Card className="p-8 mt-6">
              <h2 className="text-xl font-semibold mb-4">Preview</h2>
              <div className="bg-muted rounded-lg p-12 text-center">
                <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">
                  PDF preview will be available here
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Click the Preview button above to view the full document
                </p>
              </div>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Resource Info */}
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Resource Information</h3>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground">University:</span>
                <p className="font-medium">{resource.university?.name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Course:</span>
                <p className="font-medium">{resource.course?.name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Semester:</span>
                <p className="font-medium">{resource.semester?.name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Subject:</span>
                <p className="font-medium">
                  {resource.subject?.name} ({resource.subject?.code})
                </p>
              </div>
              {resource.file_size && (
                <div>
                  <span className="text-muted-foreground">File Size:</span>
                  <p className="font-medium">
                    {(resource.file_size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Related Resources */}
          {relatedResources.length > 0 && (
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Related Resources</h3>
              <div className="space-y-4">
                {relatedResources.map((related) => (
                  <Link
                    key={related.id}
                    href={`/resources/${related.id}`}
                    className="block hover:bg-muted rounded-lg p-3 transition-colors"
                  >
                    <h4 className="font-medium text-sm mb-1 line-clamp-2">
                      {related.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mb-2">
                      {related.subject?.name}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Download className="w-3 h-3" />
                        {related.download_count || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {related.view_count || 0}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {/* Report Issue */}
          <Card className="p-6">
            <h3 className="font-semibold mb-2">Report an Issue</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Found a problem with this resource? Let us know.
            </p>
            <Button variant="outline" size="sm" className="w-full">
              Report Issue
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
