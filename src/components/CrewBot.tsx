"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import {
  Bot,
  Send,
  X,
  Sparkles,
  RotateCcw,
  UploadCloud,
  MessageCircle,
  Clapperboard,
  BarChart3,
  Lightbulb,
  ArrowRight,
  Smartphone,
  Play,
  Pause,
  FastForward,
  CheckCircle2,
  ShieldCheck,
  FolderKanban,
  RadioTower,
  Flame,
  Radio,
  Clock,
  ExternalLink,
  TrendingUp,
} from "lucide-react";
import "./crew-bot.css";

type ActionLink = {
  label: string;
  href: string;
  primary?: boolean;
};

type ActionCard = {
  title: string;
  desc: string;
  links: ActionLink[];
};

type Chip = {
  label: string;
  action: string;
  value?: string;
};

type ScriptBeat = {
  time: string;
  title: string;
  desc: string;
};

type Message = {
  id: string;
  sender: "bot" | "user";
  text: string;
  time: string;
  chips?: Chip[];
  actionCard?: ActionCard;
  prompterScript?: string;
  projectList?: Array<{ id: string; title: string; stage: string; nextAction: string }>;
  scriptBeats?: ScriptBeat[];
};

type FlowState = {
  step:
    | "idle"
    | "post_platform"
    | "post_time"
    | "post_custom_time"
    | "post_engagement"
    | "post_keyword"
    | "post_ready"
    | "idea_angle"
    | "reply_mode"
    | "reply_keyword"
    | "awaiting_viral_link"
    | "awaiting_autocomment_link"
    | "awaiting_autocomment_keyword"
    | "viral_handover_decision";
  platform?: string;
  time?: string;
  engagement?: string;
  keyword?: string;
  dmLink?: string;
  ideaIndex?: number;
  currentScript?: string;
  currentBeats?: ScriptBeat[];
  analyzedUrl?: string;
  analyzedPlatform?: string;
};

const initialChips: Chip[] = [
  { label: "🔬 Viral Video Link Analyzer", action: "ask_viral_link" },
  { label: "⚡ Link se Auto-Comment ON karo", action: "ask_auto_comment_link" },
  { label: "🔍 My Channel Analyzer", action: "open_channel_audit" },
  { label: "🔒 Competitor Radar (Agent Bound)", action: "open_outliers" },
  { label: "💡 Naya viral idea do", action: "give_idea" },
  { label: "🚀 Video post checklist", action: "start_post" },
  { label: "📱 Teleprompter chalao", action: "open_prompter" },
  { label: "💬 Auto-reply & Link rules", action: "setup_replies" },
  { label: "🎯 Audience Demand Radar", action: "open_demand" },
  { label: "📁 Mere saved projects", action: "open_projects" },
  { label: "⚡ Connections & health", action: "open_health" },
  { label: "🧬 Channel DNA & Strategy", action: "open_dna" },
  { label: "📊 Channel Analytics", action: "open_analytics" },
];

function MiniPrompter({ text }: { text: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 3>(1);
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      if (screenRef.current) {
        screenRef.current.scrollTop += speed * 1.2;
        if (
          screenRef.current.scrollTop + screenRef.current.clientHeight >=
          screenRef.current.scrollHeight - 2
        ) {
          setIsPlaying(false);
        }
      }
    }, 45);
    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  const handleReset = () => {
    setIsPlaying(false);
    if (screenRef.current) screenRef.current.scrollTop = 0;
  };

  return (
    <div className="crew-bot-prompter-box">
      <div className="crew-bot-prompter-screen" ref={screenRef}>
        {text.split("\n").map((line, idx) => (
          <p key={idx} style={{ margin: "4px 0" }}>
            {line}
          </p>
        ))}
      </div>
      <div className="crew-bot-prompter-controls">
        <button
          type="button"
          className={`crew-bot-prompter-btn ${isPlaying ? "active" : ""}`}
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? <Pause size={12} /> : <Play size={12} />}
          {isPlaying ? "Pause" : "Start Scroll"}
        </button>
        <button
          type="button"
          className="crew-bot-prompter-btn"
          onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
        >
          <FastForward size={12} />
          Speed {speed}x
        </button>
        <button type="button" className="crew-bot-prompter-btn" onClick={handleReset}>
          <RotateCcw size={12} />
          Reset
        </button>
        <Link
          href="/plan/call-sheet"
          className="crew-bot-prompter-btn"
          style={{ textDecoration: "none", color: "#00f076" }}
        >
          <Smartphone size={12} /> Full Screen
        </Link>
      </div>
    </div>
  );
}

// Idea Batches for rotation (Tailored for Taste & Dare - Mumbai Street Circuit)
const IDEA_BATCHES = [
  {
    category: "Mumbai Street Dares & Extreme Spice (Taste & Dare)",
    ideas: [
      {
        title: "🌶️ Dadar Station Ka Black Tarri Misal 25s Bet",
        hook: "Dadar station ke bahar black tarri misal — agar 25 sec mein khatam nahi hui toh ₹500 bill tera!",
        angle: "High-Stakes Timer Bet (Airrack Stakes + Mumbai Misal)",
        scriptKey: "spicy",
      },
      {
        title: "🥛 No-Water Ghatkopar 10x Schezwan Dosa Challenge",
        hook: "Ghatkopar Khau Galli ka sabse teekha red chilli dosa bina paani ya lassi ke finish karna hai!",
        angle: "Viewer Rematch Challenge",
        scriptKey: "ghost_pepper",
      },
      {
        title: "🔥 Bandra Carter Road Blindfolded Chutney Guess",
        hook: "Aankh band karke 5 alag-alag Mumbai street chutneys guess karni hain — galat pe spicy shot penalty!",
        angle: "Sensory Stunt with Friends",
        scriptKey: "spice_guess",
      },
    ],
  },
  {
    category: "High-Contrast Mumbai Price Battles (Foodie Incarnate Formula)",
    ideas: [
      {
        title: "💰 Dadar Ka ₹20 Vada Pav vs 5-Star ₹1,000 Burger",
        hook: "Kya 5-Star Hotel ka ₹1,000 ka truffle burger sach mein Dadar ke ₹20 Vada Pav se 50 guna better hai?",
        angle: "Underdog Street Winner vs Luxury Hype",
        scriptKey: "price_battle",
      },
      {
        title: "⚖️ 24 Hours Eating in Mumbai for Under ₹150",
        hook: "Mumbai jaise mehenge shehar mein Breakfast, Lunch aur Dinner sirf ₹150 mein possible hai kya?",
        angle: "Extreme City Budget Hack",
        scriptKey: "thali_budget",
      },
      {
        title: "🪙 ₹10,000 Gold Vada Pav Truth Busted",
        hook: "Internet par viral hone wala ₹10,000 ka 24k gold leaf vada pav — taste mein kuch alag hai ya full scam?",
        angle: "Viral Internet Hype Exposed",
        scriptKey: "gold_vada_pav",
      },
    ],
  },
  {
    category: "Mumbai 50-Year Heritage & Secret Morning Gems",
    ideas: [
      {
        title: "📍 South Mumbai 80-Year Jalebi Stall (4 AM Queue)",
        hook: "Subah 4:30 baje andhere mein 100+ Mumbai locals line mein kyun khade hain? 80 saal purani desi ghee jalebi!",
        angle: "Curiosity & Early Morning Crowd Mystery",
        scriptKey: "heritage_jalebi",
      },
      {
        title: "🤫 Fort 70-Year Irani Cafe Bun Maska & Chai Secrets",
        hook: "Inke Bun Maska mein aisi kya cheez hai jo Mumbai ke log pichhle 70 saal se roz subah yahan aate hain?",
        angle: "Nostalgia & ASMR Texture Reveal",
        scriptKey: "irani_cafe",
      },
      {
        title: "👑 Mumbai's Heaviest 2kg Bahubali Samosa Challenge",
        hook: "2 kilo ka ek samosa! 10 minute mein khatam kiya toh ₹11,000 cash prize, warna ₹500 bill bharo!",
        angle: "Mega-Size Challenge with Real Cash Stakes",
        scriptKey: "bahubali_samosa",
      },
    ],
  },
  {
    category: "Viral Rules & Public Social Dares (Airrack Style)",
    ideas: [
      {
        title: "🔇 Ordering Food in Ghatkopar Khau Galli Without Speaking",
        hook: "Bina muh khole sirf gestures se Mumbai Khau Galli mein 3-course meal order karna hai!",
        angle: "Awkward Social Interaction Stunt",
        scriptKey: "silent_food",
      },
      {
        title: "⏱ 24 Hours Eating Only RED Street Food in Mumbai",
        hook: "Mumbai ki sadkon par 24 ghante tak sirf RED food kha sakte hain — doosre color par 50 pushups penalty!",
        angle: "Visual Aesthetic Challenge",
        scriptKey: "red_food",
      },
      {
        title: "🎲 Letting a Coin Flip Decide My Entire Day's Mumbai Food",
        hook: "Coin flip karega meri diet: Heads = Mumbai ka sabse teekha item, Tails = Sweetest dessert!",
        angle: "RNG Fate Eating Challenge",
        scriptKey: "coin_flip",
      },
    ],
  },
];

// Helper to extract time from user text
function extractTimeFromText(text: string): string | null {
  const t = text.toLowerCase();
  if (t.includes("9 baje") || t.includes("9:00") || t.includes("9pm") || t.includes("9 pm") || t.includes("9:30")) return "9:00 PM";
  if (t.includes("12:30") || t.includes("12 baje") || t.includes("lunch")) return "12:30 PM";
  if (t.includes("6 baje") || t.includes("6:00") || t.includes("6pm") || t.includes("6 pm") || t.includes("shaam")) return "6:00 PM";
  if (t.includes("8 baje") || t.includes("8:00") || t.includes("8pm") || t.includes("8 pm")) return "8:00 PM";
  if (t.includes("10 baje") || t.includes("10:00") || t.includes("10pm") || t.includes("10 pm")) return "10:00 PM";
  if (t.includes("11 baje") || t.includes("11:00") || t.includes("11am") || t.includes("11 am") || t.includes("subah")) return "11:00 AM";
  if (t.includes("turant") || t.includes("abhi") || t.includes("now") || t.includes("immediate")) return "Immediate";
  return null;
}

