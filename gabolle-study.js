(()=>{
const root=document.getElementById('gabolle-study');
const panels=[...root.querySelectorAll('figure')];
let previousMapPhase;
function draw(n,t){
 const el=panels[n];
 if(n===0){
  const rows=el.querySelectorAll('.log div');
  rows[0].style.opacity=t<.1?.32:1;rows[1].style.opacity=t<.52?.22:1;
  rows[0].lastElementChild.style.visibility=t<.1?'hidden':'visible';
  rows[1].lastElementChild.style.visibility=t<.52?'hidden':'visible';
  el.querySelector('.total strong').textContent=t<.1?'0회':'1회';
 }else if(n===1){
  const day=t<.18?0:t<.32?1:Math.min(90,Math.round(1+89*(t-.32)/.48));
  const value=100*Math.pow(.97,day);
  el.querySelector('.reading').textContent=Math.round(value)+'%';
  el.querySelector('.track i').style.width=value+'%';
  el.querySelector('.day').textContent=day===0?'오늘':day+'일 뒤';
 }else if(n===2){
  const progress=Math.min(1,t/.40);
  el.querySelector('.first path').style.strokeDashoffset=1-progress;
  el.querySelectorAll('.first .route-stops > g').forEach((stop,i)=>{
   stop.style.opacity=progress>=i/3?1:.16;
  });
  const arrival=Math.max(0,Math.min(1,(t-.54)/.065));
  const saved=el.querySelector('.replay svg');
  saved.style.opacity=arrival;
  saved.style.transform='translateY('+(-22*(1-arrival)**3)+'px)';
  el.querySelector('.first .route-label span').textContent=progress===1?'경로 저장 ✓':'방문 순서 계산';
 }else{
  const after=t>=.42;
  if(after===previousMapPhase)return;
  previousMapPhase=after;
  el.classList.toggle('show-mix',after);
  el.querySelector('.phase').textContent=after?'추천 후보 배분 예시':'구·군별 장소 구성';
  el.querySelector('.chosen').textContent=after?'선택 유형':'명소·문화·레포츠';
  el.querySelector('.key').textContent=after?'예시 목표 · 식사 15%, 카페 5%, 선택 유형 70%, 나머지 10%':'관광공사 TourAPI 수집 장소 649곳 기준';
 }
}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
panels.forEach((panel,n)=>{
 let timer;
 const observer=new IntersectionObserver(([entry])=>{
  clearInterval(timer);
  if(!entry.isIntersecting)return;
  if(motion.matches){draw(n,.95);return}
  const start=performance.now();const tick=()=>draw(n,((performance.now()-start)%6800)/6800);
  tick();timer=setInterval(tick,65);
 });draw(n,.95);observer.observe(panel);
});
})();
