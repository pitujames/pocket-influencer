import {afterEach,describe,it,expect} from "vitest";
import {mkdtemp,mkdir,copyFile,writeFile,readFile,readdir,rm} from "node:fs/promises";
import {join,resolve} from "node:path";
import {prepareWorkspace,makeWorkspaceConfig} from "../assistant-client/setup.mjs";
import {CREATORCREW_HOST_TOOLS} from "../assistant-client/antigravity-config.mjs";
const base=resolve(".qa-temp");const fixtures=[];
async function fixture(){await mkdir(base,{recursive:true});const root=await mkdtemp(join(base,"workspace-setup-test-"));fixtures.push(root);await mkdir(join(root,"skills","creatorcrew"),{recursive:true});for(const name of ["GEMINI.md","bridge.mjs"]){await copyFile(join("assistant-client",name),join(root,name));}await copyFile("assistant-client/skills/creatorcrew/SKILL.md",join(root,"skills","creatorcrew","SKILL.md"));return root;}
afterEach(async()=>{for(const root of fixtures.splice(0)){if(!root.startsWith(base+"\\workspace-setup-test-")&&!root.startsWith(base+"/workspace-setup-test-"))throw new Error("Unsafe cleanup path");await rm(root,{recursive:true,force:true});}});
describe("native assistant workspace preparation without model usage",()=>{
  it("writes only dedicated workflow/config files, contains no bearer and does not require a private connection",async()=>{
    const root=await fixture();const result=await prepareWorkspace(root);expect(result.connectionPresent).toBe(false);expect(result.workspace).toBe(join(root,"workspace"));
    const config=JSON.parse(await readFile(result.configFile,"utf8"));expect(config.mcpServers["creatorcrew-personal"].args).toEqual([join(root,"bridge.mjs")]);expect(config.mcpServers["creatorcrew-personal"].enabledTools).toEqual(CREATORCREW_HOST_TOOLS);expect(config.mcpServers["creatorcrew-personal"].env).toBeUndefined();
    expect(await readFile(join(result.workspace,"GEMINI.md"),"utf8")).toContain('format:"paged"');expect(await readdir(join(root,".private"))).toEqual([]);expect(await prepareWorkspace(root)).toEqual(result);
  });
  it("preserves the existing private connection byte-for-byte without opening or validating it",async()=>{
    const root=await fixture();await mkdir(join(root,".private"));const target=join(root,".private","connection.json");const saved="a connection fixture, intentionally not valid JSON";await writeFile(target,saved);
    expect((await prepareWorkspace(root)).connectionPresent).toBe(true);expect(await readFile(target,"utf8")).toBe(saved);
  });
  it("preflights all existing targets and refuses to overwrite different user configuration",async()=>{
    const root=await fixture();await mkdir(join(root,"workspace",".agents"),{recursive:true});const target=join(root,"workspace",".agents","mcp_config.json");await writeFile(target,"USER-OWNED");
    await expect(prepareWorkspace(root)).rejects.toThrow("different configuration");expect(await readFile(target,"utf8")).toBe("USER-OWNED");expect(await readdir(join(root,"workspace"))).toEqual([".agents"]);
  });
  it("uses only a supplied local Node and fixed bridge path, no fixed model, remote command or credit mode",()=>{
    const config=makeWorkspaceConfig("node-fixture","bridge-fixture");expect(config.mcpServers["creatorcrew-personal"]).toEqual({command:"node-fixture",args:["bridge-fixture"],timeoutSeconds:30,enabledTools:CREATORCREW_HOST_TOOLS});expect(()=>makeWorkspaceConfig("","")).toThrow();
  });
});
