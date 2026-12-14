import type { ChannelDNA, SourceEvidence } from "@/domain/contracts";
import { competitorSearchTarget } from "@/research/query-plan";
import { comparableSnackKey, isSmallSnack, orderScope, venueKind, type FoodVenueKind } from "@/radar/venue-fit";
import { rankVenueSignals, venueEvidenceKey, type VenueSignal, type VenueStatus } from "@/radar/venue-signals";
import { withinRadarRadius } from "@/radar/location-scope";

type FallbackCandidate = {
  idea: string; hook: string; audienceNeed: string; opportunityGap: string; angle: string; whyNow: string; dnaFit: string;
  format: string; participant: string; location: string; game: string; stake: string; payoff: string;
  venueSourceId: string; venueStatus?: VenueStatus; venueReason?: string;
  platforms: Array<"youtube" | "instagram" | "facebook" | "threads" | "pinterest" | "snapchat" | "x">;
  sourceIds: string[]; origin: "trend_backed" | "evergreen"; queue: "shoot_now" | "build_next" | "anytime";
  scoreBreakdown: { demand: number; momentum: number; gap: number; dnaFit: number; feasibility: number }; confidence: "low" | "medium";
};
type Recipe = { title: string; participant: string; allowed: FoodVenueKind[]; hook: string; game: string; angle: string; answer: string; queue?: "shoot_now" | "build_next" };
const norm = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const all: FoodVenueKind[] = ["single_snack", "sweets", "quick_bites", "full_meal", "unknown"];
const variety: FoodVenueKind[] = ["sweets", "quick_bites", "full_meal", "unknown"];
const meals: FoodVenueKind[] = ["quick_bites", "full_meal", "unknown"];

