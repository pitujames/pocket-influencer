import {NextResponse,type NextRequest} from "next/server";
import {workspaceSection} from "@/domain/workspace-sections";

// Reject private previews and unknown section names before React streams headers.
// Known workspace pages still perform their normal session and ownership checks.
// Authentication and provider APIs never match this proxy.
export function proxy(request?:NextRequest){
 if(request?.nextUrl.pathname.startsWith("/workspace/")){
  const parts=request.nextUrl.pathname.replace(/\/$/,"").split("/");
  if(parts.length===3&&workspaceSection(parts[2]))return NextResponse.next();
  return new NextResponse("Not found",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
 }
 if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL){
  return new NextResponse("Not found",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
 }
 return NextResponse.next();
}
export const config={matcher:["/dev-preview/:path*","/workspace/:path*"]};
