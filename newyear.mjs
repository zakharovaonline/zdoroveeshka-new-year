import {config, predictions, choosePrediction, campaignUrl, isOfferActive} from './config.mjs';
import {drawCard} from './cards.mjs';
const byId=id=>document.getElementById(id);
const screens=['welcome','opening','result','gift'];
const canvas=byId('card');
const stage=document.querySelector('.stage');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let current, logo, audio, cardFile, promoTimer;
const cardIllustration = new Image();
const cardBackground = new Promise(resolve => {
  cardIllustration.onload = () => resolve(cardIllustration);
  cardIllustration.onerror = () => resolve(null);
});
cardIllustration.src = new URL('./postcard.jpg', import.meta.url).href;
let busy=false;
function read(key, fallback, storage='localStorage'){
  try{return JSON.parse(window[storage].getItem('zdravo:'+key))??fallback;}catch{return fallback;}
}
function save(key,value,storage='localStorage'){
  try{window[storage].setItem('zdravo:'+key,JSON.stringify(value));}catch{}
}
const savedSeen=read('seen',[],'sessionStorage');
const seen=new Set(Array.isArray(savedSeen)?savedSeen:[]);
let muted=read('muted',!config.soundByDefault);
function log(name,detail={}){
  if(config.analytics) window.dispatchEvent(new CustomEvent('zdravo:analytics',{detail:{name,...detail}}));
}
function status(text){byId('status').textContent=text;}
function show(screen, focus=true){
  for(const name of screens) byId(name).hidden=name!==screen;
  if(focus){window.scrollTo(0,0);byId(screen).querySelector('h1,h2').focus({preventScroll:true});}
}
function refreshOffer(){
  const available=isOfferActive();
  byId('gift-button').hidden=!available;
  byId('gift-label').textContent='Получить подарок −'+config.discount+'%';
  byId('discount').textContent='−'+config.discount+'%';
  byId('promo').textContent=available?config.promo:'';
  byId('welcome-hint').textContent=available?'Внутри тебя ждёт предсказание и подарок от «Здравоешки».':'Внутри тебя ждёт новогоднее предсказание.';
  if(!available&&!byId('gift').hidden){show('result');status('Новогодняя акция завершилась.');}
}
function watchExpiry(){
  clearTimeout(promoTimer);
  refreshOffer();
  const remaining=Date.parse(config.expiresAt)-Date.now();
  if(remaining>0) promoTimer=setTimeout(watchExpiry, Math.min(remaining+10,2147483647));
}
function syncSound(){
  byId('sound').textContent=muted?'Звук выключен':'Звук включён';
  byId('sound').setAttribute('aria-pressed',String(!muted));
}
function unlockSound(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(muted||!Audio) return;
  try{audio??=new Audio();audio.resume().catch(()=>{});}catch{}
}
function crunch(){
  if(muted||audio?.state!=='running')return;
  try{
    const length=Math.floor(audio.sampleRate*.43);
    const buffer=audio.createBuffer(1,length,audio.sampleRate);
    const samples=buffer.getChannelData(0);
    const peaks=[0,.033,.074,.128,.21,.31];
    for(let i=0;i<length;i++){
      const t=i/audio.sampleRate;
      let envelope=0;
      peaks.forEach((start,k)=>{if(t>=start)envelope+=Math.exp(-(t-start)*(k===0?105:65))*.72**k;});
      samples[i]=(Math.random()*2-1)*envelope*.34;
    }
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=2400;filter.Q.value=.7;
    source.buffer=buffer;source.connect(filter).connect(audio.destination);source.start();
  }catch{}
}
const pageUrl=config.publicUrl||(location.origin==='null'?'':new URL(location.pathname,location.origin).href);
const shareUrl=pageUrl?campaignUrl(pageUrl,'card','share'):'';
const shareText='Моё вкусное будущее на 2027 год уже известно! ✨\n\nОткрой своё волшебное печенье и получи предсказание от «Здравоешки».\n\nСчастье с натуральным составом.';
async function renderCard(){
  const prediction=predictions[current.index];
  const template=current.template;
  await document.fonts?.ready;
  const artwork = await cardBackground;
  drawCard(canvas,prediction,template,logo,pageUrl,config.brand,artwork);
  canvas.setAttribute('aria-label',prediction);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(!blob){reject(Error('PNG unavailable'));return;}
    log('card_generated');
    resolve(new File([blob],'zdravoeshka-2027.png',{type:'image/png'}));
  },'image/png'));
}
function displayResult(focus=true){
  byId('fallback').hidden=true;
  const rendering=renderCard();
  cardFile=undefined;
  rendering.then(file=>{if(rendering===activeRendering)cardFile=file;}).catch(()=>{});
  activeRendering=rendering;
  refreshOffer();
  show('result',focus);
}
let activeRendering;
function openCookie(){
  if(busy)return;
  busy=true;
  unlockSound();
  status('');
  if(current)log('cookie_reopen');
  log('cookie_open_click');
  byId('opening-title').textContent='Волшебное печенье готово открыться…';
  show('opening');
  stage.classList.add('waiting');
  setTimeout(()=>{
    stage.classList.remove('waiting');stage.classList.add('split');
    byId('opening').classList.add('split-screen');
    byId('opening-title').textContent='Хруст!';
    crunch();
    setTimeout(()=>{
      current=choosePrediction(seen);
      save('seen',[...seen],'sessionStorage');save('card',current);
      log('cookie_animation_complete');log('prediction_received');
      if(current.template===3)log('golden_prediction_received');
      stage.classList.remove('split');
      byId('opening').classList.remove('split-screen');
      busy=false;displayResult();
    },reduced.matches?240:1380);
  },reduced.matches?110:950);
}
async function copy(text,onSuccess,event){
  try{await navigator.clipboard.writeText(text);status(onSuccess);log(event);}
  catch{window.prompt('Скопируй этот текст:',text);}
}
byId('start').onclick=byId('again').onclick=openCookie;
byId('sound').onclick=()=>{muted=!muted;if(!muted)unlockSound();save('muted',muted);syncSound();log('sound_toggle',{enabled:!muted});};
byId('save').onclick=()=>{
  log('card_save_click');
  if(!cardFile){status('Открытка ещё готовится. Попробуй снова через секунду.');return;}
  if(/iPad|iPhone|iPod/.test(navigator.userAgent)&&navigator.canShare?.({files:[cardFile]})){
    navigator.share({files:[cardFile]}).catch(error=>{if(error.name!=='AbortError')downloadCard();});return;
  }
  downloadCard();
};
function downloadCard(){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(cardFile);link.download=cardFile.name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
byId('share').onclick=async()=>{
  log('share_click');
  const data={title:'Здравоешка 2027',text:shareText,files:cardFile?[cardFile]:[]};
  if(shareUrl)data.url=shareUrl;
  try{
    if(cardFile&&navigator.share&&navigator.canShare?.(data)){await navigator.share(data);log('share_success');return;}
  }catch(error){if(error.name==='AbortError')return;}
  byId('fallback').hidden=false;
  byId('copy-link').focus();
};
byId('copy-link').onclick=()=>shareUrl?void copy(shareUrl,'Ссылка скопирована!','link_copied'):status('Ссылка появится после публикации.');
const whatsapp=new URL('https://wa.me/');
whatsapp.searchParams.set('text',shareText+(shareUrl?'\n\n'+shareUrl:''));
byId('whatsapp').href=whatsapp.href;
byId('gift-button').onclick=()=>{if(!isOfferActive()){refreshOffer();return;}status('');log('gift_open');show('gift');};
byId('copy-promo').onclick=()=>{if(isOfferActive())void copy(config.promo,'Промокод скопирован!','promo_copy');else refreshOffer();};
byId('shop').href=campaignUrl(config.shop,'zdravoeshka_app','gift');
byId('shop').onclick=()=>log('shop_click');
byId('back').onclick=()=>{status('');show('result');};
byId('terms').textContent=config.terms;
if(config.logo){
  const image=new Image();
  image.alt=config.brand;
  image.onload=()=>{logo=image;byId('brand').replaceChildren(image);if(current)displayResult(false);};
  image.src=new URL(config.logo,import.meta.url).href;
}
for(let i=0;i<40;i++){
  const spark=document.createElement('i');
  spark.className='spark';
  const angle=i*2.39996,r=28+i*4.3;
  spark.style.setProperty('--x',Math.cos(angle)*r+'px');
  spark.style.setProperty('--y',Math.sin(angle)*r+'px');
  byId('sparks').append(spark);
}
document.addEventListener('visibilitychange',()=>{
  document.body.classList.toggle('paused',document.hidden);
  if(!document.hidden)watchExpiry();
});

syncSound();
watchExpiry();
log('app_open');
const previous=read('card',null);
if(Number.isInteger(previous?.index)&&predictions[previous.index]&&Number.isInteger(previous.template)&&previous.template>=0&&previous.template<=3){
  current=previous;displayResult(false);
}
