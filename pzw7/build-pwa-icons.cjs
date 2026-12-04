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
   return [[192,1,'pwa-192.png'],[512,1,'pwa-512.png'],[512,.55,'pwa-maskable-512.png']].map(([size,scale,name])=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const width=Math.round(size*scale),offset=(size-width)/2;
    ctx.drawImage(im,offset,offset,width,width);
    return {name,png:canvas.toDataURL('image/png').split(',')[1]};
   });
  },'data:image/avif;base64,'+original.toString('base64'));
  for(const image of images){fs.writeFileSync(path.join(__dirname,image.name),Buffer.from(image.png,'base64'));console.log('PWA_ICON',image.name);}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
