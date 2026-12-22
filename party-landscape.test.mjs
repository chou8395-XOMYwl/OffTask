import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Geometry of Remote's two-button lane, measured within the safe area of main.
// Test the pressed edge as well as the resting button. Voice remains available
// when the player has not opted into chat.
const styles=readFileSync('public/party-five.css','utf8');
const wide=styles.split('@media(min-aspect-ratio:1001/1000)')[1];
const choices=wide.match(/#skills\.choices:where\(:not\(\.extraPad\)\)\{([^}]*)\}/)[1];
const [,fraction,floor]=choices.match(/bottom:max\(([\d.]+)%,(\d+)px\)/).map(Number);
const [,minHeight,scale,maxHeight]=choices.match(/height:clamp\((\d+)px,([\d.]+)dvh,(\d+)px\)/).map(Number);
const pressed=Number(styles.match(/\.pickSide\.sent\{transform:translateY\((\d+)px/)[1]);
const voice=readFileSync('public/party-voice.css','utf8');
assert.match(voice,/@media\(max-height:530px\)\{\s*#voiceDock\{height:36px;bottom:6px\}/);
assert.match(voice,/height:clamp\(42px,5dvh,52px\)/);
assert.match(voice,/bottom:clamp\(7px,1\.6%,22px\)/);
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
for(const [w,h,inset] of [[568,320,0],[667,375,0],[844,390,21],[844,390,0],[932,430,21],[1024,768,20],[1280,720,0],[1920,1080,0]]){
 const inner=h-inset;
 const voiceTop=h<=530?42:clamp(inner*.016,7,22)+clamp(h*.05,42,52);
 const buttonBottom=Math.max(inner*fraction/100,floor);
 const height=clamp(h*scale/100,minHeight,maxHeight);
 assert(height>=44,'Both thumb targets must stay at least 44px tall');
 assert(buttonBottom-pressed>voiceTop,'Voice covers the pressed button on '+w+'x'+h);
 assert(buttonBottom-pressed>inner*.026+42,'Practice controls can cover a tap on '+w+'x'+h);
}

// Aiming by touch must not also open the mic or start a scored game.
// Account for the horizontal insets on phones with camera cutouts.
const putt=readFileSync('public/party-handset.css','utf8');
const [,pct,cap]=putt.match(/#skills\{[^}]*width:min\((\d+)%,(\d+)px\)/).map(Number);
const [,right,footer]=putt.match(/#bar\{[^}]*right:([\d.]+)%[^}]*width:([\d.]+)%[^}]*flex-wrap:wrap/).map(Number);
assert.match(putt,/#bar:has\(#warmTimer\)[^{]*\{flex-wrap:wrap/);
for(const [width,inset] of [[480,0],[568,0],[667,0],[740,44],[844,47],[932,59],[1024,0]]){
 const safeWidth=width-inset*2;
 const voiceRight=clamp(width*.016,6,26)+clamp(width*.1,88,110);
 const railLeft=(safeWidth-Math.min(pct*safeWidth/100,cap))/2;
 const puttRight=safeWidth-railLeft,barLeft=safeWidth*(1-(right+footer)/100);
 assert(railLeft-voiceRight>=6,'Voice blocks the aim rail at width '+width);
 assert(barLeft-puttRight>=6,'An action overlaps Putt at width '+width);
}
assert.match(voice,/#skills:not\(\.choices,\.easel\),[^{}]+#pad\{bottom:max\(10%,64px\)/);
assert.match(voice,/#skills\.easel\{bottom:max\(12%,60px\)/);
console.log('Landscape layout checks passed for two-button games, plaza, arena, tracing and putting.');
