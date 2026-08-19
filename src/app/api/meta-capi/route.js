import { NextResponse } from "next/server";

// No-op stub to cleanly handle any cached browser POST/GET requests without 404s
export async function POST() {
  return NextResponse.json({ success: true, message: "Meta CAPI disabled" }, { status: 200 });
}

export async function GET() {
  return NextResponse.json({ success: true, message: "Meta CAPI disabled" }, { status: 200 });
}
