/* One guide follows the existing island paths; nothing outside the island owns her state. */
window.IslandGuide = (() => {
  const positions = [[75,86],[41,79],[18,64]];
  const footpath = [[71,87],[56,89],[41,79],[29,76],[20,70],[18,64]];
  const delay = 1.8;
  let point=[70,84], walk=null, session=null, frame=0;
  const reduced = ()=>access.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const asset = name => window.BOOK_FILES?.['book/island/'+name] || 'book/island/'+name;
  // Coordinates are in the new portrait's 520 × 780 design grid.
  const silhouette='M74 780 L83 687 Q63 683 60 654 L51 634 Q40 604 41 576 L32 566 Q23 548 32 488 Q24 455 35 423 Q43 375 57 337 Q70 297 88 267 Q103 242 120 228 Q139 211 158 208 L178 202 Q169 176 169 154 Q166 122 171 87 Q176 48 201 25 Q221 7 259 6 Q291 4 314 27 Q339 50 349 89 Q355 114 355 154 Q356 185 344 206 Q370 209 389 222 Q413 238 425 272 Q434 304 438 341 Q445 384 453 429 L460 482 L475 590 Q464 598 443 601 Q445 637 439 652 Q435 674 420 690 Q409 705 397 706 Q391 703 390 695 Q388 681 392 665 L387 660 Q387 642 392 621 L386 608 Q389 591 385 585 Q386 627 405 685 Q424 735 447 780Z';
  function markup(){
    return '<svg class="island-grandmother" data-island-grandmother viewBox="21 0 460 780" aria-hidden="true" focusable="false" style="left:'+point[0]+'%;top:'+point[1]+'%">'+
      '<defs><clipPath id="grandPortraitOutline"><path d="'+silhouette+'"/></clipPath>'+
      '<linearGradient id="grandPortraitFade" gradientUnits="userSpaceOnUse" x1="0" y1="725" x2="0" y2="780"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
      '<mask id="grandPortraitBase" maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="780"><rect width="520" height="725" fill="white"/><rect y="725" width="520" height="55" fill="url(#grandPortraitFade)"/></mask>'+
      '<linearGradient id="grandLipColor" x2="0%" y2="100%"><stop stop-color="#974234"/><stop offset=".54" stop-color="#ae493e"/><stop offset="1" stop-color="#ca6356"/></linearGradient>'+
      '<linearGradient id="grandLidColor" x2="0%" y2="100%"><stop stop-color="#ae623b"/><stop offset=".46" stop-color="#db905c"/><stop offset="1" stop-color="#e2a176"/></linearGradient></defs>'+
      '<ellipse class="grand-shadow" cx="262" cy="765" rx="134" ry="13"/>'+
      '<g class="grand-body"><image href="'+asset('grandmother.webp')+'" width="520" height="780" clip-path="url(#grandPortraitOutline)" mask="url(#grandPortraitBase)"/>'+
      '<g class="grand-mouth" opacity="0"><path class="grand-lip-shape" fill="url(#grandLipColor)"/><path class="grand-mouth-inner" fill="#522820"/><path class="grand-teeth" fill="#e9c1a0" opacity=".85"/></g>'+
      '<g class="grand-eyelids" opacity="0"><path d="M215 117 Q222 103 235 103 Q247 103 254 117 Q251 123 233 123 Q220 124 215 117Z M272 114 Q279 100 291 100 Q303 100 311 114 Q304 121 290 121 Q279 121 272 114Z" fill="url(#grandLidColor)"/>'+
      '<path d="M217 117 Q234 125 253 116 M274 114 Q290 121 310 113" fill="none" stroke="#69412e" stroke-width="1.4" stroke-linecap="round"/></g>'+
      '</g></svg>';
  }
  function mouthAt(samples,time){
    const at=Math.max(0,time/.03), i=Math.floor(at), fraction=at-i;
    const current=Number(samples[i]||0), next=Number(samples[i+1]||0);
    const height=[0,1.4,3.8,7.2,5.8], rounding=[0,0,0,.05,1];
    return [height[current]*(1-fraction)+height[next]*fraction,rounding[current]*(1-fraction)+rounding[next]*fraction];
  }
  function setMouth(lips,[height,round]){
    lips.setAttribute('opacity',String(Math.min(1,height*.85)));
    if(height<.05)return;
    const l=238+round*4, r=291-round*4;
    lips.querySelector('.grand-lip-shape').setAttribute('d','M235 164 Q246 165 257 163 Q274 164 293 159 Q284 '+(174+height)+' 265 '+(178+height)+' Q249 '+(179+height)+' 235 164Z');
    lips.querySelector('.grand-mouth-inner').setAttribute('d','M'+l+' 166 Q251 '+(167-round*3)+' 264 '+(167-round*3)+' Q282 166 '+r+' 161 Q283 '+(170+height)+' 265 '+(171+height)+' Q250 '+(171+height)+' '+l+' 166Z');
    const teeth=lips.querySelector('.grand-teeth');
    teeth.setAttribute('d','M'+(l+5)+' 166 Q261 168 '+(r-4)+' 163 Q275 '+(169+height*.23)+' 261 '+(169+height*.23)+' Q250 '+(169+height*.23)+' '+(l+5)+' 166Z');
    teeth.style.opacity=String(Math.max(0,Math.min(.85,(height-2)*.28))*(1-.65*round));
  }
  function route(from,target){
    if(from[0]>68 && target[0]>68)return [from,[72,85],target];
    const between=footpath.filter(p=>p[0]<Math.max(from[0],target[0]) && p[0]>Math.min(from[0],target[0]));
    return [from,...(from[0]<target[0]?between.reverse():between),target];
  }
  function fitPath(path,ratio){
    const lengths = path.slice(1).map((v,i)=>Math.hypot(v[0]-path[i][0],(v[1]-path[i][1])*.67));
    let dist=ratio*lengths.reduce((a,b)=>a+b,0);
    for(let i=0;i<lengths.length;i++){
      if(dist<=lengths[i] && lengths[i]>0){
        let f=dist/lengths[i]; return path[i].map((v,j)=>v+(path[i+1][j]-v)*f);
      }
      dist-=lengths[i];
    }
    return path.at(-1);
  }
  function draw(now){
    frame=0;
    if(state.currentStage!==2) {walk=session=null;point=positions[state.activeHotspot];return;}
    const player=generatedNarrationAudio;
    let walking=false;
    if(walk){
      const playingTravel=session?.padded && session.request===generatedNarrationRequest && !player.paused && !player.ended;
      const age=playingTravel ? player.currentTime*1000 : now-walk.start;
      const progress=walk.progress=reduced()?1:Math.min(1,Math.max(walk.progress || 0,age/walk.duration));
      point=fitPath(walk.path,progress);
      walking=progress<1;
      if(!walking)walk=null;
    }
    const node=document.querySelector('[data-island-grandmother]');
    const recording=session && session.request===generatedNarrationRequest && !player.paused && !player.ended;
    if(node){
      node.style.left=point[0]+'%';node.style.top=point[1]+'%';
      node.classList.toggle('grand-walking',walking);
      const offset=session?.padded?0:delay;
      const speaking=recording && !walking && !reduced() && player.readyState>=2;
      const mouth=speaking?mouthAt(window.ISLAND_MOUTHS[session.idx],player.currentTime+offset):[0,0];
      setMouth(node.querySelector('.grand-mouth'),mouth);
    }
    if(session && (session.request!==generatedNarrationRequest || player.ended)) session=null;
    if(walk||session)tick();
  }
  function tick(){if(!frame)frame=requestAnimationFrame(draw);}
  function arrive(){
    if(state.activeHotspot!==0){point=positions[state.activeHotspot];return;}
    point=[69,83];
    if(reduced()){point=[72,85];return;}
    walk={path:[point,[71,84],[72,85]],start:performance.now(),duration:1350};tick();
  }
  function narrate(idx,padded){
    const source=asset('arrival-'+idx+'.mp3');
    // Start the media in the same click; its silent lead-in keeps autoplay permissions
    // and gives the character time to arrive before the first word.
    const onFinish = ()=>{session=null;tick();};
    speakArabic(HOTSPOTS[idx].speech,1,onFinish,padded?source:null);
    if(!soundEnabled)return;
    session={idx,padded,request:generatedNarrationRequest};
    tick();
  }
  function choose(idx){
    session=null;
    const target=positions[idx], same=Math.hypot(target[0]-point[0],target[1]-point[1])<.8;
    const padded=!reduced() && !same;
    if(padded)walk={path:route(point,target),start:performance.now(),duration:delay*1000};
    else {walk=null;point=target;}
    if(!access.manualAudio && soundEnabled)narrate(idx,padded);
    tick();
  }
  function replay(){
    walk=null;point=positions[state.activeHotspot];narrate(state.activeHotspot,false);tick();
  }
  function leave(){cancelAnimationFrame(frame);frame=0;walk=session=null;}
  let portraitCounter=0;
  function giftPortrait(){
    const scope='Gift'+(++portraitCounter);
    return markup().replace(/(grandPortraitOutline|grandPortraitFade|grandPortraitBase|grandLipColor|grandLidColor)/g,'$1'+scope);
  }
  function giftMouth(root,samples,time){
    const lips=root.querySelector('.grand-mouth');
    if(lips)setMouth(lips,mouthAt(samples,time));
  }
  return {markup,arrive,choose,replay,leave,giftPortrait,giftMouth};
})();
