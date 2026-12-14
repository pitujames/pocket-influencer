"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Sparkles,
  Flame,
  Timer,
  Play,
  Pause,
  MessageSquare,
  Smartphone,
  ShieldCheck,
  Zap,
  CheckCircle2,
  TrendingUp,
  Layers,
  ChevronRight,
  Eye,
  Radio,
  Camera,
  Share2,
  Bookmark,
} from "lucide-react";
import { CreatorCrewLogo } from "@/components/CreatorCrewLogo";
import "@/app/landing.css";

export type ViralHookBlueprint = {
  hook: string;
  type: string;
  boost: string;
  camera: string;
  visual: string;
  shareTrigger: string;
  saveTrigger: string;
};

const PRESET_HOOKS: Record<
  string,
  { label: string; topic: string; hooks: ViralHookBlueprint[] }
> = {
  food: {
    label: "Street Food & Dares",
    topic: "Dadar Station Ka ₹20 Vada Pav vs ₹1,000 Burger",
    hooks: [
      {
        hook: "Ek haath mein Dadar ka ₹20 Vada Pav, doosre mein 5-Star ka ₹1,000 Truffle Burger — kya 50x mehenga sach mein behtar hai?",
        type: "Price Clash Stunt",
        boost: "+42% 3s Retention",
        camera: "0.5x Ultra-Wide · Chest Height Push-In",
        visual: "Donon burgers camera ke bilkul saamne la kar cut-split dikhana (0-1s)",
        shareTrigger: "“Dost ko tag karo jo 1000 ka burger order karta hai par 20 ke vada pav pe jeeta hai!”",
        saveTrigger: "Price comparison & exact stall GPS saved",
      },
      {
        hook: "Dadar station ke bahar black tarri misal — shart simple hai: agar 25 second mein bina paani piye khatam kiya toh ₹500 mera!",
        type: "Timer Stakes Bet",
        boost: "+48% Completion",
        camera: "Low-Angle Tilted POV · Fast Crash Zoom",
        visual: "Table par ₹500 note aur teekhi misal zor se slam karna, dhuwaan lens pe",
        shareTrigger: "“Apne us dost ko bhej jo bina mirchi khaye paani maang leta hai!”",
        saveTrigger: "Hidden Nashik/Mumbai spicy stall location auto-pinned",
      },
      {
        hook: "Subah 4:30 baje Mumbai locals andhere mein line mein kyun khade hain? 80 saal purani desi ghee jalebi ka secret!",
        type: "Curiosity Mystery",
        boost: "+39% Share Rate",
        camera: "Eye-Level Handheld Walk-In · 1x Normal Lens",
        visual: "Kadhai mein garam desi ghee aur subah ki bheed ka 1s cinematic reveal",
        shareTrigger: "“Subah 4 baje uthne wale foodie dost ko bhej kar challenge karo!”",
        saveTrigger: "Exact 4:30 AM timing & secret shop address saved",
      },
    ],
  },
  tech: {
    label: "Tech & Gadgets",
    topic: "iPhone 16 vs ₹20,000 Phone Camera Blind Test",
    hooks: [
      {
        hook: "Left side ₹1,40,000 ka iPhone, Right side ₹18,000 ka budget phone — 90% log blind test mein galat guess karenge!",
        type: "Split-Screen Blind Test",
        boost: "+45% Watch Time",
        camera: "Dual Phone Stand · Top-Down Split Overhead",
        visual: "Donon phone screens camera ke muh pe ek sath reveal karo (0-1s)",
        shareTrigger: "“Apple fanboy dost ko bhej kar blind test mein harao!”",
        saveTrigger: "Camera sensor side-by-side spec sheet saved",
      },
      {
        hook: "Ye 2 Android settings turant band karo — aapse chup-chaap roz 30% battery aur personal data leak ho raha hai!",
        type: "Hidden Threat / Security",
        boost: "+52% Save Bookmark",
        camera: "Over-the-Shoulder Screen Tap Closeup",
        visual: "Phone settings ka red toggle switch tap hote hue dikhao",
        shareTrigger: "“Apne har Android dost ko share karke alert karo!”",
        saveTrigger: "Step-by-step 2 settings menu path bookmarked",
      },
    ],
  },
  fitness: {
    label: "Gym & Fitness",
    topic: "Bicep Curl Ki Sabse Badi Galti",
    hooks: [
      {
        hook: "95% log gym mein bicep curl aise laga kar apni elbow barbaad kar rahe hain — ye 1 angle fix karo aur 2x growth dekho!",
        type: "Mistake Correction (❌ vs ✅)",
        boost: "+47% Save Rate",
        camera: "Side-Angle 1x Fixed · Form Grid Overlay",
        visual: "❌ Galat elbow swing vs ✅ Locked elbow side-by-side (0-1s)",
        shareTrigger: "“Gym buddy ko tag karo jo ego lifting karke elbow hila raha hai!”",
        saveTrigger: "Correct muscle tension guide saved",
      },
      {
        hook: "Sirf ₹60 mein 45g pure vegetarian protein — no whey, no expensive powder, seedha Indian kitchen hack!",
        type: "Budget Nutrition Hack",
        boost: "+41% Share Rate",
        camera: "Kitchen Counter POV · Fast Push-In",
        visual: "Sattu & paneer prep bowl camera ke muh pe rakhna (0-1s)",
        shareTrigger: "“Vegetarian gym friends ke group mein turant share karo!”",
        saveTrigger: "Macro calculation & recipe measurement saved",
      },
    ],
  },
  finance: {
    label: "Finance & Money",
    topic: "Hidden Bank Charges Revealed",
    hooks: [
      {
        hook: "Aapka bank chup-chaap aapse har saal ₹1,450 kaat raha hai aur aapko SMS bhi nahi bhejta — aise turant refund lo!",
        type: "Rupee Number Shock",
        boost: "+56% Save Bookmark",
        camera: "Direct Eye-Level Lens · Push Zoom on Bank Statement",
        visual: "Hidden debit charge highlighted with red marker (0-1s)",
        shareTrigger: "“Family WhatsApp group mein bhej kar charges check karwao!”",
        saveTrigger: "Official bank circular & refund email template saved",
      },
      {
        hook: "Agar aap roz ₹100 ki coffee pee rahe ho, toh aap actually ₹42 Lakh ka loss kar rahe ho — ye calculation dekh lo!",
        type: "Compounding Truth Hook",
        boost: "+38% Share Rate",
        camera: "Whiteboard Marker Zoom · Fast Reveal",
        visual: "Coffee cup rakh kar 42 Lakh ka compounding graph dikhana",
        shareTrigger: "“Coffee addict dosto ko tag karo aur sachai dikhao!”",
        saveTrigger: "Compounding SIP growth chart saved",
      },
    ],
  },
  gaming: {
    label: "Gaming & Clutch",
    topic: "1v4 Last Circle Clutch",
    hooks: [
      {
        hook: "Health bar 5 HP, zero cover, aur samne poori squad — par meri ek smoke grenade ne poora match palat diya!",
        type: "High-Tension Climax First",
        boost: "+49% Completion",
        camera: "Screen Capture Climax 0s · Facecam Reaction PiP",
        visual: "5 HP red health bar flashing + smoke burst instant sound",
        shareTrigger: "“Squad ke IGL dost ko bhej kar clutch review mangao!”",
        saveTrigger: "Smoke grenade lineup angle bookmarked",
      },
    ],
  },
};

