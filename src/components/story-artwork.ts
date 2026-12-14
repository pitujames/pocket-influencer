export async function renderStoryArtwork(input:{headline:string;message:string;brand:string;artwork?:File|null}){
  await document.fonts.ready;
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Story rendering unavailable.");
  const background=ctx.createLinearGradient(0,0,1080,1920);background.addColorStop(0,"#312052");background.addColorStop(.5,"#151329");background.addColorStop(1,"#0c0b16");ctx.fillStyle=background;ctx.fillRect(0,0,1080,1920);
  if(input.artwork){
    const image=await createImageBitmap(input.artwork);const scale=Math.max(1080/image.width,900/image.height);
    ctx.drawImage(image,(1080-image.width*scale)/2,0,image.width*scale,image.height*scale);image.close();
  }else{
    // A graphic fallback, not invented episode imagery or an AI-generated cover.
    const glow=ctx.createRadialGradient(870,360,30,870,360,760);glow.addColorStop(0,"#8c65e355");glow.addColorStop(1,"#8c65e300");ctx.fillStyle=glow;ctx.fillRect(0,0,1080,1100);
    ctx.strokeStyle="#c5b0ff24";ctx.lineWidth=2;for(const radius of [180,300,420]){ctx.beginPath();ctx.arc(870,360,radius,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle="#d1bcff";ctx.beginPath();ctx.moveTo(790,270);ctx.lineTo(790,450);ctx.lineTo(935,360);ctx.closePath();ctx.fill();
  }
  const shade=ctx.createLinearGradient(0,0,0,1920);shade.addColorStop(0,"rgba(12,11,22,.25)");shade.addColorStop(.5,"rgba(12,11,22,.94)");shade.addColorStop(1,"#0c0b16");ctx.fillStyle=shade;ctx.fillRect(0,0,1080,1920);
  const wrap=(text:string,x:number,y:number,width:number,lineHeight:number,maxLines:number)=>{
    const lines=storyTextLines(text,value=>ctx.measureText(value).width,width,maxLines);
    lines.forEach((value,index)=>ctx.fillText(value,x,y+index*lineHeight));return lines.length;
  };
  ctx.fillStyle="#c6afff";ctx.beginPath();ctx.roundRect(80,151,48,48,15);ctx.fill();
  ctx.fillStyle="#251737";ctx.font="bold 31px Arial";ctx.fillText("✦",91,185);
  ctx.fillStyle="#dfd2f7";ctx.font="bold 34px Arial";wrap(input.brand,151,186,840,44,2);
  ctx.fillStyle="#d3bdf7";ctx.beginPath();ctx.roundRect(80,582,365,62,31);ctx.fill();ctx.fillStyle="#251737";ctx.font="bold 27px Arial";ctx.fillText("NEW VIDEO IS LIVE",108,623);
  let titleSize=96;
  for(;titleSize>68;titleSize-=4){ctx.font=`bold ${titleSize}px Arial`;if(storyTextLines(input.headline,value=>ctx.measureText(value).width,920,100).length<=5)break;}
  ctx.fillStyle="#fffaf6";ctx.font=`bold ${titleSize}px Arial`;const titleLineHeight=Math.ceil(titleSize*1.15),titleLines=wrap(input.headline,80,796,920,titleLineHeight,6);
  const messageY=Math.max(1110,796+(titleLines-1)*titleLineHeight+130);
  let messageSize=42;
  for(;messageSize>34;messageSize-=2){ctx.font=`${messageSize}px Arial`;if(storyTextLines(input.message,value=>ctx.measureText(value).width,900,100).length<=5)break;}
  ctx.fillStyle="#d1cbde";ctx.font=`${messageSize}px Arial`;wrap(input.message,80,messageY,900,58,5);
  ctx.fillStyle="#c9afff55";ctx.fillRect(80,1674,920,2);
  ctx.fillStyle="#dbcaef";ctx.font="bold 32px Arial";ctx.fillText("Watch the latest video on our profile ↗",80,1745);
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Story export failed.")),"image/jpeg",.92));
}
import {storyTextLines} from "@/domain/story-text";

