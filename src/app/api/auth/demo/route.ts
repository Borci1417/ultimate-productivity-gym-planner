import { NextResponse } from "next/server";

import { signJwt } from "@/lib/auth";

export async function POST() {
  return NextResponse.json({
    token: signJwt({ sub: "boris", name: "Boris", role: "owner" }),
  });
}
