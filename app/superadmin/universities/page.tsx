import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Plus, Edit, Building2 } from 'lucide-react';


// Force dynamic rendering
export const dynamic = 'force-dynamic'

async function getUniversities() {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from('universities')
    .select(`
      *,
      courses:courses(count),
      resources:resources(count)
    `)
    .order('name');

  if (error) {
    console.error('Error fetching universities:', error);
    return [];
  }

  return data || [];
}

export default async function UniversitiesPage() {
  const universities = await getUniversities();

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Universities</h1>
          <p className="text-muted-foreground">
            Manage university information and settings
          </p>
        </div>
        <Button asChild>
          <Link href="/super-admin/universities/new">
            <Plus className="w-4 h-4 mr-2" />
            Add University
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {universities.map((university) => (
          <Card key={university.id} className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  <Badge variant={university.is_active ? 'default' : 'secondary'}>
                    {university.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <h3 className="font-semibold text-lg mb-1">{university.name}</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  {university.short_name}
                </p>
              </div>
            </div>

            {university.description && (
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {university.description}
              </p>
            )}

            {university.website_url && (
              <a
                href={university.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline mb-4 block"
              >
                Visit Website
              </a>
            )}

            <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
              <span>{university.courses?.[0]?.count || 0} courses</span>
              <span>{university.resources?.[0]?.count || 0} resources</span>
            </div>

            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link href={`/super-admin/universities/${university.id}`}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/super-admin/courses?university=${university.id}`}>
                  View Courses
                </Link>
              </Button>
            </div>
          </Card>
        ))}

        {universities.length === 0 && (
          <Card className="col-span-full p-12 text-center">
            <Building2 className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">No universities added yet.</p>
            <Button asChild>
              <Link href="/super-admin/universities/new">
                <Plus className="w-4 h-4 mr-2" />
                Add First University
              </Link>
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
