"use server";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {saveChannelLinksForOwner} from "@/data/channel-links";
export async function saveChannelLinksAction(input:unknown){
  const user=await currentUser();if(!user)return {ok:false as const,error:"Sign in to manage your own channel links."};
  try{const result=await saveChannelLinksForOwner(user.id,input);if(result.ok){revalidatePath("/accounts");revalidatePath("/publish");}return result;}
  catch{return {ok:false as const,error:"Save could not be confirmed. Keep the same links and retry before making new changes."};}
}
