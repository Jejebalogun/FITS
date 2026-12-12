"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useSession } from "@/components/auth/SessionProvider";

const TRUSTED_KEY = "fits.studio.trusted";

/** After Log out in the studio: the shop keeps running, so say how orders still arrive. */
export default function StudioLoggedOut() {
  const [everywhere, setEverywhere] = useState(false);
  const { signOut } = useSession();

  useEffect(() => {
    signOut();
  }, [signOut]);

  function logOutEverywhere() {
    // Stand-in: without a server, "every device" is forgetting the trusted
    // computers on this one, so the next log-in anywhere asks for a code.
    try {
      window.localStorage.removeItem(TRUSTED_KEY);
    } catch {
      // Nothing stored to forget.
    }
    setEverywhere(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6EFE5]">
      <header className="bg-forest-deep px-5 py-4 sm:px-8">
        <Link href="/" aria-label="FITS — home" className="inline-block">
          <Image src="/logo.png" alt="FITS" width={85} height={40} priority className="h-8 w-auto" />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-16 text-center">
        <div className="max-w-xl">
          <span aria-hidden className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage text-3xl text-forest-deep">
            ✓
          </span>
          <h1 className="mt-6 font-display text-3xl text-forest-deep sm:text-4xl">You&rsquo;ve logged out</h1>
          <p className="mt-3 text-lg text-forest/70">
            Your shop stays open. New orders will still reach you by SMS and WhatsApp, so you won&rsquo;t miss one.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/studio/login" className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep">
              Log in again
            </Link>
            <Link href="/shop" className="rounded-full border border-forest/20 bg-white px-6 py-3 font-semibold text-forest-deep hover:border-forest/50">
              Go to FITS
            </Link>
          </div>
          <p className="mt-6 text-sm text-forest/60" aria-live="polite">
            {everywhere ? (
              <>Done — every device will need your password and a code to get back in.</>
            ) : (
              <>
                On a shared computer?{" "}
                <button type="button" onClick={logOutEverywhere} className="font-semibold text-forest/80 hover:text-forest">
                  Log out on all devices
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