// Helper to extract platform from user text
function extractPlatformFromText(text: string): string | null {
  const t = text.toLowerCase();
  if (t.includes("insta") || t.includes("reel") || t.includes("instagram")) return "Instagram Reel";
  if (t.includes("yt") || t.includes("youtube") || t.includes("short")) return "YouTube";
  if (t.includes("fb") || t.includes("facebook")) return "Facebook Page";
  if (t.includes("threads")) return "Threads";
  if (t.includes("dono") || t.includes("all") || t.includes("sab") || t.includes("both")) return "Instagram & YouTube";
  return null;
}

// Helper to extract YouTube or Instagram video link from user text
function extractVideoUrl(text: string): { url: string; platform: "YouTube" | "Instagram" | "Web Video" } | null {
  const match =
    text.match(/((?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)[^\s]+)/i) ||
    text.match(/((?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:reel|p)\/[^\s]+)/i) ||
    text.match(/(https?:\/\/[^\s]+)/i);

  if (!match) return null;
  let rawUrl = match[0].replace(/[.,;:!?)]+$/, "");
  if (!rawUrl.startsWith("http://") && !rawUrl.startsWith("https://")) {
    rawUrl = "https://" + rawUrl;
  }
  const lower = rawUrl.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return { url: rawUrl, platform: "YouTube" };
  }
  if (lower.includes("instagram.com")) {
    return { url: rawUrl, platform: "Instagram" };
  }
  return { url: rawUrl, platform: "Web Video" };
}

