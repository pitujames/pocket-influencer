"use client";
import {useState} from "react";
import {checkInstagramReleaseSetupAction} from "@/app/actions/readiness";
import type {ReleasePreflight as Result} from "@/domain/release-preflight";
export function ReleasePreflight({saved}:{saved:Result|null}){
  const [result,setResult]=useState(saved),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function check(){
    if(busy)return;setBusy(true);setError("");
    try{const response=await checkInstagramReleaseSetupAction();if(response.ok)setResult(response.result);else setError(response.error);}
    catch{setError("The setup check was interrupted. No delivery was requested.");}
    finally{setBusy(false);}
  }
  return <section className="surface readiness-evidence"><span className="eyebrow">Instagram provider preflight</span><h2>Check setup without sending anything.</h2><p>Reads account type and this app’s message subscription with your existing permission. At most two read requests, plus a normal token refresh if needed. No AI, public post, Story, DM, new permission or webhook subscription.</p><button className="btn" disabled={busy} onClick={()=>void check()}>{busy?"Checking Instagram…":"Check Instagram setup · read only"}</button>{error&&<p role="alert">{error}</p>}{result&&<div role="status"><p>Checked {new Date(result.checkedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST. This is setup evidence, not a delivery receipt.</p><ul><li>Connected identity: {result.identityMatches?"matched":"not verified"}</li><li>Business account for Stories: {result.businessAccount?"confirmed":"not confirmed; use manual Story handoff"}</li><li>Saved publishing permission: {result.publishingPermission?"present":"missing"}</li><li>Saved messaging permission: {result.messagingPermission?"present":"missing"}</li><li>This app’s messages subscription: {result.messagesSubscription==="confirmed"?"returned by provider; real callback delivery still unverified":result.messagesSubscription==="not_found"?"not found; owner must review Meta webhook setup":"could not be verified"}</li></ul></div>}</section>;
}
