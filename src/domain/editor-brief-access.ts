import {z} from "zod";

export const editorEmail=z.string().trim().toLowerCase().max(254).pipe(z.email());
export const editorBriefGrantSchema=z.object({id:z.string().uuid(),email:editorEmail,grantedAt:z.iso.datetime(),revokedAt:z.iso.datetime().nullable(),capability:z.literal("handoff:read")}).strict();
export const editorBriefMutationSchema=z.discriminatedUnion("operation",[
  z.object({operation:z.literal("grant"),email:editorEmail}).strict(),
  z.object({operation:z.literal("revoke"),grantId:z.string().uuid()}).strict(),
]);
export const editorBriefAccessSaveSchema=z.object({projectId:z.string().uuid(),expectedAccessId:z.string().uuid().nullable(),requestId:z.string().uuid(),reviewAcknowledged:z.literal(true),mutation:editorBriefMutationSchema}).strict();
export const editorBriefAccessRecordSchema=z.object({version:z.literal(1),projectId:z.string().uuid(),channelId:z.string().uuid(),grants:z.array(editorBriefGrantSchema).max(100),lastRequestId:z.string().uuid(),lastMutation:editorBriefMutationSchema}).strict();
export type EditorBriefAccessSave=z.infer<typeof editorBriefAccessSaveSchema>;
export type EditorBriefGrant=z.infer<typeof editorBriefGrantSchema>;
export type SavedEditorBriefAccess={id:string;grants:EditorBriefGrant[]};

export function editorCanReadBrief(record:unknown,binding:{projectId:string;channelId:string},viewer:{email:string;emailVerified:boolean}){
  const parsed=editorBriefAccessRecordSchema.safeParse(record),email=editorEmail.safeParse(viewer.email);
  return viewer.emailVerified===true&&email.success&&parsed.success&&parsed.data.projectId===binding.projectId&&parsed.data.channelId===binding.channelId&&parsed.data.grants.some(grant=>grant.email===email.data&&grant.revokedAt===null&&grant.capability==="handoff:read");
}
