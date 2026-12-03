import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { BookOpen, FileQuestion, CheckCircle, GraduationCap, Search, ArrowRight, Download, Users, Star, Zap, Shield, ChevronRight } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()

  const { data: resourceTypes } = await supabase
    .from('resource_types')
    .select('*')
    .eq('is_active', true)
    .limit(6) as any

  const { data: courses } = await supabase
    .from('courses')
    .select('*, universities(name)')
    .eq('is_active', true)
    .limit(4) as any

  const { data: recentResources } = await supabase
    .from('resources')
    .select('*, resource_types(name), subjects(name, code)')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(6) as any

  const iconColors = [
    'from-violet-500 to-purple-600',
    'from-blue-500 to-cyan-600',
    'from-emerald-500 to-teal-600',
    'from-orange-500 to-red-600',
    'from-pink-500 to-rose-600',
    'from-indigo-500 to-blue-600',
  ]

  return (
    <div className="min-h-screen bg-white">

      {/* ─── NAVBAR ─── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                CampusDesk
              </span>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
              <Link href="/notes" className="hover:text-blue-600 transition-colors">Notes</Link>
              <Link href="/pyqs" className="hover:text-blue-600 transition-colors">PYQs</Link>
              <Link href="/syllabus" className="hover:text-blue-600 transition-colors">Syllabus</Link>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/sign-in"
                className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">
                Sign In
              </Link>
              <Link href="/sign-up"
                className="text-sm font-semibold px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-90 transition-opacity shadow-md">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ─── HERO ─── */}
      <section className="relative pt-28 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50" />
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
          <div className="absolute top-40 right-10 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-1/2 w-80 h-80 bg-violet-400/20 rounded-full blur-3xl -translate-x-1/2" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 text-blue-700 text-sm font-medium mb-6">
              <Zap className="w-4 h-4" />
              AKTU's #1 Student Resource Platform
            </div>

            {/* Heading */}
            <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-gray-900 leading-tight mb-6">
              Study Smarter,{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Score Higher
              </span>
            </h1>

            <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
              Access thousands of notes, previous year questions, solved papers and syllabus — all in one place. Free for every AKTU student.
            </p>

            {/* Search bar */}
            <div className="max-w-2xl mx-auto mb-10">
              <div className="flex items-center gap-3 p-2 bg-white rounded-2xl shadow-xl border border-gray-100">
                <div className="flex-1 flex items-center gap-3 pl-3">
                  <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <input
                    type="text"
                    placeholder="Search notes, PYQs, subjects..."
                    className="flex-1 outline-none text-gray-700 placeholder-gray-400 text-base bg-transparent"
                  />
                </div>
                <button className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-md whitespace-nowrap">
                  Search
                </button>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/notes"
                className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg text-base">
                <BookOpen className="w-5 h-5" />
                Browse Notes
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/sign-up"
                className="flex items-center gap-2 px-8 py-4 bg-white text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors shadow-md border border-gray-200 text-base">
                <Star className="w-5 h-5 text-yellow-500" />
                Join Free Today
              </Link>
            </div>

            {/* Trust badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
              <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /> 100% Free</span>
              <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /> Verified Content</span>
              <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /> 5000+ Students</span>
              <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500" /> All AKTU Courses</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS ─── */}
      <section className="py-16 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-white text-center">
            {[
              { value: '5,000+', label: 'Active Students', icon: Users },
              { value: '1,200+', label: 'Resources', icon: BookOpen },
              { value: '50,000+', label: 'Downloads', icon: Download },
              { value: '98%', label: 'Success Rate', icon: Star },
            ].map((stat, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-1">
                  <stat.icon className="w-6 h-6" />
                </div>
                <div className="text-4xl font-black">{stat.value}</div>
                <div className="text-blue-100 text-sm font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── RESOURCE TYPES ─── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-100 text-indigo-700 text-sm font-medium mb-4">
              <BookOpen className="w-4 h-4" />
              Study Resources
            </div>
            <h2 className="text-4xl font-black text-gray-900">Everything You Need</h2>
            <p className="mt-4 text-lg text-gray-500 max-w-xl mx-auto">
              All study materials organised by type. Find what you need in seconds.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resourceTypes && resourceTypes.length > 0 ? resourceTypes.map((type: any, i: number) => (
              <Link href={`/${type.slug || 'notes'}`} key={type.id}
                className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${iconColors[i % iconColors.length]} flex items-center justify-center mb-5 shadow-lg`}>
                  <BookOpen className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{type.name}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{type.description || 'Access study materials for all subjects'}</p>
                <div className="mt-5 flex items-center gap-1 text-blue-600 text-sm font-semibold group-hover:gap-2 transition-all">
                  Explore <ChevronRight className="w-4 h-4" />
                </div>
                <div className={`absolute inset-0 bg-gradient-to-br ${iconColors[i % iconColors.length]} opacity-0 group-hover:opacity-5 transition-opacity rounded-2xl`} />
              </Link>
            )) : (
              /* Fallback static cards if no data */
              [
                { name: 'Notes', desc: 'Detailed notes for every subject and unit', slug: 'notes', color: 'from-violet-500 to-purple-600' },
                { name: 'Previous Year Questions', desc: 'Last 10 years exam questions with solutions', slug: 'pyqs', color: 'from-blue-500 to-cyan-600' },
                { name: 'Syllabus', desc: 'Complete syllabus for all AKTU courses', slug: 'syllabus', color: 'from-emerald-500 to-teal-600' },
                { name: 'Solved Papers', desc: 'Fully solved previous year papers', slug: 'solved-papers', color: 'from-orange-500 to-red-600' },
                { name: 'Lab Manuals', desc: 'Practical lab work and experiments', slug: 'lab-manuals', color: 'from-pink-500 to-rose-600' },
                { name: 'Study Material', desc: 'Extra reference books and materials', slug: 'study-material', color: 'from-indigo-500 to-blue-600' },
              ].map((item, i) => (
                <Link href={`/${item.slug}`} key={i}
                  className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center mb-5 shadow-lg`}>
                    <BookOpen className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{item.name}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                  <div className="mt-5 flex items-center gap-1 text-blue-600 text-sm font-semibold group-hover:gap-2 transition-all">
                    Explore <ChevronRight className="w-4 h-4" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ─── COURSES ─── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium mb-4">
              <GraduationCap className="w-4 h-4" />
              Courses
            </div>
            <h2 className="text-4xl font-black text-gray-900">Pick Your Course</h2>
            <p className="mt-4 text-lg text-gray-500">Resources available for all major AKTU programmes</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {courses && courses.length > 0 ? courses.map((course: any, i: number) => (
              <div key={course.id}
                className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group cursor-pointer">
                <div className={`h-2 w-full bg-gradient-to-r ${iconColors[i % iconColors.length]}`} />
                <div className="p-6">
                  <div className={`text-3xl font-black bg-gradient-to-r ${iconColors[i % iconColors.length]} bg-clip-text text-transparent mb-2`}>
                    {course.code}
                  </div>
                  <div className="font-bold text-gray-900 text-sm mb-1">{course.name}</div>
                  <div className="text-xs text-gray-500 mb-4">{(course.universities as any)?.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                      {course.duration_years} Years
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </div>
            )) : (
              [
                { code: 'BCA', name: 'Bachelor of Computer Applications', years: 3, color: 'from-violet-500 to-purple-600' },
                { code: 'B.Tech CSE', name: 'B.Tech Computer Science', years: 4, color: 'from-blue-500 to-cyan-600' },
                { code: 'B.Tech IT', name: 'B.Tech Information Technology', years: 4, color: 'from-emerald-500 to-teal-600' },
                { code: 'MCA', name: 'Master of Computer Applications', years: 2, color: 'from-orange-500 to-red-600' },
              ].map((course, i) => (
                <div key={i}
                  className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group cursor-pointer">
                  <div className={`h-2 w-full bg-gradient-to-r ${course.color}`} />
                  <div className="p-6">
                    <div className={`text-2xl font-black bg-gradient-to-r ${course.color} bg-clip-text text-transparent mb-2`}>
                      {course.code}
                    </div>
                    <div className="font-bold text-gray-900 text-sm mb-1">{course.name}</div>
                    <div className="text-xs text-gray-500 mb-4">Dr. A.P.J. Abdul Kalam Technical University</div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                        {course.years} Years
                      </span>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-black text-gray-900">Why Students Love CampusDesk</h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Shield,
                color: 'from-blue-500 to-blue-600',
                bg: 'bg-blue-50',
                title: 'Verified & Trusted',
                desc: 'Every resource is reviewed and approved by educators before publishing. No junk, only quality.'
              },
              {
                icon: Zap,
                color: 'from-yellow-500 to-orange-500',
                bg: 'bg-yellow-50',
                title: 'Instant Access',
                desc: 'Find what you need in seconds with smart search. Download PDFs with one click, no waiting.'
              },
              {
                icon: BookOpen,
                color: 'from-emerald-500 to-teal-500',
                bg: 'bg-emerald-50',
                title: 'All Subjects Covered',
                desc: 'BCA, B.Tech CSE, B.Tech IT, MCA — every semester, every subject fully covered.'
              },
              {
                icon: FileQuestion,
                color: 'from-purple-500 to-violet-500',
                bg: 'bg-purple-50',
                title: '10 Years of PYQs',
                desc: 'Practice with decade-worth of previous year questions with detailed solutions.'
              },
              {
                icon: Users,
                color: 'from-pink-500 to-rose-500',
                bg: 'bg-pink-50',
                title: 'Growing Community',
                desc: 'Join 5000+ students. Ask questions, share resources and grow together.'
              },
              {
                icon: Download,
                color: 'from-indigo-500 to-blue-500',
                bg: 'bg-indigo-50',
                title: '100% Free Forever',
                desc: 'No subscriptions, no paywalls. Everything is completely free for all AKTU students.'
              },
            ].map((f, i) => (
              <div key={i} className="group p-6 rounded-2xl border border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all duration-300">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 shadow-md group-hover:scale-110 transition-transform`}>
                  <f.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── RECENT RESOURCES ─── */}
      {recentResources && recentResources.length > 0 && (
        <section className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="text-3xl font-black text-gray-900">Recently Added</h2>
                <p className="mt-2 text-gray-500">Freshly uploaded study materials</p>
              </div>
              <Link href="/notes" className="flex items-center gap-1 text-blue-600 font-semibold text-sm hover:gap-2 transition-all">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recentResources.map((resource: any, i: number) => (
                <Link href={`/resources/${resource.id}`} key={resource.id}
                  className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 group">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${iconColors[i % iconColors.length]} flex items-center justify-center flex-shrink-0`}>
                      <BookOpen className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
                        {(resource.resource_types as any)?.name}
                      </span>
                      <h4 className="font-bold text-gray-900 text-sm leading-tight mt-0.5 line-clamp-2 group-hover:text-blue-600 transition-colors">
                        {resource.title}
                      </h4>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 mt-3 pt-3 border-t border-gray-50">
                    <span>{(resource.subjects as any)?.name}</span>
                    <span className="flex items-center gap-1 text-blue-600 font-medium">
                      Download <Download className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── CTA ─── */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 text-white text-sm font-medium mb-6">
            <Star className="w-4 h-4 text-yellow-300" />
            Trusted by 5000+ AKTU students
          </div>
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-6">
            Start Your Journey Today
          </h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
            Join thousands of AKTU students already using CampusDesk to ace their exams.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/sign-up"
              className="px-8 py-4 bg-white text-blue-600 font-bold rounded-xl hover:bg-blue-50 transition-colors shadow-xl text-base">
              Create Free Account
            </Link>
            <Link href="/notes"
              className="px-8 py-4 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-colors backdrop-blur-sm border border-white/20 text-base">
              Browse Resources
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="bg-gray-900 text-gray-400 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <span className="text-white font-bold text-lg">CampusDesk</span>
              </div>
              <p className="text-sm leading-relaxed">Your complete AKTU academic resource hub. Free for every student.</p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Resources</h4>
              <ul className="space-y-2 text-sm">
                {[['Notes', '/notes'], ['PYQs', '/pyqs'], ['Syllabus', '/syllabus'], ['Solved Papers', '/solved-papers']].map(([name, href]) => (
                  <li key={name}><Link href={href} className="hover:text-white transition-colors">{name}</Link></li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                {[['About Us', '/about'], ['Contact', '/contact'], ['Privacy Policy', '/privacy'], ['Terms of Service', '/terms']].map(([name, href]) => (
                  <li key={name}><Link href={href} className="hover:text-white transition-colors">{name}</Link></li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Account</h4>
              <ul className="space-y-2 text-sm">
                {[['Sign In', '/sign-in'], ['Sign Up', '/sign-up'], ['Student Dashboard', '/student'], ['Admin', '/admin']].map(([name, href]) => (
                  <li key={name}><Link href={href} className="hover:text-white transition-colors">{name}</Link></li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
            <p>© {new Date().getFullYear()} CampusDesk. All rights reserved.</p>
            <p>Built for AKTU students ❤️</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
