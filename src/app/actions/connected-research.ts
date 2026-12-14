"use server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/current-user";
import {refreshConnectedResearch} from "@/data/connected-research";
export async function refreshConnectedResearchAction(input:unknown){const user=await currentUser(),parsed=z.object({channelId:z.string().uuid()}).strict().safeParse(input);if(!user||!parsed.success)return {ok:false as const,error:"Sign in and choose your own channel."};const result=await refreshConnectedResearch(user.id,parsed.data.channelId);revalidatePath("/discover");revalidatePath("/settings/assistant");return result;}
