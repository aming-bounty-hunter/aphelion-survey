// Parallax starfield, nebulae, navigational grid and the ship silhouette.
import { random } from './universe.js';
import { drawPlanet } from './render-planets.js';
const rand=random(49591);const stars=Array.from({length:300},()=>({x:rand()*1280,y:rand()*800,r:rand()*1.3+.3,a:rand()*.7+.2}));
export function background(ctx,s) {
 const bg=ctx.createLinearGradient(0,0,1280,800);bg.addColorStop(0,'#061120');bg.addColorStop(.55,'#091e2d');bg.addColorStop(1,'#100f26');ctx.fillStyle=bg;ctx.fillRect(0,0,1280,800);
 for(const [x,y,r,c] of [[760,260,570,'rgba(34,119,131,.18)'],[180,700,480,'rgba(73,70,131,.18)'],[1110,660,460,'rgba(130,78,83,.11)']]){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,1280,800);}
 ctx.strokeStyle='rgba(119,190,200,.045)';ctx.lineWidth=1;for(let x=0;x<1280;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,800);ctx.stroke();}for(let y=0;y<800;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1280,y);ctx.stroke();}
 for(const a of stars){const x=(a.x-s.camera.x*.025+12800)%1280,y=(a.y-s.camera.y*.025+8000)%800;ctx.fillStyle=`rgba(204,234,233,${a.a})`;ctx.fillRect(x,y,a.r,a.r);}
}
export function drawSpace(ctx,s){background(ctx,s);const ox=485-s.camera.x,oy=430-s.camera.y;ctx.save();ctx.beginPath();ctx.rect(0,92,1280,590);ctx.clip();
 for(const p of s.systems[s.system].planets){const x=p.x+ox,y=p.y+oy;if(x<-400||x>1550||y<-400||y>1100)continue;ctx.strokeStyle='rgba(137,211,204,.15)';ctx.setLineDash([4,9]);ctx.beginPath();ctx.arc(x,y,p.r+38,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);drawPlanet(ctx,p,x,y);if(p.scanned){ctx.fillStyle='#dcf7ee';ctx.font='600 16px system-ui';const labelX=Math.hypot(x-p.r*.55-(s.ship.x+ox),y+p.r+31-(s.ship.y+oy))<100?x+p.r*.45:x-p.r*.55;ctx.fillText(p.name.toUpperCase(),labelX,y+p.r+31);ctx.fillStyle='#8db8b6';ctx.font='12px system-ui';ctx.fillText(p.type.toUpperCase()+'  /  SURVEYED',labelX,y+p.r+49);}}
 if(s.system===0){const x=-440+ox,y=230+oy;ctx.strokeStyle='#e9c98e';ctx.lineWidth=2;ctx.strokeRect(x-18,y-18,36,36);ctx.beginPath();ctx.moveTo(x-28,y);ctx.lineTo(x+28,y);ctx.moveTo(x,y-28);ctx.lineTo(x,y+28);ctx.stroke();ctx.fillStyle='#efcb95';ctx.font='bold 13px system-ui';ctx.fillText('TENDER',x-32,y+45);}
 for(const p of s.particles){ctx.fillStyle=`rgba(255,${Math.floor(125+p.life*100)},100,${p.life})`;ctx.beginPath();ctx.arc(p.x+ox,p.y+oy,2+p.life*2,0,7);ctx.fill();}
 const x=s.ship.x+ox,y=s.ship.y+oy;if(s.ring>0){ctx.strokeStyle=`rgba(117,240,220,${Math.max(0,1-s.ring/600)*.65})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,s.ring,0,7);ctx.stroke();}
 ctx.save();ctx.translate(x,y);ctx.rotate(s.ship.angle);if(s.ship.thrust){const g=ctx.createLinearGradient(-15,0,-75,0);g.addColorStop(0,'#fff1b5');g.addColorStop(.4,'#f08f59');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-16,-8);ctx.lineTo(-70-Math.sin(s.elapsed*31)*8,0);ctx.lineTo(-16,8);ctx.fill();}
 ctx.shadowColor='#8dece1';ctx.shadowBlur=15;ctx.fillStyle='#e8f4e5';ctx.beginPath();ctx.moveTo(27,0);ctx.lineTo(-14,-15);ctx.lineTo(-8,-5);ctx.lineTo(-21,0);ctx.lineTo(-8,5);ctx.lineTo(-14,15);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#477f83';ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-4);ctx.lineTo(-7,4);ctx.fill();ctx.strokeStyle='#a7e7d9';ctx.stroke();ctx.restore();
 ctx.strokeStyle='rgba(155,232,218,.55)';ctx.beginPath();ctx.arc(x,y,35,0,7);ctx.stroke();ctx.fillStyle='#b9e6dc';ctx.font='600 12px system-ui';ctx.fillText('LANTERN / SURVEY VESSEL',x-84,y+60);ctx.restore();}
