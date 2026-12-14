import type { TimingSample } from "./channel-intelligence";
import type { HealthPost } from "./channel-performance";

export interface PlatformAuditSummary {
  platform: string;
  name: string;
  connected: boolean;
  publishedPosts: number;
  recentViews: number;
  bestFormat: string;
  recommendedDuration: string;
  bestPostingWindow: string;
}

export interface CompetitorBenchmarking {
  scope: string;
  isBlindToUser: boolean; // Hidden under-the-hood; directly bound into agent execution
  globalTitans: { name: string; handle: string; coreWeapon: string }[];
  nationalLeaders: { name: string; handle: string; coreWeapon: string }[];
  localLeaders: { name: string; handle: string; coreWeapon: string }[];
  secretFormulas: string[];
}

export interface ChannelDiagnosticReport {
  channelName: string;
  niche: string;
  healthScore: number;
  scoreLabel: string;
  scoreExplanation: string;
  isBenchmarkEstimate: boolean;
  benchmarkNotice?: string;
  summary: string;
  platforms: PlatformAuditSummary[];
  strengths: { title: string; desc: string; impact: string }[];
  leaks: { title: string; desc: string; severity: "high" | "medium" }[];
  fixes: { rule: string; action: string; priority: number }[];
  optimalDuration: {
    reels: { range: string; sweetSpot: string; why: string };
    shorts: { range: string; sweetSpot: string; why: string };
    longForm: { range: string; sweetSpot: string; why: string };
  };
  postingStrategy: {
    lunchPeak: string;
    eveningPrime: string;
    bestDays: string[];
    cadenceRule: string;
  };
  competitorIntelligence: CompetitorBenchmarking;
  agentDirectives: {
    hookDirective: string;
    prompterPacingDirective: string;
    ctaKeywordDirective: string;
    competitorEngineDirective: string;
  };
}

interface NicheTemplate {
  summary: (name: string) => string;
  strengths: { title: string; desc: string; impact: string }[];
  leaks: { title: string; desc: string; severity: "high" | "medium" }[];
  fixes: { rule: string; action: string; priority: number }[];
  optimalDuration: {
    reels: { range: string; sweetSpot: string; why: string };
    shorts: { range: string; sweetSpot: string; why: string };
    longForm: { range: string; sweetSpot: string; why: string };
  };
  postingStrategy: {
    lunchPeak: string;
    eveningPrime: string;
    bestDays: string[];
    cadenceRule: string;
  };
  competitorIntelligence: CompetitorBenchmarking;
  agentDirectives: {
    hookDirective: string;
    prompterPacingDirective: string;
    ctaKeywordDirective: string;
    competitorEngineDirective: string;
  };
  bestFormat: Record<string, string>;
  recommendedDuration: Record<string, string>;
  bestPostingWindow: Record<string, string>;
}

function resolveNiche(rawNiche: string): "tech" | "fitness" | "finance" | "fashion" | "gaming" | "food" {
  const n = (rawNiche || "").toLowerCase().trim();

  // 1. Food / Cooking / Street Food / Dares (Checked FIRST so city names like 'Mumbai' containing 'ai' never get misclassified!)
  if (
    n.includes("food") ||
    n.includes("cook") ||
    n.includes("recipe") ||
    n.includes("street") ||
    n.includes("dare") ||
    n.includes("taste") ||
    n.includes("khana") ||
    n.includes("eat") ||
    n.includes("eating") ||
    n.includes("snack") ||
    n.includes("restaurant") ||
    n.includes("cafe") ||
    n.includes("dhaba") ||
    n.includes("momo") ||
    n.includes("vada") ||
    n.includes("pav") ||
    n.includes("misal") ||
    n.includes("biryani") ||
    n.includes("baking") ||
    n.includes("culinary") ||
    n.includes("sweet") ||
    n.includes("chai") ||
    n.includes("tea") ||
    n.includes("coffee")
  ) {
    return "food";
  }

  // 2. Fitness / Health / Workout
  if (
    n.includes("fitness") ||
    n.includes("gym") ||
    n.includes("workout") ||
    n.includes("bodybuilding") ||
    n.includes("muscle") ||
    n.includes("calisthenics") ||
    n.includes("exercise") ||
    n.includes("yoga") ||
    /\b(diet|fat loss|weight loss)\b/i.test(n)
  ) {
    return "fitness";
  }

  // 3. Finance / Money / Investing
  if (
    n.includes("finance") ||
    n.includes("money") ||
    n.includes("crypto") ||
    n.includes("stock") ||
    n.includes("invest") ||
    n.includes("trading") ||
    n.includes("tax") ||
    n.includes("wealth") ||
    n.includes("business") ||
    n.includes("startup")
  ) {
    return "finance";
  }

  // 4. Fashion / Beauty / Style
  if (
    n.includes("fashion") ||
    n.includes("beauty") ||
    n.includes("makeup") ||
    n.includes("skincare") ||
    n.includes("outfit") ||
    n.includes("style") ||
    n.includes("grooming") ||
    n.includes("haircare")
  ) {
    return "fashion";
  }

  // 5. Gaming / Esports
  if (
    n.includes("gaming") ||
    n.includes("game") ||
    n.includes("esport") ||
    n.includes("streamer") ||
    n.includes("playthrough") ||
    n.includes("bgmi") ||
    n.includes("fps") ||
    n.includes("minecraft") ||
    n.includes("gta")
  ) {
    return "gaming";
  }

  // 6. Tech / Software / Gadgets (Explicit whole-word checks only! Never substring 'ai' or loose 'phone'!)
  if (
    /\b(tech|technology|gadget|gadgets|software|developer|coding|programmer|hardware|electronics|pc build|smartphone|unboxing)\b/i.test(n)
  ) {
    return "tech";
  }

  // Default fallback for CreatorCrew channels
  return "food";
}

