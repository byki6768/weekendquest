import { clearSessionResponse } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export function POST() {
  return clearSessionResponse();
}