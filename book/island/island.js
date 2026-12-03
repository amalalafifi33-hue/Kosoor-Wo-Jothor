/* One guide follows the existing island paths; nothing outside the island owns her state. */
window.IslandGuide = (() => {
  const positions = [[75,86],[41,79],[18,64]];
  const footpath = [[71,87],[56,89],[41,79],[29,76],[20,70],[18,64]];
  const delay = 1.8;
  let point=[70,84], walk=null, session=null, frame=0;
  const reduced = ()=>access.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const asset = name => window.BOOK_FILES?.['book/island/'+name] || 'book/island/'+name;
  // Exact uploaded portrait, in half-resolution design coordinates. Ground anchor stays at her feet.
  const silhouette='M89 686 Q91 654 94 628 L101 544 L104 448 Q96 434 98 417 L99 375 Q88 379 91 361 L94 352 Q86 341 82 325 Q75 311 71 290 Q65 278 69 260 Q70 250 76 232 L82 211 Q89 188 99 174 Q110 147 132 134 Q144 124 154 123 Q149 118 164 114 L172 116 Q164 108 171 95 Q177 86 182 66 Q190 49 199 34 Q218 10 248 8 Q269 5 284 13 Q303 24 306 46 Q309 61 305 79 Q299 98 298 121 L297 128 Q309 131 319 141 Q345 168 357 185 Q367 201 370 216 L378 222 Q392 217 403 204 Q412 194 423 191 Q432 183 437 175 Q443 171 451 167 Q455 163 462 158 Q469 155 472 159 Q473 166 461 177 Q465 180 474 177 L497 173 Q504 173 504 177 Q504 182 498 184 Q505 185 501 190 L493 196 Q492 202 481 207 Q473 214 459 217 Q448 219 444 222 Q447 236 441 249 Q430 275 407 289 Q380 305 351 301 Q350 325 355 346 L353 363 Q359 409 352 437 Q356 465 359 507 L372 687 Q367 691 352 693 L352 700 Q340 707 312 712 L316 724 Q323 735 314 742 Q297 751 277 743 Q267 741 261 729 L253 718 L222 720 Q224 735 218 748 Q210 758 192 757 Q180 757 175 750 Q170 739 170 721 Q154 720 133 712 L132 740 L135 755 Q131 763 118 760 L114 757 L118 741 L119 701 Q100 696 89 686Z';
  function markup(){
    return '<svg class="island-grandmother" data-island-grandmother viewBox="61 0 448 768" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false" style="left:'+point[0]+'%;top:'+point[1]+'%">'+
      '<defs><clipPath id="grandPortraitOutline"><path d="'+silhouette+'"/></clipPath>'+
      '<linearGradient id="grandLipColor" x2="0%" y2="100%"><stop stop-color="#8c4b38"/><stop offset=".54" stop-color="#a05242"/><stop offset="1" stop-color="#ae654e"/></linearGradient>'+
      '<linearGradient id="grandLidColor" x2="0%" y2="100%"><stop stop-color="#ac7355"/><stop offset=".49" stop-color="#dca37e"/><stop offset="1" stop-color="#e4ad8b"/></linearGradient></defs>'+
      '<ellipse class="grand-shadow" cx="232" cy="751" rx="106" ry="11"/>'+
      '<g class="grand-body"><image href="'+asset('grandmother.webp')+'" width="512" height="768" clip-path="url(#grandPortraitOutline)"/>'+
      '<g class="grand-mouth" transform="translate(247 108.5) rotate(23)" opacity="0"><path class="grand-lip-shape" fill="url(#grandLipColor)"/><path class="grand-mouth-inner" fill="#482a21"/><path class="grand-teeth" fill="#ebd2b9" opacity=".85"/></g>'+
      '<g class="grand-eyelids" opacity="0"><path d="M232 68Q237 61 243 64Q248 65 250 71Q244 74 239 73Q235 72 232 68ZM268 80Q274 73 280 78Q284 81 285 85Q280 87 274 85Q270 84 268 80Z" fill="url(#grandLidColor)"/>'+
      '<path d="M233 68Q242 74 249 71 M269 80Q277 86 284 84" fill="none" stroke="#704d3a" stroke-width="1" stroke-linecap="round"/></g>'+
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
    const l=-17+round*3, r=18-round*3;
    lips.querySelector('.grand-lip-shape').setAttribute('d','M-20 0 Q-11 -2 -3 -2 Q8 -3 20 -.5 Q12 '+(3+height)+' 1 '+(5+height)+' Q-9 '+(5+height)+' -20 0Z');
    lips.querySelector('.grand-mouth-inner').setAttribute('d','M'+l+' 0 Q-7 '+(-.6-round*2)+' 0 '+(-1-round*2)+' Q9 -1 '+r+' 0 Q8 '+(1.4+height)+' 0 '+(2+height)+' Q-8 '+(2+height)+' '+l+' 0Z');
    const teeth=lips.querySelector('.grand-teeth');
    teeth.setAttribute('d','M'+(l+2)+' 0 Q0 -.7 '+(r-2)+' 0 Q6 '+(1+height*.16)+' 0 '+(1.3+height*.16)+' Q-8 '+(1+height*.16)+' '+(l+2)+' 0Z');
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
