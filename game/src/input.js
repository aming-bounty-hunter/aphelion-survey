// Keyboard and pointer bindings for flight, menus and chart selection.
export function attachInput(canvas, handlers) {
 const keys=new Set();window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();if(!keys.has(e.code))handlers.key(e.code);keys.add(e.code);});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
 canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();handlers.pointer((e.clientX-r.left)*1280/r.width,(e.clientY-r.top)*800/r.height);canvas.focus();});return keys;
}