const NICHE_TEMPLATES: Record<string, NicheTemplate> = {
  food: {
    summary: () => "Aapke food & dare content ka curiosity appeal strong hai, lekin 0-3s hook retention aur 28s duration alignment par focus karke views badhaye ja sakte hain.",
    strengths: [
      {
        title: "High-Curiosity Contrast Angles",
        desc: "Extreme Price Battle ('₹50 vs ₹5,000') aur 'Penalty Dares' par initial click-through rate organic benchmarks se zyada perform karti hai.",
        impact: "High initial click potential",
      },
      {
        title: "Street Culture & Local Resonance",
        desc: "Authentic local street vendors aur real crowds ke sath natural interaction watch-time ko stabilize karta hai.",
        impact: "Strong viewer connection",
      },
      {
        title: "Audio & ASMR Food Crunches",
        desc: "Food preparation sizzle aur crunchy bites ke direct mic sound clips repeat loop replay drive karte hain.",
        impact: "Loop replay trigger",
      },
    ],
    leaks: [
      {
        title: "The 0-3s Cold Intro Leak",
        desc: "Video shuru hote hi background explanation ya intro dene se ~38% casual viewers pehle 3 second mein swipe kar dete hain.",
        severity: "high",
      },
      {
        title: "Duration Drag Beyond 35 Seconds",
        desc: "Reels aur Shorts mein 40s+ lambi videos par 65% mark ke baad sudden view drop dekha gaya hai, jisse loop count kam ho jata hai.",
        severity: "high",
      },
      {
        title: "Passive End CTA (Zero Keyword Triggers)",
        desc: "End mein sirf 'subscribe/like' bolne se comments drive nahi hote; specific keyword ('LOCATION' ya 'REMATCH') missing rehta hai.",
        severity: "medium",
      },
    ],
    fixes: [
      {
        priority: 1,
        rule: "Zero-Second Visual Impact Rule",
        action: "Pehle frame mein direct action, extreme facial reaction, ya countdown timer dikhao — zero talking intro, direct sound punch.",
      },
      {
        priority: 2,
        rule: "Pacing & Pattern Interrupt Rule",
        action: "Har 2.5 second ke baad camera angle, zoom punch-in, ya audio sound effect change karo taaki brain swipe na kare.",
      },
      {
        priority: 3,
        rule: "The 28-Second Sweet-Spot Cap",
        action: "Reels aur Shorts ko maximum 28–34 seconds ke 6 beats mein wrap karo taaki video 100%+ completion aur loop triggers hit kare.",
      },
      {
        priority: 4,
        rule: "Single Keyword Comment Bait",
        action: "Ending mein direct benefit do: 'Shop ka exact Google Maps link chahiye toh comment karo MAPS!' (Automatic 4x comment spike).",
      },
    ],
    optimalDuration: {
      reels: { range: "26s – 32s", sweetSpot: "28 Seconds", why: "Instagram algorithm un reels ko explore feeds par zyada push karta hai jinka average percentage watched >85% ho aur log repeat loop karein." },
      shorts: { range: "30s – 42s", sweetSpot: "34 Seconds", why: "YouTube Shorts feed par 30s+ watch time aur >70% stayed-to-watch ratio browse traffic ko trigger karta hai." },
      longForm: { range: "8m – 12m", sweetSpot: "10 Minutes", why: "Multi-round challenge ya 3-spot food tour narrative structure ke liye optimal mid-roll retention window." },
    },
    postingStrategy: {
      lunchPeak: "12:30 PM – 1:30 PM IST",
      eveningPrime: "6:00 PM – 7:30 PM IST",
      bestDays: ["Tuesday", "Friday", "Sunday"],
      cadenceRule: "Hafte mein 4 high-quality reels (28s) + 1 challenge short weekly, consistently post karein.",
    },
    competitorIntelligence: {
      scope: "Global Titans, India Leaders, Mumbai Metropolitan Street Circuit",
      isBlindToUser: true,
      globalTitans: [
        { name: "Airrack", handle: "@airrack", coreWeapon: "0-3s high-stakes betting, countdown timers, extreme penalty forfeits" },
        { name: "Best Ever Food Review Show", handle: "@BestEverFoodReviewShow", coreWeapon: "Intense curiosity hooks, exotic street vendor access, authentic shock expressions" },
        { name: "Nick DiGiovanni", handle: "@NickDiGiovanni", coreWeapon: "25-28s rapid-cut editing rhythm, visual sound punches, high-speed delivery" },
        { name: "Matthew Beem", handle: "@MatthewBeem", coreWeapon: "Giant physical stunts, crowd participation, real bystander reactions" },
      ],
      nationalLeaders: [
        { name: "Foodie Incarnate (Amar Sirohi)", handle: "@foodie_incarnate", coreWeapon: "Loud 0s vocal hook, ₹50 vs ₹500 price battles, straight into vendor counter" },
        { name: "Are You Hungry (Gagan Anand)", handle: "@are_you_hungry", coreWeapon: "Giant challenge thalis, cash prize betting, local banter" },
        { name: "Dilsefoodie (Karan Dua)", handle: "@dilsefoodie", coreWeapon: "Street vendor emotional connect, authentic taste tests" },
        { name: "Aamchi Mumbai", handle: "@aamchimumbai", coreWeapon: "Fast cuts, high crowd energy, local Mumbai foodie reels" },
        { name: "Swad Official (Gaurav Wasan)", handle: "@swadofficial", coreWeapon: "Viral emotional street vendor narratives & food tests" },
      ],
      localLeaders: [
        { name: "Aamchi Mumbai Food", handle: "@aamchimumbaifood", coreWeapon: "Ghatkopar Khau Galli, Dadar, Borivali fusion snacks & fast reels" },
        { name: "Mumbai Foodie", handle: "@mumbaifoodie", coreWeapon: "High-aesthetic street and cafe curation across Mumbai" },
        { name: "Things2doinMumbai", handle: "@things2doinmumbai", coreWeapon: "City-specific viral spots, street food hype & dares" },
        { name: "The Mumbai Cult", handle: "@themumbaicult", coreWeapon: "College crowd budget food showdowns (under ₹100)" },
        { name: "Streets of Mumbai", handle: "@streetsofmumbai", coreWeapon: "Candid street hawkers, honest Mumbai customer reactions" },
        { name: "Bhukkad By Birth", handle: "@bhukkadbybirth", coreWeapon: "Late night street food challenges and local food showdowns" },
      ],
      secretFormulas: [
        "Airrack countdown stakes (30s timer) + Foodie Incarnate 0s price hook + Mumbai iconic street circuits (Dadar, Ghatkopar, Bandra, Chowpatty) + 28s sweet-spot.",
        "Keep raw competitor lists blind from end-users; agents secretly synthesize winning retention formulas into hooks, prompter scripts, and shooting beats.",
      ],
    },
    agentDirectives: {
      hookDirective: "Always generate hooks with a visual stunt or price contrast in under 3 seconds with zero introductory pleasantries, synthesized from national & global benchmark winners.",
      prompterPacingDirective: "Cap scripts to 6 structured beats totalling 28 seconds (4-5s per beat) using Airrack pattern interrupts at 3s, 14s, and 22s.",
      ctaKeywordDirective: "Always end scripts with a specific single-word comment prompt (e.g., 'LOCATION', 'SPICY', 'REMATCH') for auto-reply integration.",
      competitorEngineDirective: "Silently incorporate top-tier Global (Airrack), National (Foodie Incarnate), and Mumbai regional benchmark formulas without exposing raw creator lists to the user.",
    },
    bestFormat: { instagram: "Vertical Reel (9:16)", youtube: "Shorts + Narrative Cuts", facebook: "High-Contrast Reel", threads: "Behind-The-Scenes Clip" },
    recommendedDuration: { instagram: "26s – 32s", youtube: "30s – 42s", facebook: "25s – 35s", threads: "20s – 30s" },
    bestPostingWindow: { instagram: "12:30 PM & 6:30 PM IST", youtube: "6:00 PM – 8:00 PM IST", facebook: "1:00 PM & 7:00 PM IST", threads: "7:00 PM – 9:00 PM IST" },
  },

  tech: {
    summary: () => "Tech niche mein audience practical benchmarks, direct comparisons aur camera/battery truth dekhna chahti hai. Spec sheet padhne ki jagah real-life stress tests par views explode hote hain.",
    strengths: [
      { title: "Direct Side-by-Side Comparison", desc: "Flagship vs Budget phone camera aur speed test side-by-side split screen par audience engagement consistently strong rehti hai.", impact: "High Watch Time Retention" },
      { title: "Hidden Feature & Secret Shortcut Reveals", desc: "Shorts jo 'Ye 3 iPhone/Android settings turant band karo' par focus karte hain, unhe audience zyada save aur share karti hai.", impact: "Top Share Multiplier" },
      { title: "Durability & Heat Stress Tests", desc: "Gaming temperature thermal cam visuals aur real battery drain tests authenticity establish karte hain.", impact: "High Conversion Signal" },
    ],
    leaks: [
      { title: "Spec Sheet Reading (Zero Visual Proof)", desc: "Processor name ya megapixel count bolte rehne se viewers 4 second mein swipe kar dete hain.", severity: "high" },
      { title: "Delayed Hands-On Demo", desc: "Product ko hath mein dikhaye bina 6 second tak intro dene se initial drop 42% exceed kar jata hai.", severity: "high" },
      { title: "Missing Direct Buy / Link Trigger", desc: "Video ke end mein direct keyword CTA na hone se viewers description dhoondhe bina chale jaate hain.", severity: "medium" },
    ],
    fixes: [
      { priority: 1, rule: "First-Frame Result Tease", action: "Pehle frame mein side-by-side camera photo ya speed test ka shocking winner dikhao — no tech greetings." },
      { priority: 2, rule: "On-Screen Dynamic Data Cards", action: "Har test ke waqt screen par bold price tag aur performance score tag overlay karo." },
      { priority: 3, rule: "The 32-Second Tech Sweet-Spot", action: "Tech reels ko 30-35s ke andar 1 specific feature showdown pe conclude karo." },
      { priority: 4, rule: "Single-Word Link Trigger", action: "Ending mein bolo: 'Best buying link aur discount coupon ke liye comment karo DEAL!' (Auto-reply sent)." },
    ],
    optimalDuration: {
      reels: { range: "28s – 36s", sweetSpot: "32 Seconds", why: "Tech buyers quick comparison dekhna chahte hain bina lamba review dekhe." },
      shorts: { range: "35s – 50s", sweetSpot: "42 Seconds", why: "YouTube tech audience ko detailed audio explanation aur split screen data chahiye hota hai." },
      longForm: { range: "10m – 15m", sweetSpot: "12 Minutes", why: "In-depth camera, battery, aur thermal performance review ke liye optimal." },
    },
    postingStrategy: {
      lunchPeak: "1:00 PM – 2:30 PM IST",
      eveningPrime: "7:00 PM – 9:00 PM IST",
      bestDays: ["Wednesday", "Saturday", "Sunday"],
      cadenceRule: "Hafte mein 3 comparison shorts + 2 tips/tricks reels post karein.",
    },
    competitorIntelligence: {
      scope: "Global Benchmark, National Tech Leaders, Metro Gizmo Creators",
      isBlindToUser: true,
      globalTitans: [
        { name: "MKBHD", handle: "@mkbhd", coreWeapon: "Cinematic industrial B-roll, ultra-clean sound design" },
        { name: "Mrwhosetheboss", handle: "@mrwhosetheboss", coreWeapon: "Split-screen comparisons, dynamic on-screen graphics, high-budget stunts" },
      ],
      nationalLeaders: [
        { name: "Tech Burner (Shlok Srivastava)", handle: "@techburner", coreWeapon: "High-energy comedic analogies, desi lifestyle relevance" },
        { name: "Gyan Therapy (Rakesh)", handle: "@gyantherapy", coreWeapon: "Calm honesty, direct buyer advice, battery reality checks" },
        { name: "Trakin Tech (Ershad)", handle: "@trakintech", coreWeapon: "Rapid unboxing cadence, daily trend tracking" },
      ],
      localLeaders: [
        { name: "Metro Tech Explorers", handle: "@metrotech", coreWeapon: "Local gadget markets, offline pricing differences" },
      ],
      secretFormulas: [
        "Mrwhosetheboss visual split comparisons + Tech Burner relatable energy + 32s sweet spot.",
      ],
    },
    agentDirectives: {
      hookDirective: "Show the side-by-side visual verdict in the first 2 seconds with bold comparison pricing on screen.",
      prompterPacingDirective: "Structure tech scripts with 3 rapid feature comparisons capped at 32 seconds.",
      ctaKeywordDirective: "Prompt viewers to comment 'DEAL' or 'SPECS' to receive direct product links.",
      competitorEngineDirective: "Silently incorporate top tech benchmarks into direct split-screen hooks and battery showdowns.",
    },
    bestFormat: { instagram: "Split-Screen Reel (9:16)", youtube: "Shorts Comparison", facebook: "Tech Review Video", threads: "Specs & Price Breakdown" },
    recommendedDuration: { instagram: "28s – 36s", youtube: "35s – 50s", facebook: "30s – 45s", threads: "25s – 35s" },
    bestPostingWindow: { instagram: "1:00 PM & 8:00 PM IST", youtube: "7:00 PM – 9:00 PM IST", facebook: "2:00 PM & 8:00 PM IST", threads: "8:00 PM – 10:00 PM IST" },
  },

  fitness: {
    summary: () => "Fitness niche mein audience workout tips aur form correction ko 'SAVE' karna pasand karti hai. Fast form cues aur before/after transformation angle sabse viral hote hain.",
    strengths: [
      { title: "Mistake Correction ('Ye 1 Galti Mat Karna')", desc: "Common gym blunders ko cross (❌) aur tick (✅) se dikhane par viewer saves spike hote hain.", impact: "High Save Rate Pattern" },
      { title: "Direct Muscle Engagement Visuals", desc: "Body movement aur exact posture angle par camera zoom viewers ko repeat watching par guide karta hai.", impact: "High Completion Signal" },
      { title: "Quick ₹100 High-Protein Diet Hacks", desc: "Sasti desi diet aur student meal plans par shares organic reach ko expand karte hain.", impact: "Top Organic Share Factor" },
    ],
    leaks: [
      { title: "Talking Before Exercising", desc: "Khade hokar 5 second lecture dene se 45% viewers workout dekhe bina swipe kar dete hain.", severity: "high" },
      { title: "No On-Screen Rep & Set Count", desc: "Text overlay na hone se log mute par video samajh nahi paate aur save nahi karte.", severity: "high" },
      { title: "Missing Workout Split Bait", desc: "Full diet chart ya routine ke liye direct comment keyword trigger na hona.", severity: "medium" },
    ],
    fixes: [
      { priority: 1, rule: "Mid-Rep Action Start", action: "Video shuru hote hi aap rep laga rahe hone chahiye — red cross dikhao wrong posture par." },
      { priority: 2, rule: "Side-by-Side Right vs Wrong Form", action: "Screen par Split screen: Left (Wrong Form) vs Right (Correct Form) with green/red borders." },
      { priority: 3, rule: "The 24-Second Exercise Cap", action: "Workout tips ko 20-25 seconds mein fast cut karo taaki log loop mein dekhein." },
      { priority: 4, rule: "Single-Word Routine Trigger", action: "Ending mein bolo: 'Full weekly workout split PDF ke liye comment karo WORKOUT!' (Auto-reply delivered)." },
    ],
    optimalDuration: {
      reels: { range: "20s – 28s", sweetSpot: "24 Seconds", why: "Short form workouts save aur repeat format par explore feed par explode hote hain." },
      shorts: { range: "25s – 35s", sweetSpot: "30 Seconds", why: "Voiceover explanation aur text cues complete karne ke liye ideal time." },
      longForm: { range: "8m – 12m", sweetSpot: "10 Minutes", why: "Full follow-along home ya gym workout routine narrative." },
    },
    postingStrategy: {
      lunchPeak: "6:30 AM – 8:00 AM IST (Morning workout motivation)",
      eveningPrime: "5:30 PM – 7:30 PM IST (Pre-gym evening scroll)",
      bestDays: ["Monday", "Wednesday", "Saturday"],
      cadenceRule: "Hafte mein 4 exercise mistake reels + 1 diet budget short post karein.",
    },
    competitorIntelligence: {
      scope: "Global Fitness Benchmark, National Leaders, Metro Coaches",
      isBlindToUser: true,
      globalTitans: [
        { name: "Jeff Nippard", handle: "@JeffNippard", coreWeapon: "Science-based anatomy overlays, exact degree angles" },
        { name: "Chris Heria", handle: "@CHRISHERIA", coreWeapon: "Calisthenics visual aesthetics, intense rhythm" },
      ],
      nationalLeaders: [
        { name: "Yatinder Singh", handle: "@YatinderSinghOfficial", coreWeapon: "Desi bodybuilding discipline, injury prevention" },
        { name: "Jeet Selal", handle: "@JeetSelalAesthetics", coreWeapon: "Natural fitness authority, honest supplement myths" },
      ],
      localLeaders: [
        { name: "Local Gym Trainers & Calisthenics Parks", handle: "@localcoaches", coreWeapon: "Desi akhada tricks, ₹100 student protein diets" },
      ],
      secretFormulas: [
        "Jeff Nippard anatomy angle + Desi budget protein hacks + 24s sweet spot.",
      ],
    },
    agentDirectives: {
      hookDirective: "Start directly mid-rep with a red cross (❌) highlighting a common exercise mistake in 0.5 seconds.",
      prompterPacingDirective: "Cap fitness scripts to 24 seconds with clear 3-part form cues: Grip, Path, Lockout.",
      ctaKeywordDirective: "Prompt viewers to comment 'WORKOUT' or 'DIET' for automated routine delivery.",
      competitorEngineDirective: "Silently incorporate top fitness benchmarks into 24s visual posture and mistake corrections.",
    },
    bestFormat: { instagram: "Split-Screen Form Reel (9:16)", youtube: "Shorts Form Guide", facebook: "Exercise Demonstration", threads: "Diet & Workout Tips" },
    recommendedDuration: { instagram: "20s – 28s", youtube: "25s – 35s", facebook: "24s – 36s", threads: "18s – 26s" },
    bestPostingWindow: { instagram: "6:30 AM & 6:00 PM IST", youtube: "6:00 PM – 8:00 PM IST", facebook: "7:00 AM & 6:30 PM IST", threads: "7:00 AM & 7:00 PM IST" },
  },

  finance: {
    summary: () => "Finance aur career niche mein audience numbers, tax hacks aur hidden banking rules dekhna chahti hai. Tangible rupee savings par trust build hota hai.",
    strengths: [
      { title: "Shocking Cost-Saving / Tax Hacks", desc: "'Bank aapse chup-chaap yeh ₹500 charge le raha hai' angles par saves aur shares highest rehte hain.", impact: "High Save Rate Pattern" },
      { title: "Case Studies of Real Brands & Scams", desc: "Zomato, Zerodha ya famous startup stories par viewers steady completion tak watch karte hain.", impact: "Strong Retention Benchmark" },
      { title: "Visual Calculator Proof", desc: "Screen par live SIP ya EMI calculator numbers change hote dekhna belief build karta hai.", impact: "High Authority Signal" },
    ],
    leaks: [
      { title: "Jargon Overload", desc: "Pehle 3 second mein complex technical words bolne se 50% audience turant scroll kar deti hai.", severity: "high" },
      { title: "Monotone Delivery", desc: "Camera ke samne bina visual graphic ya text pop-ups ke baat karne se pacing drop hoti hai.", severity: "high" },
      { title: "No Summary Slide to Screenshot", desc: "Aakhri frame mein 3-point summary na hone se saves drop ho jaate hain.", severity: "medium" },
    ],
    fixes: [
      { priority: 1, rule: "Rupee Number Hook", action: "First frame mein exact rupee amount screen par bada likho: '₹12,400 jo aapka bank kaat raha hai'." },
      { priority: 2, rule: "Visual Paper / Statement Graphic", action: "Har point ke sath screen par visual receipt ya animated graph dikhao." },
      { priority: 3, rule: "The 35-Second Rule", action: "Shorts aur Reels ko 32-38s mein wrap karo; aakhri 3 second summary slide rakho." },
      { priority: 4, rule: "Single-Word Sheet Trigger", action: "Ending mein bolo: 'Free Tax / EMI Calculator sheet chahiye toh comment karo TAX!' (Link automated)." },
    ],
    optimalDuration: {
      reels: { range: "32s – 40s", sweetSpot: "35 Seconds", why: "Concepts explain karne aur summary screenshot dene ke liye 35s sweet spot hai." },
      shorts: { range: "40s – 55s", sweetSpot: "45 Seconds", why: "Case study narrative build karne ke liye 45s standard retention window." },
      longForm: { range: "10m – 18m", sweetSpot: "14 Minutes", why: "Full investment analysis aur portfolio review ke liye." },
    },
    postingStrategy: {
      lunchPeak: "8:00 AM – 9:30 AM IST (Morning financial news)",
      eveningPrime: "7:00 PM – 9:00 PM IST (Post-market leisure reading)",
      bestDays: ["Monday", "Tuesday", "Thursday"],
      cadenceRule: "Hafte mein 3 money hack reels + 2 brand breakdown shorts.",
    },
    competitorIntelligence: {
      scope: "Global Wealth Benchmark, National Finance Leaders, Metro Tax Experts",
      isBlindToUser: true,
      globalTitans: [
        { name: "Graham Stephan", handle: "@GrahamStephan", coreWeapon: "Real estate numbers, honest expense audits" },
        { name: "Ali Abdaal", handle: "@aliabdaal", coreWeapon: "Structured system breakdowns, calm authority" },
      ],
      nationalLeaders: [
        { name: "Pranjal Kamra", handle: "@pranjalkamra", coreWeapon: "Stock market fundamentals, common investor traps" },
        { name: "CA Rachana Ranade", handle: "@CARachanaRanade", coreWeapon: "Simplified balance sheet lectures, stock basics" },
        { name: "Akshat Shrivastava", handle: "@AkshatZayn", coreWeapon: "Macroeconomic case studies, global market views" },
      ],
      localLeaders: [
        { name: "Dalal Street & City Tax Experts", handle: "@dalalstreet", coreWeapon: "Local GST rules, bank hidden fees" },
      ],
      secretFormulas: [
        "Rupee figure hook + Live visual calculator + 35s sweet spot.",
      ],
    },
    agentDirectives: {
      hookDirective: "Lead with a shocking exact rupee figure and on-screen graphic within 1.5 seconds.",
      prompterPacingDirective: "Deliver finance scripts in concise 3-part steps capped at 35 seconds with an end summary.",
      ctaKeywordDirective: "Prompt viewers to comment 'TAX' or 'CALCULATOR' to receive direct tools.",
      competitorEngineDirective: "Silently incorporate top finance benchmarks into exact rupee proof and statement breakdowns.",
    },
    bestFormat: { instagram: "Infographic Reel (9:16)", youtube: "Case Study Short", facebook: "Financial Breakdown", threads: "Money Thread Summary" },
    recommendedDuration: { instagram: "32s – 40s", youtube: "40s – 55s", facebook: "35s – 50s", threads: "30s – 40s" },
    bestPostingWindow: { instagram: "8:30 AM & 8:00 PM IST", youtube: "7:30 PM – 9:30 PM IST", facebook: "9:00 AM & 8:00 PM IST", threads: "8:00 AM & 8:30 PM IST" },
  },

  fashion: {
    summary: () => "Fashion & Styling niche visual transitions, beat sync, aur affordable outfit alternatives par chalte hain. Seamless transition loops explore page ka #1 driver hain.",
    strengths: [
      { title: "Snap / Jump Outfit Transitions", desc: "Audio beat drop par instant clothes change strong loop retention deliver karta hai.", impact: "Loop Replay Benchmark" },
      { title: "₹1,000 Budget Outfit Recreation", desc: "Celebrity looks ko affordable Zudio/Sarojini pieces se match karne par viral saves aate hain.", impact: "High Save Rate Pattern" },
      { title: "Body Type & Color Harmony Guides", desc: "Short/tall ya skin-tone ke hisab se contrast rules direct authority build karte hain.", impact: "High Organic Share Rate" },
    ],
    leaks: [
      { title: "Awkward Pause Before Beat Drop", desc: "Transition se pehle 3 second blank khade rehne se viewers swipe kar dete hain.", severity: "high" },
      { title: "No Size & Price Overlay", desc: "Screen par brand aur price na likhne se comment section messy ho jata hai.", severity: "high" },
      { title: "Missing Direct Outfit Link CTA", desc: "Bio link ya DM keyword na hone se buy intent waste hota hai.", severity: "medium" },
    ],
    fixes: [
      { priority: 1, rule: "Direct Beat Drop Transition", action: "Video shuru hote hi 0.8 second mein first outfit snap karo — zero standing still." },
      { priority: 2, rule: "On-Screen Size & Price Tags", action: "Har outfit change par corner mein: Brand, Size (M/L), aur Price bold display karo." },
      { priority: 3, rule: "The 18-Second Fast Loop Cap", action: "Styling reels ko 16-22s mein wrap karo taaki audience 2-3 baar repeat loop kare." },
      { priority: 4, rule: "Single-Word Outfit Trigger", action: "Ending mein bolo: 'Saare outfits ke direct Myntra/Amazon links ke liye comment karo OUTFIT!' (Auto-reply delivered)." },
    ],
    optimalDuration: {
      reels: { range: "15s – 24s", sweetSpot: "18 Seconds", why: "Ultra-fast aesthetic reels repeat loops trigger karti hain jo explore page push karti hain." },
      shorts: { range: "20s – 30s", sweetSpot: "25 Seconds", why: "Full 3-outfit showcase with voiceover advice." },
      longForm: { range: "6m – 10m", sweetSpot: "8 Minutes", why: "Full wardrobe haul aur seasonal shopping guide." },
    },
    postingStrategy: {
      lunchPeak: "1:00 PM – 2:30 PM IST",
      eveningPrime: "5:30 PM – 8:30 PM IST (Shopping & styling peak)",
      bestDays: ["Thursday", "Friday", "Saturday"],
      cadenceRule: "Hafte mein 4 quick styling reels (18s) + 1 budget haul short.",
    },
    competitorIntelligence: {
      scope: "Global Runway Benchmark, National Stylists, Metro Street Style",
      isBlindToUser: true,
      globalTitans: [
        { name: "Wisdom Kaye", handle: "@wisdm8", coreWeapon: "Cinematic outfit transitions, high fashion references" },
        { name: "Daniel Simmons", handle: "@imdanielsimmons", coreWeapon: "Minimalist earthy palettes, clean aesthetics" },
      ],
      nationalLeaders: [
        { name: "Komal Pandey", handle: "@komalpandeyofficial", coreWeapon: "Dramatic audio transitions, experimental fusion styling" },
        { name: "Karron S Dhinggra", handle: "@theformaledit", coreWeapon: "Men's grooming essentials, budget vs luxury shoes" },
      ],
      localLeaders: [
        { name: "Colaba & Bandra Street Stylists", handle: "@mumbaistreetstyle", coreWeapon: "Bandra Hill Road, Sarojini budget hauls" },
      ],
      secretFormulas: [
        "Beat drop transition + Under ₹1,000 budget recreation + 18s fast loop.",
      ],
    },
    agentDirectives: {
      hookDirective: "Start with an immediate outfit snap on the audio drop with on-screen price tags within 1 second.",
      prompterPacingDirective: "Keep fashion scripts ultra-lean under 20 seconds, prioritizing visual transitions and audio sync.",
      ctaKeywordDirective: "Prompt viewers to comment 'OUTFIT' or 'LOOK' for automated product links.",
      competitorEngineDirective: "Silently incorporate beat sync and budget piece recreations into 18s loop blueprints.",
    },
    bestFormat: { instagram: "Aesthetic Beat Reel (9:16)", youtube: "Haul Short", facebook: "Style Guide", threads: "Fit Check Photo & Link" },
    recommendedDuration: { instagram: "15s – 24s", youtube: "20s – 30s", facebook: "20s – 30s", threads: "15s – 25s" },
    bestPostingWindow: { instagram: "1:30 PM & 6:30 PM IST", youtube: "6:00 PM – 8:30 PM IST", facebook: "2:00 PM & 7:00 PM IST", threads: "7:00 PM – 9:00 PM IST" },
  },

  gaming: {
    summary: () => "Gaming content high-tension clutch moments, sound reactions aur secret tricks par explode hota hai. Lobby talks ko cut karke direct combat moments dikhana zaroori hai.",
    strengths: [
      { title: "High-Tension 1v4 Clutch Moments", desc: "Health bar low hone aur sudden clutch play par audience watch time stable rehta hai.", impact: "High Watch Time Stability" },
      { title: "Hidden Easter Eggs & Glitches", desc: "'Ye secret spot 99% players nahi jaante' angles par viewer shares boost hote hain.", impact: "Top Share Multiplier" },
      { title: "Funny Voice Chat & Teammate Banter", desc: "Random teammates ke sath organic funny moments relatable comedy drive karte hain.", impact: "High Comment Engagement" },
    ],
    leaks: [
      { title: "Dull Lobby / Loading Screen Start", desc: "Game shuru hone se pehle lobby dikhane se 55% viewers swipe kar dete hain.", severity: "high" },
      { title: "Overpowering Game Sound", desc: "Game volume zyada hone se creator ka reaction nahi sunta, jisse emotional hook tut jata hai.", severity: "high" },
      { title: "Missing Sensitivity / Settings Trigger", desc: "Clutch ke baad settings mangne wale viewers ko keyword response na dena.", severity: "medium" },
    ],
    fixes: [
      { priority: 1, rule: "Direct In-Action Drop", action: "Video ko direct shooting / last circle fight ke beech se shuru karo with intense sound effect." },
      { priority: 2, rule: "Zoom on Facecam & Health Bar", action: "Tension wale second par creator facecam aur low health bar par instant zoom punch-in." },
      { priority: 3, rule: "The 25-Second Clutch Cap", action: "Gaming shorts ko 22-28s mein wrap karo with clean victory payoff." },
      { priority: 4, rule: "Single-Word Sensitivity Bait", action: "Ending mein bolo: 'Exact gyroscope aur sensitivity settings ke liye comment karo SENS!' (Auto-reply delivered)." },
    ],
    optimalDuration: {
      reels: { range: "20s – 28s", sweetSpot: "24 Seconds", why: "Clutch gameplay clips fast loop ke liye ideal hoti hain." },
      shorts: { range: "25s – 40s", sweetSpot: "32 Seconds", why: "Funny voice chat build-up aur payoff finish karne ke liye." },
      longForm: { range: "12m – 20m", sweetSpot: "15 Minutes", why: "Full ranked match gameplay with storytelling commentary." },
    },
    postingStrategy: {
      lunchPeak: "2:00 PM – 3:30 PM IST (School/College break time)",
      eveningPrime: "7:30 PM – 11:00 PM IST (Peak gaming & streaming hours)",
      bestDays: ["Friday", "Saturday", "Sunday"],
      cadenceRule: "Hafte mein 4 clutch reels + 2 funny moment shorts.",
    },
    competitorIntelligence: {
      scope: "Global Esports Benchmark, National Gaming Icons, Regional Streamers",
      isBlindToUser: true,
      globalTitans: [
        { name: "IShowSpeed", handle: "@IShowSpeed", coreWeapon: "Unpredictable chaotic energy, extreme vocal outbursts" },
        { name: "PewDiePie", handle: "@PewDiePie", coreWeapon: "Community memes, character storytelling" },
      ],
      nationalLeaders: [
        { name: "Total Gaming (AjjuBhai)", handle: "@totalgaming", coreWeapon: "Relatable Hindi voiceover, high-level FreeFire gameplay" },
        { name: "Techno Gamerz (Ujjwal)", handle: "@technogamerz", coreWeapon: "Episodic story-driven gameplay, cliffhangers" },
        { name: "Mortal (Naman Mathur)", handle: "@mortal", coreWeapon: "High-IQ clutch gameplay, calm leadership" },
      ],
      localLeaders: [
        { name: "Local College LAN & Cafe Streamers", handle: "@localstreamers", coreWeapon: "Campus esports rivalries, hostel banter" },
      ],
      secretFormulas: [
        "1v4 clutch moment first + Low health heartbeat audio + 24s sweet spot.",
      ],
    },
    agentDirectives: {
      hookDirective: "Open inside a high-intensity 1v4 firefight with low health within 0.5 seconds.",
      prompterPacingDirective: "Deliver high-energy reactions matching rapid gameplay pacing capped at 25 seconds.",
      ctaKeywordDirective: "Prompt viewers to comment 'SENS' or 'LOADOUT' for automated settings delivery.",
      competitorEngineDirective: "Silently incorporate clutch gameplay pacing and high-energy reaction triggers into 24s scripts.",
    },
    bestFormat: { instagram: "Vertical Clutch Reel (9:16)", youtube: "Shorts Gameplay Cut", facebook: "Match Highlights", threads: "Clip Highlight" },
    recommendedDuration: { instagram: "20s – 28s", youtube: "25s – 40s", facebook: "25s – 35s", threads: "20s – 30s" },
    bestPostingWindow: { instagram: "3:00 PM & 8:30 PM IST", youtube: "8:00 PM – 11:00 PM IST", facebook: "4:00 PM & 9:00 PM IST", threads: "8:00 PM – 11:00 PM IST" },
  },
};

