/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["lucide-react"],
  experimental: {
    optimizePackageImports: ["lucide-react", "date-fns"],
  },
  async rewrites() {
    const isDev = process.env.NODE_ENV === 'development';
    const rawBackendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL;
    const backendUrl = rawBackendUrl ? rawBackendUrl.replace(/\/api(\/v\d+)?\/?$/, '') : null;

    // In production environments (e.g. Vercel Edge/Serverless), never proxy to localhost.
    // If no remote backend URL is provided or if it points to localhost/127.0.0.1, disable rewrites.
    if (!isDev) {
      if (!backendUrl || backendUrl.includes('localhost') || backendUrl.includes('127.0.0.1')) {
        return [];
      }
    }

    const targetUrl = backendUrl || 'http://localhost:5001';

    return [
      {
        source: '/api/:path*',
        destination: `${targetUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;

