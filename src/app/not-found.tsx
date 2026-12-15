import Link from "next/link";
import { Art } from "@/components/Art";

export default function NotFound() {
  return (
    <main className="sh-wrap min-h-screen grid place-items-center text-center py-16">
      <div>
        <Art name="sun" className="w-56 mx-auto" />
        <h1 className="sh-display sh-h2 mt-8">This page wandered off</h1>
        <p className="sh-lead mt-4 mx-auto">It may have moved, or the link is missing a piece.</p>
        <Link href="/" className="sh-btn sh-btn-main mt-8">
          Back to the studio
        </Link>
      </div>
    </main>
  );
}
