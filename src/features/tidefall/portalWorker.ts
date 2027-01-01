import {flight,type Order} from "./portalFlight";

let give:((order:Order)=>void)|undefined;
self.onmessage=({data}:MessageEvent<{canvas:OffscreenCanvas;images:ImageBitmap[]}|Order>)=>{
  try{
    if("canvas" in data){give=flight(data.canvas,data.images,news=>self.postMessage(news));self.postMessage({ready:true});}
    else give?.(data);
  }catch(error){self.postMessage({failed:String(error)});}
};
