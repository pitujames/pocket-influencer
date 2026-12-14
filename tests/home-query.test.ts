import {expect,it,vi} from "vitest";
import {drizzle} from "drizzle-orm/postgres-js";
vi.mock("server-only",()=>({}));
import {latestHomeProjectQuery} from "@/data/home-query";
it("correlates a direct-upload brief with the OUTER project id",()=>{
 const query=latestHomeProjectQuery(drizzle.mock(),"owned-channel").toSQL();
 const compact=query.sql.replace(/\s+/g,"");
 expect(compact).toContain('"artifacts"."project_id"="projects"."id"');
 expect(compact).not.toContain('"artifacts"."project_id"="id"');
});
it("limits the latest project to the already-owned channel",()=>{
 const query=latestHomeProjectQuery(drizzle.mock(),"owned-channel").toSQL();
 expect(query.sql).toContain('inner join "channels"');
 expect(query.params).toContain("owned-channel");expect(query.params).toContain(1);
});
