import "server-only";
import {after} from "next/server";
import {driveStorageEnabled} from "./drive-storage";
import {retireProjectArchives} from "./drive-archive";
/** Only rechecks previously owner-approved per-file retirement policies. */
export function storageAfterConfirmedPublication(projectId:string){
  if(!driveStorageEnabled())return;
  try{after(async()=>{try{await retireProjectArchives(projectId);}catch{/* Saved policies remain visible for an explicit retry in Video storage. */}});}catch{/* A cleanup scheduling failure must never change a confirmed social delivery. */}
}
