"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
export function GoogleLoginButton({configured}:{configured:boolean}){
  const[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function login(){
    if(busy||!configured)return;
    setBusy(true);setError("");
    try{
      const result=await authClient.signIn.social({provider:"google",callbackURL:"/"});
      if(result.error)setError(result.error.message??"Google login could not start");
    }catch{setError("Sign-in was interrupted. Please check your connection and try again.");}
    finally{setBusy(false);}
  }
  return <><button onClick={()=>void login()} disabled={busy||!configured} className="btn primary" style={{width:"100%",marginTop:20}}>{busy?"Opening Google…":"Continue with Google"}</button>{!configured&&<p role="status" className="muted" style={{fontSize:13,marginTop:14}}>Google sign-in is not configured for this environment yet. The site owner needs to finish login setup; your AI key is not the issue.</p>}{error&&<p role="alert" style={{color:"#ff9aab",fontSize:12}}>{error}</p>}</>;
}
