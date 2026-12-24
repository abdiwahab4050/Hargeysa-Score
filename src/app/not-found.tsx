import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 text-center">
      <div className="space-y-3">
        <h1 className="text-2xl font-display font-bold">Page not found</h1>
        <p className="text-sm text-[#475569]">The page you are looking for does not exist.</p>
        <Link href="/" className="inline-block px-4 py-2 rounded-lg bg-[#0F5132] text-white text-sm font-semibold">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
