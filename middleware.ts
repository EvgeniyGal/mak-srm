// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This is a basic example. For real Firebase Auth integration in Middleware,
// you'd typically use cookies set upon login/signup and verify them here.
// Verifying Firebase ID tokens directly in middleware can be complex due to async nature
// and potential performance hits. A common pattern involves backend verification
// and setting secure HTTP-only cookies.

// For now, this middleware just logs the path and allows the request.
// You would replace this with actual authentication checks later.

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // console.log(`Middleware: Path accessed - ${pathname}`);

  // Example: Basic protection (replace with real auth check)
  // const isAuthenticated = request.cookies.get('your-auth-token-cookie')?.value;
  // const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/signup');

  // if (!isAuthenticated && !isAuthPage) {
  //   const loginUrl = new URL('/login', request.url);
  //   return NextResponse.redirect(loginUrl);
  // }

  // if (isAuthenticated && isAuthPage) {
  //    const homeUrl = new URL('/', request.url);
  //    return NextResponse.redirect(homeUrl);
  // }

  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  // Match all request paths except for the ones starting with:
  // - api (API routes)
  // - _next/static (static files)
  // - _next/image (image optimization files)
  // - favicon.ico (favicon file)
  // - login
  // - signup
  // Apply middleware to all pages EXCEPT login and signup initially
   matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|login|signup).*)',
   ],
};

// Note: Implementing full Firebase Auth protection in Middleware
// often requires a more involved setup using session management (like NextAuth.js)
// or custom cookie verification. The client-side checks in `ProtectedLayout`
// provide a simpler starting point for Firebase client SDK authentication.
