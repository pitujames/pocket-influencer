import type { ChannelDNA } from "@/domain/contracts";
import {isPeopleLedFoodShow} from "@/domain/content-format";

/** Metadata candidate only: actual mechanics/footage still need inspection. */
export function foodChallengeReferenceType(title:string){
 return /challenge|challeng|dare|versus|\bvs\b|\bbill\b|winner|loser|no hands|without hands|blindfold|guess|battle|competition|contest|roulette|game|subscriber|चैलेंज|चुनौती|बिल|हार|जीत|बिना हाथ|शर्त|हरला|जिंक/i.test(title)?"format_candidate" as const:"place_reference" as const;
}

const filler=new Set(["a","an","and","around","at","built","content","creator","entertainment","for","from","in","into","is","local","of","on","or","people","real","short","shorts","the","their","through","to","video","videos","with"]);
function words(value:string,maximum=5){const seen=new Set<string>();return value.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu," ").split(/\s+/).filter(word=>word.length>2&&!filler.has(word)&&!seen.has(word)&&(seen.add(word),true)).slice(0,maximum)}
export function cleanPillar(value:string){return value.replace(/\s*(?:[-–—:|]\s*)?\d{1,3}\s*%\s*$/u,"").replace(/\s+/g," ").trim()}
export function competitorSearchTarget(value:string){
  const youtube=value.match(/youtube\s+(@[\w.-]+)/i)?.[1];
  return (youtube??value.split(/\s+[—–|]\s+|\s+\/\s+/u)[0]).replace(/\s+/g," ").trim();
}

/** Search relevance is not a niche/content review. Reject obvious topic drift
 * from the public title before it can rank as a channel reference or outlier. */
export function researchTitleMatchesDNA(dna:ChannelDNA,title:string){
  const plan=buildDiscoveryPlan(dna);
  const text=` ${title.toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ")} `;
  const topics:Record<string,string[]>={
    food:["food","streetfood","restaurant","cafe","café","dish","snack","dessert","kebab","khana","khaana","tikka","roll","roti","noodles","misal","chaas","kharvas","chai","paan","pani puri","dahi puri","chaat","dosa","idli","biryani","vadapav","vada pav","momos","sandwich","pizza","burger","waffle","seafood","malvani","bhel","thali","paneer","panner","chicken","tandoori","kulfi","ice cream","bun maska","खाना","खाद्य","खाऊ","चाट","पाव","बिरयानी","वडापाव","मिसळ","दोसें","डोसा","खाण्याचा"],
    tech:["tech","technology","software","coding","code","developer","programming","gadget","phone","iphone","android","laptop","computer","ai","app","api"],
    beauty:["beauty","makeup","skincare","skin","fashion","style","cosmetics","lipstick","hair"],
    travel:["travel","trip","tour","destination","hotel","itinerary","backpacking","journey","vacation"],
    fitness:["fitness","gym","workout","training","exercise","health","strength","yoga","pilates"],
  };
  const terms=topics[plan.category]??plan.coreTerms;
  return terms.some(term=>text.includes(` ${term.toLocaleLowerCase()} `)||/^[a-z ]+$/.test(term)&&text.includes(` ${term.toLocaleLowerCase()}s `));
}

export type DiscoveryPlan={category:string;coreTerms:string[];regions:string[];marketQueries:string[];competitorQueries:string[];placeQueries:string[];questionQueries:string[]};

export function buildDiscoveryPlan(dna:ChannelDNA):DiscoveryPlan{
  const haystack=[dna.contentFormat,dna.niche,dna.promise,dna.episodeFlow,...dna.pillars].filter(Boolean).join(" ").toLowerCase();
  const category=/food|restaurant|dish|street food|snack|khana|taste|cafe|biryani|vada|pav/.test(haystack)?"food":/beauty|makeup|skin|fashion|style/.test(haystack)?"beauty":/tech|software|gadget|phone|coding|ai\b/.test(haystack)?"tech":/travel|trip|tour|hotel|destination/.test(haystack)?"travel":/fitness|gym|workout|health/.test(haystack)?"fitness":"creator";
  const people=isPeopleLedFoodShow(dna);
  const defaults:Record<string,string[]>={food:people?["food challenge","friends food game","loser pays bill","funny food dare"]:["street food","local food","food challenge","restaurant"],beauty:["beauty trend","makeup","skincare","fashion"],tech:["technology","gadget","software","AI"],travel:["travel","places to visit","local experience","hidden gem"],fitness:["fitness","workout","training","health"],creator:words(dna.niche,4)};
  const pillarTerms=dna.pillars.flatMap(pillar=>words(cleanPillar(pillar),3));
  const coreTerms=[...new Set([...defaults[category],...pillarTerms,...words(dna.niche,5)])].slice(0,8);
  const startLocation=(dna.baseLocation??dna.regions[0]??"India").trim();
  const regions=[startLocation];
  const primary=coreTerms[0]||category,secondary=coreTerms[1]||primary;
  const marketQueries=[
    ...(category==="food"?[`viral food spots ${regions[0]}`,`new food places ${regions[0]}`,`trending restaurants ${regions[0]}`]:[]),
    `${primary} ${regions[0]}`,
    `${secondary} ${regions[0]}`,
    `${category} challenge ${regions[0]}`,
    `best ${primary} ${regions[0]}`,
  ];
  // Competitors are a market-gap input. Inspirations are deliberately absent:
  // they may shape mechanics later, but must never manufacture trend evidence.
  const competitorQueries=(dna.directCompetitors??[]).slice(0,5).map(competitor=>`${competitorSearchTarget(competitor)} recent videos ${regions[0]}`);
  const placeQueries=category==="food"?regions.flatMap(region=>[`viral food places in ${region}`,`new restaurants in ${region}`,`popular street food in ${region}`,`best local restaurants in ${region}`]):regions.map(region=>`best ${primary} in ${region}`);
  const questionQueries=[`best ${primary} ${regions[0]}`,`${primary} recommendation ${regions[0]}`,`${primary} worth it`];
  return{category,coreTerms,regions,marketQueries:[...new Set(marketQueries)],competitorQueries:[...new Set(competitorQueries)],placeQueries:[...new Set(placeQueries)],questionQueries:[...new Set(questionQueries)]};
}
