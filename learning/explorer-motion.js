/* Motion is local to the Explorer illustration; sound follows the existing question player. */
window.FractionExplorerScene = (() => {
  // Decoded Lamia MP3 features in exact 30 ms playback intervals: opening, then width, as hex.
  // These are acoustic approximations, not a transcription or forced phoneme alignment.
  const articulation = Object.freeze({"diagnostic-equal-lamia": "08080808083e4e6b9a380877a767494e5e5e3808089acedfcf7f6f6e6b6e6f6e6e6b8b9c8b6a8b5e5f6f9e3a08284667aa6666bcc9caaa482828499c9cab6a08080808080808080808080808080808089e9c08399e8f6f7e897859498ace9b08793708088b6e6f6e68696c7abacb7c88b8bd7a08083a5e5eacac6e5e4a59bbcbcbba9a9b5e5e5a6937489cae7f7eccebebeceecbaabbad494d6c8d48376abcba7655474d3b5d9fbebf5f3f3f3e2a0808080808", "diagnostic-unit-lamia": "080808083764756a69697977776a5d3b5d6a7a9a885808389b6e4e8bbacdcaaa08084c5f5e4957b9ad69ad9b08089964659a9e5c9e9b8977696a5a69bbba879c08086966270899cecedcbb7a9c5b2827293d5f7fbdcbba9a08080899c9a93708080808080808080808080808080808080838689abc9b4827599aaabbbebccecbcb9d080808", "diagnostic-terms-lamia": "08080808080808080808080808abae7f6f6e7795c8cdcbdadbcb8a8b8a8a7b7c7ebcdedeca6463868766578aaa86769a3808080845668c084e6f6eacbecdcbbbbeac8b5a5a0829397b9d3808170808087a080808080808080808080808085daf9e080839699bcedfdccc7e7fcecc8e9fbc9b4908aebe8bbedebc5d08089dbc9d080808080808", "diagnostic-representation-lamia": "08080808085c8dbbab587a087a9b8e6b6e8b7a9b598a9b5d499aaa88caab6959698b8bab6e5f4f4e5d565578ad6b5a08083a5b4c57564929087bac9b8abbcbcbac4d085a9b590869aa796878bdccbe8ebbcaa947274889785759bdd9cacecedbaa08296cdeebcbce7e7fbeaa684868ac696e8e08757463646939283a8ebe9b0808080808", "diagnostic-compare-question": "080808080808089bab69abbe6a6879bcbd6f5e4a292829489a9a6a5d5d3a0827588c7f7e9b7a6e5f4e4a494738386a7c8d38085abbb98755474e4f6f8e6f6eccdcad0808383908080808696453534356484e3e3a080808080808080808086977cacaca88bdab482708089bbc9e6c6e9e4b2a27489b8e5f4f5e5e4b3a089b8e5f4e5c6c6e6c5e4f4f4f4e485dbcccceae0808083b5e4e58787d8b599cbdbe7a0808089aa867089ecebaa9babbbe9b08170837a8caab4a29080808080808", "diagnostic-equivalent": "0808080808087e8f6f5f5f6f6e563508284a6b6a0808088b6b7bdbca9a68443408085caebe6a6a088d7a685656585a4e5e6e5d3a08083a9cac7a080808089b9b0808080808080808080808080808084d3c08088a59699bbbcbcbdcce6b59593a0808080808080808089abacabb9a8ebeccad494aaedceecb696958abbda99d080808080808", "diagnostic-addition": "0808080808aacebbbabbcc7d080808388a8a38089a7a4a08adcbcecfbe580859ba79695d3a082866caebdcddb876088897974647a9cebec9c99a088b8d6e6f6f6e6b6e7e8b6b5b49595a0838aaa9898b8c8b7e8b089aba67290877b8c8c8a8578837080808080808080808080808080808386696766668789b7e6a599d8b59585464b7c8b99a0808080808", "diagnostic-subtraction": "0808080808abdbcbdedc8e6f6e7b6d5a3a084a5a6b9c6d789a58aacedecb8a486a6c3d083d6f6d499b9d38087abbbcccdbcbab7a6a38084889ba7847088968482708284c593d082727489e7f6f5f5e5a490808080808080808"});
  const image = 'book/explorer/grandmother-circle.webp';
  const people = [
    {id:'layan',x:120,y:744,rx:113,ry:118,pivotY:820,skin:'#eda47e',lash:'#754033',
      pupils:[[153,739],[199,706]],
      eyes:['M131 754 Q135 724 154 716 Q168 715 176 738 Q164 748 151 753 Q139 760 131 754Z',
            'M189 720 Q186 697 193 687 Q200 686 210 710 Q204 718 189 720Z'],
      seams:['M132 752 Q149 742 175 737','M189 718 Q198 712 211 709']},
    {id:'zaid',x:286,y:652,rx:113,ry:118,pivotY:754,skin:'#eaa179',lash:'#73412f',
      pupils:[[292,656],[342,638]],
      eyes:['M274 669 Q274 648 291 641 Q307 636 316 654 Q314 667 287 674Z',
            'M331 647 Q327 631 335 619 Q345 615 357 638 Q351 646 331 647Z'],
      seams:['M275 667 Q292 658 316 654','M331 645 Q345 639 357 636']},
    {id:'ahmad',x:823,y:642,rx:109,ry:113,pivotY:743,skin:'#edaa80',lash:'#714233',
      pupils:[[784,630],[842,650]],
      eyes:['M769 636 Q771 614 786 614 Q797 615 800 639 Q790 642 769 636Z',
            'M821 648 Q828 627 844 636 Q857 640 859 659 Q842 664 821 648Z'],
      seams:['M770 636 Q782 633 800 638','M822 648 Q841 651 858 659']},
    {id:'salma',x:995,y:754,rx:112,ry:124,pivotY:849,skin:'#efa784',lash:'#744535',
      pupils:[[950,713],[1000,740]],
      eyes:['M940 720 Q942 698 952 699 Q961 701 961 725 Q952 725 940 720Z',
            'M982 744 Q983 725 999 724 Q1016 727 1019 753 Q1005 759 982 744Z'],
      seams:['M940 720 Q949 717 961 723','M983 743 Q1000 744 1018 752']}
  ];
  // Feather the shoulder/lap pads into the unaltered original backdrop.
  const seats = {
    layan:[146,942,109,158,170,1062],
    zaid:[318,864,102,144,337,1000],
    ahmad:[799,860,105,157,782,1008],
    salma:[994,958,112,176,1002,1105]
  };
  let detach = null;
  const svgImage = src => '<image href="' + src + '" width="1122" height="1402"/>';
  // Keep the separately published welcome illustration and gestures unchanged.
  function renderWelcome(asset) {
    const src = asset(image);
    const defs = people.map(p=>
      '<mask id="fj-head-mask-'+p.id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="1122" height="1402">' +
      '<ellipse cx="'+p.x+'" cy="'+p.y+'" rx="'+p.rx+'" ry="'+p.ry+'" fill="url(#fj-soft-head)"/></mask>').join('');
    const heads = people.map(p=>'<g mask="url(#fj-head-mask-'+p.id+')"><g class="fj-scene-head fj-scene-head--'+p.id+
      '" style="transform-origin:'+p.x+'px '+p.pivotY+'px">'+
      (p.id==='salma' ? '<g class="salma-address" style="transform-origin:995px 849px">' : '') + svgImage(src)+
      '<g class="family-pupils family-pupils--'+p.id+'">'+p.pupils.map(([x,y],i)=>
        '<g class="family-pupil" style="transform-origin:'+x+'px '+y+'px;--pupil-index:'+i+'"><circle cx="'+x+'" cy="'+y+'" r="3.8" fill="#35231f"/><circle cx="'+(x-1.1)+'" cy="'+(y-1.1)+'" r="1.05" fill="#fff6e7"/></g>'
      ).join('')+'</g>'+
      '<g class="fj-scene-blink fj-scene-blink--'+p.id+'">' +
      p.eyes.map(d=>'<path d="'+d+'" fill="'+p.skin+'"/>').join('')+
      p.seams.map(d=>'<path d="'+d+'" fill="none" stroke="'+p.lash+'" stroke-width="1.8" stroke-linecap="round"/>').join('')+
      '</g>' + (p.id==='salma' ? WelcomeFamily.salmaMouth() + '</g>' : '') + '</g></g>').join('');
    const markup = '<figure class="fj-explore-scene" aria-hidden="true">' +
      '<svg viewBox="0 0 1122 1402" focusable="false" aria-hidden="true"><defs>' +
      '<radialGradient id="fj-soft-head"><stop offset="0" stop-color="#fff"/><stop offset=".61" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>' +
      defs+'</defs>'+svgImage(src)+ heads+
      '<g class="fj-scene-mouth" style="transform-origin:568px 450px">' +
      '<path fill="#6f2c29" stroke="#af6652" stroke-width="2" d="M535 437 Q561 448 601 455 Q587 471 567 465 Q549 459 535 437Z"/>'+
      '<path fill="#f0dfc9" d="M540 440 Q566 449 596 455 Q582 458 572 456 Q552 450 540 440Z"/>'+
      '<path fill="#a44d49" d="M557 461 Q573 465 589 461 Q581 469 570 465Z"/></g></svg></figure>';
    return (markup.split('<g class="fj-scene-mouth"')[0]+WelcomeFamily.gestures(svgImage(src))+'</svg></figure>')
      .replace('fj-explore-scene','family-frame').replace('0 0 1122 1402','0 132 1122 1150')
      .replaceAll('fj-soft-head','family-soft-head').replaceAll('fj-head-mask','family-head-mask');
  }
  function render(asset,welcome=false) {
    if (welcome) return renderWelcome(asset);
    const src = asset(image);
    function mask(id,x,y,rx,ry,gradient) {
      return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-36" y="-36" width="1194" height="1474"><ellipse cx="' +
        x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="url(#'+gradient+')"/></mask>';
    }
    const defs = people.map(p=>{
      const [x,y,rx,ry] = seats[p.id];
      return mask('fj-head-mask-'+p.id,p.x,p.y,p.rx,p.ry,'fj-soft-head')+
        mask('fj-seat-mask-'+p.id,x,y,rx,ry,'fj-soft-seat');
    }).join('');
    const children = people.map(p=>{
      const s=seats[p.id];
      return '<g class="fj-scene-child fj-scene-child--'+p.id+'" style="transform-origin:'+s[4]+'px '+s[5]+'px">'+
        '<g mask="url(#fj-seat-mask-'+p.id+')">'+svgImage(src)+'</g>'+
        '<g mask="url(#fj-head-mask-'+p.id+')"><g class="fj-scene-head" style="transform-origin:'+p.x+'px '+p.pivotY+'px">'+
        svgImage(src)+'<g class="fj-scene-blink">'+
        p.eyes.map(d=>'<path d="'+d+'" fill="'+p.skin+'"/>').join('')+
        p.seams.map(d=>'<path d="'+d+'" fill="none" stroke="'+p.lash+'" stroke-width="1.8" stroke-linecap="round"/>').join('')+
        '</g></g></g></g>';
    }).join('');
    return '<figure class="fj-explore-scene" aria-hidden="true">'+
      '<svg viewBox="0 0 1122 1402" focusable="false" aria-hidden="true"><defs>'+
      '<radialGradient id="fj-soft-head"><stop offset=".66" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>'+
      '<radialGradient id="fj-soft-seat"><stop offset=".54" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>'+
      defs+'</defs>'+svgImage(src)+children+
      '<g class="fj-scene-mouth" transform="translate(568 449) rotate(14)">'+
      '<path data-feature="lips" fill="#5e2925" stroke="#a96456" stroke-width="2.6" stroke-linejoin="round"/>'+
      '<path data-feature="teeth" fill="#f4ddc0"/><path data-feature="tongue" fill="#ab5f58"/></g></svg></figure>';
  }
  function stop() {
    if (detach) detach();
    detach = null;
  }
  function play(player,path) {
    stop();
    const key = /^audio\/narrator\/([a-z-]+)\.mp3$/.exec(path)?.[1];
    const features = articulation[key];
    const scene = document.querySelector('.fj-explore-scene');
    const mouth = scene?.querySelector('.fj-scene-mouth');
    if (!features || !mouth) return;
    const lips = mouth.querySelector('[data-feature=lips]');
    const teeth = mouth.querySelector('[data-feature=teeth]');
    const tongue = mouth.querySelector('[data-feature=tongue]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0, opening=0, width=8, prior=-1;
    function still() {
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      prior=-1;
      opening=0;
      width=8;
      delete scene.dataset.speaking;
      mouth.style.removeProperty('opacity');
    }
    function sample(at,field) {
      if (at*2>=features.length) return 0;
      return parseInt(features[at*2+field],16) || 0;
    }
    function draw() {
      frame=0;
      if (player.paused || player.ended || !scene.isConnected) {still();return;}
      if (reduced.matches || document.body.classList.contains('reduce-motion')) {
        delete scene.dataset.speaking;
        mouth.style.removeProperty('opacity');
        prior=-1;
      } else {
        scene.dataset.speaking='true';
        const t=player.currentTime/.03, i=Math.max(0,Math.floor(t)), p=t-i;
        const target=sample(i,0)*(1-p)+sample(i+1,0)*p;
        const targetW=sample(i,1)*(1-p)+sample(i+1,1)*p;
        // Re-anchor after seeks or dropped frames; relax gently between adjacent audio frames.
        if (prior<0 || Math.abs(i-prior)>3) {opening=target;width=targetW;}
        else {
          opening+=(target-opening)*(target<1?.78:.73);
          width+=(targetW-width)*.57;
        }
        prior=i;
        const w=(24.5+width*.51).toFixed(2);
        const x=Number(w);
        const half=+(x*.51).toFixed(2);
        const arc=+(x*.73).toFixed(2);
        const h=+(3.2+opening*1.25).toFixed(2);
        const top=+(-2.7-opening*.44).toFixed(2);
        const tooth=+(h*.27).toFixed(2);
        lips.setAttribute('d','M'+(-x)+' -1 Q'+(-half)+' '+top+' 0 '+(top*.65)+' Q'+half+' '+top+' '+x+' -1 Q'+arc+' '+h+' 0 '+h+' Q'+(-arc)+' '+h+' '+(-x)+' -1Z');
        teeth.setAttribute('d','M'+(-x+3)+' -1 Q0 '+(top*.52)+' '+(x-3)+' -1 Q'+half+' '+tooth+' 0 '+tooth+' Q'+(-half)+' '+tooth+' '+(-x+3)+' -1Z');
        tongue.setAttribute('d','M'+(-half)+' '+(h-2)+' Q-1 '+(h*.48)+' '+half+' '+(h-2)+' Q0 '+(h+1)+' '+(-half)+' '+(h-2)+'Z');
        teeth.style.opacity=opening>2.7 ? String(Math.min(.85,(opening-2.7)*.31)) : '0';
        tongue.style.opacity=opening>5.2 ? String(Math.min(.64,(opening-5.2)*.21)) : '0';
        mouth.style.opacity=String(Math.min(.92,Math.max(0,(opening-.65)*.28)));
      }
      frame=requestAnimationFrame(draw);
    }
    function resume() {
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      prior=-1;
      if (!player.paused && !player.ended && !player.seeking) draw();
    }
    const events = {play:resume,playing:resume,pause:still,ended:still,emptied:still,seeking:still,seeked:resume};
    for (const [event,fn] of Object.entries(events)) player.addEventListener(event,fn);
    detach=()=>{
      for (const [event,fn] of Object.entries(events)) player.removeEventListener(event,fn);
      still();
    };
    resume();
  }
  return {render,play,stop};
})();