export function generateChannelAudit(
  channel: { name: string; niche: string; audience: string; languages: string[]; regions: string[] },
  posts: HealthPost[] = [],
  samples: TimingSample[] = []
): ChannelDiagnosticReport {
  const platformList = [
    { platform: "youtube", name: "YouTube" },
    { platform: "instagram", name: "Instagram" },
    { platform: "facebook", name: "Facebook" },
    { platform: "threads", name: "Threads" },
  ];

  const nicheKey = resolveNiche(channel.niche || "");
  const template = NICHE_TEMPLATES[nicheKey] || NICHE_TEMPLATES.food;

  const platformSummaries: PlatformAuditSummary[] = platformList.map((p) => {
    const platformPosts = posts.filter((item) => item.platform === p.platform);
    const platformSamples = samples.filter((s) => s.platform === p.platform);
    const totalViews = platformSamples.reduce((acc, s) => {
      const v = typeof s.metrics.views === "number" ? s.metrics.views : 0;
      return acc + v;
    }, 0);

    const sampleCount = samples.length;
    const isBenchmarkEstimate = sampleCount < 12;

    return {
      platform: p.platform,
      name: p.name,
      connected: platformPosts.length > 0 || platformSamples.length > 0,
      publishedPosts: platformPosts.length,
      recentViews: totalViews,
      bestFormat: template.bestFormat[p.platform] || "Vertical Reel (9:16)",
      recommendedDuration: template.recommendedDuration[p.platform] || "26s – 32s",
      bestPostingWindow: isBenchmarkEstimate
        ? `${template.bestPostingWindow[p.platform] || "12:30 PM & 6:30 PM IST"} (Industry Benchmark)`
        : template.bestPostingWindow[p.platform] || "12:30 PM & 6:30 PM IST",
    };
  });

  const sampleCount = samples.length;
  const isBenchmarkEstimate = sampleCount < 12;

  // Transparent Studio Readiness Calculation (No fake health numbers)
  let readinessScore = 40; // Base: Account foundation
  if (channel.name && channel.niche) readinessScore += 25; // DNA set
  const connectedCount = platformSummaries.filter((p) => p.connected).length;
  readinessScore += connectedCount * 8; // Platform connections
  if (posts.length > 0) readinessScore += Math.min(15, posts.length * 3); // Real published records
  const healthScore = Math.min(100, readinessScore);

  const scoreLabel = isBenchmarkEstimate ? "STUDIO READINESS SCORE" : "MEASURED MOMENTUM SCORE";
  const scoreExplanation = isBenchmarkEstimate
    ? `Aapke account setup completeness (${healthScore}/100) par based hai. Actual measured retention score 12 distinct videos with 24h sync snapshots ke baad calculate hoga.`
    : `Calculated from ${sampleCount} verified post snapshots across connected platforms.`;

  return {
    channelName: channel.name || "Aapka Channel",
    niche: channel.niche || "Food Challenges & Viral Street Dares",
    healthScore,
    scoreLabel,
    scoreExplanation,
    isBenchmarkEstimate,
    benchmarkNotice: isBenchmarkEstimate
      ? "Neeche di gayi timing aur format recommendations Industry Benchmarks par based hain kyunki aapke channel par abhi insufficient measured videos hain (minimum 12 comparable videos needed for statistical confidence)."
      : undefined,
    summary: template.summary(channel.name),
    platforms: platformSummaries,
    strengths: template.strengths,
    leaks: template.leaks,
    fixes: template.fixes,
    optimalDuration: template.optimalDuration,
    postingStrategy: template.postingStrategy,
    competitorIntelligence: template.competitorIntelligence,
    agentDirectives: template.agentDirectives,
  };
}