// Each slot has a different decision/winner rule. No recipe assumes staff help,
// a three-item menu at a vada-pav stall, or a fixed bill amount.
const recipes: Recipe[] = [
  {title:"local ka verdict",participant:"Ek local follower jo is spot ko nominate kare",allowed:all,
    hook:"Local ki favourite jagah dobara aane layak hai ya nahi—teen votes ka verdict galat hua toh bill tera!",
    game:"Order se pehle follower YES aur tum NO (ya ulta) lock karo: kya teen consenting tasters mein se kam se kam do is spot ko dobara choose karenge? Ek actual order ko shareable portions mein taste karao; teen secret YES/NO votes kholo. Majority jis prediction se match kare, woh jeetega. Tie nahi ho sakta.",
    angle:"Follower ki recommendation ko real local verdict se test karo; viewer ko spot ka honest answer milega.",answer:"Kya yeh local recommendation repeat-visit layak hai?"},
  {title:"dost ka favourite-spot no-laugh duel",participant:"Best friend jo is spot ko apni favourite nominate kare",allowed:all,
    hook:"Apni favourite jagah defend kar, lekin hansa toh bill tera—ab reason bol!",
    game:"Dono baari-baari 20 seconds apni favourite jagah defend karo; opponent playful food-related sawaal pooche. Apne turn mein jo pehle hanse uska time record karo; zyada der serious rehne wala round jeete. Best of three, equal time par replay; koi personal insult nahi.",
    angle:"Dost ki actual recommendation aur spontaneous banter ek hi scene mein nikalo; khane ka honest verdict game ke result se alag rahega.",answer:"Dost ko yahan ki kaunsi cheez baar-baar laati hai?"},
  {title:"follower ka secret order",participant:"Follower jo yahan ka apna real favourite order choose kare",allowed:variety,
    hook:"Tere favourite order tak sirf teen yes/no sawaal—guess kiya toh tu bill bharega!",
    game:"Follower onsite available menu se apna real favourite item secretly lock karega. Tum sirf teen YES/NO sawaal poochoge, phir ek final item guess. Exact match par tum jeete; warna follower jeeta. Reveal ke baad wahi item order hoga—koi imaginary dish nahi.",
    angle:"Real follower ki personal pick ko deduction game banao; end mein viewer ko actual order pata chale.",answer:"Regular customer yahan kya order karta hai?"},
  {title:"local ki recommendation, ek food word banned",participant:"Willing local jo yahan ka actual favourite order bataye",allowed:all,
    hook:"Apna favourite order samjha, bas uska naam bolna mana hai—zubaan phisli toh bill tera!",
    game:"Actual order dekhkar dono uske naam ka ek common word banned lock karo. Ek player 20 seconds recommendation explain kare, doosra us food par normal sawaal pooche; banned word bolne par point opponent ko. Roles swap karke best of three; tied round repeat karo.",
    angle:"Local ka real order aur recommendation niklegi; funny word trap sirf bill decide karega, food ki quality nahi.",answer:"Regular yahan kya order karta hai aur kyun?"},
  {title:"guest ka one-veto duel",participant:"Ek guest creator jo is jagah par apni pick defend kare",allowed:meals,
    hook:"Guest meri choice ek baar veto kar sakta hai—phir kiska order jeetega?",
    game:"Dono onsite available menu se ek-ek alag item privately choose karenge. Har player doosre ki pick ek baar veto karke alternative choose karwa sakta hai. Final do items ka naam chhupakar ek consenting taster ko taste karao; taste aur value mein jis item ko woh choose kare, uska player jeeta. Dietary limits aur order cap pehle agree karo.",
    angle:"Guest collab ko actual choice, one veto aur real taste verdict se game banao.",answer:"Is spot par do real options mein better pick kaunsi hai?",queue:"build_next"},
  {title:"dost ki local-food chain, no-repeat bill battle",participant:"Dost jo apni favourite local jagah nominate kare",allowed:all,
    hook:"Local foodie hai toh food names repeat mat kar—teen second chup hua toh bill tera!",
    game:"Favourite order reveal ke baad us food category ke names baari-baari bolo, jaise Indian snacks ya main dishes; category dono pehle agree karo. Har turn teen seconds, repeat ya category ke bahar naam bolne par round loss. Phone timer aur camera se best of three, disputed word par round replay.",
    angle:"Follower ki foodie confidence aur local knowledge ko direct rivalry banao; actual order par taste/value verdict bhi do.",answer:"Is local ki favourite pick tumhare next visit ke kaam aayegi?"},
  {title:"dost ka ten-second bill rescue",participant:"Dost jo actual food order aur bill cap agree kare",allowed:meals,
    hook:"Khane ka order tera, bill bacha sakta hai bas ten-second ka timer!",
    game:"Phone stopwatch ka display chhupakar dono baari-baari ten seconds par stop karo; actual reading camera par reveal hogi. Ten seconds se jiska absolute error kam, woh round jeete; best of three, exact tie replay. Khane ki speed ka game nahi hai.",
    angle:"Ek simple portable skill wager ko dost ke favourite order aur actual receipt ke reveal se jodo; is game ko trending claim nahi karna.",answer:"Dost ka favourite actual meal aur final bill kya nikla?"},
  {title:"follower ka spot-detail recall",participant:"Follower jo is spot ko apni favourite nominate kare",allowed:all,
    hook:"Fifteen second mein jagah observe kar—follower se zyada details yaad rahi toh khana tera!",
    game:"Dono venue ke public-facing sign, counter aur menu board ko 15 seconds dekho; phir bina phone ya board dekhe paanch visible details alag likho. Camera footage se har correct detail ko one point; zyada points jeetega. Tie par ek extra visible detail ka sudden-death answer. Koi staff participation zaroori nahi.",
    angle:"Follower ki known jagah par first-timer ki observation ko small, shootable wager banao.",answer:"Is local spot mein kya cheez genuinely yaad reh jaati hai?"},
  {title:"guest ka favourite-order pitch battle",participant:"Guest creator jo yahan apna real favourite order choose kare",allowed:meals,
    hook:"Teri pick ya meri pick—taste se pehle pitch, aur bill neutral vote se!",
    game:"Dono apni actual food pick ki 15-second honest pitch do; phir ek neutral consenting taster dono portions taste karega. Taster ek favourite pitch vote aur ek favourite food vote lock kare; 2 votes wala player jeete. 1–1 tie mein taster ka food vote decider, players apni rating se bill control nahi kar sakte.",
    angle:"Guest ki storytelling aur real food recommendation ko alag rounds mein test karo.",answer:"Achhi pitch ke peeche actual food bhi achha nikla?",queue:"build_next"},
  {title:"dost ki food-name tongue-twister battle",participant:"Dost jo actual order choose karke favourite reason bataye",allowed:all,
    hook:"Favourite order bolna aasaan hai—uske naam wali line bina atke bol, warna bill tera!",
    game:"Actual order ke teen food words se dono milkar ek short tongue-twister line banao aur pehle practice turn lo. Same line har player teen baar clearly bole; wrong word ya atakne par round loss, video replay se check. Best of three, tie mein ek repeat round; khana muh mein rakhkar nahi bolna.",
    angle:"Dost ka actual favourite order wordplay aur real banter ka context banega; paid meal apni normal pace par khao.",answer:"Is dost ki favourite order recommendation worth trying hai?"},
  {title:"follower ka paper-flick bill target",participant:"Follower jo apna favourite actual order nominate kare",allowed:meals,
    hook:"Favourite order tera—receipt ke paas paper land hua toh bill mera!",
    game:"Table ki clear jagah par actual receipt ke paas ek paper target mark karo; food se alag setup rahega. Same start line se dono teen paper flick attempts lo; target ke centre se nearest landing distance phone shot par compare karo. Zyada round wins wala jeete, equal distance par repeat; food ko game prop nahi banana.",
    angle:"Actual order aur receipt ko visible stakes rakho; target skill ka neutral result bill decide karega.",answer:"Follower ki favourite meal ka actual order aur bill viewer ko pata chalega.",queue:"build_next"},
];

