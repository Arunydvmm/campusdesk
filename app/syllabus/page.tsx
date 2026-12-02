import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Download, Eye, FileText } from 'lucide-react';

async function getSyllabi(searchParams: {
  university?: string;
  course?: string;
  semester?: string;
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
    .eq('resource_types.name', 'Syllabus')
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

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching syllabi:', error);
    return [];
  }

  return data || [];
}

async function getFilterOptions() {
  const supabase = await createServerSupabaseClient();

  const [universities, courses, semesters] = await Promise.all([
    supabase.from('universities').select('id, name, short_name').eq('is_active', true),
    supabase.from('courses').select('id, name, short_name').eq('is_active', true),
    supabase.from('semesters').select('id, semester_number, name').order('semester_number'),
  ]);

  return {
    universities: universities.data || [],
    courses: courses.data || [],
    semesters: semesters.data || [],
  };
}

export default async function SyllabusPage({
  searchParams,
}: {
  searchParams: { university?: string; course?: string; semester?: string };
}) {
  const [syllabi, filterOptions] = await Promise.all([
    getSyllabi(searchParams),
    getFilterOptions(),
  ]);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Syllabus</h1>
        <p className="text-muted-foreground">
          Download official syllabus documents for your course and semester
        </p>
      </div>

      {/* Filters */}
      <Card className="p-6 mb-8">
        <form method="get" className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

          <div className="md:col-span-3 flex gap-2">
            <Button type="submit">Apply Filters</Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/syllabus">Clear Filters</Link>
            </Button>
          </div>
        </form>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        {syllabi.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No syllabus documents found matching your filters.</p>
          </Card>
        ) : (
          syllabi.map((syllabus) => (
            <Card key={syllabus.id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge>{syllabus.university?.short_name}</Badge>
                    <Badge variant="outline">{syllabus.course?.short_name}</Badge>
                    <Badge variant="outline">{syllabus.semester?.name}</Badge>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{syllabus.title}</h3>
                  {syllabus.description && (
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {syllabus.description}
                    </p>
                  )}
                  {syllabus.subject && (
                    <p className="text-sm text-muted-foreground">
                      Subject: {syllabus.subject.name} ({syllabus.subject.code})
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                    <span>{syllabus.download_count || 0} downloads</span>
                    <span>{syllabus.view_count || 0} views</span>
                    {syllabus.year && <span>Academic Year: {syllabus.year}</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-2 ml-4">
                  <Button asChild size="sm">
                    <Link href={`/resources/${syllabus.id}`}>
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <a
                      href={`/api/resources/${syllabus.id}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </a>
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
