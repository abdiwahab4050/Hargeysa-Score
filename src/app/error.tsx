'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 text-center" role="alert">
      <div className="space-y-3">
        <h1 className="text-2xl font-display font-bold">Something went wrong</h1>
        <p className="text-sm text-[#475569]">The page could not be loaded. Please try again in a moment.</p>
        <button type="button" onClick={reset} className="px-4 py-2 rounded-lg bg-[#0F5132] text-white text-sm font-semibold">
          Try again
        </button>
      </div>
    </main>
  );
}
