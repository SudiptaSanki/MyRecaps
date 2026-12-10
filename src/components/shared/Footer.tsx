import { Link } from 'wouter';

export function Footer() {
  return (
    <footer className="bg-[#141413] text-[#F1EEE7] border-t border-[rgba(241,238,231,0.12)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="font-semibold text-[16px]">My Recaps</div>
          <p className="text-[13px] text-[#A8A49B] max-w-md">
            Browser-side 2026 developer recap cards and video creator. Your uploads and exported files stay on your device. Not affiliated with GitHub, Inc.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[13px] text-[#C9C5BC]">
          <Link href="/create" className="hover:text-[#F1EEE7] transition-colors">
            Create recap
          </Link>
          <Link href="/studio" className="hover:text-[#F1EEE7] transition-colors">
            Card studio
          </Link>
          <Link href="/privacy" className="hover:text-[#F1EEE7] transition-colors">
            Privacy & licenses
          </Link>
        </div>
      </div>
    </footer>
  );
}
