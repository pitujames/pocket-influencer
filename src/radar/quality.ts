import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import { competitorSearchTarget } from "@/research/query-plan";
import { foodVenueKind, isSmallSnack } from "@/radar/venue-fit";
import { isPeopleLedFoodShow, isLocationLedShow } from "@/domain/content-format";
import { withinRadarRadius } from "@/radar/location-scope";

export type RadarDraft = {
  idea:string; hook:string; audienceNeed:string; opportunityGap:string; angle:string; whyNow:string; dnaFit:string; format:string;
  participant:string; location:string; game:string; stake:string; payoff:string; venueSourceId?:string;
  venueStatus?:"viral_now"|"rising_local"|"popular_spot"|"verified_place";venueReason?:string;
  sourceIds:string[]; origin:"trend_backed"|"ai_original"|"evergreen"|"outlier";
};

const normalized=(value:string)=>value.toLowerCase().replace(/[’']/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const uuid=/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i;
const vagueGame=/^(?:a |ek )?(?:simple|quick|fun|crazy|interesting|unique|food)?\s*(?:game|challenge|activity|contest)$/i;
const unsafe=/ghost pepper|raw chilli|extreme spice|spiciest|speed eat|eating speed|finish.{0,24}(?:seconds|secs)|choking|hospital|food waste|embarrassing secret|personal secret|blindfold(?:ed)?.{0,24}(?:taste|ingredient|food)|aankh.{0,20}band.{0,65}(?:khan|taste)|bina khaye|without eating|bina paani|(?:sabse zyada|most|maximum).{0,30}bites?|bites?.{0,40}(?:minute|timer|seconds)/i;
const unsupportedHype=/\b(?:legendary|iconic|famous|viral|trending|top[- ]rated)\b/gi;
const hinglishTokens=new Set("hai hain tha thi ka ki ke ko mein mai par aur se toh to jo kya kaun kiska tum aap tera teri tumhara hum agar abhi yeh ye woh wo wala wali karo karna hoga hogi milega bhai khana jagah saath jeeta jeetega haara haarega bill paisa dono yahan wahan ek do teen bas apna apni iska uska karega karegi chahiye mile dikhe bina pehle baad bola bolo bolna jeet haar sawaal sahi galat tak nahi mat".split(" "));

function naturalHinglish(value:string){
  if(/[\u0900-\u097F]/u.test(value))return true;
  const tokens=normalized(value).split(" ");
  return tokens.filter(token=>hinglishTokens.has(token)).length>=2;
}

function evidenceText(item:SourceEvidence){return normalized(`${item.title} ${item.excerpt??""}`)}

export function gameFamily(value:string){
  const game=normalized(value);
  if(/(?:rock paper scissors|stone paper scissors|rock scissors paper)/.test(game))return"rps";
  if(/(?:laugh|smile|hansi|hase|hasa|hans|muskur)/.test(game))return"no-laugh";
  if(/(?:banned|taboo|forbidden|mana|nahi bol).{0,50}(?:word|shabd|naam)|(?:word|shabd).{0,40}(?:banned|taboo|mana)/.test(game))return"taboo-word";
  if(/tongue twister|zubaan|zub[a]?n|line.{0,35}(?:atak|stumble|galti)/.test(game))return"tongue-twister";
  if(/stopwatch|ten seconds|10 second/.test(game)&&!/(?:menu|memory|dekho)/.test(game))return"timer-skill";
  if(/paper.{0,30}(?:flick|target)|(?:flick|target).{0,30}paper/.test(game))return"paper-flick";
  if(/pitch.{0,100}(?:neutral|taster|judge|votes)|(?:neutral|taster).{0,100}pitch/.test(game))return"pitch-jury";
  if(/chain|antakshari|category.{0,120}(?:repeat|dobara)|(?:food names|food naam|food words).{0,40}(?:repeat|dobara)/.test(game))return"food-chain";
  if(/staff.{0,55}(?:clue|guess|choose|select)|(?:clue|guess).{0,30}menu|menu.{0,30}(?:clue|guess)/.test(game))return"menu-clues";
  if(/(?:menu|price|receipt|bill).{0,90}(?:memory|target|predict|rank|estimate|total)|(?:memory|target|predict|rank|estimate).{0,90}(?:menu|price|receipt|bill)/.test(game))return"menu-maths";
  if(/(?:two truths|do sach|ek jhooth|bluff|lie).{0,50}(?:story|baat|reason|jagah)/.test(game))return"personal-bluff";
  if(/(?:secret|secretly).{0,180}(?:sawaal|question|guess)|(?:guess|pehchaan|pehchan).{0,40}(?:order|item)/.test(game))return"order-deduction";
  if(/(?:reaction|first bite|bite ke baad).{0,90}(?:predict|prediction)/.test(game)||/predictions sealed note/.test(game))return"reaction-prediction";
  if(/\bveto\b/.test(game))return"veto-draft";
  if(/number one reason|top reason/.test(game))return"personal-reason";
  if(/(?:labelled a b|labeled a b).{0,100}(?:four votes|tasters)/.test(game))return"taste-ladder";
  if(/(?:receipt amount|actual receipt).{0,100}(?:error|total)/.test(game))return"receipt-guess";
  if(/(?:ek doosre ke liye|one another|each other).{0,90}(?:choose|item|order)/.test(game))return"order-switch";
  if(/one locked judge|one vote one winner/.test(game))return"single-judge";
  if(/visible details|public facing sign/.test(game))return"observation-recall";
  if(/testable yes no claims/.test(game))return"claim-check";
  if(/(?:three|teen) (?:secret )?(?:yes no )?votes|2 of 3 majority/.test(game))return"crowd-verdict";
  if(/thumb wrestl/.test(game))return"thumb-wrestling";
  if(/bottle.*flip|flip.*bottle/.test(game))return"bottle-flip";
  if(/guess.*price|price.*guess/.test(game))return"guess-price";
  if(/trivia|quiz/.test(game))return"trivia";
  return game.replace(/\b(?:friend|follower|stranger|creator|food|challenge|game)\b/g,"").trim();
}

export function isGuessingGame(value:string){
  return /(?:guess|identify|pehchan|pehchaan|prediction|predict|deduction|andaza|andaaza|jhooth|bluff|yes.?no|price.{0,40}(?:compare|batana))/i.test(value)&&!/(?:banned|taboo|nahi bol|mana.{0,20}word)/i.test(value);
}

export function inspectRadarCandidate(candidate:RadarDraft,dna:ChannelDNA,evidenceById:Map<string,SourceEvidence>,seedIdea?:string){
  const issues:string[]=[];
  const primary=(dna.languages[0]??"").toLowerCase();
  const fields=[candidate.idea,candidate.hook,candidate.audienceNeed,candidate.opportunityGap,candidate.angle,candidate.whyNow,candidate.dnaFit];
  if(fields.some(value=>uuid.test(value)))issues.push("Creator-facing copy exposes a technical source id.");
  if(/hinglish/.test(primary))for(const [name,value] of [["idea",candidate.idea],["audience need",candidate.audienceNeed],["angle",candidate.angle],["hook",candidate.hook],["why now",candidate.whyNow]] as const)if(!naturalHinglish(value))issues.push(`${name} is not natural spoken Hinglish.`);
  if(!candidate.participant.trim())issues.push("Participant is missing.");
  if(!candidate.location.trim())issues.push("Location or spot type is missing.");
  if(vagueGame.test(candidate.game.trim())||candidate.game.trim().split(/\s+/).length<4)issues.push("Game is vague; give exact playable rules.");
  const foodShow=isPeopleLedFoodShow(dna);
  if(foodShow&&/hidden task|final mutual challenge|quick final choice|some tie.?break|koi.{0,15}tie.?break|zyada accurate.{0,40}(?:point|jeet)/i.test(candidate.game))issues.push("Rules leave the task, scoring or tie outcome undefined; state the exact action and observable result.");
  if(foodShow&&/(?:tie.{0,70}(?:aakhri|last|final|sudden death).{0,35}round|sudden death.{0,70}(?:pehle|first).{0,20}(?:sahi|correct|bol))/i.test(candidate.game)&&!/(?:coin|sikka|draw lots|split.{0,15}bill|bill.{0,15}split|chit|sealed.{0,15}rank)/i.test(candidate.game))issues.push("An extra/sudden-death round can tie again or reward shouting; give a finite observable tie resolution.");
  if(foodShow&&/kuch ungli|some fingers|(?:ek|a) number (?:chup|secret)/i.test(candidate.game)&&!/(?:0.{0,8}5|zero.{0,8}five|1.{0,8}5|1.{0,8}10|1 se 10|range|digits?)/i.test(candidate.game))issues.push("Specify the legal number/finger range and simultaneous lock/reveal so neither player can change their answer after seeing the other.");
  if(foodShow&&/(?:touch karke|touching food|chhoo(?:kar| ke)|chhu(?:kar| ke)).{0,60}(?:guess|pehchan|identify)|(?:food|items?|khana).{0,50}touch karke/i.test(candidate.game))issues.push("Do not handle shared food as a guessing prop; use a hygienic non-food task and keep the actual meal as the reward.");
  if(foodShow&&/(?:battery|calculator).{0,100}(?:digit|percentage)|(?:digit|percentage).{0,100}battery/i.test(candidate.game))issues.push("A phone value or unrestricted digit is not a fair skill/strategy contest; define constrained actions that either player cannot rig.");
  const venueEvidence=candidate.venueSourceId?evidenceById.get(candidate.venueSourceId):undefined;
  const venueName=venueEvidence?.title.split(" · ")[0]??candidate.location;
  const kind=foodVenueKind(venueName,venueEvidence?.excerpt);
  if(foodShow&&isSmallSnack(kind)&&/₹\s*500|\b(?:rs\.?\s*500|500\s*(?:rs|rupees))\b/i.test(`${candidate.idea} ${candidate.hook} ${candidate.game} ${candidate.stake} ${candidate.payoff}`))issues.push("A single-snack or mithai spot cannot inherit an arbitrary ₹500 game stake.");
  if(foodShow&&isSmallSnack(kind)&&/(?:three|teen|3)\s*(?:menu|dish|item|picks?|combos?)|(?:menu|dish|item|picks?|combos?)\s*(?:three|teen|3)|3x3\s*bingo|menu\s*(?:memory|bingo|auction|draft)|receipt\s*(?:target|prediction)/i.test(`${candidate.idea} ${candidate.game}`))issues.push("This game assumes a multi-item menu at a small snack spot.");
  if(foodShow&&/staff.{0,80}(?:clue|judge|verify|vote|lock|choose|select|score|target)|(?:clue|judge|vote).{0,80}staff/i.test(candidate.game))issues.push("Game requires unconfirmed staff participation.");
  if(foodShow&&gameFamily(candidate.game)==="rps"&&!dna.nonNegotiables?.some(rule=>/rock.?paper|stone.?paper/i.test(rule)))issues.push("Rock-paper-scissors is only an example in the episode flow, not a fresh contextual game.");
  if(foodShow&&/(?:host|tum|creator).{0,75}(?:score|rating|rate|number).{0,80}(?:predict|guess|closest|kareeb)|(?:predict|prediction).{0,80}(?:tum|host).{0,50}(?:score|rating|1.?5)/i.test(candidate.game))issues.push("A player cannot control the subjective answer that decides their own bill; use an observable or neutral result.");
  if(foodShow&&/(?:exact|main|specific|sahi).{0,35}(?:ingredient|masala)|(?:ingredient|masala).{0,35}(?:guess|accurate)/i.test(candidate.game))issues.push("Ingredient guessing has no verified answer or neutral scoring method.");
  if(foodShow&&/coin toss|arm.?wrestl|thumb.?wrestl|spoon.{0,40}(?:race|nimbu|lemon)|number.{0,35}(?:1 se|1 to|between)/i.test(candidate.game))issues.push("This is a generic unrelated physical/number game pasted onto a food venue.");
  if(foodShow&&/dono safe|both safe|dono winner|both win/i.test(candidate.game))issues.push("Game has no clear winner and loser when both players match; specify a playable tie-break.");
  const creatorBudget=seedIdea?.match(/(?:₹|rs\.?\s*)(\d+)/i)?.[1];
  const amounts=[...`${candidate.idea} ${candidate.hook} ${candidate.game} ${candidate.stake} ${candidate.payoff}`.matchAll(/(?:₹\s*|\brs\.?\s*)(\d+)/gi)].map(match=>match[1]);
  if(foodShow&&amounts.some(amount=>amount!==creatorBudget))issues.push("Do not invent an exact rupee amount; use the actual order and an agreed cap unless the current creator setup gives that amount.");
  if(foodShow&&!/(?:₹|rs\.?|rupees?|pay|bill|winner|loser|jeet|haar|free|stake)/i.test(`${candidate.stake} ${candidate.payoff}`))issues.push("Winner/loser stake and payoff are not concrete.");
  if(unsafe.test(`${candidate.idea} ${candidate.game} ${candidate.stake} ${candidate.payoff} ${candidate.hook}`))issues.push("Challenge uses an unsafe or forbidden eating mechanic.");
  if(foodShow&&seedIdea&&gameFamily(candidate.game)==="rps")issues.push("Creator asked for a fresh contextual direction; rock-paper-scissors is too generic here.");
  if(candidate.origin==="trend_backed"&&!candidate.sourceIds.length)issues.push("Trend claim requires supplied evidence.");
  if(candidate.sourceIds.some(id=>!evidenceById.has(id)))issues.push("Cites evidence not supplied to this research run.");
  const allowed=new Set(candidate.sourceIds);
  const citedItems=candidate.sourceIds.map(id=>evidenceById.get(id)).filter((item):item is SourceEvidence=>Boolean(item));
  const citedText=citedItems.map(evidenceText).join(" ");
  if(foodShow&&/\b(?:search volume|people are searching|log search kar|search ho raha)\b/i.test(candidate.audienceNeed)&&!citedItems.some(item=>item.signalType==="search_demand"||item.signalType==="community_question"))issues.push("Search demand is claimed without search or question evidence.");
  if(/competitor|rival/i.test(candidate.opportunityGap)){
    const targets=(dna.directCompetitors??[]).map(competitorSearchTarget).map(normalized).filter(Boolean);
    const competitorCited=citedItems.some(item=>item.platform==="youtube"&&targets.some(target=>evidenceText(item).includes(target)));
    if(!competitorCited)issues.push("Competitor-gap claim does not cite that competitor's evidence on this card.");
  }
  const hype=[...`${candidate.idea} ${candidate.whyNow}`.matchAll(unsupportedHype)].map(match=>normalized(match[0]));
  const venuePlatforms=new Set(candidate.sourceIds.map(id=>evidenceById.get(id)?.platform).filter(Boolean));
  const verifiedViral=candidate.venueStatus==="viral_now"&&Boolean(candidate.venueSourceId)&&venuePlatforms.size>=2;
  if(hype.some(claim=>!(claim==="viral"&&verifiedViral)&&!citedText.includes(claim)))issues.push("Creator-facing copy makes an unsupported hype claim such as famous, iconic, legendary, viral or trending.");
  if(candidate.venueSourceId){
    const source=evidenceById.get(candidate.venueSourceId);
    if(candidate.origin!=="trend_backed"||!allowed.has(candidate.venueSourceId)||!source)issues.push("Named venue is not backed by cited evidence.");
    else{
      const venueWords=normalized(candidate.location).split(" ").filter(word=>word.length>3);
      const sourceText=evidenceText(source);
      if(!venueWords.some(word=>sourceText.includes(word)))issues.push("Named venue does not match its cited source.");
    }
  }else if(isLocationLedShow(dna)&&candidate.origin!=="trend_backed"&&!/spot type|type of|creator chooses|participant chooses|favourite place|favorite place|local spot/i.test(candidate.location)){
    const seed=normalized(seedIdea??"");
    const supportedByCreator=normalized(candidate.location).split(" ").filter(word=>word.length>3).some(word=>seed.includes(word));
    if(!supportedByCreator)issues.push("Unsupported original names a specific-looking place instead of a spot type chosen by the participant.");
  }
  return[...new Set(issues)];
}

export function inspectRadarPortfolio(candidates:RadarDraft[],dna:ChannelDNA,evidence:SourceEvidence[],seedIdea?:string,radiusKm=5){
  const evidenceById=new Map(evidence.map(item=>[item.id,item]));
  const issues=candidates.flatMap((candidate,index)=>inspectRadarCandidate(candidate,dna,evidenceById,seedIdea).map(issue=>`Idea ${index+1}: ${issue}`));
  const gameKeys=candidates.map(item=>gameFamily(item.game));
  if(new Set(gameKeys).size<Math.min(6,candidates.length))issues.push("Portfolio repeats game mechanics; every returned idea needs a genuinely different playable game.");
  const foodShow=isPeopleLedFoodShow(dna);
  if(foodShow&&candidates.filter(item=>isGuessingGame(item.game)).length>1)issues.push("Portfolio has too many guess/reveal games; keep at most one and use different direct competitions for the rest.");
  const base=normalized(dna.baseLocation??dna.regions[0]??"");
  if(isLocationLedShow(dna)&&!seedIdea&&base&&candidates.some(item=>{
    const source=item.venueSourceId?evidenceById.get(item.venueSourceId):undefined;
    return !withinRadarRadius({distanceKm:source?.distanceKm,locationScope:source?.locationScope,location:item.location},base,radiusKm);
  }))issues.push(`First portfolio must stay centred on ${dna.baseLocation??dna.regions[0]} before widening the radius.`);
  return[...new Set(issues)];
}
