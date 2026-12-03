import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 

// Force dynamic rendering
export const dynamic = 'force-dynamic'

  Users, 
  FileText, 
  Download, 
  Eye, 
  CheckCircle, 
  Clock,
  TrendingUp,
  BookOpen
} from 'lucide-react';
import { AnalyticsCharts } from '@/components/analytics-charts';

async function getPlatformStats() {
  const supabase = await createServerSupabaseClient();

  const [
    totalUsers,
    totalResources,
    totalDownloads,
    totalViews,
    pendingApprovals,
    activeQueries,
    universities,
    courses,
  ] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('resources').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('resources').select('download_count'),
    supabase.from('resources').select('view_count'),
    supabase.from('approvals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('queries').select('id', { count: 'exact', head: true }).in('status', ['pending', 'in_progress']),
    supabase.from('universities').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('courses').select('id', { count: 'exact', head: true }).eq('is_active', true),
  ]);

  const totalDownloadsCount = totalDownloads.data?.reduce((sum, r) => sum + (r.download_count || 0), 0) || 0;
  const totalViewsCount = totalViews.data?.reduce((sum, r) => sum + (r.view_count || 0), 0) || 0;

  return {
    totalUsers: totalUsers.count || 0,
    totalResources: totalResources.count || 0,
    totalDownloads: totalDownloadsCount,
    totalViews: totalViewsCount,
    pendingApprovals: pendingApprovals.count || 0,
    activeQueries: activeQueries.count || 0,
    universities: universities.count || 0,
    courses: courses.count || 0,
  };
}

async function getResourcesByType() {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('resources')
    .select(`
      resource_type_id,
      resource_type:resource_types(name)
    `)
    .eq('status', 'published');

  if (error || !data) return [];

  const counts = data.reduce((acc: any, item) => {
    const typeName = item.resource_type?.name || 'Unknown';
    acc[typeName] = (acc[typeName] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(counts).map(([name, count]) => ({
    name,
    value: count,
  }));
}

async function getRecentActivity() {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('resources')
    .select(`
      id,
      title,
      created_at,
      resource_type:resource_types(name),
      uploaded_by:profiles!resources_uploaded_by_fkey(full_name)
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching recent activity:', error);
    return [];
  }

  return data || [];
}

async function getTopResources() {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('resources')
    .select(`
      id,
      title,
      download_count,
      view_count,
      resource_type:resource_types(name),
      subject:subjects(name, code)
    `)
    .eq('status', 'published')
    .order('download_count', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching top resources:', error);
    return [];
  }

  return data || [];
}

export default async function AnalyticsPage() {
  const [stats, resourcesByType, recentActivity, topResources] = await Promise.all([
    getPlatformStats(),
    getResourcesByType(),
    getRecentActivity(),
    getTopResources(),
  ]);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Analytics & Insights</h1>
        <p className="text-muted-foreground">
          Platform statistics and performance metrics
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <Users className="w-8 h-8 text-blue-600" />
            <Badge variant="secondary">
              <TrendingUp className="w-3 h-3 mr-1" />
              Active
            </Badge>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.totalUsers}</div>
          <div className="text-sm text-muted-foreground">Total Users</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <FileText className="w-8 h-8 text-green-600" />
            <Badge variant="secondary">Published</Badge>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.totalResources}</div>
          <div className="text-sm text-muted-foreground">Resources</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <Download className="w-8 h-8 text-purple-600" />
            <Badge variant="secondary">Total</Badge>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.totalDownloads.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Downloads</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <Eye className="w-8 h-8 text-orange-600" />
            <Badge variant="secondary">Total</Badge>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.totalViews.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Page Views</div>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-6 h-6 text-yellow-600" />
            <Badge variant="outline">{stats.pendingApprovals}</Badge>
          </div>
          <div className="text-sm font-medium">Pending Approvals</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-6 h-6 text-green-600" />
            <Badge variant="outline">{stats.activeQueries}</Badge>
          </div>
          <div className="text-sm font-medium">Active Queries</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <BookOpen className="w-6 h-6 text-blue-600" />
            <Badge variant="outline">{stats.universities}</Badge>
          </div>
          <div className="text-sm font-medium">Universities</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <FileText className="w-6 h-6 text-purple-600" />
            <Badge variant="outline">{stats.courses}</Badge>
          </div>
          <div className="text-sm font-medium">Active Courses</div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <AnalyticsCharts resourcesByType={resourcesByType} />
      </div>

      {/* Top Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-6">Top Downloaded Resources</h2>
          <div className="space-y-4">
            {topResources.slice(0, 5).map((resource, index) => (
              <div
                key={resource.id}
                className="flex items-start justify-between p-3 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg font-bold text-muted-foreground">
                      #{index + 1}
                    </span>
                    <h3 className="font-medium text-sm line-clamp-1">
                      {resource.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{resource.subject?.name}</span>
                    <span>•</span>
                    <span>{resource.resource_type?.name}</span>
                  </div>
                </div>
                <div className="text-right ml-4">
                  <div className="font-semibold">{resource.download_count || 0}</div>
                  <div className="text-xs text-muted-foreground">downloads</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-6">Recent Activity</h2>
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 p-3 border rounded-lg"
              >
                <FileText className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm line-clamp-1 mb-1">
                    {activity.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{activity.resource_type?.name}</span>
                    <span>•</span>
                    <span>{activity.uploaded_by?.full_name}</span>
                    <span>•</span>
                    <span>
                      {new Date(activity.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
