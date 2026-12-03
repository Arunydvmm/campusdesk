import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSession } from '@/lib/auth/session';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Plus, MessageSquare, Clock, CheckCircle, XCircle } from 'lucide-react';


// Force dynamic rendering
export const dynamic = 'force-dynamic'

async function getUserQueries(userId: string) {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('queries')
    .select(`
      *,
      resource:resources(title, id),
      query_responses(
        id,
        response,
        created_at,
        responder:profiles!query_responses_responder_id_fkey(full_name, role)
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching queries:', error);
    return [];
  }

  return data || [];
}

function getStatusInfo(status: string) {
  switch (status) {
    case 'pending':
      return {
        label: 'Pending',
        variant: 'secondary' as const,
        icon: Clock,
      };
    case 'in_progress':
      return {
        label: 'In Progress',
        variant: 'default' as const,
        icon: MessageSquare,
      };
    case 'resolved':
      return {
        label: 'Resolved',
        variant: 'default' as const,
        icon: CheckCircle,
      };
    case 'closed':
      return {
        label: 'Closed',
        variant: 'outline' as const,
        icon: XCircle,
      };
    default:
      return {
        label: status,
        variant: 'secondary' as const,
        icon: MessageSquare,
      };
  }
}

export default async function QueriesPage() {
  const session = await getSession();

  if (!session?.user?.id) {
    return <div>Please log in to view your queries.</div>;
  }

  const queries = await getUserQueries(session.user.id);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Queries</h1>
          <p className="text-muted-foreground">
            Ask questions and get help from admins
          </p>
        </div>
        <Button asChild>
          <Link href="/student/queries/new">
            <Plus className="w-4 h-4 mr-2" />
            New Query
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="p-4">
          <div className="text-2xl font-bold">
            {queries.filter((q) => q.status === 'pending').length}
          </div>
          <div className="text-sm text-muted-foreground">Pending</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">
            {queries.filter((q) => q.status === 'in_progress').length}
          </div>
          <div className="text-sm text-muted-foreground">In Progress</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">
            {queries.filter((q) => q.status === 'resolved').length}
          </div>
          <div className="text-sm text-muted-foreground">Resolved</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{queries.length}</div>
          <div className="text-sm text-muted-foreground">Total Queries</div>
        </Card>
      </div>

      {/* Queries List */}
      <div className="space-y-4">
        {queries.length === 0 ? (
          <Card className="p-12 text-center">
            <MessageSquare className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">You haven't submitted any queries yet.</p>
            <Button asChild>
              <Link href="/student/queries/new">
                <Plus className="w-4 h-4 mr-2" />
                Submit Your First Query
              </Link>
            </Button>
          </Card>
        ) : (
          queries.map((query) => {
            const statusInfo = getStatusInfo(query.status);
            const StatusIcon = statusInfo.icon;
            const responseCount = query.query_responses?.length || 0;

            return (
              <Card
                key={query.id}
                className="p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={statusInfo.variant}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusInfo.label}
                      </Badge>
                      <Badge variant="outline">{query.category}</Badge>
                      {query.priority === 'high' && (
                        <Badge variant="destructive">High Priority</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{query.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {query.description}
                    </p>
                    {query.resource && (
                      <p className="text-sm text-muted-foreground">
                        Related to:{' '}
                        <Link
                          href={`/resources/${query.resource.id}`}
                          className="text-primary hover:underline"
                        >
                          {query.resource.title}
                        </Link>
                      </p>
                    )}
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/student/queries/${query.id}`}>
                      View Details
                    </Link>
                  </Button>
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-4">
                    <span>
                      Submitted {new Date(query.created_at).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-4 h-4" />
                      {responseCount} {responseCount === 1 ? 'response' : 'responses'}
                    </span>
                  </div>
                  {query.updated_at !== query.created_at && (
                    <span>
                      Updated {new Date(query.updated_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
