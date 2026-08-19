import { NextResponse } from "next/server";

// No-op stub to cleanly handle any cached browser requests without 404s
export async function GET() {
  return new NextResponse("/* Meta Pixel Disabled */", {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
