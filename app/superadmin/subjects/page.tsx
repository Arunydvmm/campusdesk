import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import Link from 'next/link';
import { Plus, Edit, BookOpen } from 'lucide-react';

async function getSubjects(filters: {
  university?: string;
  course?: string;
  semester?: string;
}) {
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from('subjects')
    .select(`
      *,
      university:universities(name, short_name),
      course:courses(name, short_name),
      semester:semesters(name, semester_number),
      resources:resources(count)
    `)
    .order('name');

  if (filters.university) {
    query = query.eq('university_id', filters.university);
  }
  if (filters.course) {
    query = query.eq('course_id', filters.course);
  }
  if (filters.semester) {
    query = query.eq('semester_id', filters.semester);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching subjects:', error);
    return [];
  }

  return data || [];
}

async function getFilterOptions() {
  const supabase = await createServerSupabaseClient();

  const [universities, courses, semesters] = await Promise.all([
    supabase.from('universities').select('id, name, short_name').eq('is_active', true),
    supabase.from('courses').select('id, name, short_name').eq('is_active', true),
    supabase.from('semesters').select('id, name, semester_number').order('semester_number'),
  ]);

  return {
    universities: universities.data || [],
    courses: courses.data || [],
    semesters: semesters.data || [],
  };
}

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: { university?: string; course?: string; semester?: string };
}) {
  const [subjects, filterOptions] = await Promise.all([
    getSubjects(searchParams),
    getFilterOptions(),
  ]);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Subjects</h1>
          <p className="text-muted-foreground">
            Manage subject information and assignments
          </p>
        </div>
        <Button asChild>
          <Link href="/super-admin/subjects/new">
            <Plus className="w-4 h-4 mr-2" />
            Add Subject
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-6 mb-8">
        <form method="get" className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">University</label>
            <Select name="university" defaultValue={searchParams.university}>
              <option value="">All Universities</option>
              {filterOptions.universities.map((uni) => (
                <option key={uni.id} value={uni.id}>
                  {uni.short_name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Course</label>
            <Select name="course" defaultValue={searchParams.course}>
              <option value="">All Courses</option>
              {filterOptions.courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.short_name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Semester</label>
            <Select name="semester" defaultValue={searchParams.semester}>
              <option value="">All Semesters</option>
              {filterOptions.semesters.map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-end gap-2">
            <Button type="submit" className="flex-1">
              Apply
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/super-admin/subjects">Clear</Link>
            </Button>
          </div>
        </form>
      </Card>

      {/* Subjects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((subject) => (
          <Card key={subject.id} className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen className="w-5 h-5 text-primary" />
                  <Badge variant={subject.is_active ? 'default' : 'secondary'}>
                    {subject.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <h3 className="font-semibold text-lg mb-1">{subject.name}</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  Code: {subject.code}
                </p>
              </div>
            </div>

            {subject.description && (
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {subject.description}
              </p>
            )}

            <div className="space-y-1 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">University:</span>
                <span className="font-medium">{subject.university?.short_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Course:</span>
                <span className="font-medium">{subject.course?.short_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Semester:</span>
                <span className="font-medium">{subject.semester?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Credits:</span>
                <span className="font-medium">{subject.credits || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Resources:</span>
                <span className="font-medium">
                  {subject.resources?.[0]?.count || 0}
                </span>
              </div>
            </div>

            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={`/super-admin/subjects/${subject.id}`}>
                <Edit className="w-4 h-4 mr-2" />
                Edit Subject
              </Link>
            </Button>
          </Card>
        ))}

        {subjects.length === 0 && (
          <Card className="col-span-full p-12 text-center">
            <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">
              {Object.keys(searchParams).length > 0
                ? 'No subjects found matching your filters.'
                : 'No subjects added yet.'}
            </p>
            <Button asChild>
              <Link href="/super-admin/subjects/new">
                <Plus className="w-4 h-4 mr-2" />
                Add Subject
              </Link>
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
