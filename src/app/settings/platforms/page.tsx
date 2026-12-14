import { redirect } from "next/navigation";

export default async function Platforms({searchParams}:{searchParams:Promise<{connected?:string;error?:string;setup?:string}>}){
  const query=await searchParams;
  const target=new URLSearchParams();
  if(query.connected)target.set("connected",query.connected);
  if(query.error)target.set("error",query.error);
  if(query.setup)target.set("setup",query.setup);
  redirect(`/accounts${target.size?`?${target.toString()}`:""}`);
}
