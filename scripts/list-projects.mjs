import postgres from "postgres";
import fs from "fs";

const envFile = fs.existsSync(".env.local") ? ".env.local" : ".env";
const envText = fs.readFileSync(envFile, "utf-8");
let dbUrl = "";
for (const line of envText.split("\n")) {
  if (line.startsWith("DATABASE_URL=")) {
    dbUrl = line.slice("DATABASE_URL=".length).trim().replace(/^['"]|['"]$/g, "");
    break;
  }
}

const sql = postgres(dbUrl);
const rows = await sql`SELECT id, title, stage, created_at, updated_at FROM projects ORDER BY updated_at DESC;`;
console.log(`Total projects: ${rows.length}`);
rows.forEach((r, i) => {
  console.log(`${i + 1}. [${r.title}] (ID: ${r.id}, Stage: ${r.stage}, Updated: ${r.updated_at})`);
});
await sql.end();