function craftLens(dna: ChannelDNA, index: number) {
  const inspirations = dna.formatInspirations ?? [];
  const inspiration = norm(inspirations[index % Math.max(1, inspirations.length)] ?? "");
  if (inspiration.includes("jubilee")) return "real-person reveal";
  if (inspiration.includes("first we feast")) return "round-by-round tension";
  if (inspiration.includes("sidemen")) return "friendly rivalry";
  if (inspiration.includes("funcho")) return "playful banter";
  if (inspiration.includes("beardmeatsfood")) return "clear scoreboard aur payoff";
  return "clear challenge pacing";
}
function selectVenue(recipe: Recipe, available: VenueSignal[], byId: Map<string, SourceEvidence>, used: Set<string>, index: number) {
  const pool = available.filter(venue => recipe.allowed.includes(venueKind(venue, byId)) && !used.has(venue.placeSourceId));
  const preferred = index > 0 ? pool.filter(venue => !isSmallSnack(venueKind(venue, byId))) : pool;
  return preferred[0] ?? pool[0];
}
function relevantCompetitor(venue: VenueSignal, evidence: SourceEvidence[], dna: ChannelDNA) {
  const names = (dna.directCompetitors ?? []).map(competitorSearchTarget).map(norm).filter(Boolean);
  const terms = norm(venue.name).split(" ").filter(token => token.length >= 5 && !["thane", "restaurant", "foods", "hotel", "kitchen", "famous", "best"].includes(token));
  const category = comparableSnackKey(venue.name);
  return evidence.find(item => item.platform === "youtube" && names.some(name => norm(`${item.title} ${item.excerpt ?? ""}`).includes(name)) && (terms.some(token => norm(item.title).includes(token)) || category && norm(item.title).includes(category)));
}
function scores(status: VenueStatus) {
  if (status === "viral_now") return { demand: 83, momentum: 84, gap: 76 };
  if (status === "rising_local") return { demand: 72, momentum: 66, gap: 75 };
  if (status === "popular_spot") return { demand: 65, momentum: 35, gap: 72 };
  return { demand: 48, momentum: 20, gap: 69 };
}

