"use server";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {saveFindingBatchForOwner,useFindingForOwner} from "@/data/discovery";
export async function saveDiscoveryAction(input:unknown){
  const user=await currentUser();if(!user)return {ok:false as const,error:"Sign in to save research in your own channel."};
  try{const result=await saveFindingBatchForOwner(user.id,input);if(result.ok)revalidatePath("/discover");return result;}
  catch{return {ok:false as const,error:"Import could not be confirmed. Keep your text and retry the same import before changing it."};}
}
export async function useDiscoveryAction(input:unknown){
  const user=await currentUser();if(!user)return {ok:false as const,error:"Sign in to use this finding."};
  try{const result=await useFindingForOwner(user.id,input);if(result.ok)revalidatePath("/","layout");return result;}
  catch{return {ok:false as const,error:"Save could not be confirmed. Retry this same finding; it will not create a second project."};}
}
