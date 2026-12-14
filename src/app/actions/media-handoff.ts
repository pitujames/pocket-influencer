"use server";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {mediaHandoffSaveSchema} from "@/domain/media-handoff";
import {saveMediaHandoffForOwner} from "@/data/media-handoff";

export async function saveMediaHandoffAction(input:unknown){
  const user=await currentUser();
  if(!user)return {ok:false as const,error:"Sign in to your CreatorCrew workspace first."};
  const parsed=mediaHandoffSaveSchema.safeParse(input);
  if(!parsed.success)return {ok:false as const,error:parsed.error.issues[0]?.message??"Check the handoff details."};
  try{
    const result=await saveMediaHandoffForOwner(user.id,parsed.data);
    if(result.ok){revalidatePath("/handoff");revalidatePath("/edit");revalidatePath("/projects");}
    return result;
  }catch{return {ok:false as const,error:"The handoff could not be confirmed. Your on-screen changes are preserved. Retry this save before making new edits."};}
}
