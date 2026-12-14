import {workbenchFixture} from "./ai-workbench-fixture";
import {workbenchPrompt,type WorkbenchDraft} from "@/domain/ai-workbench";
export const showdownAnswer=`## Hook
Tera favourite order hai? Toh bill bachane ka guess bhi tera!
## Alternatives
### A. Trust meets pressure
Spoken: Tera favourite order hai? Toh bill bachane ka guess bhi tera!
First frame: Fixed phone at chest height on a stable ledge, about 1.5 metres away. Both people and the covered order stay in the vertical frame; no camera movement. Point to the guest, then the order.
Why: It turns the guest's real favourite order into a simple question with an earned reveal.
Watch-out: Agree the bill rule before filming; do not invent a confident reaction.
### B. Make the stake immediate
Spoken: Favourite order pe bharosa hai—bill ke liye khelke dikha!
First frame: Same stable wide phone setup. Guest points at the order, creator holds the face-down receipt; keep both faces visible.
Why: The challenge and consequence are clear before the food details.
Watch-out: Use a playful tone; participation and the agreed budget stay voluntary.
### C. Two sides, one bill
Spoken: Order tera, guess mera—bill kiski jeb se niklega?
First frame: Same chest-height fixed phone and two-person frame. Each person points to their own written guess beside the covered receipt.
Why: A visible contrast gives both people a role and a reason to watch the comparison.
Watch-out: Keep the actual amount and winner hidden until the real result.
## First shot
1. Confirm participation, rule and budget off camera.
2. Place the phone on a stable support; frame both people and the order.
3. Point to the real order and speak the opening before the receipt reveal.
## Story
0–3s | Say: Tera favourite order hai? Toh bill bachane ka guess bhi tera! | Show: Two people and the order. | Cut: On the pointing gesture. | Keep watching: Who really knows this order?
3–8s | Say: Dono ek guess likhenge; agreed closest-guess rule se bill decide hoga. | Show: Both blank slips, receipt face down. | Cut: Once the rule is understood. | Keep watching: A fair result is possible.
8–17s | Say: Pehle apna guess lock karte hain. | Show: Equal turns and actual guesses. | Cut: Between completed turns, keep the proof. | Keep watching: Reveal both guesses before the receipt.
17–24s | Say: Ab receipt se compare karo. | Show: Actual amount and both reactions. | Cut: Hold the readable result and genuine reaction. | Keep watching: The result answers the opening.
24–30s | Say: Jo actual winner nikla, usi agreed rule ka result bolo; ek specific food detail do. | Show: Real outcome and one bite. | Cut: After the earned payoff, no repeated setup. | Keep watching: Close the episode honestly.
## Retention
Open with the relationship and stake; explain one simple rule, lock both guesses, then reveal the receipt. Main risk: too much rule explanation. Cut repeated instructions, not the proof or reaction.
## Edit
Cut on gestures, completed guesses and the receipt turn. Keep speech clear; use readable short captions for rule and result. Hold the real reaction. Use only music you have rights to, and check the exported audio.
## Posting
YouTube: draft title “Order Tera, Bill Kiska?”; describe the actual food game in natural Hinglish. Instagram: lead with the two guesses and bill question. Use relevant food-game/Thane keywords only after the location is confirmed. One optional participation prompt, not a follow/save/share stack. Copy stays a draft until footage and facts are reviewed.
## Payoff
Show both real guesses, the actual receipt and the agreed outcome. The winner is unknown until filming.
## Confirm
Fictional UI acceptance sample, not a real model response. Venue, order, amount, participation, budget and winner are unconfirmed. No public action is approved.`;
export const fullPlanAnswer=showdownAnswer.replace("## Alternatives\n"+showdownAnswer.split("## Alternatives\n")[1].split("## First shot")[0],"").replace("## First shot","## Filming").replace("## Story","## Script");
const input={...workbenchFixture.initial!.input,idea:"A subscriber defends their favourite food order in a fair guessing game for the bill.",facts:"Fictional local UI example. Actual amount, venue and winner are unknown.",task:"hooks" as const,location:"Thane",platforms:["youtube","instagram"] as ("youtube"|"instagram")[]};
const initial:WorkbenchDraft={...workbenchFixture.initial!,input,prompt:workbenchPrompt(input,workbenchFixture.initial!.context),results:{pro:showdownAnswer,api:""}};
export const showdownFixture={...workbenchFixture,initial,task:"hooks" as const};
