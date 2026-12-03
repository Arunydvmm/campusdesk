import { createServerSupabaseClient } from '@/lib/supabase/server';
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

async function getResources() {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('resources')
    .select(`
      id,
      title,
      resource_type:resource_types(name),
      subject:subjects(name, code)
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('Error fetching resources:', error);
    return [];
  }

  return data || [];
}

export default async function NewQueryPage() {
  const resources = await getResources();

  return (
    <div className="p-8">
      <div className="mb-8">
        <Button asChild variant="outline" size="sm" className="mb-4">
          <Link href="/student/queries">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Queries
          </Link>
        </Button>
        <h1 className="text-3xl font-bold mb-2">Submit a Query</h1>
        <p className="text-muted-foreground">
          Ask a question or report an issue
        </p>
      </div>

      <Card className="p-6 max-w-3xl">
        <form action="/api/queries" method="POST" className="space-y-6">
          {/* Title */}
          <div>
            <Label htmlFor="title">Query Title *</Label>
            <Input
              id="title"
              name="title"
              required
              placeholder="Brief description of your query"
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category">Category *</Label>
            <Select id="category" name="category" required>
              <option value="">Select a category</option>
              <option value="resource_issue">Resource Issue</option>
              <option value="technical_support">Technical Support</option>
              <option value="content_request">Content Request</option>
              <option value="account_issue">Account Issue</option>
              <option value="general_inquiry">General Inquiry</option>
              <option value="feedback">Feedback</option>
            </Select>
          </div>

          {/* Priority */}
          <div>
            <Label htmlFor="priority">Priority *</Label>
            <Select id="priority" name="priority" required defaultValue="medium">
              <option value="low">Low - General question</option>
              <option value="medium">Medium - Standard issue</option>
              <option value="high">High - Urgent issue</option>
            </Select>
          </div>

          {/* Related Resource */}
          <div>
            <Label htmlFor="resource_id">Related Resource (Optional)</Label>
            <Select id="resource_id" name="resource_id">
              <option value="">None - General query</option>
              {resources.map((resource) => (
                <option key={resource.id} value={resource.id}>
                  {resource.title} - {resource.subject?.name || 'No subject'}
                </option>
              ))}
            </Select>
            <p className="text-sm text-muted-foreground mt-1">
              Select a resource if your query is related to a specific document
            </p>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              name="description"
              required
              rows={8}
              placeholder="Provide detailed information about your query. Include any relevant details, error messages, or steps to reproduce if applicable."
            />
            <p className="text-sm text-muted-foreground mt-1">
              The more details you provide, the faster we can help you
            </p>
          </div>

          {/* Contact Email */}
          <div>
            <Label htmlFor="contact_email">Contact Email (Optional)</Label>
            <Input
              id="contact_email"
              name="contact_email"
              type="email"
              placeholder="Alternative email for responses"
            />
            <p className="text-sm text-muted-foreground mt-1">
              We'll use your account email by default
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button type="submit">Submit Query</Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/student/queries">Cancel</Link>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
