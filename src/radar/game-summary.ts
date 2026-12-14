import { gameFamily } from "@/radar/quality";

/** Card-sized rule with the winner still visible; the full game goes to Plan. */
export function summarizePlayableGame(game:string){
  if(gameFamily(game)==="crowd-verdict"&&/YES\s*\/\s*NO|follower YES/i.test(game)){
    return "Kya 3 mein se 2 tasters yahan dobara aayenge? Follower YES, creator NO; majority se match wala jeete.";
  }
  const summaries:Record<string,string>={
    "crowd-verdict":"Dono food picks ko 3 local A/B votes milenge; 2 votes wale spot ka player jeete.",
    "no-laugh":"Favourite jagah defend karo; apne 20-second turn mein zyada der serious rehne wala jeete. Best of 3.",
    "order-deduction":"Uska favourite order 3 YES/NO sawaalon mein guess karo; sahi hua toh tum jeete, warna woh.",
    "taboo-word":"Favourite order explain karo; banned food word bola toh opponent ko point. Best of 3.",
    "veto-draft":"Dono food picks par ek-ek veto milega; neutral taster jis final pick ko choose kare, uska player jeete.",
    "food-chain":"Same food category ke names baari-baari bolo; repeat ya 3-second silence par round loss. Best of 3.",
    "timer-skill":"Hidden stopwatch ko 10 seconds par stop karo; target se kam error wala round jeete. Best of 3.",
    "observation-recall":"Jagah 15 seconds observe karke 5 details likho; camera se checked zyada correct answers wala jeete.",
    "pitch-jury":"15-second food pitch aur actual taste par neutral votes lo; tie mein food vote wala player jeete.",
    "tongue-twister":"Actual food words ki same line 3 baar clearly bolo; galti ya atakne par round loss. Best of 3.",
    "paper-flick":"Same start se 3 paper flicks lo; receipt ke paas target se nearest landing wala round jeete.",
  };
  return summaries[gameFamily(game)];
}
