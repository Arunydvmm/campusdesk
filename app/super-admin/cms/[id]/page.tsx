import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';


// Force dynamic rendering
export const dynamic = 'force-dynamic'

async function getCMSContent(id: string) {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('cms_content')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

export default async function EditCMSContentPage({
  params,
}: {
  params: { id: string };
}) {
  const content = await getCMSContent(params.id);

  if (!content) {
    notFound();
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <Button asChild variant="outline" size="sm" className="mb-4">
          <Link href="/super-admin/cms">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to CMS
          </Link>
        </Button>
        <h1 className="text-3xl font-bold mb-2">Edit Content</h1>
        <p className="text-muted-foreground">
          Update content for {content.page_type} page
        </p>
      </div>

      <Card className="p-6">
        <form action={`/api/cms/${content.id}`} method="POST" className="space-y-6">
          {/* Page Type */}
          <div>
            <Label htmlFor="page_type">Page Type</Label>
            <Select
              id="page_type"
              name="page_type"
              required
              defaultValue={content.page_type}
            >
              <option value="home">Home Page</option>
              <option value="about">About Us</option>
              <option value="contact">Contact</option>
              <option value="faq">FAQ</option>
              <option value="terms">Terms & Conditions</option>
              <option value="privacy">Privacy Policy</option>
            </Select>
          </div>

          {/* Section Key */}
          <div>
            <Label htmlFor="section_key">Section Key (optional)</Label>
            <Input
              id="section_key"
              name="section_key"
              placeholder="e.g., hero, features, testimonials"
              defaultValue={content.section_key || ''}
            />
            <p className="text-sm text-muted-foreground mt-1">
              Identifier for specific page sections
            </p>
          </div>

          {/* Title */}
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              required
              placeholder="Content title"
              defaultValue={content.title}
            />
          </div>

          {/* Content */}
          <div>
            <Label htmlFor="content">Content</Label>
            <Textarea
              id="content"
              name="content"
              rows={12}
              placeholder="Enter content (supports JSON for structured data)"
              defaultValue={
                typeof content.content === 'string'
                  ? content.content
                  : JSON.stringify(content.content, null, 2)
              }
            />
            <p className="text-sm text-muted-foreground mt-1">
              For structured content, use JSON format
            </p>
          </div>

          {/* Meta Title */}
          <div>
            <Label htmlFor="meta_title">Meta Title (SEO)</Label>
            <Input
              id="meta_title"
              name="meta_title"
              placeholder="SEO title for search engines"
              defaultValue={content.meta_title || ''}
            />
          </div>

          {/* Meta Description */}
          <div>
            <Label htmlFor="meta_description">Meta Description (SEO)</Label>
            <Textarea
              id="meta_description"
              name="meta_description"
              rows={3}
              placeholder="SEO description for search engines"
              defaultValue={content.meta_description || ''}
            />
          </div>

          {/* Published Status */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_published"
              name="is_published"
              defaultChecked={content.is_published}
              className="w-4 h-4"
            />
            <Label htmlFor="is_published" className="cursor-pointer">
              Publish this content
            </Label>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button type="submit">Save Changes</Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/super-admin/cms">Cancel</Link>
            </Button>
            <Button type="submit" name="action" value="delete" variant="destructive">
              Delete Content
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
