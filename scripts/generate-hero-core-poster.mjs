import puppeteer from 'puppeteer';
import fs from 'node:fs';
import ts from 'typescript';
import sharp from 'sharp';
const source=fs.readFileSync('components/HeroCore.tsx','utf8');
const renderer=source.slice(source.indexOf('interface Point'),source.indexOf('interface HeroCoreProps'));
const compiled=ts.transpileModule(renderer,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const browser=await puppeteer.launch({headless:true,channel:'chrome'});
try {
 const page=await browser.newPage();
 const data=await page.evaluate(code=>{
 const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=1500;
 const context=canvas.getContext('2d');context.scale(1.5,1.5);
 new Function('ctx',code+'\ndrawScene(ctx,1000,1000,0,0,0,0);')(context);
 return canvas.toDataURL('image/webp',0.92).split(',')[1];
 },compiled);
 fs.writeFileSync('public/hero-core-poster.webp',await sharp(Buffer.from(data,'base64')).resize(800).webp({quality:45,alphaQuality:65,effort:6}).toBuffer());
 console.log(fs.statSync('public/hero-core-poster.webp').size);
}finally{await browser.close()}
