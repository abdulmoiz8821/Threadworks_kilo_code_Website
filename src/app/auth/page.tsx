import { Suspense } from "react";
import Link from "next/link";
import { AuthClient } from "@/components/site/AuthClient";
import { Wordmark } from "@/components/site/SiteChrome";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in or create an account" };

export default function AuthPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm">
      <header className="container-page flex h-16 items-center justify-between">
        <Link href="/"><Wordmark /></Link>
        <Link href="/discover" className="btn-ghost btn-sm">Browse tailors</Link>
      </header>
      <main className="container-page flex flex-1 items-center justify-center py-10">
        <Suspense fallback={<div className="skeleton h-[480px] w-full max-w-md rounded-2xl" />}>
          <AuthClient />
        </Suspense>
      </main>
      <footer className="container-page py-6 text-center text-[12px] text-faint">
        By continuing you agree to treat measurement data and order information with care.
      </footer>
    </div>
  );
}
