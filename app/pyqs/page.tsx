import { Suspense } from 'react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Download, Eye, Bookmark } from 'lucide-react';

async function getPYQs(searchParams: {
  university?: string;
  course?: string;
  semester?: string;
  subject?: string;
}) {
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from('resources')
    .select(`
      *,
      resource_type:resource_types(name, icon),
      university:universities(name, short_name),
      course:courses(name, short_name),
      semester:semesters(semester_number, name),
      subject:subjects(name, code)
    `)
    .eq('status', 'published')
    .eq('resource_types.name', 'Previous Year Questions')
    .order('created_at', { ascending: false });

  if (searchParams.university) {
    query = query.eq('university_id', searchParams.university);
  }
  if (searchParams.course) {
    query = query.eq('course_id', searchParams.course);
  }
  if (searchParams.semester) {
    query = query.eq('semester_id', searchParams.semester);
  }
  if (searchParams.subject) {
    query = query.eq('subject_id', searchParams.subject);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching PYQs:', error);
    return [];
  }

  return data || [];
}

async function getFilterOptions() {
  const supabase = await createServerSupabaseClient();

  const [universities, courses, semesters, subjects] = await Promise.all([
    supabase.from('universities').select('id, name, short_name').eq('is_active', true),
    supabase.from('courses').select('id, name, short_name').eq('is_active', true),
    supabase.from('semesters').select('id, semester_number, name').order('semester_number'),
    supabase.from('subjects').select('id, name, code').eq('is_active', true).order('name'),
  ]);

  return {
    universities: universities.data || [],
    courses: courses.data || [],
    semesters: semesters.data || [],
    subjects: subjects.data || [],
  };
}

export default async function PYQsPage({
  searchParams,
}: {
  searchParams: { university?: string; course?: string; semester?: string; subject?: string };
}) {
  const [pyqs, filterOptions] = await Promise.all([
    getPYQs(searchParams),
    getFilterOptions(),
  ]);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Previous Year Questions</h1>
        <p className="text-muted-foreground">
          Access previous year question papers to prepare for your exams
        </p>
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

          <div>
            <label className="block text-sm font-medium mb-2">Subject</label>
            <Select name="subject" defaultValue={searchParams.subject}>
              <option value="">All Subjects</option>
              {filterOptions.subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-4 flex gap-2">
            <Button type="submit">Apply Filters</Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/pyqs">Clear Filters</Link>
            </Button>
          </div>
        </form>
      </Card>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pyqs.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <p className="text-muted-foreground">No PYQs found matching your filters.</p>
          </div>
        ) : (
          pyqs.map((pyq) => (
            <Card key={pyq.id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-semibold mb-2 line-clamp-2">{pyq.title}</h3>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p>{pyq.subject?.name} ({pyq.subject?.code})</p>
                    <p>
                      {pyq.course?.short_name} - {pyq.semester?.name}
                    </p>
                    {pyq.year && <p>Year: {pyq.year}</p>}
                  </div>
                </div>
              </div>

              {pyq.description && (
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {pyq.description}
                </p>
              )}

              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                  {pyq.tags?.map((tag: string) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  {pyq.download_count || 0} downloads
                </span>
              </div>

              <div className="flex gap-2">
                <Button asChild className="flex-1" size="sm">
                  <Link href={`/resources/${pyq.id}`}>
                    <Eye className="w-4 h-4 mr-2" />
                    View
                  </Link>
                </Button>
                <Button variant="outline" size="sm">
                  <Bookmark className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
