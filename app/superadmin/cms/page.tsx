import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Plus, Edit, Eye, FileText, Info, Users } from 'lucide-react';


// Force dynamic rendering
export const dynamic = 'force-dynamic'

async function getCMSContent() {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('cms_content')
    .select(`
      *,
      updated_by:profiles!cms_content_updated_by_fkey(full_name)
    `)
    .order('updated_at', { ascending: false });

  if (error) {
    console.error('Error fetching CMS content:', error);
    return [];
  }

  return data || [];
}

export default async function CMSPage() {
  const content = await getCMSContent();

  const pageTypes = [
    { key: 'home', label: 'Home Page', icon: FileText },
    { key: 'about', label: 'About Us', icon: Info },
    { key: 'contact', label: 'Contact', icon: Users },
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Content Management</h1>
          <p className="text-muted-foreground">
            Manage website pages and content
          </p>
        </div>
        <Button asChild>
          <Link href="/super-admin/cms/new">
            <Plus className="w-4 h-4 mr-2" />
            New Content
          </Link>
        </Button>
      </div>

      {/* Page Types Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {pageTypes.map((type) => {
          const Icon = type.icon;
          const pageContent = content.filter((c) => c.page_type === type.key);
          const publishedCount = pageContent.filter((c) => c.is_published).length;

          return (
            <Card key={type.key} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <Icon className="w-8 h-8 text-primary" />
                <Badge variant={publishedCount > 0 ? 'default' : 'secondary'}>
                  {publishedCount} published
                </Badge>
              </div>
              <h3 className="font-semibold mb-2">{type.label}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {pageContent.length} total sections
              </p>
              <Button asChild variant="outline" className="w-full" size="sm">
                <Link href={`/super-admin/cms?page=${type.key}`}>
                  Manage Content
                </Link>
              </Button>
            </Card>
          );
        })}
      </div>

      {/* Content List */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-6">All Content</h2>
        <div className="space-y-4">
          {content.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No content created yet.</p>
              <Button asChild className="mt-4">
                <Link href="/super-admin/cms/new">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Content
                </Link>
              </Button>
            </div>
          ) : (
            content.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between p-4 border rounded-lg hover:bg-muted transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant={item.is_published ? 'default' : 'secondary'}>
                      {item.is_published ? 'Published' : 'Draft'}
                    </Badge>
                    <Badge variant="outline">{item.page_type}</Badge>
                    {item.section_key && (
                      <Badge variant="outline">{item.section_key}</Badge>
                    )}
                  </div>
                  <h3 className="font-semibold mb-1">{item.title}</h3>
                  {item.content && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {typeof item.content === 'string'
                        ? item.content
                        : JSON.stringify(item.content).substring(0, 150)}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                    <span>
                      Updated {new Date(item.updated_at).toLocaleDateString()}
                    </span>
                    {item.updated_by && <span>by {item.updated_by.full_name}</span>}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/super-admin/cms/${item.id}`}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Link>
                  </Button>
                  {item.is_published && (
                    <Button asChild variant="outline" size="sm">
                      <a href={`/${item.page_type}`} target="_blank">
                        <Eye className="w-4 h-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
