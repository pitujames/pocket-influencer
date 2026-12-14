import {z} from "zod";

/** Folder links only. This validates destination syntax, not Google sharing. */
export function privateDriveFolder(value:string){
  if(value==="")return "";
  if(value.length>600||/[\\\s%\u0000-\u001f]/.test(value))throw new Error("Use a normal Google Drive folder URL, without credentials or encoded redirects.");
  let url:URL;try{url=new URL(value);}catch{throw new Error("Use a full https://drive.google.com/drive/folders/… link.");}
  if(url.protocol!=="https:"||url.hostname!=="drive.google.com"||url.port||url.username||url.password||url.hash)throw new Error("Only secure Google Drive folder links are supported.");
  const folder=url.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]{10,128})\/?$/);
  if(!folder||[...url.searchParams].some(([key,value])=>key!=="usp"||!["sharing","drive_link"].includes(value)))throw new Error("Paste the folder link itself, not a file, shortcut, download, token or public preview URL.");
  return `https://drive.google.com/drive/folders/${folder[1]}`;
}

const safeText=(maximum:number)=>z.string().trim().max(maximum).refine(value=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value),"Remove unsupported control characters.");
const folderLink=z.string().trim().max(600).transform((value,ctx)=>{try{return privateDriveFolder(value);}catch(error){ctx.addIssue({code:"custom",message:error instanceof Error?error.message:"Check the Drive folder link."});return z.NEVER;}});
const deadline=z.string().refine(value=>value===""||/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(`${value}T00:00:00Z`))&&new Date(`${value}T00:00:00Z`).toISOString().slice(0,10)===value,"Choose a real calendar date.");

export const HANDOFF_STATUSES=["draft","brief_ready","awaiting_creator_review","changes_requested","creator_reviewed"] as const;
export const HANDOFF_STATUS_LABEL:Record<typeof HANDOFF_STATUSES[number],string>={draft:"Draft brief",brief_ready:"Brief ready to share manually",awaiting_creator_review:"Export awaiting your review",changes_requested:"Changes noted",creator_reviewed:"Handoff reviewed by creator"};

export const mediaHandoffFields=z.object({
  rawFolderUrl:folderLink,
  exportsFolderUrl:folderLink,
  brief:safeText(8000),
  deadline,
  references:safeText(4000),
  creatorNotes:safeText(4000),
  status:z.enum(HANDOFF_STATUSES),
  restrictedSharingAcknowledged:z.boolean(),
  creatorReviewAcknowledged:z.boolean(),
}).strict();

export const mediaHandoffSchema=mediaHandoffFields.superRefine((value,ctx)=>{
  if(value.rawFolderUrl&&value.rawFolderUrl===value.exportsFolderUrl)ctx.addIssue({code:"custom",path:["exportsFolderUrl"],message:"Use separate raw-footage and exports folders. Do not give exports write access to raw originals."});
  if(value.status!=="draft"){
    if(!value.rawFolderUrl||!value.exportsFolderUrl||value.brief.length<20)ctx.addIssue({code:"custom",path:["status"],message:"Add both separate Drive folders and a useful brief before moving beyond draft."});
    if(!value.restrictedSharingAcknowledged)ctx.addIssue({code:"custom",path:["restrictedSharingAcknowledged"],message:"Check restricted sharing in Google Drive yourself before marking the brief ready."});
  }
  if(value.status==="creator_reviewed"&&!value.creatorReviewAcknowledged)ctx.addIssue({code:"custom",path:["creatorReviewAcknowledged"],message:"Confirm your own review of this handoff. This does not approve a video or publication."});
  if(value.status!=="creator_reviewed"&&value.creatorReviewAcknowledged)ctx.addIssue({code:"custom",path:["creatorReviewAcknowledged"],message:"Clear the creator-review confirmation when the handoff is not reviewed."});
});
export type MediaHandoff=z.infer<typeof mediaHandoffSchema>;
export const EMPTY_MEDIA_HANDOFF:MediaHandoff={rawFolderUrl:"",exportsFolderUrl:"",brief:"",deadline:"",references:"",creatorNotes:"",status:"draft",restrictedSharingAcknowledged:false,creatorReviewAcknowledged:false};
export const mediaHandoffSaveSchema=z.object({projectId:z.string().uuid(),expectedHandoffId:z.string().uuid().nullable(),requestId:z.string().uuid(),handoff:mediaHandoffSchema}).strict();
export const mediaHandoffRecordSchema=z.object({version:z.literal(1),requestId:z.string().uuid(),handoff:mediaHandoffSchema}).strict();
export type MediaHandoffSave=z.infer<typeof mediaHandoffSaveSchema>;
export type SavedMediaHandoff={id:string;revision:number;savedAt:string;handoff:MediaHandoff};

export function editorBrief(project:{title:string;originalIdea:string},handoff:MediaHandoff){
  return [
    `PROJECT: ${project.title}`,
    `Status: ${HANDOFF_STATUS_LABEL[handoff.status]}`,
    handoff.deadline?`Target date: ${handoff.deadline} (confirm delivery time/timezone with the creator)`:"Target date: not set",
    "", "EDIT BRIEF",handoff.brief||project.originalIdea,
    "",`RAW FOOTAGE — read/download intent only: ${handoff.rawFolderUrl||"not linked"}`,
    `EXPORTS — separate delivery folder: ${handoff.exportsFolderUrl||"not linked"}`,
    "Do not edit, move or delete raw originals. Put new export versions only in the exports folder.",
    "", "REFERENCES",handoff.references||"None supplied",
    "", "CREATOR FEEDBACK",handoff.creatorNotes||"None yet",
    "", "ACCESS & APPROVAL",
    "This brief does not grant access. The creator must privately share the specific Drive folders with named people and verify permissions separately.",
    "Any CreatorCrew view-only brief access must be separately approved for a named verified Google login; this brief does not create it. Drive permissions are not verified here.",
    "No social-account access or publishing approval is granted. The creator must review the actual final cut and use the normal CreatorCrew approval flow.",
  ].join("\n");
}
