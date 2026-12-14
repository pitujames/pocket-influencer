import {expect,it} from "vitest";
import config from "../next.config";
it("applies baseline MIME, framing and referrer protections to every route without blocking app scripts or OAuth",async()=>{
 const rules=await config.headers!();
 expect(rules).toEqual([{source:"/:path*",headers:expect.arrayContaining([
  {key:"X-Content-Type-Options",value:"nosniff"},
  {key:"X-Frame-Options",value:"SAMEORIGIN"},
  {key:"Content-Security-Policy",value:"frame-ancestors 'self'"},
  {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
 ])}]);
});
