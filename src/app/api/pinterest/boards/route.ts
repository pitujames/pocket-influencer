import { NextResponse } from "next/server";
import { z } from "zod";
import { connectedPlatformToken, loadOwnedPublishContext } from "@/integrations/publish-context";
import { listPinterestBoards } from "@/integrations/pinterest-publish";
import { currentUser } from "@/lib/current-user";

const querySchema = z.string().uuid();

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const projectId = querySchema.safeParse(new URL(request.url).searchParams.get("project"));
  if (!projectId.success) return NextResponse.json({ error: "Choose a valid project." }, { status: 400 });
  const context = await loadOwnedPublishContext(user.id, projectId.data, "pinterest");
  if (!context) return NextResponse.json({ error: "Approve the plan and upload a final video first." }, { status: 409 });
  const connection = await connectedPlatformToken(context.channelId, "pinterest");
  if (!connection) return NextResponse.json({ error: "Reconnect Pinterest first." }, { status: 409 });
  try {
    const boards = await listPinterestBoards(connection.accessToken);
    return NextResponse.json({ boards });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Pinterest boards could not be loaded." }, { status: 502 });
  }
}

export const runtime = "nodejs";
