import { afterEach, beforeEach, expect, it, vi } from "vitest";
const state=vi.hoisted(()=>({upload:vi.fn(),fetch:vi.fn()}));
vi.mock("@vercel/blob/client",()=>({upload:state.upload}));
import {uploadProjectMedia} from "@/components/media-upload-client";
class FakeXHR {
  static sent:FakeXHR[]=[];
  upload:{onprogress?: (event:any)=>void}={};status=200;headers:Record<string,string>={};body:unknown;onload?:()=>void;onerror?:()=>void;onabort?:()=>void;
  open=vi.fn();setRequestHeader=(key:string,value:string)=>{this.headers[key]=value;};
  send=(body:unknown)=>{this.body=body;FakeXHR.sent.push(this);};abort=vi.fn(()=>this.onabort?.());
}
const sent=async(count:number)=>vi.waitFor(()=>expect(FakeXHR.sent).toHaveLength(count),{timeout:2000,interval:10});
let memory:Map<string,string>;
beforeEach(()=>{
  vi.useFakeTimers({toFake:["setTimeout","clearTimeout"]});memory=new Map();FakeXHR.sent=[];state.upload.mockReset();state.fetch.mockReset();
  vi.stubGlobal("localStorage",{getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>memory.set(key,value)});
  vi.stubGlobal("XMLHttpRequest",FakeXHR);vi.stubGlobal("fetch",state.fetch);
  state.fetch.mockImplementation(async(_url:string,init:RequestInit)=>{const body=JSON.parse(init.body as string);return{ok:true,json:async()=>body.action==="start"?{jobId:"synthetic-upload",sessionUrl:"https://example.invalid/never-requested",offset:0}:{approved:true}};});
});
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});
it("stops a stalled Drive transfer and resumes the SAME request/file identity instead of duplicating its master",async()=>{
  const file=new File(["synthetic-bytes-only"],"resume.mp4",{type:"video/mp4",lastModified:1}),progress=vi.fn();
  const first=uploadProjectMedia(file,"synthetic-resume","drive",progress);const failed=expect(first).rejects.toThrow("No upload progress");await sent(1);
  expect(FakeXHR.sent).toHaveLength(1);await vi.advanceTimersByTimeAsync(120_001);await failed;expect(FakeXHR.sent[0].abort).toHaveBeenCalledOnce();
  const firstId=JSON.parse(state.fetch.mock.calls[0][1].body).upload.requestId;
  state.fetch.mockImplementation(async(_url:string,init:RequestInit)=>({ok:true,json:async()=>JSON.parse(init.body as string).action==="start"?{jobId:"synthetic-upload",sessionUrl:"https://example.invalid/never-requested",offset:4}:{approved:true}}));
  const resumed=uploadProjectMedia(file,"synthetic-resume","drive",progress);await sent(2);
  expect(JSON.parse(state.fetch.mock.calls[1][1].body).upload.requestId).toBe(firstId);expect(FakeXHR.sent[1].headers["Content-Range"]).toBe(`bytes 4-${file.size-1}/${file.size}`);
  FakeXHR.sent[1].onload?.();await expect(resumed).resolves.toMatchObject({approved:true});expect(progress).toHaveBeenLastCalledWith(100);expect(state.fetch).toHaveBeenCalledTimes(3);
});
it("keeps a slow transfer alive while actual progress continues and clears its watchdog after completion",async()=>{
  const promise=uploadProjectMedia(new File(["synthetic"],"progress.mp4",{type:"video/mp4"}),"synthetic-progress","drive",vi.fn());await sent(1);
  const xhr=FakeXHR.sent[0];await vi.advanceTimersByTimeAsync(100_000);xhr.upload.onprogress?.({lengthComputable:true,loaded:3,total:9});await vi.advanceTimersByTimeAsync(100_000);expect(xhr.abort).not.toHaveBeenCalled();
  xhr.onload?.();await expect(promise).resolves.toMatchObject({approved:true});await vi.advanceTimersByTimeAsync(130_000);expect(xhr.abort).not.toHaveBeenCalled();
});
it("cancels an active Drive transfer without reporting completion or submitting its finalize request",async()=>{
  const control=new AbortController(),progress=vi.fn();const promise=uploadProjectMedia(new File(["synthetic"],"cancel.mp4",{type:"video/mp4"}),"synthetic-cancel","drive",progress,undefined,control.signal);const failed=expect(promise).rejects.toThrow("Transfer stopped");await sent(1);control.abort();await failed;
  expect(FakeXHR.sent[0].abort).toHaveBeenCalledOnce();expect(state.fetch).toHaveBeenCalledTimes(1);expect(progress).not.toHaveBeenCalledWith(100);
});
it("does not start any transfer when already cancelled and forwards cancellation to the existing private Blob SDK",async()=>{
  const file=new File(["synthetic"],"blob.mp4",{type:"video/mp4"}),control=new AbortController();control.abort();await expect(uploadProjectMedia(file,"synthetic-blob","blob",vi.fn(),undefined,control.signal)).rejects.toThrow("Transfer stopped");expect(state.upload).not.toHaveBeenCalled();expect(state.fetch).not.toHaveBeenCalled();
  const next=new AbortController();state.upload.mockResolvedValue({pathname:"synthetic"});await uploadProjectMedia(file,"synthetic-blob","blob",vi.fn(),undefined,next.signal);expect(state.upload).toHaveBeenCalledWith(expect.any(String),file,expect.objectContaining({access:"private",abortSignal:next.signal}));
});
it("does not finalize partial or failed Drive responses",async()=>{
  const promise=uploadProjectMedia(new File(["synthetic"],"partial.mp4",{type:"video/mp4"}),"synthetic-partial","drive",vi.fn());const failed=expect(promise).rejects.toThrow("only part");await sent(1);FakeXHR.sent[0].status=308;FakeXHR.sent[0].onload?.();await failed;expect(state.fetch).toHaveBeenCalledTimes(1);
});