export function buildRadarFallback(dna: ChannelDNA, evidence: SourceEvidence[], options: { offset?: number; excludedVenueSourceIds?: string[];excludedVenueKeys?:string[] } = {}): FallbackCandidate[] {
  const offset = Math.max(0, options.offset ?? 0);
  const base = dna.baseLocation ?? dna.regions[0] ?? "local area";
  const radius = offset >= 6 ? 12 : 5;
  const byId = new Map(evidence.map(item => [item.id, item]));
  const excludedKeys=new Set(options.excludedVenueKeys??[]);
  const venues = rankVenueSignals(evidence).filter(venue => !excludedKeys.has(venueEvidenceKey(byId.get(venue.placeSourceId)!))&&withinRadarRadius(venue,base,radius));
  const used = new Set(options.excludedVenueSourceIds ?? []);
  const cards: FallbackCandidate[] = [];
  for (let position = 0; position < 6; position += 1) {
    const recipe = recipes[offset + position];
    if (!recipe) break;
    const venue = selectVenue(recipe, venues, byId, used, position);
    if (!venue) continue;
    used.add(venue.placeSourceId);
    const kind = venueKind(venue, byId);
    const comparisonKey = comparableSnackKey(venue.name);
    const comparison = position === 0 && isSmallSnack(kind) && comparisonKey
      ? venues.find(other => other.placeSourceId !== venue.placeSourceId && !used.has(other.placeSourceId) && comparableSnackKey(other.name) === comparisonKey && norm(other.name) !== norm(venue.name))
      : undefined;
    if (comparison) used.add(comparison.placeSourceId);
    const competitor = relevantCompetitor(venue, evidence, dna);
    const sourceIds = [...new Set([...venue.sourceIds, ...(comparison?.sourceIds ?? []), ...(competitor ? [competitor.id] : [])])];
    cards.push({
      idea: comparison ? `${venue.name} vs ${comparison.name}: kiska pick jeetega?` : `${venue.name} par ${recipe.title}`,
      hook: comparison ? "Follower ka favourite ya mera pick—teen local votes ke baad kaun khayega aur bill kaun bharega?" : recipe.hook,
      audienceNeed: comparison ? `Viewer ko ${base} mein dono snack spots ka real taste/value verdict milega.` : `Viewer ko ${base} mein is spot ke baare mein kaam ka answer milega: ${recipe.answer}`,
      opportunityGap: competitor ? `Competitor ne “${competitor.title.slice(0, 65)}” topic cover kiya; yahan real person ka playable verdict aur bill stake alag answer dega.` : comparison ? "Do listed snack spots ka taste/value answer follower ke real pick aur honest taster votes se nikalna hai; Places ratings ko trend proof mat samjho." : `Places listing se jagah milti hai; ${recipe.answer.toLowerCase()} yeh human-led test se answer karna abhi baaki hai.`,
      angle: comparison ? "Follower ko ek spot nominate karne bolo; tum doosra lo. Same snack ka side-by-side result viewer ke kaam aayega." : recipe.angle,
      whyNow: `${venue.reason}${comparison ? ` Doosra spot bhi listed hai: ${comparison.name}.` : ""} Yeh location candidate hai; participant ki favourite hone ka claim pehle confirm karna hoga.`,
      dnaFit: `${craftLens(dna, offset + position)} ko tumhare people-led food challenge, real choice aur winner/loser payoff mein adapt karta hai.`,
      format: "People-led food challenge game show", participant: recipe.participant, location: comparison ? `${venue.location} vs ${comparison.location}` : venue.location,
      game: comparison ? `Follower apni favourite ${comparisonKey} spot nominate karega, tum doosra verified spot. Dono se ${comparisonKey} ka ek sensible order lo; teen consenting tasters ko labelled A/B portions do. Har taster taste aur value dekhkar ek vote lock karega. 2-of-3 majority jis spot ko mile, uska player jeetega; saara food finish/share karna hai.` : recipe.game,
      stake: comparison ? "Dono actual snack orders ka pehle agreed bill cap; fixed money target nahi" : orderScope(kind),
      payoff: "Winner agreed food order khayega; loser usi actual order ka bill bharega. Dono pehle se bill cap aur consent lock karenge.",
      venueSourceId: venue.placeSourceId, venueStatus: venue.status, venueReason: venue.reason,
      platforms: ["youtube", "instagram", "facebook"], sourceIds, origin: "trend_backed",
      queue: comparison||position===0?"build_next":recipe.queue ?? (venue.status === "viral_now" || venue.status === "rising_local" ? "shoot_now" : "build_next"),
      scoreBreakdown: { ...scores(venue.status), dnaFit: 90, feasibility: recipe.queue === "build_next" ? 73 : 84 },
      confidence: venue.sourceIds.length > 1 ? "medium" : "low",
    });
  }
  return cards;
}
