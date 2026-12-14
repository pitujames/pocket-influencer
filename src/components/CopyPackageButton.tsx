"use client";
import {useState} from "react";
import type {PlatformPackage} from "@/domain/contracts";
import {publishDescription} from "@/integrations/publish-caption";
export function CopyPackageButton({item}:{item:PlatformPackage}){
  const [message,setMessage]=useState("");
  async function copy(){try{await navigator.clipboard.writeText([item.title,publishDescription(item),item.cta].join("\n\n"));setMessage("Copied · paste into the platform with your exported video. Complete person tags and collaboration invitations in the app.");}catch{setMessage("Copy unavailable. Select the package text above to copy it.");}}
  return <div><button className="btn" onClick={()=>void copy()}>Copy for manual posting</button>{message&&<p role="status">{message}</p>}</div>;
}
