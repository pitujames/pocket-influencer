"use server";
import{z}from"zod";import{and,eq}from"drizzle-orm";
import{currentUser}from"@/lib/current-user";import{db}from"@/db/client";import{channels,jobs}from"@/db/schema";
import{prepareCommentScheduler,commentSchedulerStatus}from"@/automation/comment-scheduler";
async function owned(input:unknown){const id=z.string().uuid().safeParse(input),user=await currentUser();if(!user||!id.success)return null;const[channel]=await db.select().from(channels).where(and(eq(channels.id,id.data),eq(channels.userId,user.id))).limit(1);return channel?{user,channel}:null;}
export async function copyCommentSchedulerKeyAction(input:unknown){const data=await owned(input);if(!data)return{ok:false as const,error:"Channel unavailable."};try{return{ok:true as const,...await prepareCommentScheduler(data.user.id,data.channel.id)};}catch{return{ok:false as const,error:"The private background key could not be prepared. No platform permission was changed."};}}
export async function checkCommentSchedulerAction(input:unknown){const data=await owned(input);if(!data)return{ok:false as const,error:"Channel unavailable."};return{ok:true as const,...await commentSchedulerStatus(data.channel.id)};}

export async function revokeCommentSchedulerKeyAction(input:unknown){const data=await owned(input);if(!data)return{ok:false as const,error:"Channel unavailable."};await db.update(jobs).set({status:"disabled",updatedAt:new Date()}).where(eq(jobs.idempotencyKey,`comments-scheduler:${data.channel.id}`));return{ok:true as const};}
