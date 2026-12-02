import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get user profile to check role
  let userRole = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', user.id)
      .single()

    if (profile?.is_active) {
      userRole = profile.role
    }
  }

  const path = request.nextUrl.pathname

  // Protected admin routes
  if (path.startsWith('/admin')) {
    if (!user || userRole !== 'admin') {
      return NextResponse.redirect(new URL('/sign-in?redirect=/admin', request.url))
    }
  }

  // Protected super admin routes
  if (path.startsWith('/super-admin')) {
    if (!user || userRole !== 'super_admin') {
      return NextResponse.redirect(new URL('/sign-in?redirect=/super-admin', request.url))
    }
  }

  // Protected student routes
  if (path.startsWith('/student')) {
    if (!user) {
      return NextResponse.redirect(new URL('/sign-in?redirect=/student', request.url))
    }
  }

  // Redirect authenticated users away from auth pages
  if (user && (path === '/sign-in' || path === '/sign-up')) {
    if (userRole === 'super_admin') {
      return NextResponse.redirect(new URL('/super-admin', request.url))
    } else if (userRole === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url))
    } else {
      return NextResponse.redirect(new URL('/student', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
