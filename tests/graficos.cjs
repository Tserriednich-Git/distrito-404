const fs = require("node:fs");
const assert = require("node:assert/strict");
const script = fs.readFileSync("index.html","utf8").split("<script>")[1].split("</script>")[0];
const {drawDistrictCity,drawDistrictRoom,kit,departments}=new Function(script.replace(
  "launchDistrito404();","return {drawDistrictCity,drawDistrictRoom,kit,departments};"))();
const rgb = hex => {
  assert.match(hex,/^#[0-9a-f]{6}([0-9a-f]{2})?$/i);
  return [1,3,5,7].map(i=>i===7&&hex.length===7?255:parseInt(hex.slice(i,i+2),16));
};
function sampler(type,args) {
  const stops=[];
  return {
    addColorStop(p,c){stops.push([p,rgb(c)]);},
    pixel(x,y) {
      const [ax,ay,bx,by,cx,cy]=args;
      const t=type==="linear"?((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)
        :(Math.hypot(x-by,y-cx)-bx)/(cy-bx);
      if(t<=stops[0][0])return stops[0][1];
      const last=stops.at(-1);
      if(t>=last[0])return last[1];
      const j=stops.findIndex(([p])=>p>=t), [left,lc]=stops[j-1], [right,rc]=stops[j];
      return lc.map((v,i)=>v+(rc[i]-v)*(t-left)/(right-left));
    }
  };
}
function makeCanvas(width,height) {
  const pixels=Buffer.alloc(width*height*4);
  let polygon=[];
  function paint(x,y,pigment) {
    const index=(y*width+x)*4,color=typeof pigment==="string"?rgb(pigment):pigment.pixel(x+.5,y+.5);
    const alpha=color[3]/255;
    for(let j=0;j<3;j++)pixels[index+j]=Math.round(color[j]*alpha+pixels[index+j]*(1-alpha));
    pixels[index+3]=255;
  }
  const ctx={
    fillStyle:"#000000",
    fillRect(x,y,w,h){
      assert.ok([x,y,w,h].every(Number.isFinite));
      for(let row=Math.max(0,Math.floor(y));row<Math.min(height,Math.ceil(y+h));row++)
        for(let col=Math.max(0,Math.floor(x));col<Math.min(width,Math.ceil(x+w));col++)paint(col,row,this.fillStyle);
    },
    createLinearGradient(...args){return sampler("linear",args);},
    createRadialGradient(...args){return sampler("radial",args);},
    beginPath(){polygon=[];},moveTo(x,y){polygon.push([x,y]);},lineTo(x,y){polygon.push([x,y]);},closePath(){},
    fill(){
      const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
      for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<Math.min(height,Math.ceil(Math.max(...ys)));y++)
        for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<Math.min(width,Math.ceil(Math.max(...xs)));x++){
          let inside=false;
          for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
            const [ax,ay]=polygon[i],[bx,by]=polygon[j];
            if((ay>y+.5)!==(by>y+.5)&&x+.5<(bx-ax)*(y+.5-ay)/(by-ay)+ax)inside=!inside;
          }
          if(inside)paint(x,y,this.fillStyle);
        }
    }
  };
  return {width,height,pixels,getContext:()=>ctx};
}
const room=makeCanvas(480,252), city=makeCanvas(480,268);
const defaultKit=Object.fromEntries(departments.map(([slot])=>[slot,kit.find(item=>item.slot===slot&&item.price===0)]));
drawDistrictCity(city);drawDistrictRoom(room,defaultKit);
for(const slot of ["wall","light","desk","chair","screen","laptop","parts","tools","outfit","accessory"]){
  const changed=makeCanvas(480,252), alternative=kit.filter(item=>item.slot===slot).at(-1);
  drawDistrictRoom(changed,{...defaultKit,[slot]:alternative});
  assert.notDeepEqual(changed.pixels,room.pixels,slot);
}
console.log("Ilustraciones rasterizadas y 10 categorías comprobadas visualmente por diferencia de píxeles.");
