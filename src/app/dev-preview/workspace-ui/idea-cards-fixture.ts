import {workbenchPrompt,type WorkbenchDraft} from "@/domain/ai-workbench";
import {workbenchFixture} from "./ai-workbench-fixture";
const input={...workbenchFixture.initial!.input,task:"ideas" as const,idea:"A subscriber defends their favourite food order in a funny bill challenge.",assistant:"meta_ai" as const,platforms:["instagram","youtube"] as ("instagram"|"youtube")[],location:"Thane",format:"short" as const};
const answer=`### 1. Dost ka secret order, bill kis ka?
Hook: Tera favourite order hai? Toh bill bachane ka game bhi tera!
Payoff: Reveal the real game result and who pays, only after filming.
Filming: Stable phone, both people and the actual order in frame. Use a safe guessing game.
Channel fit: Food, friends, funny reactions and a clear bill stake; not a food-only review.
Sources: Original direction. No inspected source video was supplied.

### 2. Timer wala bite — bhookh ya andaaza?
Hook: Bite se pehle timer rok — closest guess ka bill free?
Payoff: Compare both real estimates, then reveal the agreed winner.
Filming: One wide phone shot for reactions; a close shot of the timer after each turn.
Channel fit: A participant-led food game with an earned reveal. No forced eating or speed-eating.
Sources: Original direction. No inspected source video was supplied.

## Confirm
Agree the budget and rules first. Venue, prices, participant and winner are unconfirmed. Fictional local UI sample only.`;
const initial:WorkbenchDraft={...workbenchFixture.initial!,input,prompt:workbenchPrompt(input,workbenchFixture.initial!.context),results:{pro:answer,api:""}};
export const ideaCardsFixture={...workbenchFixture,initial,task:"ideas" as const};
