import {customType} from "drizzle-orm/pg-core";
import {encryptSecret,decryptSecret} from "@/lib/crypto";

const prefix="ccenc:v1:";
export function encodeStoredToken(value:string){return prefix+encryptSecret(value);}
export function decodeStoredToken(value:string){
  // Read old rows during rollout; all subsequent writes are encrypted.
  return value.startsWith(prefix)?decryptSecret(value.slice(prefix.length)):value;
}
export const encryptedText=customType<{data:string;driverData:string}>({
  dataType:()=>"text",toDriver:encodeStoredToken,fromDriver:decodeStoredToken,
});
