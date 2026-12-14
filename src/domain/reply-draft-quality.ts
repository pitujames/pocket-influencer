export function inspectReplyDraft(body:string,reply:string){
 const issues:string[]=[];
 if(/(?:next|agla|agli|agle).{0,45}(?:challenge|episode|video|colour|color|bula|invite|milenge)|(?:bula lenge|zaroor aayenge)/i.test(reply))issues.push("Unapproved next-episode claim or invitation.");
 if(/\b(?:we(?:'ll| will)|i(?:'ll| will)|coming soon|see you soon|aayenge|aaunga|milenge)\b|(?:agla|agli|agle|next).{0,35}(?:challenge|episode|video|colour|color).{0,30}(?:laate|layenge|soon|coming|batao)|(?:aate hain|pakka aay)/i.test(reply))issues.push("Unapproved future commitment or engagement prompt.");
 if(!/[?？]/.test(body)&&/[?？]/.test(reply))issues.push("Unsolicited question in an acknowledgement.");
 if(/(?:follow|subscribe|share|batao|suggest karo|comment karo).{0,35}(?:next|agla|agli|jaldi|karo|please|channel)/i.test(reply))issues.push("Unrequested engagement solicitation.");
 return issues;
}
