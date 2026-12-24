export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center" role="status">
      <span className="w-8 h-8 rounded-full border-2 border-[#DCE3EB] border-t-[#0F5132] animate-spin" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