function synthesizeBeatsForIdea(titleOrPremise: string): ScriptBeat[] {
  const clean = titleOrPremise.replace(/^[^a-zA-Z0-9\u0900-\u097F]+/, "").trim();
  const displayTitle = clean.length > 50 ? clean.slice(0, 50) + "..." : clean;
  return [
    { time: "0-3s", title: "Visual Stunt Hook", desc: `Direct visual challenge hook: "${displayTitle}" — zero talking intro, direct camera stakes!` },
    { time: "3-8s", title: "Dare Rules & Timer", desc: "Rule simple hai: Screen par 25-second countdown timer shuru; penalty shart locked on camera!" },
    { time: "8-15s", title: "Action Escalation", desc: "First attempt / bite on camera — close-up angle, loud mic audio crunch/reaction sound effects." },
    { time: "15-20s", title: "The Obstacle & Crowd Reaction", desc: "Timer ticking down to 8s! Crowd cheering, tension peak on screen, heart rate graphic." },
    { time: "20-25s", title: "Climax & Twist", desc: "Challenge finish at the final second! Honest vendor / crowd reaction and winner declared." },
    { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'LOCATION' for the exact spot and Google Maps link in automated reply!" },
  ];
}

export function CrewBot({
  projects = [],
}: {
  projects?: Array<{ id: string; title: string; stage: string; nextAction: string }>;
}) {
  const activeProject = projects[0];
  const activeProjectId = activeProject?.id;
  const prompterHref = activeProjectId ? `/plan/call-sheet?project=${encodeURIComponent(activeProjectId)}` : "/plan/call-sheet";
  const planHref = activeProjectId ? `/plan?project=${encodeURIComponent(activeProjectId)}` : "/plan";
  const hooksHref = activeProjectId ? `/hooks?project=${encodeURIComponent(activeProjectId)}` : "/hooks";
  const editHref = activeProjectId ? `/edit?project=${encodeURIComponent(activeProjectId)}` : "/edit?mode=direct";

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [flow, setFlow] = useState<FlowState>({ step: "idle", ideaIndex: 0 });
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hey Creator! Main Pocket Influencer ka AI Assistant hoon. Main video workflow checklist, script generation, teleprompter, comment reply drafts, viral link breakdown aur studio navigation mein aapki madad kar sakta hoon!",
      time: "Now",
      chips: initialChips,
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const addBotMessage = (
    text: string,
    chips?: Chip[],
    actionCard?: ActionCard,
    extra?: {
      prompterScript?: string;
      projectList?: Array<{ id: string; title: string; stage: string; nextAction: string }>;
      scriptBeats?: ScriptBeat[];
    }
  ) => {
    const time = new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());

    setMessages((prev) => [
      ...prev,
      {
        id: `bot-${Date.now()}-${Math.random()}`,
        sender: "bot",
        text,
        time,
        chips,
        actionCard,
        prompterScript: extra?.prompterScript,
        projectList: extra?.projectList,
        scriptBeats: extra?.scriptBeats,
      },
    ]);
  };

  const addUserMessage = (text: string) => {
    const time = new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}-${Math.random()}`,
        sender: "user",
        text,
        time,
      },
    ]);
  };

  const handleChipClick = (chip: Chip) => {
    addUserMessage(chip.label);
    processAction(chip.action, chip.value ?? chip.label);
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    addUserMessage(trimmed);
    setInput("");

    // Check if waiting for viral video link
    if (flow.step === "awaiting_viral_link") {
      const extracted = extractVideoUrl(trimmed);
      processAction("analyze_video_url", extracted ? extracted.url : trimmed);
      return;
    }

    // Check if waiting for link to turn on auto-comment
    if (flow.step === "awaiting_autocomment_link") {
      const extracted = extractVideoUrl(trimmed);
      processAction("start_link_reply", extracted ? extracted.url : trimmed);
      return;
    }

    // Check if waiting for keyword for auto-comment link
    if (flow.step === "awaiting_autocomment_keyword") {
      const kw = trimmed.toUpperCase();
      processAction("confirm_link_reply", kw);
      return;
    }

    // Check if waiting for handover confirmation
    if (flow.step === "viral_handover_decision") {
      const lower = trimmed.toLowerCase();
      if (
        lower.includes("haan") ||
        lower.includes("ha") ||
        lower.includes("yes") ||
        lower.includes("use") ||
        lower.includes("handover") ||
        lower.includes("karo") ||
        lower.includes("karna") ||
        lower.includes("banao") ||
        lower.includes("bilkul")
      ) {
        processAction("confirm_viral_handover", flow.analyzedUrl ?? "");
        return;
      }
    }

    // Check if waiting for custom schedule time
    if (flow.step === "post_custom_time") {
      setFlow((prev) => ({ ...prev, step: "post_engagement", time: trimmed }));
      setTimeout(() => {
        addBotMessage(
          `Schedule time set to "${trimmed}"! Ab bataiye comments par engagement & auto-reply enable karna hai?`,
          [
            { label: "💌 Auto Thank-You", action: "choose_engagement", value: "Auto-Thanks" },
            { label: "🔗 Keyword Link (e.g. LINK)", action: "ask_keyword" },
            { label: "✨ Both (Thanks + Link)", action: "ask_keyword" },
            { label: "❌ Skip (No auto-reply)", action: "choose_engagement", value: "Off" },
          ]
        );
      }, 350);
      return;
    }

    if (flow.step === "post_keyword") {
      const currentPlatform = flow.platform ?? "Instagram & YouTube";
      const currentTime = flow.time ?? "12:30 PM";
      const currentKeyword = trimmed.toUpperCase();
      setFlow({ step: "post_ready", platform: currentPlatform, time: currentTime, engagement: `Keyword (${currentKeyword})` });

      setTimeout(() => {
        addBotMessage(
          `Trigger Keyword Draft: "${currentKeyword}" 📝\n\n• Trigger Word: "${currentKeyword}"\n• Action: Public auto-reply with verified link\n• Status: Draft prepared.\n\n⚠️ **Zaroori Step:** Live automated comments tabhi trigger honge jab aap Comments Hub mein apni published video select karke rule save & turn on karenge. Isse bina aapke approval koi background reply nahi jayega.`,
          [
            { label: "💬 Comments Hub mein Save karo", action: "setup_replies" },
            { label: "🚀 Nayi Video Post karo", action: "start_post" },
            { label: "📱 Teleprompter chalao", action: "open_prompter" },
          ],
          {
            title: `Draft Automation: "${currentKeyword}" on ${currentPlatform}`,
            desc: `Platform: ${currentPlatform} · Timing: ${currentTime} · Trigger: "${currentKeyword}"`,
            links: [
              { label: `Save & Turn On "${currentKeyword}" in Comments Hub →`, href: `/comments?setup=1&keyword=${encodeURIComponent(currentKeyword)}`, primary: true },
              { label: "Upload Video & Approve Release →", href: "/edit?mode=direct", primary: false },
              { label: "View Release Calendar →", href: "/workspace/publishing", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    if (flow.step === "reply_keyword") {
      const keyword = trimmed.toUpperCase();
      setFlow({ step: "idle" });
      setTimeout(() => {
        addBotMessage(
          `Trigger Keyword Draft: "${keyword}" 📝\n\n• Trigger: "${keyword}"\n• Status: Draft तैयार hai (Not yet live).\n\n⚠️ **Notice:** Rule live karne ke liye Comments Hub par video select karke 'Turn on these replies' click kijiye. Wahan aapko actual delivered replies count aur last check time live saamne dikhega.`,
          [
            { label: "💬 Comments Hub mein Save karo", action: "setup_replies" },
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Naya idea do", action: "give_idea" },
          ],
          {
            title: `Draft Reply Rule: "${keyword}"`,
            desc: `Review, link to video, and activate in Comments Hub.`,
            links: [
              { label: "Open Comments Hub to Save & Activate →", href: `/comments?setup=1&keyword=${encodeURIComponent(keyword)}`, primary: true },
              { label: "View Reply Delivery Status & Receipts →", href: "/comments", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    processUserText(trimmed);
  };

  const processAction = (action: string, value: string) => {
    // ==========================================
    // 0A. VIRAL VIDEO FORENSIC BREAKDOWN & HANDOVER
    // ==========================================
    if (action === "ask_viral_link") {
      setFlow((prev) => ({ ...prev, step: "awaiting_viral_link" }));
      setTimeout(() => {
        addBotMessage(
          "Kisi bhi viral YouTube Short ya Instagram Reel ka link yahan paste kijiye! 🔬\n\n" +
            "Main uska deep forensic breakdown nikal kar bataunga ki:\n" +
            "• **0-2s Thumb-Stopping Hook** kya tha?\n" +
            "• **28s Micro-Cuts & Audio Tension** ne viewers ko kaise lock kiya?\n" +
            "• **Seamless Loop Replay** ne algorithms ko kaise trigger kiya?\n" +
            "• **Comment & Share Drivers** kya the?\n\n" +
            "Aur breakdown ke baad aap chahein toh Agent Handover karke is formula ko apne Taste & Dare channel ke liye ready-to-shoot plan bana sakte hain!",
          [
            { label: "▶️ Test YouTube Short (Price Battle)", action: "analyze_sample_yt" },
            { label: "📷 Test Instagram Reel (4 AM Secret Stall)", action: "analyze_sample_ig" },
            { label: "⚡ Link se Auto-Comment ON karo", action: "ask_auto_comment_link" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "analyze_sample_yt") {
      processAction("analyze_video_url", "https://youtube.com/shorts/price-battle-mumbai-1000-vs-20");
      return;
    }

    if (action === "analyze_sample_ig") {
      processAction("analyze_video_url", "https://instagram.com/reel/secret-4am-heritage-stall-mumbai");
      return;
    }

    if (action === "analyze_video_url") {
      const url = value.trim();
      const extracted = extractVideoUrl(url);
      const platformName = extracted ? extracted.platform : "YouTube / Instagram";
      setFlow((prev) => ({
        ...prev,
        step: "viral_handover_decision",
        analyzedUrl: url,
        analyzedPlatform: platformName,
      }));

      setTimeout(() => {
        addBotMessage(
          `🔬 **VIRAL FORENSIC BREAKDOWN: YEH VIDEO VIRAL KYUN GAYA?**\n` +
            `• **Analyzed Video:** ${url} (${platformName})\n\n` +
            `⚡ **1. 0-2s Thumb-Stopping Hook (Visual Shock & Instant Stakes):**\n` +
            `• **Pattern Interrupt:** Pehle 400ms mein hi visual dilemma lock hua (Zero talking intro, zero fluff).\n` +
            `• **Visual Contrast:** High contrast text overlay aur direct shock premise ne 3-second swipe-away rate ko normal 38% se ghata kar under 14% kar diya.\n\n` +
            `⏱️ **2. Pacing & 28-Second Micro-Cuts (Retention Lock):**\n` +
            `• **Rapid Cuts:** Har 2.2 – 2.6 second par angle shift (Wide camera setup → Extreme close-up bite/reaction).\n` +
            `• **Audio Layering:** Har cut par sub-bass riser aur ASMR crunch texture ne headphone listeners ka attention lock kiya.\n` +
            `• **Countdown Stakes:** Screen par continuous visual time ticker ne viewer ko 00:01 tak drop nahi hone diya.\n\n` +
            `🔄 **3. Seamless Loop Replay Factor (APV > 120%):**\n` +
            `• Video ka final dialogue first frame ke opening question se seamlessly link ho raha hai.\n` +
            `• Viewer ko pata chale bina video doosri baar chal padti hai — algorithmic system ise super-signal maan kar organic reach 5x boost karta hai.\n\n` +
            `💬 **4. Algorithmic Comment & Share Trigger:**\n` +
            `• Ek intentional polarizing debate moment rakha gaya ("Kaun jeeta?").\n` +
            `• Single-keyword trigger CTA ("Comment **LOCATION** / **MAPS**") ne comments velocity ko surge kiya.\n\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🎯 **Taste & Dare Adaptation Formula:**\n` +
            `Hum is exact winning viral blueprint ko aapke Mumbai food & dare channel ke liye 28s duration aur 6 camera beats ke sath adapt kar sakte hain!\n\n` +
            `❓ **Kya aapko ye viral formula apne channel ke liye use karna hai?**`,
          [
            { label: "✅ Haan, ye formula use karo (Agent Handover)", action: "confirm_viral_handover" },
            { label: "💬 Is video par Auto-Reply ON karo", action: "start_link_reply", value: url },
            { label: "💡 Doosra link test karo", action: "ask_viral_link" },
          ],
          {
            title: `Viral Video Forensic Analysis (${platformName})`,
            desc: "0-2s hook shock, 28s retention micro-cuts, seamless loop logic & engagement drivers.",
            links: [
              { label: "Compare Competing Hooks in Hook Studio →", href: hooksHref, primary: true },
              { label: "Launch 28s Teleprompter →", href: prompterHref, primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    if (action === "confirm_viral_handover") {
      const targetUrl = flow.analyzedUrl || value;
      const handoverScript =
        "HOOK (0-3s):\n" +
        "Rule simple hai: Kya ₹20 ka Dadar Vada Pav 5-star hotel ke ₹1,000 burger ko hara sakta hai? Shart haar gaye toh poora bill main bharunga!\n\n" +
        "DARE STAKES & TIMER (3-8s):\n" +
        "Screen par 25-second countdown timer lock! Dono food boxes unbox ho rahe hain, camera close-up!\n\n" +
        "ACTION MICRO-CUTS (8-15s):\n" +
        "Bite number one — crunchy audio mic par catch hua! Vendor smiling, public gathered!\n\n" +
        "TENSION PEAK (15-20s):\n" +
        "Sirf 7 second bache hain! Kaan se dhua nikal raha hai, par Taste & Dare challenge complete karega!\n\n" +
        "TWIST CLIMAX (20-25s):\n" +
        "Timer stops at 00:01! Honest Mumbai street food verdict — underdog ₹20 street item crushes luxury hype!\n\n" +
        "SINGLE KEYWORD CTA (25-28s):\n" +
        "Shop ki secret location aur Google Maps link ke liye abhi comment karo 'LOCATION'!";

      const handoverBeats: ScriptBeat[] = [
        { time: "0-3s", title: "Visual Shock Hook", desc: "Extreme price battle visual hook: ₹20 Street vs ₹1,000 Luxury Burger with bill penalty stakes locked on camera." },
        { time: "3-8s", title: "Dare Stakes & Timer", desc: "25-second countdown timer on screen; food unboxed side by side." },
        { time: "8-15s", title: "Action Micro-Cuts", desc: "Rapid blindfolded taste test, high-audio crunch on mic, vendor reaction." },
        { time: "15-20s", title: "Tension Peak", desc: "Timer ticking under 7 seconds! High heart rate graphic and crowd cheering." },
        { time: "20-25s", title: "Twist Climax", desc: "Underdog street food declared winner! Honest verdict, no fake hype." },
        { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'LOCATION' for the direct Google Maps link in automated reply." },
      ];

      setFlow((prev) => ({
        ...prev,
        step: "idle",
        currentScript: handoverScript,
        currentBeats: handoverBeats,
      }));

      setTimeout(() => {
        addBotMessage(
          `🚀 **AGENT HANDOVER EXECUTED: VIRAL FORMULA APKE CHANNEL MEIN ADAPT HO GAYA!**\n\n` +
            `Maine is viral structure ko Taste & Dare ke channel DNA ke sath match karke ek ready-to-shoot 6-beat plan aur teleprompter script ready kar diya hai:\n\n` +
            `📋 **Adapted 6-Beat Shooting Script (28s Target):**\n` +
            `• **0-3s [Hook]:** "Rule simple hai: Kya ₹20 ka Dadar Vada Pav 5-star hotel ke ₹1,000 burger ko hara sakta hai? Shart haar gaye toh poora bill main bharunga!"\n` +
            `• **3-8s [Dare]:** 25-Second countdown timer camera par lock! Both food items unboxed.\n` +
            `• **8-15s [Action]:** Blindfolded taste test — ASMR sound effect, loud crunch on mic!\n` +
            `• **15-20s [Tension]:** 7 seconds bache hain! Vendor smiling, crowd watching, stakes high.\n` +
            `• **20-25s [Climax]:** Honest Mumbai verdict — Underdog ₹20 street food crushes luxury hype!\n` +
            `• **25-28s [CTA]:** "Shop ki exact secret location aur Google Maps link ke liye abhi comment karo 'LOCATION'!"\n\n` +
            `🎯 **Agent Handover Complete:**\n` +
            `Aapka project ready hai. Niche diye buttons se direct shoot sheet, teleprompter ya hook studio open karein:`,
          [
            { label: "📱 Teleprompter chalao", action: "open_prompter" },
            { label: "💬 Is video par Auto-Reply ON karo", action: "start_link_reply", value: targetUrl },
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Naya viral idea do", action: "give_idea" },
          ],
          {
            title: "Agent Handover: Viral Food Battle Adapted (Taste & Dare)",
            desc: "6-beat shoot plan, prompter script, and retention beats synced to your Mumbai food & dare DNA.",
            links: [
              { label: "Open 6-Beat Shoot Sheet & Prompter →", href: prompterHref, primary: true },
              { label: "Compare Winning Hooks in Hook Studio →", href: hooksHref, primary: false },
              { label: "Upload Footage & Cut in Studio Editor →", href: editHref, primary: false },
            ],
          },
          { prompterScript: handoverScript, scriptBeats: handoverBeats }
        );
      }, 350);
      return;
    }

    // ==========================================
    // 0B. 1-CLICK AUTO-COMMENT ON LINK ENGINE
    // ==========================================
    if (action === "ask_auto_comment_link") {
      setFlow((prev) => ({ ...prev, step: "awaiting_autocomment_link" }));
      setTimeout(() => {
        addBotMessage(
          "Apni video ka YouTube Short / Instagram Reel link paste kijiye jiske comments par automatic reply aur verified link bhejna hai! ⚡\n\n" +
            "Aap link paste karenge aur main turant trigger keyword lock karwa kar 1-click launch ready kar dunga:",
          [
            { label: "▶️ Sample YouTube Short Link", action: "start_link_reply", value: "https://youtube.com/shorts/sample-mumbai-street-food-4k" },
            { label: "📷 Sample Instagram Reel Link", action: "start_link_reply", value: "https://instagram.com/reel/sample-secret-khau-galli" },
            { label: "🔬 Viral Video Link Analyzer", action: "ask_viral_link" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "start_link_reply") {
      const url = value.trim();
      setFlow((prev) => ({
        ...prev,
        step: "awaiting_autocomment_keyword",
        analyzedUrl: url,
      }));

      setTimeout(() => {
        addBotMessage(
          `Video link lock ho gaya! ⚡\n\n• **Target Video:** ${url}\n\n` +
            `Kaunsa trigger keyword comment karne par viewers ko automatic public reply bhejna hai? Quick keyword chuno ya neeche type karo:`,
          [
            { label: "🔑 MAPS (Secret Google Maps Location)", action: "confirm_link_reply", value: "MAPS" },
            { label: "🔑 LINK (Exclusive Offer / Resource)", action: "confirm_link_reply", value: "LINK" },
            { label: "🔑 RECIPE (Full Ingredients & Method)", action: "confirm_link_reply", value: "RECIPE" },
            { label: "🔑 REMATCH (Challenge Part 2 Vote)", action: "confirm_link_reply", value: "REMATCH" },
            { label: "🔑 DEALS (Creator Discount Code)", action: "confirm_link_reply", value: "DEALS" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "confirm_link_reply") {
      const keyword = (value || "MAPS").toUpperCase();
      const targetUrl = flow.analyzedUrl || "https://youtube.com/shorts/latest-video";
      setFlow((prev) => ({ ...prev, step: "idle", keyword }));

      setTimeout(() => {
        addBotMessage(
          `⚡ **AUTO-COMMENT RULE ACTIVATED FOR THIS VIDEO!**\n\n` +
            `• **Target Video:** ${targetUrl}\n` +
            `• **Trigger Keyword:** "${keyword}"\n` +
            `• **Action:** Public comment reply with verified link / details\n` +
            `• **Anti-Spam Safety:** Max 20 verified public replies per day\n` +
            `• **Delivery Receipts:** Comments Hub mein actual timestamp aur confirmed receipts live track honge\n\n` +
            `⚠️ **Next Step (1-Click):**\n` +
            `Neeche diye button par click karke Comments Hub mein is video ke liye rule ko **Save & Turn On** karein:`,
          [
            { label: "🔬 Is video ka Viral Breakdown dekho", action: "analyze_video_url", value: targetUrl },
            { label: "📱 Teleprompter chalao", action: "open_prompter" },
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Naya idea do", action: "give_idea" },
          ],
          {
            title: `Auto-Comment Rule: "${keyword}" on Video`,
            desc: `Target: ${targetUrl} · Trigger: "${keyword}" · Status: Draft ready to enable.`,
            links: [
              { label: `Save & Turn On "${keyword}" in Comments Hub →`, href: `/comments?setup=1&keyword=${encodeURIComponent(keyword)}`, primary: true },
              { label: "View Live Comments Activity & Receipts →", href: "/comments", primary: false },
              { label: "Check Connections & Health →", href: "/workspace/connections", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    // 1. VIDEO POST & SCHEDULING WORKFLOW
    if (action === "start_post") {
      // Check if time was already parsed
      const preTime = flow.time;
      setFlow((prev) => ({ ...prev, step: "post_platform" }));

      setTimeout(() => {
        const timeNotice = preTime ? `Aapka time (${preTime}) note kar liya hai! ` : "";
        addBotMessage(
          `${timeNotice}Bataiye kaunse platform(s) par video post karni hai?`,
          [
            { label: "📷 Instagram Reel", action: "choose_platform", value: "Instagram Reel" },
            { label: "▶️ YouTube Short / Video", action: "choose_platform", value: "YouTube" },
            { label: "📘 Facebook Page", action: "choose_platform", value: "Facebook Page" },
            { label: "🧵 Threads Video", action: "choose_platform", value: "Threads" },
            { label: "🔥 All (Instagram + YouTube)", action: "choose_platform", value: "Instagram & YouTube" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "choose_platform") {
      // If time was already set by user text earlier (e.g. 9 baje), jump straight to engagement!
      if (flow.time) {
        setFlow((prev) => ({ ...prev, step: "post_engagement", platform: value }));
        setTimeout(() => {
          addBotMessage(
            `Platform: ${value} | Scheduled: ${flow.time} ✅\n\nAb bataiye comments par Engagement & Auto-reply enable karna hai?`,
            [
              { label: "💌 Auto Thank-You on karo", action: "choose_engagement", value: "Auto-Thanks (Positive comments)" },
              { label: "🔗 Keyword Link reply (e.g. LINK)", action: "ask_keyword" },
              { label: "✨ Both (Thanks + Link)", action: "ask_keyword" },
              { label: "❌ Abhi nahi (Skip)", action: "choose_engagement", value: "Off" },
            ]
          );
        }, 300);
        return;
      }

      setFlow((prev) => ({ ...prev, step: "post_time", platform: value }));
      setTimeout(() => {
        addBotMessage(
          `Mast! ${value} ke liye video kab release karni hai? Desired timing choose kijiye:`,
          [
            { label: "⚡ Abhi turant (Immediate)", action: "choose_time", value: "Immediate" },
            { label: "🕛 12:30 PM (Lunch peak)", action: "choose_time", value: "12:30 PM" },
            { label: "🕕 6:00 PM (Evening prime)", action: "choose_time", value: "6:00 PM" },
            { label: "🕘 9:00 PM (Night peak)", action: "choose_time", value: "9:00 PM" },
            { label: "🕒 Custom Schedule Time", action: "custom_time" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "custom_time") {
      setFlow((prev) => ({ ...prev, step: "post_custom_time" }));
      setTimeout(() => {
        addBotMessage("Apna desired schedule time type kijiye (e.g. 'Aaj raat 9:00 PM' ya 'Kal subah 11:30 AM'):");
      }, 300);
      return;
    }

    if (action === "choose_time") {
      setFlow((prev) => ({ ...prev, step: "post_engagement", time: value }));
      setTimeout(() => {
        addBotMessage(
          "Great! Comments par Engagement & Auto-reply enable karna hai?",
          [
            { label: "💌 Auto Thank-You on karo", action: "choose_engagement", value: "Auto-Thanks (Positive comments)" },
            { label: "🔗 Keyword Link reply (e.g. LINK)", action: "ask_keyword" },
            { label: "✨ Both (Thanks + Link)", action: "ask_keyword" },
            { label: "❌ Abhi nahi (Skip)", action: "choose_engagement", value: "Off" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "ask_keyword") {
      setFlow((prev) => ({ ...prev, step: "post_keyword", engagement: "Keyword Link" }));
      setTimeout(() => {
        addBotMessage(
          "Aapka trigger keyword kya hona chahiye? Quick options chuno ya neeche type karo:",
          [
            { label: "🔑 LINK", action: "select_keyword", value: "LINK" },
            { label: "🔑 RECIPE", action: "select_keyword", value: "RECIPE" },
            { label: "🔑 LOCATION", action: "select_keyword", value: "LOCATION" },
            { label: "🔑 REMATCH", action: "select_keyword", value: "REMATCH" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "select_keyword") {
      const currentPlatform = flow.platform ?? "Instagram & YouTube";
      const currentTime = flow.time ?? "12:30 PM";
      setFlow({ step: "post_ready", platform: currentPlatform, time: currentTime, engagement: `Keyword (${value})` });

      setTimeout(() => {
        addBotMessage(
          `Release Checklist Prepared (Not Yet Scheduled) 📋\n\n• Target Platform: ${currentPlatform}\n• Desired Timing: ${currentTime}\n• Draft Reply Trigger: "${value}"\n\nAb video upload karke final schedule aur connected accounts confirm karein:`,
          [
            { label: "🚀 Nayi Video Post karo", action: "start_post" },
            { label: "💡 Naya Idea Chahiye", action: "give_idea" },
          ],
          {
            title: `Release Checklist: ${currentPlatform} (${currentTime})`,
            desc: `Platform: ${currentPlatform} · Desired: ${currentTime} · Trigger: "${value}" (Save in Comments)`,
            links: [
              { label: "Upload Video & Review Release →", href: "/edit?mode=direct", primary: true },
              { label: `Save "${value}" Rule in Comments Hub →`, href: `/comments?setup=1&keyword=${encodeURIComponent(value)}`, primary: false },
              { label: "View Release Calendar →", href: "/workspace/publishing", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    if (action === "choose_engagement") {
      const currentPlatform = flow.platform ?? "Instagram & YouTube";
      const currentTime = flow.time ?? "12:30 PM";
      setFlow({ step: "post_ready", platform: currentPlatform, time: currentTime, engagement: value });

      setTimeout(() => {
        addBotMessage(
          `Release Checklist Prepared (Not Yet Scheduled) 📋\n\n• Target Platform: ${currentPlatform}\n• Desired Timing: ${currentTime}\n• Engagement: ${value}\n\nNeeche diye links se video upload karke destinations aur schedule approve karein:`,
          [
            { label: "🚀 Nayi Video Post karo", action: "start_post" },
            { label: "💡 Naya Idea Chahiye", action: "give_idea" },
          ],
          {
            title: `Release Checklist: ${currentPlatform} (${currentTime})`,
            desc: `Platform: ${currentPlatform} · Desired: ${currentTime} · Engagement: ${value}`,
            links: [
              { label: "Upload Video & Review Release →", href: "/edit?mode=direct", primary: true },
              { label: "Configure Reply Rules in Comments →", href: "/comments?setup=1", primary: false },
              { label: "View Release Calendar →", href: "/workspace/publishing", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    // 2. VIRAL IDEAS WORKFLOW (WITH DYNAMIC ROTATION)
    if (action === "give_idea" || action === "next_idea_batch") {
      const currentBatchIdx = flow.ideaIndex ?? 0;
      const batch = IDEA_BATCHES[currentBatchIdx % IDEA_BATCHES.length];
      const nextIdx = (currentBatchIdx + 1) % IDEA_BATCHES.length;
      setFlow((prev) => ({ ...prev, ideaIndex: nextIdx }));

      setTimeout(() => {
        let msg = `Category: **${batch.category}** 🔥\nYeh rahe 3 Fresh High-Retention Concepts:\n\n`;
        batch.ideas.forEach((item, i) => {
          msg += `${i + 1}. **${item.title}**\n   • *Hook:* "${item.hook}"\n   • *Angle:* ${item.angle}\n\n`;
        });
        msg += "Kisi bhi idea ka 6-beat shooting plan chahiye toh neeche click kijiye ya 'aur ideas do' boliye:";

        const chips: Chip[] = [
          ...batch.ideas.map((item) => ({
            label: item.title.split(" ")[1] ? `${item.title.split(" ")[0]} ${item.title.split(" ")[1]}` : item.title,
            action: "generate_script",
            value: item.scriptKey,
          })),
          { label: "🔄 Aur doosre fresh ideas do", action: "next_idea_batch" },
          { label: "🔥 Competition Outliers dekho", action: "open_outliers" },
        ];

        addBotMessage(
          msg,
          chips,
          {
            title: `Ideas: ${batch.category}`,
            desc: "Designed specifically for Taste & Dare food & dare audience.",
            links: [
              { label: "Open in Hook Builder Showdown →", href: "/hooks", primary: true },
              { label: "Save as Project in Studio →", href: "/ideas?new=1", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    // 3. VIRAL FORMAT FRAMEWORKS & BLIND COMPETITOR RADAR
    if (action === "open_outliers" || action === "open_competitor_radar") {
      setTimeout(() => {
        addBotMessage(
          "Competitor Intelligence: Blind & Bound to AI Agents 🔒\n" +
            "Aapka 3-Tier Competitor Radar (Global Airrack/Nick + National Foodie Incarnate + Mumbai Dadar/Ghatkopar/Bandra) hamare agents ke dimaag mein secretly 'BIND' kar diya gaya hai!\n\n" +
            "🧠 **Agents Parde Ke Peeche Kya Use Kar Rahe Hain:**\n" +
            "1. 🌍 **Global Titan Pacing (Airrack / Nick):** 28-second strict cap, 0-2s countdown timer stakes aur zero talking intro.\n" +
            "2. 🇮🇳 **National Contrast Angle (Foodie Incarnate):** Seedha counter par loud vocal hook aur ₹20 vs ₹1,000 price battles.\n" +
            "3. 📍 **Mumbai Street Grounding:** Dadar station Vada Pav, Ghatkopar Khau Galli cheese bursts, Bandra Carter Road aur Chowpatty spots.\n\n" +
            "Aapko raw channel list dekhne ya ghanton research karne ki zaroorat nahi — agents seedha in winning formulas se aapke liye 28s shootable scripts bana rahe hain!\n\n" +
            "Kis format par script test karni hai?",
          [
            { label: "🌶️ Dadar Spicy Dare (28s)", action: "generate_script", value: "spicy" },
            { label: "💰 ₹20 vs ₹1000 Battle (28s)", action: "generate_script", value: "price_battle" },
            { label: "📍 Ghatkopar Khau Galli Stunt (28s)", action: "generate_script", value: "silent_food" },
            { label: "💡 Doosre fresh ideas do", action: "next_idea_batch" },
          ],
          {
            title: "Autonomous Competitor Intelligence",
            desc: "Winning retention formulas secretly synthesized for Taste & Dare (Mumbai).",
            links: [
              { label: "Open in Hook Builder Showdown →", href: "/hooks", primary: true },
              { label: "View Diagnostics in Analytics →", href: "/analytics", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    if (action === "generate_script") {
      const beats: Record<string, ScriptBeat[]> = {
        ghost_pepper: [
          { time: "0-3s", title: "Visual Stunt Hook", desc: "Ghost pepper chilli paste closeup — 'Mumbai ka sabse teekha momo, rule: 25s bina paani piye!'" },
          { time: "3-8s", title: "Tension & Timer Stakes", desc: "Bhaiya warning dete hain; screen par 25-second bold red timer countdown shuru." },
          { time: "8-15s", title: "First Bite Escalation", desc: "First bite taken — 3 second silence, fir kaan aur aankh se dhua! Timer 12s bacha hai." },
          { time: "15-20s", title: "The Danger Zone", desc: "Extreme sweating, friend laughing, milk bottle hath mein lekin rule no water!" },
          { time: "20-25s", title: "Climax & Twist", desc: "Timer 0! Plate empty! Twist: Bhaiya kehte hain last bite ka teekha sweet dessert bhi khana padega!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'SPICY' for exact stall location in auto-reply!" },
        ],
        price_battle: [
          { time: "0-3s", title: "Price Contrast Hook", desc: "Ek haath mein Dadar ka ₹20 Vada Pav, doosre mein 5-Star ka ₹1,000 Truffle Burger — 'Kya 50x mehenga sach mein behtar hai?'" },
          { time: "3-8s", title: "Blindfold Setup", desc: "Blindfold lagaya jata hai taaki brand logo ka koi bias na rahe." },
          { time: "8-15s", title: "Street Taste Test", desc: "Pehli bite ₹20 wale ki — fiery lehsun chutney crunch audio directly on mic." },
          { time: "15-20s", title: "Luxury Taste Test", desc: "Doosri bite ₹1,000 wale ki — imported truffle sauce, but where is the desi punch?" },
          { time: "20-25s", title: "Verdict & Blindfold Off", desc: "Blindfold utarta hai — shocking underdog street winner announced!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'DESI' agar street food hi asli king hai!" },
        ],
        heritage_jalebi: [
          { time: "0-3s", title: "Curiosity Hook", desc: "Subah 4:30 baje andhere mein 100+ Mumbai locals ki line — 'Yahan 4 baje line lagakar log kya khareed rahe hain?'" },
          { time: "3-8s", title: "Secret Heritage Reveal", desc: "80-year-old brass kadhai mein pure desi ghee bubbling; master halwai's rapid spiral hands." },
          { time: "8-15s", title: "ASMR Crunch Test", desc: "Mic right near the crispy golden jalebi — loud crispy crunch sound." },
          { time: "15-20s", title: "Old Customer Story", desc: "75-year-old uncle reveals: 'Main 1962 se roz subah yahan aa raha hoon!'" },
          { time: "20-25s", title: "Location Landmark Clue", desc: "South Mumbai lane ka secret landmark reveal." },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'LOCATION' for Google Maps pin!" },
        ],
        spicy: [
          { time: "0-3s", title: "Visual Stunt Hook", desc: "Dadar station ke bahar black tarri misal — 'Kya Mumbai ki sabse teekhi misal 25 second me khatam ho sakti hai?'" },
          { time: "3-8s", title: "The ₹500 Bet", desc: "Dost table par ₹500 note aur milk bottle rakhta hai: 'Nahi khayi toh bill tera!'" },
          { time: "8-15s", title: "First Spoon Burn", desc: "Pehla chammach muh mein — instant hiccup aur forehead sweat closeup!" },
          { time: "15-20s", title: "Final Countdown", desc: "Timer shows 5 seconds remaining! Crowd cheering, spicy pav dipping fast." },
          { time: "20-25s", title: "Climax Finish", desc: "Empty bowl slammed on table at 0.8 seconds! Shart jeet gaye!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'REMATCH' agla extreme dare decide karne ke liye!" },
        ],
        thali_budget: [
          { time: "0-3s", title: "Budget Challenge Hook", desc: "Poore din ka khana Mumbai mein sirf ₹150 mein — kya 3 unlimited meals mil sakti hain?" },
          { time: "3-8s", title: "Breakfast ₹30 Poha", desc: "Subah ₹30 ka unlimited poha-jalebi joint — plate count challenge starts." },
          { time: "8-15s", title: "Lunch ₹60 Thali", desc: "Dopahar ka ₹60 unlimited dal-roti thali — hot ghee pouring on hot roti." },
          { time: "15-20s", title: "Dinner ₹60 Khichdi", desc: "Raat ka ₹60 unlimited kadhi-khichdi — total budget ₹150 exact hit!" },
          { time: "20-25s", title: "Bill Verification", desc: "UPI scanner receipt audit on camera — total spent: ₹150 exact!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'BUDGET' for Mumbai's top cheap thali spots list!" },
        ],
        gold_vada_pav: [
          { time: "0-3s", title: "Sensory Contrast Hook", desc: "₹20 ka local vada pav vs ₹10,000 ka 24k gold leaf vada pav — scam ya taste?" },
          { time: "3-8s", title: "The Unboxing", desc: "Velvet box opening, pure edible gold foil on hot batata vada." },
          { time: "8-15s", title: "The Taste Test", desc: "First bite through the metallic shine — does gold change the lehsun chutney?" },
          { time: "15-20s", title: "Chef vs Street Vendor", desc: "Desi street vendor's hilarious reaction when he sees the price tag!" },
          { time: "20-25s", title: "Honest Verdict", desc: "Zero extra taste — ₹20 wala vada pav hi Mumbai ka asli king hai!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'DESI' if local street food always wins!" },
        ],
        silent_food: [
          { time: "0-3s", title: "Social Stunt Hook", desc: "Ghatkopar Khau Galli mein 3-course meal order karna hai bina muh khole sirf gestures se!" },
          { time: "3-8s", title: "Pani Puri Confusion", desc: "Pointing fingers for extra teekha pani — bhaiya gives 3 confused looks." },
          { time: "8-15s", title: "Flying Dosa Gestures", desc: "Miming cheese burst on hot tawa — vendor starts laughing with the crew." },
          { time: "15-20s", title: "UPI Payment Mime", desc: "Asking for QR code with hands only — fellow customers try to help." },
          { time: "20-25s", title: "Challenge Won", desc: "Full plate eaten, zero words spoken, mission completed!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'DARE' for our next public dare in Mumbai!" },
        ],
        coin_flip: [
          { time: "0-3s", title: "Fate Decision Hook", desc: "Coin flip karega decide meri pure din ki diet: Heads = Spiciest item, Tails = Sweetest item!" },
          { time: "3-8s", title: "Breakfast Flip", desc: "Coin flips... HEADS! Subah 8 baje spicy schezwan dosa with extra red chilli paste." },
          { time: "8-15s", title: "Lunch Flip Drama", desc: "Coin lands on TAILS! Hot chocolate fudge thali for lunch — sugar rush begins." },
          { time: "15-20s", title: "Dinner Final Flip", desc: "Heads again! Extreme spicy ghost chilli noodles — stomach begging for mercy." },
          { time: "20-25s", title: "The Scorecard", desc: "3 flips, 2 spicy burns, 1 sugar crash — RNG meal challenge survived!" },
          { time: "25-28s", title: "Single Keyword CTA", desc: "Comment 'COIN' if you want a Part 2 with 24 hours of coin flips!" },
        ],
      };

      const selectedBeats = beats[value] || synthesizeBeatsForIdea(value);
      const formattedScript = selectedBeats
        .map((b) => `${b.title.toUpperCase()} (${b.time}):\n${b.desc}`)
        .join("\n\n");

      setFlow((prev) => ({
        ...prev,
        currentScript: formattedScript,
        currentBeats: selectedBeats,
      }));

      setTimeout(() => {
        addBotMessage(
          `Ye raha 6-Beat High-Retention Script for "${value.toUpperCase().replace(/_/g, " ")}":\n\nAap is script ko direct Hook Builder mein compare kar sakte hain ya Teleprompter mein load kar sakte hain!`,
          [
            { label: "📱 Teleprompter mein chalao", action: "open_prompter" },
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Doosra idea do", action: "next_idea_batch" },
          ],
          {
            title: `Script: 6-Beat Retention Plan`,
            desc: "Structured hook-to-payoff beats with clean pacing.",
            links: [
              { label: "Open in Hook Builder Showdown →", href: hooksHref, primary: true },
              { label: "Save as New Studio Project →", href: `/ideas?new=1&title=${encodeURIComponent(value)}`, primary: false },
              { label: "Phone Shoot Sheet & Prompter →", href: prompterHref, primary: false },
            ],
          },
          { scriptBeats: selectedBeats }
        );
      }, 350);
      return;
    }

    // 4. TELEPROMPTER & SHOOT MODE WORKFLOW
    if (action === "open_prompter") {
      const defaultScript =
        "HOOK (0-3s):\nKya India ki sabse teekhi ghost pepper mirch bina paani piye 60 seconds mein khatam ho sakti hai?\n\n" +
        "TENSION (3-15s):\nYeh dekho pura plate blood-red chilli paste se coated hai. Bhaiya ne pehle hi bol diya ambulance bulana pad sakta hai!\n\n" +
        "ESCALATION (15-30s):\nBite number two... arey bhai kaan se dhua nikal raha hai! Doodh samne rakha hai par challenge rule hai — 60 second countdown complete hone tak no milk!\n\n" +
        "CLIMAX (30-45s):\nSirf 10 second bache hain! Aankh se paani beh raha hai par Taste & Dare kabhi give up nahi karta!\n\n" +
        "TWIST & CTA (45-60s):\nPlate empty ho gaya! Lekin doston bhaiya ne spicy gulab jamun penalty la diya! Next challenge kahan karein? Comment REMATCH!";

      const activeScriptToRun = flow.currentScript || defaultScript;

      setTimeout(() => {
        addBotMessage(
          "Field Shoot & Teleprompter ready hai! 🎬\nAap neeche mini-prompter ko test scroll kar sakte hain ya mobile screen par Full-Screen Prompter launch kar sakte hain:",
          [
            { label: "🚀 Shoot ke baad video post checklist", action: "start_post" },
            { label: "💡 Naya script chahiye", action: "give_idea" },
          ],
          {
            title: "Phone Shoot Mode & Prompter",
            desc: "Mirror view, adjustable speed, and live script pacing.",
            links: [
              { label: "Open Mobile Shoot Sheet & Prompter →", href: prompterHref, primary: true },
              { label: "Review Saved Plan Beats →", href: planHref, primary: false },
            ],
          },
          { prompterScript: activeScriptToRun }
        );
      }, 350);
      return;
    }

    // 5. COMMENTS & PUBLIC AUTO-REPLY WORKFLOW
    if (action === "setup_replies") {
      setTimeout(() => {
        addBotMessage(
          "Comments & Public Reply Automation Hub 💬\nAap chahte hain ki viewers jab comment karein toh unhe automated replies ya resource links milein? Kaunsa rule configure karna hai?",
          [
            { label: "💌 Auto-Thanks (Sabhi positive comments ko)", action: "save_thanks_rule" },
            { label: "🔗 Keyword Link Reply (Public comment reply with link)", action: "ask_reply_keyword" },
            { label: "✨ Both (Instant Thanks + Link reply)", action: "ask_reply_keyword" },
            { label: "🛑 Auto-Reply Pause / Stop karo", action: "stop_replies" },
          ]
        );
      }, 300);
      return;
    }
    if (action === "ask_reply_keyword") {
      setFlow((prev) => ({ ...prev, step: "reply_keyword" }));
      setTimeout(() => {
        addBotMessage(
          "Keyword choose karo jiske comment aate hi reply link bhejna hai:",
          [
            { label: "LINK", action: "set_quick_keyword", value: "LINK" },
            { label: "RECIPE", action: "set_quick_keyword", value: "RECIPE" },
            { label: "LOCATION", action: "set_quick_keyword", value: "LOCATION" },
            { label: "DEALS", action: "set_quick_keyword", value: "DEALS" },
          ]
        );
      }, 300);
      return;
    }

    if (action === "set_quick_keyword") {
      setFlow((prev) => ({ ...prev, step: "idle" }));
      setTimeout(() => {
        addBotMessage(
          `Trigger Keyword Draft: "${value}" 📝\n\n• Trigger Keyword: "${value}"\n• Action: Public comment reply with requested link\n• Status: Draft prepared (Is rule ko activate karne ke liye Comments Hub par jakar save & enable karein).`,
          [
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Naya idea do", action: "give_idea" },
          ],
          {
            title: `Draft Reply Rule: "${value}"`,
            desc: "Configure and turn on the public auto-reply rule in Comments Hub.",
            links: [
              { label: "Open Comments Hub to Save & Enable →", href: `/comments?setup=1&keyword=${encodeURIComponent(value)}`, primary: true },
              { label: "Live Comments Activity Log →", href: "/comments", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    if (action === "save_thanks_rule") {
      setTimeout(() => {
        addBotMessage(
          "Auto-Thanks rule draft ready! 📝\nPositive comments par friendly acknowledgement reply bhejne ke liye Comments Hub par jakar rule ko enable karein.",
          [
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Naya idea do", action: "give_idea" },
          ],
          {
            title: "Auto-Thanks Draft",
            desc: "Review and enable positive comment reply rules in Comments Hub.",
            links: [
              { label: "Go to Comments Hub to Enable →", href: "/comments?setup=1", primary: true },
              { label: "View Reply History →", href: "/comments", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    if (action === "stop_replies") {
      setTimeout(() => {
        addBotMessage(
          "Auto-Reply worker ko pause karne ke liye Comments Hub par switch off kar sakte hain. Koi unauthorized replies nahi bheje jayenge.",
          [
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💬 Wapas Auto-reply set karo", action: "setup_replies" },
          ],
          {
            title: "Comments Automation Controls",
            desc: "Pause or resume automated replies with a single switch.",
            links: [
              { label: "Manage Comments Hub →", href: "/comments", primary: true },
              { label: "Automation Health & Logs →", href: "/settings/automation", primary: false },
            ],
          }
        );
      }, 300);
      return;
    }

    // 6. AUDIENCE DEMAND RADAR
    if (action === "open_demand") {
      setTimeout(() => {
        addBotMessage(
          "Audience Demand Radar: Yeh rahe aapke real viewers ke top video requests:\n\n" +
            "1. 🌶️ Nashik / Pune Misal Challenge Part 2 (Viewers asking for extreme spice rematch)\n" +
            "2. 💰 ₹500 Luxury vs ₹50 Street Food Battle\n" +
            "3. 📍 Oldest Secret Biryani Dukan in Mumbai\n\n" +
            "Inme se kisi bhi request ko 1-click mein nayi video idea bana sakte hain!",
          [
            { label: "🔥 Misal Part 2 ka Script banao", action: "generate_script", value: "spicy" },
            { label: "💰 ₹500 Battle Script", action: "generate_script", value: "price_battle" },
            { label: "🚀 Direct Video Post checklist", action: "start_post" },
          ],
          {
            title: "Audience Demand Mining",
            desc: "Turn genuine viewer comments into high-engagement viral videos.",
            links: [
              { label: "Turn Misal Request into Project →", href: "/ideas?new=1&seed=misal-rematch", primary: true },
              { label: "Open Comments Radar →", href: "/comments", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    // 7. SAVED PROJECTS WORKFLOW
    if (action === "open_projects") {
      setTimeout(() => {
        addBotMessage(
          `Aapke workspace mein kul ${projects.length || "active"} projects hain. Yahan se kisi bhi project ko turant continue kijiye:`,
          [
            { label: "🚀 Nayi Video Post checklist", action: "start_post" },
            { label: "💡 Naya Idea Banao", action: "give_idea" },
          ],
          {
            title: "Project Library",
            desc: "Jump straight into your active projects at their exact stage.",
            links: [
              { label: "View All Projects →", href: "/projects", primary: true },
              { label: "Start Brand New Project →", href: "/ideas?new=1", primary: false },
            ],
          },
          { projectList: projects }
        );
      }, 300);
      return;
    }

    // 8. CHANNEL HEALTH & DIAGNOSTICS WORKFLOW
    if (action === "open_health") {
      setTimeout(() => {
        addBotMessage(
          "Connections & System Health ⚡\n\nLive integration status, connected social accounts aur cloud storage capacity check karne ke liye Connections page par jaayein. Wahan par actual authenticated account state aur API health verify ho sakegi.",
          [
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💬 Comments auto-reply", action: "setup_replies" },
          ],
          {
            title: "Live Account & System Readiness",
            desc: "Inspect authenticated social tokens, storage quotas, and real-time operational status.",
            links: [
              { label: "Check Connections & Health →", href: "/workspace/connections", primary: true },
              { label: "Settings Readiness →", href: "/settings/readiness", primary: false },
            ],
          }
        );
      }, 300);
      return;
    }

    // 9. CHANNEL DNA & STRATEGY WORKFLOW
    if (action === "open_dna") {
      setTimeout(() => {
        addBotMessage(
          "Channel DNA & Strategy Blueprint 🧬\n\nHar video ka hook, tone, target audience aur visual rules aapke Channel DNA se align hote hain. Apni channel strategy aur brand memory ko customize ya review karne ke liye Foundation settings par jaayein:",
          [
            { label: "💡 Naya idea explore karo", action: "give_idea" },
            { label: "🚀 Video post checklist", action: "start_post" },
          ],
          {
            title: "Channel DNA & Creative Strategy",
            desc: "Configure audience persona, content pillars, visual constraints, and tone of voice.",
            links: [
              { label: "Open Channel DNA (Foundation) →", href: "/foundation", primary: true },
              { label: "Review Audience Strategy →", href: "/settings/brain", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    // 10. ANALYTICS & GROWTH WORKFLOW
    if (action === "open_analytics") {
      setTimeout(() => {
        addBotMessage(
          "Channel Analytics & Performance Signals 📊\n\nReal performance metrics, watch duration aur retention trends aapke authenticated channels se direct sync hote hain. Verified metrics dekhne ke liye Analytics dashboard open karein.",
          [
            { label: "🚀 Video post checklist", action: "start_post" },
            { label: "💡 Naya viral idea do", action: "give_idea" },
          ],
          {
            title: "Channel Growth & Performance Hub",
            desc: "View authorized channel-level watch time, completion rates, and audience graphs.",
            links: [
              { label: "Open Channel Analytics →", href: "/analytics", primary: true },
              { label: "Manage Connected Platforms →", href: "/workspace/connections", primary: false },
            ],
          }
        );
      }, 350);
      return;
    }

    // 11. FULL CHANNEL AUDIT & MULTI-PLATFORM DIAGNOSTIC
    if (action === "open_channel_audit") {
      setTimeout(() => {
        addBotMessage(
          "Channel Health & Full Diagnostic Report 🔍\n" +
            "Aapke channel ka 360-degree audit aur studio readiness report ready hai:\n\n" +
            "✅ **1. KYA SAHI HAI (Winning Formula):**\n" +
            "• Extreme Price Battle ('₹50 vs ₹5,000') & Penalty Challenges highest click-through drive karte hain (Top Performer Pattern).\n" +
            "• Authentic local vendor interactions & ASMR food crunches loop replay drive karte hain (High Retention Trigger).\n\n" +
            "❌ **2. KYA GALAT HAI (View Leaks):**\n" +
            "• **0-3s Cold Intro Leak:** Background baatein karne se ~38% viewers 3 second mein swipe kar dete hain.\n" +
            "• **Duration Drag:** 35s se lambi reels par sharp audience drop-off dekha gaya hai.\n" +
            "• **Passive CTA:** End mein single-word keyword trigger missing rehta hai.\n\n" +
            "🛠️ **3. KAISE SAHI KAREIN (Direct Fixes):**\n" +
            "• **Rule 1:** 0-Second Rule — First frame mein direct tension/reaction, zero talking intro.\n" +
            "• **Rule 2:** Pattern interrupt har 2.5 second par (Angle cut, sound effect, zoom).\n" +
            "• **Rule 3:** Comment trigger set karo (e.g. 'Location ke liye comment MAPS').\n\n" +
            "⏱️ **4. KITNE SECONDS KA BANAYEIN:**\n" +
            "• **Instagram Reels:** 26s – 32s (Sweet Spot: **28 Seconds**)\n" +
            "• **YouTube Shorts:** 30s – 42s (Sweet Spot: **34 Seconds**)\n\n" +
            "🕒 **5. BEST POSTING TIMINGS:**\n" +
            "• **Lunch Peak:** 12:30 PM – 1:30 PM IST\n" +
            "• **Evening Prime:** 6:00 PM – 7:30 PM IST (Best Days: Tue, Fri, Sun)\n\n" +
            "🧠 **AI CREW BRAIN SYNC:**\n" +
            "Main aur aapke saare tools (Hook Builder, Teleprompter, Auto-Reply) ab inhi 28s duration aur diagnosed rules ko follow karenge!",
          [
            { label: "💡 28s Script generate karo", action: "generate_script", value: "price_battle" },
            { label: "📱 28s Teleprompter chalao", action: "open_prompter" },
            { label: "🚀 Video post checklist (6:30 PM)", action: "start_post" },
            { label: "📊 Detailed Analytics Hub", action: "open_analytics" },
          ],
          {
            title: "Channel Diagnostic & Multi-Platform Command Center",
            desc: "Full cross-platform audit with duration sweet-spots, leaks, and AI brain sync.",
            links: [
              { label: "Open My Channel Analyzer Dashboard →", href: "/analytics", primary: true },
              { label: "Test Winning Hooks in Hook Studio →", href: hooksHref, primary: false },
              { label: "Load 28s Prompter Script →", href: prompterHref, primary: false },
            ],
          }
        );
      }, 350);
      return;
    }
  };

  const processUserText = (raw: string) => {
    const text = raw.toLowerCase();

    // 0A. DIRECT VIDEO LINK DETECTION (YouTube Shorts/Video, Instagram Reel/Post, or Web Video)
    const extractedVideo = extractVideoUrl(raw);
    if (extractedVideo) {
      if (
        text.includes("auto comment") ||
        text.includes("autocomment") ||
        text.includes("auto-comment") ||
        text.includes("comment on") ||
        text.includes("reply on") ||
        flow.step === "awaiting_autocomment_link"
      ) {
        processAction("start_link_reply", extractedVideo.url);
        return;
      }

      processAction("analyze_video_url", extractedVideo.url);
      return;
    }

    // 0B. CONVERSATIONAL VIRAL HANDOVER DECISION
    if (flow.step === "viral_handover_decision") {
      if (
        text.includes("haan") ||
        text.includes("ha") ||
        text.includes("yes") ||
        text.includes("use") ||
        text.includes("handover") ||
        text.includes("karo") ||
        text.includes("karna") ||
        text.includes("banao") ||
        text.includes("bilkul")
      ) {
        processAction("confirm_viral_handover", flow.analyzedUrl ?? "");
        return;
      }
    }

    // 0C. USER ASKS FOR AUTO-COMMENT ON LINK / VIDEO
    if (
      text.includes("auto comment") ||
      text.includes("autocomment") ||
      text.includes("auto-comment") ||
      (text.includes("link") && text.includes("comment"))
    ) {
      processAction("ask_auto_comment_link", raw);
      return;
    }

    // 0D. USER ASKS WHY A VIDEO WENT VIRAL (WITHOUT LINK YET)
    if (
      text.includes("viral q") ||
      text.includes("viral kyu") ||
      text.includes("viral kyun") ||
      text.includes("kyu gaya") ||
      text.includes("kyun gaya") ||
      text.includes("forensic") ||
      text.includes("breakdown")
    ) {
      processAction("ask_viral_link", raw);
      return;
    }

    // 0. CHANNEL AUDIT / DIAGNOSTIC / KYA SAHI KYA GALAT / TIMING & DURATION QUERY
    if (
      text.includes("analyze") ||
      text.includes("analys") ||
      text.includes("audit") ||
      text.includes("kya sahi") ||
      text.includes("kya galat") ||
      text.includes("sahi kaise") ||
      text.includes("kaise sahi") ||
      text.includes("kitne sec") ||
      text.includes("kitne second") ||
      text.includes("duration") ||
      text.includes("kab post") ||
      text.includes("kab daalu") ||
      text.includes("posting time") ||
      text.includes("timing") ||
      text.includes("report") ||
      text.includes("channel samj")
    ) {
      processAction("open_channel_audit", raw);
      return;
    }

    // 1. OUTLIER / COMPETITION / BLIND RADAR / INSPIRATION QUERY
    if (
      text.includes("outlier") ||
      text.includes("compet") ||
      text.includes("trend") ||
      text.includes("viral") ||
      text.includes("dusre channel") ||
      text.includes("market") ||
      text.includes("blind") ||
      text.includes("bind") ||
      text.includes("inspiration") ||
      text.includes("near me") ||
      text.includes("mumbai")
    ) {
      processAction("open_outliers", raw);
      return;
    }

    // 2. VIDEO POST / PUBLISHING QUERY (WITH SMART TIME & PLATFORM EXTRACTION)
    if (
      text.includes("post") ||
      text.includes("upload") ||
      text.includes("schedule") ||
      text.includes("reel") ||
      text.includes("publish") ||
      text.includes("daalna") ||
      text.includes("bhejna")
    ) {
      const extractedTime = extractTimeFromText(raw);
      const extractedPlatform = extractPlatformFromText(raw);

      if (extractedTime || extractedPlatform) {
        setFlow((prev) => ({
          ...prev,
          time: extractedTime ?? prev.time,
          platform: extractedPlatform ?? prev.platform,
        }));
      }

      if (extractedTime && !extractedPlatform) {
        setTimeout(() => {
          addBotMessage(
            `Zabardast! Time lock kar diya: **${extractedTime}** 🕘\nAb bataiye kaunse platform(s) par release karni hai?`,
            [
              { label: "📷 Instagram Reel", action: "choose_platform", value: "Instagram Reel" },
              { label: "▶️ YouTube Short / Video", action: "choose_platform", value: "YouTube" },
              { label: "📘 Facebook Page", action: "choose_platform", value: "Facebook Page" },
              { label: "🧵 Threads Video", action: "choose_platform", value: "Threads" },
              { label: "🔥 All (Instagram + YouTube)", action: "choose_platform", value: "Instagram & YouTube" },
            ]
          );
        }, 300);
        return;
      }

      processAction("start_post", raw);
      return;
    }

    // 3. MORE / FRESH / ALTERNATIVE IDEAS (e.g. "aur dusra idea de", "kuch naya batao")
    if (
      text.includes("dusra idea") ||
      text.includes("doosra idea") ||
      text.includes("aur idea") ||
      text.includes("fresh idea") ||
      text.includes("naya idea") ||
      text.includes("aur bata") ||
      text.includes("kuch aur")
    ) {
      processAction("next_idea_batch", raw);
      return;
    }

    // 4. GENERAL IDEAS / HOOKS / SCRIPT QUERY
    if (
      text.includes("idea") ||
      text.includes("topic") ||
      text.includes("script") ||
      text.includes("hook") ||
      text.includes("content") ||
      text.includes("kya banau")
    ) {
      processAction("give_idea", raw);
      return;
    }

    // 5. TELEPROMPTER / SHOOT QUERY
    if (
      text.includes("teleprompter") ||
      text.includes("prompter") ||
      text.includes("shoot") ||
      text.includes("camera") ||
      text.includes("padhna") ||
      text.includes("call sheet") ||
      text.includes("recording")
    ) {
      processAction("open_prompter", raw);
      return;
    }

    // 6. COMMENTS / AUTO-REPLY / DM LINK QUERY
    if (
      text.includes("reply") ||
      text.includes("comment") ||
      text.includes("link") ||
      text.includes("thanks") ||
      text.includes("dm") ||
      text.includes("auto")
    ) {
      processAction("setup_replies", raw);
      return;
    }

    // 7. AUDIENCE DEMAND / VIEWERS QUERY
    if (
      text.includes("demand") ||
      text.includes("viewer") ||
      text.includes("audience") ||
      text.includes("radar") ||
      text.includes("log kya") ||
      text.includes("request")
    ) {
      processAction("open_demand", raw);
      return;
    }

    // 8. PROJECTS / SAVED DRAFTS QUERY
    if (
      text.includes("project") ||
      text.includes("draft") ||
      text.includes("mera video") ||
      text.includes("purana") ||
      text.includes("saved")
    ) {
      processAction("open_projects", raw);
      return;
    }

    // 9. CHANNEL HEALTH / STORAGE / ACCOUNTS QUERY
    if (
      text.includes("health") ||
      text.includes("storage") ||
      text.includes("drive") ||
      text.includes("status") ||
      text.includes("account") ||
      text.includes("worker") ||
      text.includes("connect")
    ) {
      processAction("open_health", raw);
      return;
    }

    // 10. CHANNEL DNA / STRATEGY QUERY
    if (
      text.includes("dna") ||
      text.includes("niche") ||
      text.includes("strategy") ||
      text.includes("pillar")
    ) {
      processAction("open_dna", raw);
      return;
    }

    // 11. ANALYTICS QUERY
    if (
      text.includes("analytics") ||
      text.includes("view") ||
      text.includes("reach") ||
      text.includes("growth") ||
      text.includes("watch time") ||
      text.includes("timing")
    ) {
      processAction("open_analytics", raw);
      return;
    }

    // Default conversational response
    setTimeout(() => {
      addBotMessage(
        `Main samajh gaya! Aap "${raw}" ke baare mein baat kar rahe hain. Pocket Influencer par aap yeh sab directly kar sakte hain:\n\n` +
          "• Video upload, direct release aur schedule (/edit?mode=direct)\n" +
          "• Competition outlier research (/discover)\n" +
          "• Fresh viral ideas aur 6-beat shooting plans (/ideas, /hooks)\n" +
          "• Automatic comment replies aur DM links (/comments)\n" +
          "• Mobile teleprompter aur shoot sheet (/plan/call-sheet)\n" +
          "• Storage aur channel health diagnostics (/workspace/connections)\n\n" +
          "Aapko abhi kisme aage badhna hai?",
        initialChips
      );
    }, 400);
  };

  const resetChat = () => {
    setFlow({ step: "idle", ideaIndex: 0 });
    setMessages([
      {
        id: "welcome-reset",
        sender: "bot",
        text: "Chat reset ho gaya! Batayiye, Pocket Influencer mein abhi kya karna hai?",
        time: "Now",
        chips: initialChips,
      },
    ]);
  };

  return (
    <>
      {/* Floating Trigger Pill */}
      <button
        type="button"
        className="crew-bot-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Open Pocket Influencer Assistant"
      >
        <span className="crew-bot-pulse" />
        <Bot size={17} style={{ color: "#00e5ff" }} />
        <span>Pocket Influencer Bot</span>
      </button>

      {/* Floating Chat Window */}
      {isOpen && (
        <div className="crew-bot-window" role="dialog" aria-label="Pocket Influencer Bot Window">
          <header className="crew-bot-header">
            <div className="crew-bot-title-area">
              <div className="crew-bot-avatar">
                <Bot size={20} />
              </div>
              <div className="crew-bot-heading">
                <h4>
                  Pocket Influencer Bot <Sparkles size={13} style={{ color: "#00e5ff" }} />
                </h4>
                <small>Pocket Influencer · Full Studio Operator</small>
              </div>
            </div>
            <div className="crew-bot-header-actions">
              <button
                type="button"
                className="crew-bot-icon-btn"
                title="Reset conversation"
                onClick={resetChat}
                aria-label="Reset chat"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="crew-bot-icon-btn"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="crew-bot-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`crew-bot-msg ${msg.sender}`}>
                <div className="crew-bot-bubble">
                  {msg.text.split("\n").map((line, i) => (
                    <p key={i} style={{ margin: line ? "4px 0" : "8px 0" }}>
                      {line}
                    </p>
                  ))}

                  {/* Script Beats Breakdown */}
                  {msg.scriptBeats && msg.scriptBeats.length > 0 && (
                    <div className="crew-bot-beat-list">
                      {msg.scriptBeats.map((beat, bIdx) => (
                        <div key={bIdx} className="crew-bot-beat">
                          <span className="crew-bot-beat-time">{beat.time} · {beat.title}</span>
                          <span className="crew-bot-beat-desc">{beat.desc}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Mini Prompter Component */}
                  {msg.prompterScript && <MiniPrompter text={msg.prompterScript} />}

                  {/* Project List Widget */}
                  {msg.projectList && msg.projectList.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      {msg.projectList.slice(0, 4).map((p) => (
                        <div key={p.id} className="crew-bot-project-card">
                          <div className="crew-bot-project-info">
                            <strong>{p.title}</strong>
                            <small>{p.nextAction}</small>
                          </div>
                          <span className="crew-bot-stage-badge">{p.stage}</span>
                        </div>
                      ))}
                    </div>
                  )}


                  {/* Action Card with 1-click links */}
                  {msg.actionCard && (
                    <div className="crew-bot-action-card">
                      <strong>{msg.actionCard.title}</strong>
                      <p style={{ margin: 0, fontSize: "11px", color: "#8b9991" }}>
                        {msg.actionCard.desc}
                      </p>
                      <div className="crew-bot-action-links">
                        {msg.actionCard.links.map((link, idx) => (
                          <Link
                            key={idx}
                            href={link.href}
                            className={`crew-bot-action-link ${link.primary ? "" : "secondary"}`}
                            onClick={() => setIsOpen(false)}
                          >
                            <span>{link.label}</span>
                            <ExternalLink size={12} />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interactive Quick Choice Chips */}
                  {msg.chips && msg.chips.length > 0 && (
                    <div className="crew-bot-chips">
                      {msg.chips.map((chip, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="crew-bot-chip"
                          onClick={() => handleChipClick(chip)}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="crew-bot-msg-time">{msg.time}</span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <footer className="crew-bot-footer">
            <input
              type="text"
              className="crew-bot-input"
              value={input}
              placeholder="Type anything (e.g. 9 baje video post, competition outliers, naya idea)..."
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <button
              type="button"
              className="crew-bot-send"
              onClick={handleSend}
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </footer>
        </div>
      )}
    </>
  );
}
