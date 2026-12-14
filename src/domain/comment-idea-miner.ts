export type MinedAudienceIdea = {
  id: string;
  title: string;
  premise: string;
  badge: "Viral Challenge" | "City / Location" | "Budget Food" | "Part 2 Request" | "Audience Request";
  requestCount: number;
  sampleQuotes: Array<{
    author: string;
    text: string;
    platform?: string;
  }>;
  suggestedBudget?: string;
  sourceCommentIds: string[];
  composerParams: {
    title: string;
    idea: string;
  };
};

export type CommentInput = {
  id?: string;
  body: string;
  authorName?: string;
  platform?: string;
  postedAt?: Date | string | null;
};

const NEGATIVE_REGEX = /\b(?:mat\s+(?:karo|banao|aao)|don'?t|never|nahi\s+chahiye|hate|dislike|boring|bekaar|worst|fraud|fake|stop)\b/i;
const QUESTION_SKEPTIC_REGEX = /^(?:why|kyun|kyu|kya\s+ye|is\s+this|how\s+come)\b/i;

const CHALLENGE_REGEX = /\b(?:challenge|dare|shart|teekha|spicy|spiciest|mirchi|bina\s+paani|finish\s+karo|khatam\s+karo|eat\s+in|eating\s+challenge)\b/i;
const LOCATION_REGEX = /\b(?:nashik|mumbai|pune|dadar|bandra|delhi|nagpur|aao|visit\s+karo|location|spot)\b/i;
const BUDGET_REGEX = /(?:₹|rs\.?|rupaye|rupees?)\s*(\d+)/i;
const GENERAL_BUDGET_REGEX = /\b(?:budget|sasta|mehenga|under\s+₹?\d+)\b/i;
const SEQUEL_REGEX = /\b(?:part\s*[2-9]|part\s*two|rematch|sequel)\b/i;
const FOOD_REGEX = /\b(?:misal|vada\s*pav|momos|dosa|biryani|thali|street\s*food|pizza|burger|chai|lassi|panipuri|golgappe)\b/i;
const EXPLICIT_REQUEST_PREFIX = /\b(?:bhai|bhaiya|brother|bro|sir|please|plz)\s+(?:agla|next|try|karo|banao|aao|visit)\b/i;

export function isAudienceDemandComment(body: string): boolean {
  if (!body || body.trim().length < 5) return false;
  const text = body.trim().toLowerCase();

  // Reject explicitly negative statements
  if (NEGATIVE_REGEX.test(text)) return false;

  // Reject skeptical purely inquisitorial questions
  if (QUESTION_SKEPTIC_REGEX.test(text) && !EXPLICIT_REQUEST_PREFIX.test(text)) return false;

  return (
    EXPLICIT_REQUEST_PREFIX.test(text) ||
    SEQUEL_REGEX.test(text) ||
    (CHALLENGE_REGEX.test(text) && /\b(?:karo|try|banao|challenge)\b/i.test(text)) ||
    (LOCATION_REGEX.test(text) && /\b(?:aao|visit|mein|me|karo)\b/i.test(text)) ||
    (BUDGET_REGEX.test(text) && /\b(?:me|mein|challenge|try)\b/i.test(text))
  );
}

export function extractAudienceRequestIntent(
  body: string
): "challenge" | "location" | "budget" | "part_two" | "general" | null {
  if (!isAudienceDemandComment(body)) return null;
  const text = body.toLowerCase();
  if (SEQUEL_REGEX.test(text)) return "part_two";
  if (BUDGET_REGEX.test(text) || GENERAL_BUDGET_REGEX.test(text)) return "budget";
  if (CHALLENGE_REGEX.test(text)) return "challenge";
  if (LOCATION_REGEX.test(text)) return "location";
  return "general";
}

export function mineAudienceIdeas(comments: CommentInput[]): MinedAudienceIdea[] {
  if (!comments || !Array.isArray(comments) || comments.length === 0) {
    return [];
  }

  const demandComments = comments.filter((c) => isAudienceDemandComment(c.body));

  if (!demandComments.length) {
    return [];
  }

  const buckets: Record<
    string,
    {
      title: string;
      premise: string;
      badge: MinedAudienceIdea["badge"];
      quotes: Array<{ author: string; text: string; platform?: string }>;
      sourceIds: string[];
      totalCount: number;
      budget?: string;
    }
  > = {};

  for (const item of demandComments) {
    const text = item.body.trim();
    const intent = extractAudienceRequestIntent(text) ?? "general";

    let key = "viral_dare";
    let defaultTitle = "Audience Dare: Street Food Challenge";
    let defaultPremise = "Viewer requested food dare based on audience comments.";
    let badge: MinedAudienceIdea["badge"] = "Viral Challenge";
    let extractedBudget: string | undefined = undefined;

    const budgetMatch = text.match(BUDGET_REGEX);
    if (budgetMatch) {
      extractedBudget = `₹${budgetMatch[1]}`;
    }

    if (intent === "part_two") {
      key = "sequel_challenge";
      defaultTitle = "Part 2 Rematch (Viewer Requested)";
      defaultPremise = "Viewers requested Part 2 sequel continuation.";
      badge = "Part 2 Request";
    } else if (intent === "budget" || extractedBudget) {
      key = extractedBudget ? `budget_${extractedBudget}` : "budget_food";
      defaultTitle = extractedBudget
        ? `${extractedBudget} Street Food Challenge (Audience Requested)`
        : "Budget Street Food Challenge (Audience Requested)";
      defaultPremise = extractedBudget
        ? `Audience suggested testing street food within a strict ${extractedBudget} budget.`
        : "Audience suggested testing budget street food options.";
      badge = "Budget Food";
    } else if (intent === "location" || LOCATION_REGEX.test(text)) {
      const locMatch = text.match(LOCATION_REGEX)?.[0] ?? "Local";
      const capitalized = locMatch.charAt(0).toUpperCase() + locMatch.slice(1);
      key = `location_${locMatch.toLowerCase()}`;
      defaultTitle = `${capitalized} Food Dare (Audience Recommended)`;
      defaultPremise = `Exploring ${capitalized}'s requested food spots based on viewer comments.`;
      badge = "City / Location";
    } else if (FOOD_REGEX.test(text)) {
      const foodMatch = text.match(FOOD_REGEX)?.[0] ?? "Street Food";
      const capitalizedFood = foodMatch.charAt(0).toUpperCase() + foodMatch.slice(1);
      key = `food_${foodMatch.toLowerCase()}`;
      defaultTitle = `The ${capitalizedFood} Challenge`;
      defaultPremise = `Audience requested testing ${capitalizedFood} in a challenge format.`;
      badge = "Viral Challenge";
    }

    if (!buckets[key]) {
      buckets[key] = {
        title: defaultTitle,
        premise: defaultPremise,
        badge,
        quotes: [],
        sourceIds: [],
        totalCount: 0,
        budget: extractedBudget,
      };
    }

    buckets[key].totalCount += 1;
    if (item.id) {
      buckets[key].sourceIds.push(item.id);
    }

    // Keep up to 3 distinct sample quotes with provenance
    if (buckets[key].quotes.length < 3) {
      const cleanQuote = text.length > 90 ? `${text.slice(0, 87)}…` : text;
      buckets[key].quotes.push({
        author: item.authorName?.trim() || "Viewer",
        text: cleanQuote,
        platform: item.platform,
      });
    }
  }

  return Object.entries(buckets).map(([key, data]) => ({
    id: `mined-${key}`,
    title: data.title,
    premise: data.premise,
    badge: data.badge,
    requestCount: data.totalCount, // Independent true count, not capped by quotes
    sampleQuotes: data.quotes,
    suggestedBudget: data.budget,
    sourceCommentIds: data.sourceIds,
    composerParams: {
      title: data.title,
      idea: `${data.premise} Actual viewer comment: "${data.quotes[0]?.text ?? ""}" (${data.quotes[0]?.author ?? "Viewer"}). Consensual rules; loser pays bill on camera.`,
    },
  }));
}
