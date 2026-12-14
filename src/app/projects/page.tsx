import Link from "next/link";
import {Plus} from "lucide-react";
import { loadShellWorkspace } from "@/data/shell";
import {ProjectLibrary} from "@/components/ProjectLibrary";
import {PageIntro} from "@/components/PageIntro";
import "./projects.css";

export default async function Projects(){
  const workspace=await loadShellWorkspace();
  return <main className="content projects-page"><PageIntro eyebrow="Your workspace" title="Projects" body="Pick up a video where you left off." action={<Link className="btn" href="/ideas?new=1"><Plus size={15}/>New idea</Link>}/>
    <ProjectLibrary projects={workspace.projects}/>
  </main>
}
