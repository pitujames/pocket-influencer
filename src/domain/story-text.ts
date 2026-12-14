/** Wrap at word boundaries, falling back to characters for unbroken handles/URLs. */
export function storyTextLines(text:string,measure:(text:string)=>number,width:number,maxLines:number){
 const lines:string[]=[];
 for(const paragraph of text.split(/\r?\n/u)){
  let line="";
  for(const word of paragraph.trim().split(/\s+/u).filter(Boolean)){
   if(measure(line?`${line} ${word}`:word)<=width){line=line?`${line} ${word}`:word;continue;}
   if(line){lines.push(line);line="";}
   for(const char of word){if(line&&measure(line+char)>width){lines.push(line);line=char;}else line+=char;}
  }
  if(line)lines.push(line);
 }
 const visible=lines.slice(0,maxLines);
 if(lines.length>maxLines&&visible.length){let last=visible[visible.length-1];while(last&&measure(`${last}…`)>width)last=Array.from(last).slice(0,-1).join("");visible[visible.length-1]=`${last.trimEnd()}…`;}
 return visible;
}
