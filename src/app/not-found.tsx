import Link from "next/link";
import { profile } from "@/data/profile";

export default function NotFound() {
  return (
    <main className="chapter not-found">
      <h1>Lost in space</h1>
      <p className="headline">This page doesn’t exist, or it has moved.</p>
      <Link className="pill" href="/">
        Back to {profile.brand}
      </Link>
    </main>
  );
}
