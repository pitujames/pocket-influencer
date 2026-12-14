"use server";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {editorBriefAccessSaveSchema} from "@/domain/editor-brief-access";
import {saveEditorBriefAccessForOwner} from "@/data/editor-brief-access";

export async function saveEditorBriefAccessAction(input:unknown){
  const user=await currentUser();
  if(!user)return {ok:false as const,error:"Sign in as the project owner first."};
  const parsed=editorBriefAccessSaveSchema.safeParse(input);
  if(!parsed.success)return {ok:false as const,error:"Review the named email, project and view-only access before continuing."};
  try{
    const result=await saveEditorBriefAccessForOwner({id:user.id,email:user.email,emailVerified:user.emailVerified===true},parsed.data);
    if(result.ok){revalidatePath("/handoff");revalidatePath("/editor/handoff");}
    return result;
  }catch{return {ok:false as const,error:"Access confirmation was interrupted. Refresh to check the current list before changing it again. No email was sent."};}
}
