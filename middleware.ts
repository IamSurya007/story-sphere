export { default } from 'next-auth/middleware'

export const config = {
  matcher: ['/write/:path*', '/me/:path*', '/settings/:path*', '/library/:path*'],
}






