import { describe, expect, it } from "vitest";
import {
  inspectScriptRetentionAlgorithm,
  viralScriptAlgorithmRules,
} from "@/domain/creative-script";

describe("Viral Script Retention & Engagement Algorithm", () => {
  it("defines the 5-phase retention, share-trigger, and follow-conversion algorithm", () => {
    expect(viralScriptAlgorithmRules).toContain("[0-3s] INSTANT HOOK & PATTERN INTERRUPT");
    expect(viralScriptAlgorithmRules).toContain("[3-12s] GAME CONTRACT & EXPLICIT STAKES");
    expect(viralScriptAlgorithmRules).toContain("₹500 street food ceiling");
    expect(viralScriptAlgorithmRules).toContain("[12-40s] RETENTION-LOCK PACING & MICRO-CURIOSITY GAPS");
    expect(viralScriptAlgorithmRules).toContain("[40-52s] DECISIVE UNFILTERED PAYOFF");
    expect(viralScriptAlgorithmRules).toContain("[52-60s] PSYCHOLOGICAL SHARE & FOLLOW TRIGGERS");
    expect(viralScriptAlgorithmRules).toContain("Infinite Loop Scripting");
  });

  it("rejects generic throat-clearing intro lines", () => {
    const script = [
      {
        time: "0-4s",
        dialogue: "Hello dosto aaj hum baat karenge Nashik ke street food ke baare mein",
        visual: "Creator talking to camera",
      },
      {
        time: "4-15s",
        dialogue: "Dost ko tag karo kaun haarega?",
        visual: "Both at stall",
      },
      {
        time: "15-30s",
        dialogue: "Agla episode follow kar lo dekhne ke liye!",
        visual: "Payoff",
      },
    ];

    const issues = inspectScriptRetentionAlgorithm(script);
    expect(issues.join(" ")).toContain("throat-clearing intro");
  });

  it("warns when script lacks a psychological share or friend-tagging trigger", () => {
    const script = [
      {
        time: "0-3s",
        dialogue: "₹500 mein Nashik ki sabse teekhi misal kaun khatam karega?",
        visual: "Visual steam and fiery bowl close-up",
      },
      {
        time: "3-15s",
        dialogue: "Rules simple hain: jo pehle rukega poora bill uska!",
        visual: "Showing bill and clock",
      },
      {
        time: "15-35s",
        dialogue: "Tension badh chuki hai, dono ka paseena nikal raha hai.",
        visual: "Bite reaction close-up",
      },
      {
        time: "35-50s",
        dialogue: "Prathmesh haar gaya aur bill usne bhara!",
        visual: "Bill paid on counter",
      },
      {
        time: "50-60s",
        dialogue: "Agla challenge kahan karein comment karo aur follow kar lo!",
        visual: "Outro wink",
      },
    ];

    const issues = inspectScriptRetentionAlgorithm(script);
    expect(issues.join(" ")).toContain("share invitation");
  });

  it("warns when script lacks an audience engagement or next-episode follow trigger", () => {
    const script = [
      {
        time: "0-3s",
        dialogue: "₹500 mein Nashik ki sabse teekhi misal kaun khatam karega?",
        visual: "Visual steam and fiery bowl close-up",
      },
      {
        time: "3-15s",
        dialogue: "Rules simple hain: jo pehle rukega poora bill uska!",
        visual: "Showing bill and clock",
      },
      {
        time: "15-35s",
        dialogue: "Yeh video us dost ko share karo jo bina mirchi khaye paani maangta hai!",
        visual: "Reaction shot",
      },
      {
        time: "35-50s",
        dialogue: "Prathmesh haar gaya aur bill usne bhara!",
        visual: "Bill paid on counter",
      },
    ];

    const issues = inspectScriptRetentionAlgorithm(script);
    expect(issues.join(" ")).toContain("follow trigger");
  });

  it("accepts a fully compliant viral script with retention pacing, share trigger, and follow call", () => {
    const script = [
      {
        time: "0-3s",
        dialogue: "₹500 mein Nashik ki sabse teekhi misal kaun khatam karega?",
        visual: "Cut straight into bubbling red rassa and timer",
      },
      {
        time: "3-12s",
        dialogue: "Rules strictly simple: jo pehle paani mangega, aaj ka poora bill uska!",
        visual: "Holding bill on table, mutual agreement",
      },
      {
        time: "12-25s",
        dialogue: "Round 1 easy tha, par Round 2 mein extra tarri add ho gayi!",
        visual: "Zoom into extra spicy spoon drop, eyes widening",
      },
      {
        time: "25-42s",
        dialogue: "Bhai yeh video us bhukkad dost ko share karo jo bolta hai mujhe mirchi nahi lagti!",
        visual: "Hilarious sweating reaction shot, cut on reaction",
      },
      {
        time: "42-52s",
        dialogue: "Finally Prathmesh give up kar gaya aur bill usne counter pe pay kiya!",
        visual: "Cash handed to shopkeeper, honest defeat",
      },
      {
        time: "52-60s",
        dialogue: "Agla challenge Nashik vs Mumbai kahan karein? Comment karo aur follow kar lo taaki part 2 miss na ho!",
        visual: "Holding plate, seamless loop transition",
      },
    ];

    const issues = inspectScriptRetentionAlgorithm(script);
    expect(issues).toEqual([]);
  });
});
