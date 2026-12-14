import Link from "next/link";
import {ProWorkInProgress} from "./ProWorkInProgress";
import "./companion-setup.css";
export function CompanionSetup(_props:{signedIn:boolean;version:string}){return <main className="content companion-setup"><span className="eyebrow">YOUR AI OPTIONS</span><h1>Companion is being reworked.</h1><ProWorkInProgress/><Link className="btn" href="/settings/assistant">Open saved work & API options →</Link><details><summary>Existing private connections</summary><p>Previously saved work and connection controls remain available.</p><Link href="/settings/assistant/advanced">Review previous connections</Link></details></main>;}
