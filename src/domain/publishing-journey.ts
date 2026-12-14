export type PublishingStep="copy"|"story"|"publish";
export function initialPublishingStep(input:{reviewed:boolean;releaseReady:boolean;deliveryStarted:boolean}):PublishingStep{
  if(input.deliveryStarted)return "publish";
  if(!input.reviewed)return "copy";
  return input.releaseReady?"publish":"story";
}
export function canOpenPublishingStep(step:PublishingStep,input:{reviewed:boolean;releaseReady:boolean;dirty:boolean;deliveryStarted:boolean}){
  if(input.dirty)return false;
  if(step==="copy")return true;
  if(step==="story")return input.reviewed;
  return input.reviewed&&input.releaseReady||input.deliveryStarted;
}
