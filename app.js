'use strict';
const $=id=>document.getElementById(id);
const duracion=$('duracion'), reloj=$('reloj'), barra=$('barra'), control=$('control'), estado=$('estado');
let total=Number(duracion.value)*60000, restante=total, fin=null, intervalo=null;
function pintar(){
 if(fin!==null)restante=Math.max(0,fin-Date.now());
 const s=Math.ceil(restante/1000), m=Math.floor(s/60), r=s%60;
 reloj.textContent=String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');
 barra.max=total;barra.value=total-restante;
 document.title=(fin!==null?reloj.textContent+' · ':'')+'Focus Sprint · Juano Labs';
 if(restante===0&&fin!==null){
  detener();control.textContent='Start again';estado.textContent='Session complete. Time for a break.';
 }
}
function detener(){clearInterval(intervalo);intervalo=null;fin=null;}
function reiniciar(){
 detener();total=Number(duracion.value)*60000;restante=total;control.textContent='Start';
 estado.textContent='Ready to start.';pintar();
}
control.onclick=()=>{
 if(fin!==null){
  pintar();
  if(restante===0)return;
  detener();control.textContent='Resume';estado.textContent='Paused.';pintar();return;
 }
 if(restante===0)restante=total;
 fin=Date.now()+restante;control.textContent='Pause';estado.textContent='Focus session in progress.';
 intervalo=setInterval(pintar,125);pintar();
};
$('reiniciar').onclick=reiniciar;
duracion.onchange=reiniciar;
document.addEventListener('visibilitychange',pintar);
reiniciar();
