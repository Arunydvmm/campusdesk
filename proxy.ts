import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  // If Supabase env vars are missing, skip auth checks entirely
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request: { headers: request.headers } })

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          get(name: string) { return request.cookies.get(name)?.value },
          set(name: string, value: string, options: CookieOptions) {
            request.cookies.set({ name, value, ...options })
            response = NextResponse.next({ request: { headers: request.headers } })
            response.cookies.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            request.cookies.set({ name, value: '', ...options })
            response = NextResponse.next({ request: { headers: request.headers } })
            response.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    let userRole: string | null = null
    let isActive = false

    if (user) {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, is_active')
          .eq('id', user.id)
          .single()
        if (profile) {
          userRole = profile.role
          isActive = profile.is_active
        }
      } catch { /* profile fetch failed — treat as unauthenticated */ }
    }

    const path = request.nextUrl.pathname

    // Never redirect if already on a login/auth page — prevents redirect loops
    const isAuthPage = path === '/admin-login' || path === '/superadmin-login' ||
                       path === '/sign-in' || path === '/sign-up' ||
                       path.startsWith('/api/')

    if (isAuthPage) return response

    // ── /admin/* ──
    if (path.startsWith('/admin')) {
      if (!user || (userRole !== 'admin' && userRole !== 'super_admin') || !isActive) {
        return NextResponse.redirect(new URL('/admin-login', request.url))
      }
    }

    // ── /superadmin/* ──
    if (path.startsWith('/superadmin')) {
      if (!user || userRole !== 'super_admin' || !isActive) {
        return NextResponse.redirect(new URL('/superadmin-login', request.url))
      }
    }

    // ── /student/* ──
    if (path.startsWith('/student')) {
      if (!user) {
        return NextResponse.redirect(new URL('/sign-in', request.url))
      }
    }

    // ── Redirect away from auth pages if already logged in ──
    const authPages = ['/sign-in', '/sign-up', '/admin-login', '/superadmin-login']
    if (user && isActive && authPages.includes(path)) {
      if (userRole === 'super_admin') return NextResponse.redirect(new URL('/superadmin', request.url))
      if (userRole === 'admin')       return NextResponse.redirect(new URL('/admin', request.url))
      return NextResponse.redirect(new URL('/student', request.url))
    }
  } catch {
    // Proxy must never crash — just pass through
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|woff2?)$|admin-login|superadmin-login|sign-in|sign-up|api/auth).*)' 
  ],
}