function synthesizeViralHooks(raw: string, niche: string) {
  const text = raw.trim();
  if (!text) return [];

  const lower = text.toLowerCase();

  // 1. Detect Hand Game / Choose Proper Hand / Bill Pay (e.g., user's exact dare: "eating kheema pav in mulund mela chosse the proper hand and i will pay the bill")
  const isHandGame =
    lower.includes("hand") ||
    lower.includes("hath") ||
    lower.includes("mutthi") ||
    lower.includes("chosse") ||
    lower.includes("choose") ||
    lower.includes("proper hand");

  // Extract food dish if present
  let dish = "";
  const foodKeywords = [
    "kheema pav",
    "vada pav",
    "misal pav",
    "misal",
    "pani puri",
    "dosa",
    "momo",
    "momos",
    "burger",
    "pizza",
    "biryani",
    "samosa",
    "jalebi",
    "shawarma",
    "sandwich",
    "tikka",
    "thali",
    "chai",
    "poha",
  ];
  for (const f of foodKeywords) {
    if (lower.includes(f)) {
      dish = f.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      break;
    }
  }

  // Extract location if present
  let location = "";
  const locationKeywords = [
    "mulund mela",
    "mulund",
    "dadar",
    "ghatkopar",
    "bandra",
    "chowpatty",
    "juhu",
    "mumbai",
    "delhi",
    "mela",
    "station",
    "khau galli",
  ];
  for (const loc of locationKeywords) {
    if (lower.includes(loc)) {
      location = loc.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      break;
    }
  }

  // CASE A: Hand Bet + Food / Bill Stunt
  if (isHandGame) {
    const item = dish || "Street Food";
    const loc = location ? `${location} mein ` : "";
    return [
      {
        hook: `Left ya Right? ${loc}strangers ke samne 2 band hath rakhe — sahi hath chuna toh ${item} ka poora bill main bharunga, galat chuna toh spicy mirchi penalty!`,
        type: "Airrack Public Hand Bet",
        boost: "+46% 3s Retention",
        camera: "0.5x Ultra-Wide · Chest Height Push-In",
        visual: `Dono band mutthi camera ke 10cm saamne slam karna (0-1s) aur stranger ka confused reaction reveal`,
        shareTrigger: "“Us dost ko tag karo jo har challenge mein galat hath chunta hai!”",
        saveTrigger: `${item} challenge rules & venue location saved`,
      },
      {
        hook: `Rule simple hai: In dono mutthi mein se ek mein ${item} ka token hai — agar 3 second mein sahi guess kiya, toh aaj ka dinner meri taraf se bilkul FREE!`,
        type: "0-Second Mystery Stakes",
        boost: "+51% Watch Time",
        camera: "Low-Angle Tilted POV · Fast Crash Zoom",
        visual: `Dono mutthi hila kar camera ke bilkul paas laana, timer countdown ticker on-screen`,
        shareTrigger: "“Free food ke liye dosto ke WhatsApp group mein share karo!”",
        saveTrigger: "Contest rules & secret free token rules pinned",
      },
      {
        hook: `${loc}${item} stall par ₹500 ki shart lagayi! 'Bhaiya, agar aapne sahi hath choose kiya toh double payment, galat hua toh ek bite extra teekha!' Dekho kya hua!`,
        type: "Vendor Showdown Dare",
        boost: "+43% Share Rate",
        camera: "Over-the-Shoulder 1x Handheld · Vendor Eye Level",
        visual: `₹500 note aur teekha stall dish ek frame mein vendor ke aage rakhna`,
        shareTrigger: "“Apne foodie dosto ko tag karke ye dare do!”",
        saveTrigger: "Stall address & vendor challenge details bookmarked",
      },
    ];
  }

  // CASE B: Price Clash / Versus
  if (
    lower.includes("vs") ||
    lower.includes("versus") ||
    lower.includes("₹") ||
    lower.includes("cheap") ||
    lower.includes("sasta") ||
    lower.includes("price") ||
    lower.includes("compare")
  ) {
    const item = dish || (text.length < 35 ? text : "Street Food");
    return [
      {
        hook: `Ek haath mein local stall ka sasta ${item}, doosre mein 5-Star Hotel ka 50x mehenga version — blindfold taste test mein shocking winner!`,
        type: "Price Clash Stunt",
        boost: "+44% Retention",
        camera: "0.5x Ultra-Wide · Split-Screen Cut",
        visual: `Donon versions camera ke saamne 1s mein aamne-saamne rakhna aur price labels flash karna`,
        shareTrigger: "“Us dost ko bhej jo bina dekhe mehenga order karta hai!”",
        saveTrigger: "Price comparison & quality breakdown saved",
      },
      {
        hook: `Kya sach mein mehenga ${item} roadside street stall se behtar hota hai? Humne aam public se taste karwaya aur unka reaction dekho!`,
        type: "Blind Taste Reality Test",
        boost: "+40% Watch Time",
        camera: "Chest-Level Dual Mic Setup · Handheld",
        visual: `Strangers ke aankh par blindfold baandhte hue visual first (0-1s)`,
        shareTrigger: "“Dost ko tag karo jo food snob banta hai!”",
        saveTrigger: "Taste scores & blind test rankings saved",
      },
      {
        hook: `Internet par viral hone wala ultra-expensive ${item} — ₹1,000 ka bill bhar ke pata chala ki asli sach kya hai!`,
        type: "Hype Buster Contrast",
        boost: "+49% Share Rate",
        camera: "Macro Food Lens · Slow Tilt-Up",
        visual: `Dish ka extreme closeup texture cut to bill receipt (0-1s)`,
        shareTrigger: "“Bhejo us dost ko jo ye viral jagah jaane ki zidd kar raha tha!”",
        saveTrigger: "Bill breakdown & honest verdict pinned",
      },
    ];
  }

  // CASE C: Spicy / Challenge / Dares
  if (
    lower.includes("spicy") ||
    lower.includes("teekh") ||
    lower.includes("dare") ||
    lower.includes("challenge") ||
    lower.includes("shart") ||
    lower.includes("mirch")
  ) {
    const item = dish || (text.length < 35 ? text : "Street Food");
    const loc = location ? `${location} ka ` : "";
    return [
      {
        hook: `${loc}sabse teekha ${item} — shart simple hai: 25 second bina paani piye khatam karo ya ₹500 bill bharo!`,
        type: "High-Stakes Countdown Bet",
        boost: "+48% Retention",
        camera: "Low-Angle Tilted POV · Fast Crash Zoom",
        visual: `Steaming teekha plate camera pe la kar dhuwaan aur red chilli oil dikhana (0-1s)`,
        shareTrigger: "“Bhejo us dost ko jo thoda teekha khate hi rone lagta hai!”",
        saveTrigger: "Secret spicy stall GPS location auto-pinned",
      },
      {
        hook: `Bhaiya ne pehli bite se pehle hi warning de di: 'Isko aaj tak koi pura nahi kha paya!' Kya hum yeh teekha ${item} challenge jeet paye?`,
        type: "Warning & Dread Hook",
        boost: "+42% Completion",
        camera: "Vendor-to-Creator Snap Pan · 1x Normal",
        visual: `Vendor warning dete hue hand gesture cut to spicy dish (0-1s)`,
        shareTrigger: "“Apne dare-devil dost ko tag karke ye challenge karo!”",
        saveTrigger: "Challenge rules & stall timing details saved",
      },
      {
        hook: `Ye challenge dekh kar aapke dosto ki rooh kaanp jayegi: 10x chilli ${item} bina lassi ya doodh ke finish karna hai!`,
        type: "Friend Tag Bait Hook",
        boost: "+53% Comments",
        camera: "0.5x Ultra-Wide · Fast Walk-In",
        visual: `Plate par red chilli powder sprinkle hote hue extreme closeup (0-1s)`,
        shareTrigger: "“Us dost ko tag karo jo har baar bolta hai 'Mujhe bilkul teekha nahi lagta'!”",
        saveTrigger: "Spicy level breakdown & milk rescue rules pinned",
      },
    ];
  }

  // CASE D: Tech Niche Input
  if (niche === "tech" || lower.includes("phone") || lower.includes("iphone") || lower.includes("android") || lower.includes("camera") || lower.includes("battery")) {
    return [
      {
        hook: `Left side Flagship Phone, Right side Budget Phone — 95% log is camera blind test mein galat guess karenge!`,
        type: "Split-Screen Blind Test",
        boost: "+45% Watch Time",
        camera: "Top-Down Overhead Stand · 1x Crisp",
        visual: `Donon phone screens side-by-side tap reveal (0-1s)`,
        shareTrigger: "“Apne Apple vs Android lover dost ko bhej kar challenge karo!”",
        saveTrigger: "Side-by-side sensor comparison saved",
      },
      {
        hook: `Ye 2 secret settings turant band karo — aapse roz 30% battery aur internet data chup-chaap leak ho raha hai!`,
        type: "Hidden Threat / Security Hook",
        boost: "+55% Save Bookmark",
        camera: "Over-the-Shoulder Screen Tap Closeup",
        visual: `Red toggle button off hote hue instant finger tap (0-1s)`,
        shareTrigger: "“Family WhatsApp group mein alert share karo!”",
        saveTrigger: "Step-by-step menu navigation saved",
      },
      {
        hook: `Kya sach mein naya model lene ka koi fayda hai ya sirf marketing hype? 25 second mein real truth dekh lo!`,
        type: "Buyer Myth Buster",
        boost: "+41% Share Rate",
        camera: "Direct Eye-Level Desk · Fast Push-In",
        visual: `Old vs New box unboxing cut with side-by-side benchmark bar`,
        shareTrigger: "“Naya phone lene wale dost ko pehle ye video bhejo!”",
        saveTrigger: "Real value benchmark scores saved",
      },
    ];
  }

  // CASE E: Gym / Fitness Input
  if (niche === "fitness" || lower.includes("gym") || lower.includes("workout") || lower.includes("diet") || lower.includes("bicep") || lower.includes("chest") || lower.includes("protein")) {
    return [
      {
        hook: `90% log gym mein ye 1 galti karke apna joint barbaad kar rahe hain — screen par ❌ vs ✅ form check dekho!`,
        type: "Mistake Correction Hook",
        boost: "+49% Save Rate",
        camera: "Side-Angle 1x Fixed · Form Grid Overlay",
        visual: `❌ Galat posture vs ✅ Sahi posture screen-split (0-1s)`,
        shareTrigger: "“Gym buddy ko tag karo jo ego lifting karke form kharab kar raha hai!”",
        saveTrigger: "Form correction checklist bookmarked",
      },
      {
        hook: `Sirf ₹50 mein 40g pure vegetarian protein — bina kisi expensive supplement ke ghar par kaise banana hai, dekh lo!`,
        type: "Budget Nutrition Hack",
        boost: "+44% Share Rate",
        camera: "Kitchen Counter POV · Fast Push-In",
        visual: `Sattu & paneer meal prep bowl camera ke muh pe rakhna (0-1s)`,
        shareTrigger: "“Vegetarian gym friends ke group mein turant share karo!”",
        saveTrigger: "Exact gram-by-gram recipe saved",
      },
      {
        hook: `Agar aapka muscle growth ruka hua hai, toh ye 3 second ka routine change karo aur agle hafte difference dekho!`,
        type: "Progress Unlock Hook",
        boost: "+41% Retention",
        camera: "Eye-Level Dumbbell Rack Walk-In",
        visual: `Weight drop karke mechanical tension set karne ka visual (0-1s)`,
        shareTrigger: "“Platue hit karne wale gym partner ko tag karo!”",
        saveTrigger: "Tension protocol & rest tempo pinned",
      },
    ];
  }

  // CASE F: Natural Hinglish Clean Fallback (Strips "eating/trying/in/and i will", keeps natural grammar)
  let cleanSubject = text
    .replace(/^(eating|trying|making|cooking|buying|reviewing|testing|having)\s+/i, "")
    .replace(/\s+(and\s+i\s+will|and\s+i\s+pay|and\s+will|i\s+will|and\s+i).*/i, "")
    .replace(/\s+(in\s+the|at\s+the|in|at)\s+.*$/i, (match) => match.length > 25 ? "" : match)
    .trim();

  if (cleanSubject.length > 35) {
    cleanSubject = cleanSubject.slice(0, 30).trim() + "...";
  }
  if (!cleanSubject) cleanSubject = "ye viral street challenge";

  return [
    {
      hook: `Dosto ke sath shart lagayi: '${cleanSubject}' 25 second ke andar finish karke dikhao — haar gaye toh ₹500 bill mera!`,
      type: "Airrack Stakes Bet",
      boost: "+48% Retention",
      camera: "0.5x Ultra-Wide · Chest Height Push-In",
      visual: `Prop / challenge object camera ke bilkul close slam karna (0-1s)`,
      shareTrigger: "“Apne us dost ko bhej jisko ye challenge dekhna chahiye!”",
      saveTrigger: "Challenge rules & stakes breakdown bookmarked",
    },
    {
      hook: `Internet par viral hone wala '${cleanSubject}' — kya ye sach mein 100% real hai ya sirf camera ke liye drama? Shocking sach dekho!`,
      type: "Myth Buster Contrast",
      boost: "+42% Watch Time",
      camera: "Handheld Eye-Level · Fast Reality Zoom",
      visual: `Viral clip screenshot cut to unscripted live scene (0-1s)`,
      shareTrigger: "“Dost ko tag karo jo viral hype par bina soche vishwas karta hai!”",
      saveTrigger: "Fact-check comparison points saved",
    },
    {
      hook: `Bhaiya ne pehle hi bol diya tha: 'Isse pehle koi try mat karna!' Par humne '${cleanSubject}' live shoot kiya — dekho kya hua!`,
      type: "Warning & Curiosity Hook",
      boost: "+45% Share Rate",
      camera: "Low-Angle Tilted POV · Fast Walk-In",
      visual: `Dramatic opening motion with warning gesture before dialogue`,
      shareTrigger: "“Crazy stunts pasand karne wale dosto ko share karo!”",
      saveTrigger: "Location, safety checks & budget breakdown pinned",
    },
  ];
}

