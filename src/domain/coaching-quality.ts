import type {LearningReview} from "./learning";
type Advice={improve:string[];nextExperiment:LearningReview["nextExperiment"];metric:string;contextQuote:string};
export function inspectCoaching(advice:Advice,evidence:LearningReview["evidence"],context:string){
 const issues:string[]=[];
 if(!evidence.some(item=>typeof item.metrics[advice.metric]==="number"))issues.push("Experiment metric was not supplied by a platform.");
 if(!advice.contextQuote.trim()||!context.toLowerCase().includes(advice.contextQuote.trim().toLowerCase()))issues.push("Creative advice is not anchored in supplied episode context.");
 const text=[...advice.improve,advice.nextExperiment.hypothesis,advice.nextExperiment.change,advice.nextExperiment.measure].join(" ");
 if(/will (?:improve|increase|boost)|guarantee|proves? that|caused|algorithm boost|pakka.{0,15}(?:views|reach)/i.test(text))issues.push("Advice promises a causal improvement without comparative evidence.");
 if(!/may|might|could|hypothesis|experiment|test|shayad|sakt[ai]|ho sak/i.test(advice.nextExperiment.hypothesis))issues.push("Hypothesis must remain explicitly tentative.");
 if(advice.improve.some(item=>!/test|try|collect|compare|measure|record|experiment|confirm|check|capture|karo|karke|aazma|dekho/i.test(item)))issues.push("Advice must propose a test, not diagnose unseen footage.");
 if(/(?:poor|bad|unclear|weak|low.quality|inaudible|blurry).{0,30}(?:audio|sound|footage|text|overlay)|(?:audio|sound|footage|text|overlay).{0,30}(?:poor|bad|unclear|weak|inaudible|blurry)/i.test(text))issues.push("No video analysis was provided for audiovisual diagnosis.");
 const metricNames:Record<string,RegExp>={views:/views|view count/i,likes:/likes/i,comments:/comments/i,saves:/saves/i,shares:/shares/i,reach:/reach/i,averageViewDurationSeconds:/watch|duration/i,averageViewPercentage:/retention|percentage/i,watchTimeSeconds:/watch time/i};
 if(metricNames[advice.metric]&&!metricNames[advice.metric].test(advice.nextExperiment.measure))issues.push("Measurement does not match the declared available metric.");
 if(/retention|watch duration|watch time/i.test(advice.nextExperiment.measure)&&!evidence.some(item=>typeof item.metrics.averageViewDurationSeconds==="number"||typeof item.metrics.averageViewPercentage==="number"||typeof item.metrics.watchTimeSeconds==="number"))issues.push("Watch-time measurement is unavailable.");
 return issues;
}
