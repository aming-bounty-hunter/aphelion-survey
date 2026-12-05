// Small synthesized sound palette; audio starts only after a player gesture.
export function createAudio() {
 let ctx=null, muted=false;
 function init(){try { if(!ctx){const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)ctx=new Audio();} if(ctx?.state==='suspended')ctx.resume(); }catch(_){}}
 function tone(frequency=440,duration=.15,type='sine',volume=.04,slide=1){try{if(!ctx||muted)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(frequency,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(frequency*slide,ctx.currentTime+duration);g.gain.setValueAtTime(volume,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration);}catch(_){}}
 return {init,tone,toggle(){muted=!muted;return muted;},get muted(){return muted;}};
}
