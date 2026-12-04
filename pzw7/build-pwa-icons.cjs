'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createHash}=require('node:crypto');
(async()=>{
 const original=fs.readFileSync(path.join(__dirname,'logo.avif'));
 assert.equal(createHash('sha256').update(original).digest('hex'),'f1de4b07762af127f05609a3bc135e2e5738662b6483e675d5d88b852e9a09a0');
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  const images=await page.evaluate(async src=>{
   const im=new Image();im.src=src;await im.decode();
   if(im.naturalWidth!==768||im.naturalHeight!==768)throw Error('Nieprawidłowy wymiar herbu');
   // Measure the dark outer ring and remove only the redundant white canvas.
   const source=document.createElement('canvas');source.width=source.height=768;
   const sourceContext=source.getContext('2d',{willReadFrequently:true});sourceContext.drawImage(im,0,0);
   const pixels=sourceContext.getImageData(0,0,768,768).data;
   let left=768,right=-1,top=768,bottom=-1;
   for(let y=0;y<768;y++)for(let x=0;x<768;x++){
    const i=4*(y*768+x);
    if(pixels[i+3]>128&&Math.max(pixels[i],pixels[i+1],pixels[i+2])<180){
     left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
   }
   const diameter=Math.max(right-left+1,bottom-top+1);
   if(diameter<450||diameter>768)throw Error('Nieprawidłowa obwiednia herbu');
   const side=Math.min(768,diameter+8),cx=(left+right+1)/2,cy=(top+bottom+1)/2;
   const sx=Math.max(0,Math.min(768-side,cx-side/2)),sy=Math.max(0,Math.min(768-side,cy-side/2));
   return [[192,.96,'pwa-192.png'],[512,.96,'pwa-512.png'],[512,.80,'pwa-maskable-512.png']].map(([size,scale,name])=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const width=Math.round(size*scale),offset=(size-width)/2;
    ctx.drawImage(im,sx,sy,side,side,offset,offset,width,width);
    return {name,png:canvas.toDataURL('image/png').split(',')[1]};
   });
  },'data:image/avif;base64,'+original.toString('base64'));
  for(const image of images){fs.writeFileSync(path.join(__dirname,image.name),Buffer.from(image.png,'base64'));console.log('PWA_ICON',image.name);}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
