import {notFound} from "next/navigation";
import {IdeaWorkspace} from "@/components/IdeaWorkspace";
import type {RadarWorkspaceData} from "@/data/radar";
import {IDEA_REVIEW_VERSION} from "@/domain/idea-quality";
import "../../ideas/ideas.css";

// Fictional visual fixture only; the /dev-preview proxy blocks it on Vercel.
export default function IdeasPreview(){
  if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL)notFound();
  const radar:RadarWorkspaceData={signedIn:false,brainReady:false,dnaChanged:false,health:[],evidence:[],channel:{name:"Fictional food show",languages:["Hinglish"],regions:["Local area"],foodChallenge:true},run:{id:"00000000-0000-4000-8000-000000000011",payload:{query:"Illustrative shoot brief",generatedAt:"2026-10-23T10:00:00Z",candidates:[{
    id:"sample",idea:"Ek veto: dost apni safe pick badlega?",hook:"Tera favourite order, lekin ek veto mera—apni choice badlega ya bill bharega?",
    whyNow:"Yeh illustrative original hai, real research ya live trend nahi.",dnaFit:"Person-led rivalry aur actual agreed order ka bill.",format:"People-led food challenge",participant:"Proposed adult friend; consent aur favourite nomination confirm karni hai.",location:"Local food spot — participant chooses",
    game:"Dono onsite menu se ek pick likhkar lock karein. Ek baar opponent ki pick veto kar sakte hain, phir final choices lock. Consenting neutral taster pehle ek final pick dene par agree kare; selected pick wala jeete. Taster pass kare toh round cancel, dono apna bill dein.",gameSummary:"Ek food pick, ek veto, phir neutral taster ki final choice; pass par round cancel aur apna-apna bill.",
    watchFor:"Veto ke baad dost apni safe choice kaise badlega aur final taster kya choose karega?",
    stake:"Do actual agreed items ka bill; cap aur dietary needs pehle lock.",payoff:"Winner ka agreed order treat hoga; loser actual receipt pay karega.",
    shootBrief:{humanTension:"Regular dost ki safe pick ko host ek hi veto se badal sakta hai; alternative choose karna uska real risk hai.",viewerTakeaway:"Actual orders, receipt aur taste ke reasons record karo; viewer ko apni next visit ke liye choice mile, invented rating nahi.",shootChecks:["Dost aur independent taster ki consent, availability aur favourite nomination confirm karo.","Onsite suitable alternatives, dietary needs aur mutually agreed bill cap lock karo.","Filming permission aur taster ki final choice/pass rule shoot se pehle explain karo."],storyEngine:{
      firstFrame:"Dono locked picks ke saamne ek-ek veto token dikhao; final choices abhi mat kholo.",viewerQuestion:"Regular order par bharosa rakhne wala dost veto ke baad kya choose karega?",decision:"Apna ek veto kab use karna hai aur uske baad kaunsi alternative pick lock hogi, camera par dikhao.",reveal:"Neutral taster ki actual final pick khule; consent withdraw ho toh round cancel aur apna-apna bill.",sendTo:"Group ke us dost ko bhejne ki wajah jo hamesha sabka order decide karta hai.",saveFor:"Actual available order aur receipt ka context hi next visit ki reference hoga; koi forced save CTA nahi.",
    }},ideaReviewVersion:IDEA_REVIEW_VERSION,
    platforms:["youtube","instagram"],sourceIds:[],origin:"ai_original",queue:"build_next",score:65,confidence:"low",
  }]}}};
  return <><p className="action-notice" role="status">LOCAL VISUAL FIXTURE — manually written sample, not an AI result, verified venue or live account. Do not send or save from this page.</p><IdeaWorkspace selectedIdeas={[]} radar={radar}/></>;
}
