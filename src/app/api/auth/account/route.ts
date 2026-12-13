import { type NextRequest } from "next/server";
import { clearSessionResponse, errorResponse, getAccountFromRequest } from "@/lib/server/auth";
import { getStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Deletes the signed-in account with its progress and search history. */
export async function DELETE(req: NextRequest) {
  const account = await getAccountFromRequest(req);
  if (!account) return errorResponse("unauthorized", 401);
  await getStore().deleteAccount(account.id);
  return clearSessionResponse();
}