export function CreatorLanding() {
  const [selectedNiche, setSelectedNiche] = useState<string>("food");
  const [customTopic, setCustomTopic] = useState<string>("");
  const [generatedHooks, setGeneratedHooks] = useState(PRESET_HOOKS.food.hooks);
  const [isPrompterPlaying, setIsPrompterPlaying] = useState(true);
  const prompterRef = useRef<HTMLDivElement>(null);

  // Auto-scroll simulation for the interactive mini teleprompter
  useEffect(() => {
    if (!isPrompterPlaying) return;
    const interval = setInterval(() => {
      if (prompterRef.current) {
        prompterRef.current.scrollTop += 1;
        if (
          prompterRef.current.scrollTop + prompterRef.current.clientHeight >=
          prompterRef.current.scrollHeight - 2
        ) {
          prompterRef.current.scrollTop = 0;
        }
      }
    }, 45);
    return () => clearInterval(interval);
  }, [isPrompterPlaying]);

  const handleNicheChange = (nicheKey: string) => {
    setSelectedNiche(nicheKey);
    setCustomTopic("");
    setGeneratedHooks(PRESET_HOOKS[nicheKey]?.hooks || PRESET_HOOKS.food.hooks);
  };

  const handleGenerateHook = () => {
    if (!customTopic.trim()) {
      setGeneratedHooks(PRESET_HOOKS[selectedNiche]?.hooks || PRESET_HOOKS.food.hooks);
      return;
    }
    const hooks = synthesizeViralHooks(customTopic, selectedNiche);
    setGeneratedHooks(hooks);
  };

  return (
    <div className="creator-landing">
      <header className="landing-nav">
        <Link href="/" className="landing-brand">
          <CreatorCrewLogo size={36} />
        </Link>
        <nav aria-label="Main navigation">
          <a href="#why-creators">Why Creators Use It</a>
          <a href="#how-it-works">The 4-Step Engine</a>
          <a href="#hook-tester">Try Hook Free</a>
          <Link href="/login" className="nav-login-btn">
            Sign in <ArrowRight size={14} />
          </Link>
        </nav>
      </header>

      <main id="creator-main">
        {/* HERO SECTION */}
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <span className="landing-eyebrow">
              <span className="pulse-dot" /> AUTONOMOUS AI PRODUCTION STUDIO FOR REELS & SHORTS
            </span>

            <h1>
              Kal kya post karein?
              <br />
              <span className="gradient-text">Sochna band karo.</span>
            </h1>

            <p className="hero-subtext">
              4 ghante tak YouTube/Instagram par sar khapana band kijiye. Aapka <strong>Pocket Influencer</strong>{" "}
              <strong>3-Tier Competitor Radar</strong> se winning formula nikaal kar{" "}
              <strong>0-2s Thumb-Stopping Hook</strong>, <strong>28s Precision Script</strong>, aur{" "}
              <strong>Mobile Teleprompter</strong> 60 second mein ready karta hai.
            </p>

            <div className="hero-feature-pills">
              <span className="feature-pill">
                <Flame size={14} /> 0-2s Viral Hooks
              </span>
              <span className="feature-pill">
                <Timer size={14} /> 28s Sweet-Spot Scripts
              </span>
              <span className="feature-pill">
                <Smartphone size={14} /> Built-in Teleprompter
              </span>
              <span className="feature-pill">
                <MessageSquare size={14} /> Auto-Reply Comment Engine
              </span>
            </div>

            <div className="landing-ctas">
              <Link href="/login" className="landing-primary">
                Build My Creator Workspace <ArrowRight size={17} />
              </Link>
              <a href="#hook-tester" className="landing-secondary">
                <Sparkles size={16} /> Test Free AI Hook ↓
              </a>
            </div>

            <span className="hero-social-proof">
              ⚡ Tailored for creators in Mumbai, Delhi & across India — Food, Tech, Fitness, Finance & Gaming.
            </span>
          </div>

          {/* RIGHT SIDE: LIVE PRODUCTION RUNNER HUD */}
          <div className="landing-hud-card" aria-label="Live Pocket Influencer Production Deck">
            <div className="hud-top-bar">
              <div className="hud-status">
                <span className="hud-pulse" />
                <strong>POCKET INFLUENCER HUD</strong>
                <span className="hud-badge">28s SWEET-SPOT</span>
              </div>
              <span className="hud-mode">TASTE & DARE · MUMBAI</span>
            </div>

            {/* VIRAL HOOK CARD */}
            <div className="hud-hook-block">
              <div className="hud-hook-header">
                <span className="hud-label">
                  <Flame size={13} /> 0-2s THUMB-STOPPER HOOK
                </span>
                <span className="hud-retention-tag">+48% 3s RETENTION</span>
              </div>
              <p className="hud-hook-text">
                “Dadar station ke bahar ka sabse teekha Vada Pav — rule: 25 second bina paani piye khatam karo ya ₹500 bill bharo!”
              </p>

              <div className="hud-director-strip">
                <div className="hud-director-row">
                  <span className="badge">CAMERA</span>
                  <span>0.5x Ultra-Wide · Low Angle Chest Push-In</span>
                </div>
                <div className="hud-director-row">
                  <span className="badge">SHOW FIRST</span>
                  <span>Table par ₹500 note & steaming misal slam (0-1s)</span>
                </div>
                <div className="hud-director-row">
                  <span className="badge">SHARE TRIGGER</span>
                  <span>“Us dost ko bhej jo thoda teekha khate hi paani maang leta hai!”</span>
                </div>
              </div>
            </div>

            {/* 6-BEAT TIMELINE */}
            <div className="hud-timeline-wrapper">
              <div className="timeline-header">
                <span>6-BEAT PRECISION TIMELINE</span>
                <span>TOTAL: 28 SECONDS</span>
              </div>
              <div className="timeline-track">
                <div className="beat beat-hook">0-3s Hook</div>
                <div className="beat beat-rule">3-8s Rule</div>
                <div className="beat beat-action">8-15s Bite</div>
                <div className="beat beat-danger">15-20s Sweat</div>
                <div className="beat beat-climax">20-25s Climax</div>
                <div className="beat beat-cta">25-28s CTA</div>
              </div>
            </div>

            {/* INTERACTIVE MINI TELEPROMPTER */}
            <div className="hud-prompter-deck">
              <div className="prompter-deck-head">
                <div className="prompter-info">
                  <Smartphone size={14} />
                  <span>MOBILE TELEPROMPTER</span>
                  <span className="prompter-speed">SPEED: 1.2x</span>
                </div>
                <button
                  type="button"
                  className="prompter-play-toggle"
                  onClick={() => setIsPrompterPlaying(!isPrompterPlaying)}
                  aria-label={isPrompterPlaying ? "Pause prompter" : "Play prompter"}
                >
                  {isPrompterPlaying ? <Pause size={12} /> : <Play size={12} />}
                  <span>{isPrompterPlaying ? "PAUSE" : "PLAY"}</span>
                </button>
              </div>

              <div className="prompter-viewport" ref={prompterRef}>
                <div className="prompter-scroll-body">
                  <p className="prompter-line active">
                    [0-3s] 🎬 <b>SHOW:</b> 0.5x push-in on steaming plate | “Mumbai ka sabse teekha Vada Pav — challenge shuru!”
                  </p>
                  <p className="prompter-line">
                    [3-8s] 🎬 <b>SHOW:</b> Table slam | “Dost ne table par ₹500 aur milk bottle rakh di!”
                  </p>
                  <p className="prompter-line">
                    [8-15s] 🎬 <b>SHOW:</b> Quick bite closeup | “Pehle bite mein hi kaan se dhua! Timer 12s bacha hai!”
                  </p>
                  <p className="prompter-line">
                    [15-20s] 🎬 <b>SHOW:</b> Sweat closeup | “Forehead sweat closeup, crowd cheering!”
                  </p>
                  <p className="prompter-line">
                    [20-25s] 🎬 <b>SHOW:</b> Empty plate slam | “Plate empty at 0.8s! Shart jeet gaye!”
                  </p>
                  <p className="prompter-line">
                    [25-28s] 🎬 <b>SHOW:</b> Split & loop | “Maps link ke liye comment karo ‘LOCATION’! (Us bhukkad dost ko tag karo!)”
                  </p>
                </div>
              </div>
            </div>

            {/* AUTOMATED COMMENT DISPATCH */}
            <div className="hud-auto-reply-strip">
              <MessageSquare size={15} />
              <div>
                <strong>Autonomous Comment Engine</strong>
                <small>184 Google Maps links delivered automatically to comments</small>
              </div>
              <span className="hud-live-tag">ACTIVE</span>
            </div>
          </div>
        </section>

        {/* SECTION: 4 BIG CREATOR HEADACHES CRUSHED */}
        <section id="why-creators" className="landing-headaches">
          <div className="section-head-center">
            <span className="landing-eyebrow">
              <ShieldCheck size={14} /> REAL CREATOR PROBLEMS · ZERO GYAN
            </span>
            <h2>Har creator ki 4 sabse badi problems — aur unka direct solution.</h2>
            <p>Hum koi generic text-generator nahi hain. Yeh platform creators ke daily pain points par bana hai.</p>
          </div>

          <div className="headaches-grid">
            <article className="headache-card">
              <div className="headache-num">01</div>
              <div className="headache-problem">
                <span className="problem-tag">THE PROBLEM</span>
                <h3>“Kal kya shoot karun? 4 ghante reels dekh kar dimaag blank ho jata hai.”</h3>
              </div>
              <div className="headache-solution">
                <span className="solution-tag">STUDIO SOLUTION</span>
                <h4>Autonomous Competitor Radar (Parde Ke Peeche)</h4>
                <p>
                  Aapko research karne ki zaroorat nahi. Hamare agents Global (Airrack), National (Foodie Incarnate) aur
                  Local Shehar ke viral outliers ko silently scan karke aapke liye 3 proven concepts ready rakhte hain.
                </p>
              </div>
            </article>

            <article className="headache-card">
              <div className="headache-num">02</div>
              <div className="headache-problem">
                <span className="problem-tag">THE PROBLEM</span>
                <h3>“Log video shuru hote hi pehle 3 second mein swipe kar dete hain.”</h3>
              </div>
              <div className="headache-solution">
                <span className="solution-tag">STUDIO SOLUTION</span>
                <h4>0-2s Thumb-Stopping Hook Engine</h4>
                <p>
                  Zero "Hello guys welcome back". Seedha high-stakes betting, ₹50 vs ₹5,000 price contrast, ya shocking visual stunt jo casual scroller ko turant rok deta hai.
                </p>
              </div>
            </article>

            <article className="headache-card">
              <div className="headache-num">03</div>
              <div className="headache-problem">
                <span className="problem-tag">THE PROBLEM</span>
                <h3>“Shoot karte waqt lines bhool jata hoon aur video 50-60 second lambi ho jati hai.”</h3>
              </div>
              <div className="headache-solution">
                <span className="solution-tag">STUDIO SOLUTION</span>
                <h4>28s Ready Script + Phone Prompter</h4>
                <p>
                  Video ko 28 seconds mein tight rakha jata hai — kab kya bolna hai aur camera kahan ghumana hai, sab set hota hai. Phone par prompter dekh kar bina ruke 1 take mein shoot karo.
                </p>
              </div>
            </article>

            <article className="headache-card">
              <div className="headache-num">04</div>
              <div className="headache-problem">
                <span className="problem-tag">THE PROBLEM</span>
                <h3>“Comment section mein log link mangte hain, par haath se reply karne ka time nahi milta.”</h3>
              </div>
              <div className="headache-solution">
                <span className="solution-tag">STUDIO SOLUTION</span>
                <h4>Single Keyword Auto-Reply Engine</h4>
                <p>
                  Ending mein bolo: "Maps link ke liye comment karo MAPS!" Aur bot verified public reply bhejta hai — comments 4x spike hote hain aur algorithm video ko push karta hai.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* SECTION: INTERACTIVE HOOK TESTER (NO LOGIN NEEDED) */}
        <section id="hook-tester" className="landing-hook-tester">
          <div className="tester-header">
            <span className="landing-eyebrow">
              <Zap size={14} /> TRY IT RIGHT NOW · NO LOGIN NEEDED
            </span>
            <h2>Apna Video Idea Dalo — Instant Viral Hook Dekho</h2>
            <p>Select your category ya apna koi bhi rough topic likho aur dekho Pocket Influencer kaise usko high-retention hook mein badalta hai:</p>
          </div>

          <div className="tester-niche-chips">
            {Object.entries(PRESET_HOOKS).map(([key, val]) => (
              <button
                key={key}
                type="button"
                className={`niche-chip ${selectedNiche === key ? "active" : ""}`}
                onClick={() => handleNicheChange(key)}
              >
                {val.label}
              </button>
            ))}
          </div>

          <div className="tester-input-bar">
            <input
              type="text"
              placeholder={`e.g. ${PRESET_HOOKS[selectedNiche]?.topic || "Spicy street food challenge"}`}
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGenerateHook()}
            />
            <button type="button" className="btn-generate-hook" onClick={handleGenerateHook}>
              <Sparkles size={16} /> Generate Viral Hook
            </button>
          </div>

          <div className="tester-results-grid">
            {generatedHooks.map((item, idx) => (
              <div key={idx} className="hook-result-card">
                <div className="hook-result-meta">
                  <span className="hook-type-tag">⚡ {item.type}</span>
                  <span className="hook-boost-tag">{item.boost}</span>
                </div>

                {/* Director Camera & Visual Opening Block */}
                <div className="hook-director-box">
                  <div className="hook-director-camera">
                    <Camera size={13} />
                    <span>OPENING: {item.camera || "0.5x Ultra-Wide · Chest Height Push-In"}</span>
                  </div>
                  <div className="hook-director-visual">
                    <strong>SHOW FIRST (0-1s):</strong> {item.visual || "Dramatic visual interrupt before words finish"}
                  </div>
                </div>

                {/* Spoken Hook Line */}
                <div className="hook-speech-box">
                  <span className="hook-speech-label">SPOKEN AT 0s (NO THROAT-CLEARING):</span>
                  <p className="hook-result-text">“{item.hook}”</p>
                </div>

                {/* Psychological Share & Save Triggers */}
                <div className="hook-triggers-box">
                  <div className="hook-trigger-item">
                    <Share2 size={12} />
                    <span><strong>Share Tag:</strong> {item.shareTrigger || "“Bhejo us dost ko jisko ye challenge dekhna chahiye!”"}</span>
                  </div>
                  <div className="hook-trigger-item">
                    <Bookmark size={12} />
                    <span><strong>Save Bookmark:</strong> {item.saveTrigger || "Secret stall location & price breakdown saved"}</span>
                  </div>
                </div>

                <Link href="/login" className="hook-use-action">
                  <span>Script & Teleprompter Ready</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION: THE 4-STEP PROCESS (HOW IT ACTUALLY WORKS) */}
          <section id="how-it-works" className="landing-process">
            <div className="section-head-center">
              <span className="landing-eyebrow">
                <Layers size={14} /> PRODUCTION PROCESS
              </span>
              <h2>Koi hawa-hawai baatein nahi — Yeh hai hamara seedha 4-step process</h2>
              <p>Blank idea se lekar video post hone tak, sab kuch simple aur fast:</p>
            </div>

            <div className="process-steps-row">
              <div className="process-step">
                <div className="step-badge">STEP 01</div>
                <h3>Trending Video Idea</h3>
                <p>Aapke topic par jo video abhi chal rahi hai, wahi idea milta hai. Roz-roz sochne ka headache khatam.</p>
              </div>
              <div className="process-arrow">→</div>

              <div className="process-step">
                <div className="step-badge">STEP 02</div>
                <h3>0-3s Damdaar Hook</h3>
                <p>Pehle 3 second ki aisi opening line milti hai jo scrolling ko turant rok de, taaki log video chhod kar na jayein.</p>
              </div>
              <div className="process-arrow">→</div>

              <div className="process-step">
                <div className="step-badge">STEP 03</div>
                <h3>28s Script &amp; Teleprompter</h3>
                <p>Phone par prompter chalao aur bina fumble 1 take mein shoot karo. Har dialogue aur camera movement pehle se ready milta hai.</p>
              </div>
              <div className="process-arrow">→</div>

              <div className="process-step">
                <div className="step-badge">STEP 04</div>
                <h3>Post Karo &amp; Auto-Reply</h3>
                <p>Video post karo. Comment mein jab koi keyword likhta hai (jaise &apos;LOCATION&apos; ya &apos;LINK&apos;), toh bot verified public reply bhejta hai — comments spike hote hain aur aapka time bachta hai.</p>
              </div>
            </div>
          </section>

        {/* FINAL CTA SECTION */}
        <section className="landing-cta-banner">
          <div className="cta-banner-content">
            <span className="landing-eyebrow">
              <Flame size={15} /> START MAKING VIDEOS THAT HOOK
            </span>
            <h2>Ready to run your channel like a high-retention studio?</h2>
            <p>
              Apne channel ka DNA set kijiye aur agle 5 minute mein apni pehli 28-second viral video plan kijiye.
            </p>
            <div className="cta-banner-buttons">
              <Link href="/login" className="landing-primary large">
                Build My Creator Workspace Free <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <Link href="/" className="landing-brand">
          <CreatorCrewLogo size={28} />
        </Link>
        <span>Built with pride for next-gen viral creators. Launching 26 December 2026.</span>
        <div className="footer-links">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/login">Sign In</Link>
        </div>
      </footer>
    </div>
  );
}
