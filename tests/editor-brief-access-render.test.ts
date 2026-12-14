import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
vi.mock("@/app/actions/editor-brief-access",()=>({saveEditorBriefAccessAction:vi.fn()}));
import {EditorBriefAccess} from "@/components/EditorBriefAccess";
const projectId="00000000-0000-4000-8000-000000000000";
const saved={id:projectId,grants:[{id:projectId,email:"editor@example.test",grantedAt:"2026-10-27T00:00:00Z",revokedAt:null,capability:"handoff:read" as const}]};
it("keeps unaccepted sharing off and does not invent an editor invitation",()=>{
 const html=renderToStaticMarkup(createElement(EditorBriefAccess,{projectId,enabled:false,saved:null}));
 expect(html).toContain("not enabled on this deployment");expect(html).toContain("No named editor has active brief access");expect(html).not.toContain('type="email"');expect(html).toContain(`/editor/handoff?project=${projectId}`);
});
it("preserves revocation even when grants are disabled",()=>{
 const html=renderToStaticMarkup(createElement(EditorBriefAccess,{projectId,enabled:false,saved}));
 expect(html).toContain("editor@example.test");expect(html).toContain("Revoke brief access");expect(html).not.toContain("Grant this project&#x27;s brief access");
});
it("requires a named verified login and explicit one-project acknowledgement, not Drive credentials",()=>{
 const html=renderToStaticMarkup(createElement(EditorBriefAccess,{projectId,enabled:true,saved:null}));
 expect(html).toContain('type="email"');expect(html).toContain("I authorize this named email");expect(html).toContain("this does not grant Google Drive access");expect(html).toContain("No named editor has active brief access");expect(html).not.toContain('type="password"');expect(html).toContain('disabled=""');
});
