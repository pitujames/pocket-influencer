import type { ChannelDNA } from "@/domain/contracts";

export type ContextDirection = {
  idea:string;hook:string;participant:string;location:string;game:string;stake:string;payoff:string;whyNow:string;
};

function clean(value:string){return value.replace(/\s+/g," ").replace(/[.!?]+$/g,"").trim()}

function seedLocation(seed:string,dna:ChannelDNA){
  const arrival=seed.match(/\b(?:main|mai)\s+(.{2,70}?)\s+(?:aaya|aayi|aya|ayi)\s+(?:hoon|hu)\b/i)?.[1];
  if(arrival)return clean(arrival.replace(/^(?:abhi|aaj)\s+/i,""));
  return dna.baseLocation??dna.regions[0]??"participant ki favourite jagah";
}

function seedParticipant(seed:string){
  if(/random|stranger|person|aadmi|ladka|ladki/i.test(seed))return"Wahi random person jo tumhe spot par mila";
  if(/follower|subscriber|\bsub\b/i.test(seed))return"Tumhara follower / subscriber";
  if(/friend|dost/i.test(seed))return"Tumhara dost";
  if(/creator|guest/i.test(seed))return"Tumhara guest creator";
  return"Wahi real person jo tumhare current setup mein hai";
}

function storyDirections(seed:string,dna:ChannelDNA):ContextDirection[]{
  const location=seedLocation(seed,dna);
  const participant=seedParticipant(seed);
  const why="Tumne result already bataya hai—poore din bhooke rehkar bhi final mein haar gaye. Isliye crew result invent nahi karegi; asli loss ko hi story payoff banayegi.";
  return[
    {idea:"Jeetne wale the… phir last round ne pura game palat diya",hook:"Poore din kuch nahi khaya, jeet bas ek round door thi… aur phir hum haar gaye.",participant,location,game:"Original unlimited-food challenge ke real rounds ko order mein rakho; har round ke baad on-screen score dikhao aur final turning point ko bina reshoot kiye reveal karo.",stake:"Poore din ki preparation aur challenge ka original bill",payoff:"Asli result preserve hoga: winner ka payoff dikhega, aur tumhara haarne ke baad bhi bhooka rehna final sting banega.",whyNow:why},
    {idea:"Result pehle, challenge baad mein — bhooke creator ka reverse reveal",hook:"Main abhi bhi bhooka hoon… kyunki jo challenge hum jeetne wale the, woh hum haar gaye.",participant,location,game:"Cold open mein empty-stomach aftermath dikhao, phir three checkpoints—strong start, almost-win moment, final loss—ke through original challenge rewind karo.",stake:"Audience ko shuru se pata hai ki loss hua; suspense yeh hai ki game haara kaise",payoff:"Final scene cold open par wapas aayega aur real reaction story ko close karega; koi fake result ya unsafe extra eating nahi.",whyNow:why},
    {idea:"Ek galat decision ne unlimited-food win cheen li",hook:"Humari bhook nahi, yeh ek decision humko hara gaya.",participant,location,game:"Original footage se woh exact decision identify karo jahan score badla; usse pehle aur baad ke rounds ko split-screen scorecard ke saath compare karo.",stake:"Challenge ka original winner/loser rule aur bill jaisa hua waisa hi rahega",payoff:"Viewer ko clear answer milega—haar kis moment par hui—aur tumhara still-hungry reaction honest ending banega.",whyNow:why},
  ];
}

export function hasStatedStoryResult(seed:string){
  return/(?:poore din|all day|kuch nahi khaya|bhook)/i.test(seed)&&/(?:haar|haare|lost)/i.test(seed);
}

export function buildContextDirections(seed:string,dna:ChannelDNA):ContextDirection[]{
  if(hasStatedStoryResult(seed))return storyDirections(seed,dna);
  const location=seedLocation(seed,dna);
  const participant=seedParticipant(seed);
  const why=`Tumne ${location} aur ${participant.toLowerCase()} ka real setup diya hai. Venue ka menu aur actual bill onsite verify karo; is setup ka live buzz proof abhi nahi hai.`;
  return[
    {idea:`${location} par person ka secret favourite order`,hook:"Yahan mile person ka favourite order teen sawaalon mein guess kiya toh bill uska—warna mera!",participant,location,game:"Person onsite available menu se apna actual favourite item secretly lock karega. Tum sirf teen YES/NO sawaal pooch sakte ho, phir exact item ka ek final guess. Match par tum jeete; miss par woh jeeta. Reveal ke baad wahi item order karo.",stake:"Real favourite item ka actual bill; dono pehle bill cap agree karenge",payoff:"Winner food enjoy karega; loser sirf agreed actual order ka bill bharega.",whyNow:why},
    {idea:`${location} par kiska food pick jeetega?`,hook:"Hum dono ek-ek pick karenge, bas ek veto milega—final mein kiska food jeetega?",participant,location,game:"Onsite menu se tum aur person ek-ek available item lock karo. Har player doosre ki choice ek baar veto kar sakta hai; veto ke baad new item lock. Ek consenting neutral taster labelled portions taste karke favourite choose karega; jis player ki pick chuni gayi woh winner. Dietary rules pehle clear karo.",stake:"Sirf do chosen items, pehle agreed bill cap ke andar",payoff:"Winner apni chosen item khayega; loser actual two-item receipt pay karega.",whyNow:why},
    {idea:`${location} par banned food word bola toh bill tera`,hook:"Apna favourite order explain kar—naam ka banned word bola toh bill tera!",participant,location,game:"Actual chosen food ke naam ka ek common word dono banned lock karo. Person 20 seconds batayega ki usse yeh order kyun pasand hai; tum food-related normal sawaal poochoge. Banned word bola toh opponent ko point, phir roles swap; best of three, tied round replay. Food ka honest verdict bill ke game se alag rahega.",stake:"Jo actual food dono order karenge uska pehle agreed bill cap",payoff:"Winner agreed food khayega; loser us actual order ka bill bharega.",whyNow:why},
  ];
}
