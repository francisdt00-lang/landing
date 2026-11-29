import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "문의 관리 | 프랜시스파커 동탄",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="border-b border-brand/10 bg-brand text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/admin" className="font-bold">
            문의 관리
          </Link>
          <Link href="/" className="text-sm text-white/70 transition-colors hover:text-white">
            홈페이지로
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
