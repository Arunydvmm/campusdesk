import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BookOpen, FileQuestion, CheckCircle, BookMarked, ClipboardList, FlaskConical, GraduationCap, Search, ArrowRight, Download, Users, TrendingUp } from 'lucide-react'
import Link from 'next/link'


// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()

  // Fetch resource types
  const { data: resourceTypes } = await supabase
    .from('resource_types')
    .select('*')
    .eq('is_active', true)
    .order('display_order')
    .limit(6)

  // Fetch recent resources
  const { data: recentResources } = await supabase
    .from('resources')
    .select(`
      *,
      resource_types (name, slug),
      subjects (name, code),
      courses (name, code)
    `)
    .eq('is_published', true)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(6)

  // Fetch courses
  const { data: courses } = await supabase
    .from('courses')
    .select('*, universities(name)')
    .eq('is_active', true)
    .order('display_order')
    .limit(3)

  const iconMap: Record<string, any> = {
    BookOpen,
    FileQuestion,
    CheckCircle,
    BookMarked,
    ClipboardList,
    FlaskConical,
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        {/* Animated background pattern */}
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 h-72 w-72 rounded-full bg-blue-400/30 blur-3xl float" />
          <div className="absolute bottom-20 right-20 h-96 w-96 rounded-full bg-indigo-400/30 blur-3xl float" style={{animationDelay: '1s'}} />
        </div>
        
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mb-6 flex justify-center">
              <div className="rounded-full bg-white/10 p-6 backdrop-blur-sm float">
                <GraduationCap className="h-16 w-16" />
              </div>
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Excel in Your Academics
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-xl text-blue-100">
              Access quality notes, previous year questions, solved papers, and all the resources you need for AKTU courses
            </p>
            
            {/* Search Bar */}
            <div className="mx-auto max-w-2xl">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search for notes, subjects, courses..."
                    className="w-full rounded-lg border-0 py-3 pl-10 pr-4 text-gray-900 placeholder-gray-500 shadow-lg focus:ring-2 focus:ring-white"
                  />
                </div>
                <Button size="lg" variant="secondary" className="shadow-lg btn-glow">
                  Search
                </Button>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Button size="lg" className="shadow-lg btn-glow" asChild>
                <Link href="/notes">
                  <BookOpen className="mr-2 h-5 w-5" />
                  Browse Notes
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="bg-white/10 text-white shadow-lg hover:bg-white/20 backdrop-blur-sm" asChild>
                <Link href="/pyqs">
                  <FileQuestion className="mr-2 h-5 w-5" />
                  View PYQs
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Resource Types */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-gray-900">Explore Resources</h2>
            <p className="mt-4 text-lg text-gray-600">
              Everything you need to succeed in your studies
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resourceTypes?.map((type) => {
              const Icon = iconMap[type.icon || 'BookOpen'] || BookOpen
              return (
                <Link href={`/${type.slug}`} key={type.id}>
                  <Card className="h-full card-hover border-2 hover:border-blue-400 shadow-lg">
                    <CardHeader>
                      <div className="mb-4 inline-flex rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 p-4 text-white shadow-lg">
                        <Icon className="h-8 w-8" />
                      </div>
                      <CardTitle className="text-xl">{type.name}</CardTitle>
                      <CardDescription className="text-base">{type.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Courses */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-gray-900">Popular Courses</h2>
            <p className="mt-4 text-lg text-gray-600">
              Select your course to access study materials
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses?.map((course) => (
              <Link href={`/courses/${course.code?.toLowerCase()}`} key={course.id}>
                <Card className="h-full card-hover border-2 hover:border-indigo-400 overflow-hidden shadow-lg">
                  <div className="h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      {course.code}
                    </CardTitle>
                    <CardDescription>
                      <div className="text-base font-semibold text-gray-900 mt-2">{course.name}</div>
                      <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                        <GraduationCap className="h-4 w-4" />
                        {(course.universities as any)?.name}
                      </div>
                      <div className="mt-2 inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800">
                        {course.duration_years} years
                      </div>
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Resources */}
      {recentResources && recentResources.length > 0 && (
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 text-center">
              <h2 className="text-3xl font-bold text-gray-900">Recently Added</h2>
              <p className="mt-4 text-lg text-gray-600">
                Latest study materials uploaded by our team
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentResources.map((resource) => (
                <Card key={resource.id} className="transition-all hover:shadow-lg">
                  <CardHeader>
                    <div className="mb-2">
                      <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                        {(resource.resource_types as any)?.name}
                      </span>
                    </div>
                    <CardTitle className="line-clamp-2 text-lg">{resource.title}</CardTitle>
                    <CardDescription>
                      <div className="text-sm">
                        {(resource.subjects as any)?.name} ({(resource.subjects as any)?.code})
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        {(resource.courses as any)?.name}
                      </div>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" size="sm" className="w-full" asChild>
                      <Link href={`/resources/${resource.id}`}>View Resource</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Features */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Why Choose CampusDesk?
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Everything you need to succeed in your studies
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="text-center group">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg group-hover:shadow-xl transition-all group-hover:scale-110">
                <BookOpen className="h-10 w-10" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Quality Content</h3>
              <p className="text-sm text-gray-600">Curated study materials from reliable sources</p>
            </div>

            <div className="text-center group">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg group-hover:shadow-xl transition-all group-hover:scale-110">
                <CheckCircle className="h-10 w-10" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Verified Resources</h3>
              <p className="text-sm text-gray-600">All content reviewed and approved by experts</p>
            </div>

            <div className="text-center group">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg group-hover:shadow-xl transition-all group-hover:scale-110">
                <FileQuestion className="h-10 w-10" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">PYQ Collection</h3>
              <p className="text-sm text-gray-600">Comprehensive previous year question papers</p>
            </div>

            <div className="text-center group">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg group-hover:shadow-xl transition-all group-hover:scale-110">
                <GraduationCap className="h-10 w-10" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Free Access</h3>
              <p className="text-sm text-gray-600">All resources available at no cost</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="text-center">
              <div className="mb-2 flex items-center justify-center">
                <Users className="h-8 w-8" />
              </div>
              <div className="text-4xl font-bold">5,000+</div>
              <div className="mt-2 text-sm text-indigo-100">Active Students</div>
            </div>

            <div className="text-center">
              <div className="mb-2 flex items-center justify-center">
                <BookOpen className="h-8 w-8" />
              </div>
              <div className="text-4xl font-bold">1,200+</div>
              <div className="mt-2 text-sm text-indigo-100">Study Resources</div>
            </div>

            <div className="text-center">
              <div className="mb-2 flex items-center justify-center">
                <Download className="h-8 w-8" />
              </div>
              <div className="text-4xl font-bold">50,000+</div>
              <div className="mt-2 text-sm text-indigo-100">Downloads</div>
            </div>

            <div className="text-center">
              <div className="mb-2 flex items-center justify-center">
                <TrendingUp className="h-8 w-8" />
              </div>
              <div className="text-4xl font-bold">98%</div>
              <div className="mt-2 text-sm text-indigo-100">Success Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="mb-4 text-3xl font-bold">Ready to Excel?</h2>
          <p className="mb-8 text-xl text-blue-100">
            Join thousands of students using CampusDesk for their studies
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button size="lg" variant="secondary" asChild>
              <Link href="/sign-up">Create Account</Link>
            </Button>
            <Button size="lg" variant="outline" className="bg-white/10 text-white hover:bg-white/20" asChild>
              <Link href="/about">Learn More</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 py-12 text-gray-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="mb-4 text-lg font-semibold text-white">CampusDesk</h3>
              <p className="text-sm">Your complete academic resource hub for AKTU students.</p>
            </div>

            <div>
              <h4 className="mb-4 font-semibold text-white">Resources</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/notes" className="hover:text-white">Notes</Link></li>
                <li><Link href="/pyqs" className="hover:text-white">PYQs</Link></li>
                <li><Link href="/solved-papers" className="hover:text-white">Solved Papers</Link></li>
                <li><Link href="/syllabus" className="hover:text-white">Syllabus</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 font-semibold text-white">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/about" className="hover:text-white">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
                <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 font-semibold text-white">Account</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/sign-in" className="hover:text-white">Sign In</Link></li>
                <li><Link href="/sign-up" className="hover:text-white">Sign Up</Link></li>
                <li><Link href="/student" className="hover:text-white">Dashboard</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-gray-800 pt-8 text-center text-sm">
            <p>&copy; {new Date().getFullYear()} CampusDesk. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
