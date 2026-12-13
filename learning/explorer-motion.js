/* Motion is local to the Explorer illustration; sound follows the existing question player. */
window.FractionExplorerScene = (() => {
  // 20 ms frames from the eight recordings: speech aperture and vowel rounding.
  const articulation = Object.freeze({"diagnostic-equal-lamia": "0000000000000000000101050510182745498768b276976b4e4c1c2f112324305e52ab7bd396b59c799668979aa6d6b9edbfd7ae9b865456232e1215220b500a78117b206b31593b41392a2f1c23151b14171516151616181a1a1d1e1f22252a2d37394d5a6d9b90d2abdfb1c29e887b54604d5e7976b394d0a5c19d937f6255472e3f14460b4a0d3d1630212d2c2d38374a57648883b59cd1a6df9be17fd85cc73abb1fc10dcd04d002c906bc12af2aa947a65c845b4347142d071a0e0f170a120608040202000100000000000000000000000000000000000002000a0018012901390245024e0351044e044c0653095d0e50122b1815232b3c7167c19cf0cbfde9fff7fffbfff8fdebefd3beb0728c4a74626b946aa662834d493428203b135a0b4c0625030d0208030f06170c1d14221b241f221f1c1d171c191c211e221e1e1f19211b2a273e4c5d8982c3a0dbaccfa2a38762622a40102a11282b3f6a65b58ad69bb4916c75315c26574f6b978fd1b2e5cadfd2d4cec8c2b8af9e99827f67664a4f2e3f203d334d706dbb90dda0bf96747733582a494e4e6d5e71728185ad93c0969e87676b3b4c25341b24171d171b191e1e262934424767587e60705b494d283f2b3a4d3f694461403e311f1d111013112c255e4a997ac7a2d8b8cfb8b3aa90957a7e6c6a5359365035555e669378a3808e7764603a441f2d141d1114100f0d0c090a0508050708070b060705020300020001000000000000", "diagnostic-unit-lamia": "00000000000200060211102942519485d9b7f7dcfeeefef1f8e8e3d7bfc5b3bfd2c9f2dafae4f1e3dbd8c0cbaec3b5c5d1cde2d6e1dbe1dae2cfd1b7a3936667313e17231f163f15541d4f283b302735363c7143a945bc42b740a141713f3736182a1b29343b6a60ad89d1a4c4ab9ea385978a8b9a7e926b695239391c2510160a0d050a050d121526203629382c2e2922201c151e0c240628083414542a7442764f574b323c1f2e1c28202b2c3647456155636365728880ad86a77a795b4537211f151c2a2b5a43825371513a3f1f293e1b741f9539ae62d08de6b0e9c7e2d1dacdcfbcb49e7c763b4c132908140a0f1c1d4b3f906bc093c2a8afaba8a3ac94aa7e96617140482329101c0b231241256f3b9b4aad4ba23d8c2a6e18440b1c04060201010000000000000000000000000000000000000000000000000000000000000000000000000000000100020109071922386364b28edaa5cca0968250561b2d0613020804080a0d1415201d2b232f242a1f2c183b17471f5a2d70386938432c1c1c080e020600020000000000000000", "diagnostic-terms-lamia": "000000000000000000000100020006000a000c000a00060105010a020d030806040e0d2236478379ceadf4d5fdebfcf4f5f6f0f5f5f4faf1f8e6edccd6a5ac798558834c9e53ac5f8c67566b4a757f87c099d09ca089576a2f4e323d3c34332d2325191e1519131a1324203a4a5f908ccfb7f1d7fce8fbe8eedad1bfa39a687432582050485e9573bd7c9c6e5c4e312c19130a080306050c161c3e3270477e4d5c41393034305d4ba677d99ad4a0a08a66684e4f594d7360957ab08da6917b8f6e919c9ac89ebc928174434c1f291514260f4a18612968386a3d59343323131304080203070311051b071d081a061e032801280019000900020000000000000000000000000000000000000000000000000000010103070a1d143b1e431f2b18130e0909080d0f1d273a5e64a292d3b9edd0f4d3e6c1c0a1887c51582a3b1a281b1d21192d1b3f22462d3c383f4156455b413e331c230a170a141a1d362b4a3946423b4b4d5670607d6673616253463d2429101e15243a386f4f895a7251423a1820050e01040001000000000000000000000000", "diagnostic-representation-lamia": "00000000000000010004020c10214044916cd081df74d04cbb24990d62062a0c131d2c3d726ac298e9b7ddc1b4bc98b6a7b6cdb8d9b3b4a0768a557f7587b597d39cb1896463253a0d1c090e0c0d12161b282e435b699b94d1bbeed8f6e9f4eef3ebf1dedacaa5b479a78facc9bbe7cbdfd1cbcec3c8c8bfbeb39da887a39da3c1a3c296917a4c541c300916040a0a091a15312d52508079a9a0cfbcebc9e8c0bda0757237461f2b26293c3f6665a28fcab2d7cbdfd7e8d9eacbdbaeb085705a35381622171d342a6744985f9b69695e394d394666519562936965603e4d303d2e343634583b934eca6ce494e9bae8d2e8d9eacfeebbeea4dc96b792a79ac5a9e2b8debfcbb8b0a4828b5877556f846dc567e259cd4aa8439d44a84ba151754e404227302821271b241a221c1e1d191e18221e2f32465c67948cbeb1d9ceeee2faecf8eeece9dce3d6dedddae3d3d5c5b9ae988d7368494823371a3c3f547e77b298cdabc7a9a8908c67843b7e1c6e105f186830864d9d5b92536e3b43211c1007070103000100000000000000000000", "diagnostic-compare-question": "0000000000000000000000020108091628316358a77fd697de9acc94cb97e1abf1c7f2deefe9ececebedededf3ebf7e1e8cab3a86e80495c3f3e3126261422092107231034296654ac89dbb7e9d6ede4f2e4eed8d6bea59a6072305535495e4f7d5b7f60655941492c39242f242f2a373c495d61837a9e90aa9faca5aba4aa9b9b8a727449634860746aa2739b6d65532e33151a14132a2056429073c7a2e4c1e2cacac4afb7a3aba1a2979d8ca09baac4b6debacdad9a91616e3a4e2a3624261e1b1a111a0a26093e135a267038673e39341121031201090708190b3112391d312b2e3d3e576e7ab49ee2b5e0b5b09f6e7e475f40483e382e29191b0d0f0e0816051b051d0520062305220519050b040303010302050a0b1f153822402a352c282921261e26202f34426858a463b857a83a951f8510690d3f12211e2f37725fc08ae0a7c4ad9ba2948e8c746e525c2f51153c0827061e102728524f967bc6a0c7b6b9c1c4c5d7c4d2b9b4a28581505d2940263142366852967fc7aeead4f9eafef5fef4fce8ebd0b4b16a985c91979ed3b0dcbabab79ab0a0a9baa2b0947d7e4e69455b5855654f5442332f1a1c0e0e06070206060c1a1a412d5e3f574c41584c6c8689c9a4e0adc29a94708541931dab0cbf0aba128f1c501f211a0f0f090706050c0b231c5137845495636e623e593d5b686f9d8fc8aedbc0d8c1c5b2aa969e76975a7141382d1d1d321558165621383542528576cc9aebb3e5b7caa4a67e88516f2c5316320b150505020101000000000000000000000000", "diagnostic-equivalent": "00000000000000000000000101050611202c5e58af8ee6bcf7d8eee1d8e0d0dce2d7eccacdad8884415718341120271c45234b2b3f2d2c26171a090e040706040b051007120c17121e18231d211f1e221e292738434d726496708e6b5c56273a132622223f315d4d8768a074866a4e502432141c1b1538226d47ab76cf9ecbb2b9b3aaada0a89ca9a6b2bec0d6d1e6def3e4f6dee3c6b49f776d45402923261c3e275f407f5c986c92666d4f40311d190d0a08050a0510071a09210a29083b064a0449033c032704100304020001000000000000000000000000000000000000000000010004020c0e1c3835764b89506041332819150f0f161a2e3354578480b2a6d6c5ead7eedbe5cfceb4a08f646d3c5a3b5e6b77b493d4a0ba967f763f4f142c041400070002000100000000000000000000000202060d0f321c702ba53ac44cd668de8edeb1ddc8ddcdd9c0c6a1ad739e42971d8b0a7f06790b71176424512c362a1f2214180d0f080a080d131e3a41826dc691d79cae886a612e380d19020900030001000000000000000000000000", "diagnostic-addition": "00000000000100020208101741308e4bbc58b84caa33a821aa28ac4abd76d391bd8d766d30440f25061a0d2232397552a45f9555633d3526221a371c5c29683957413a422f4344496a519154ae50bc4ebc53a656734f393e1a2d21243424342a2d34314650628f82c996cb928e74464c2a2d2f2130232d2b2d3635464f5d7a77b088d985d76d9e4b4f2d271d421f8433b751c167936a5162465d7e60bd62d157c743c134cc30cc37a23d5b3b2834252d3b2d45304032342f292920221b1c171812151014121518191c20202d2f4059568a658b655c55303c18250d150c101a183d2f7753ae78b4929b9e9ea2b1a2ab9e95958a8782736f5754393620241438186b2b9748a85f8564465a2e53505a8e67c56ce75ef641f622e70ece04b801ad00a0007f004f0021000800010000000000000000000000000000000000000000000000000000000000000000010003010a0a1d2e407772c5a6f0cef7e4f3ebf1e5e9d5c6be8ea87c999b90ac808b63593e49215517521f46334c485f596e666f6f70797f839f85c578d95acc36a81a81096203460129001000040000000000000000000000", "diagnostic-subtraction": "0000000000000000000100020205070b0f151b2330354b4b62667f86b0a9decaf5e3fcf1fef5fdeff4dcd4bc97915163213e15271e202c264031503a473e37454f568b6eb47ca6728453752f6e1864145b1c5028402d2c281c1e11160f141e1e45306e416e45413a1a2d1b2f4d47976abe87b091988b8e7771583f36191b080c020a041310273548756fb192c6a6bbaba4a39098858e88849075765c3c3d12230517101c382c5f3c5b42433a322b211c1211090b0f0c331465226c2c422a181c050e010602060f0e351d592b4d2f27260d18030c0105010204030d0b24215b4ba982e3b5f6d2efd7d5c8b1ad8c8e6b6d4b4e2b32111c040d00050002000000000000000000000000000000000000"});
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
    return '<figure class="fj-explore-scene" aria-hidden="true"><div style="position:relative">'+
      '<svg viewBox="0 0 1122 1402" focusable="false" aria-hidden="true"><defs>'+
      '<radialGradient id="fj-soft-head"><stop offset=".66" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>'+
      '<radialGradient id="fj-soft-seat"><stop offset=".54" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>'+
      defs+'</defs>'+svgImage(src)+children+
      '</svg><canvas class="fj-scene-mouth" width="192" height="168" style="position:absolute;pointer-events:none;left:45%;top:27.75%;width:10%;height:7%"></canvas></div></figure>';
  }

  // Inverse mesh in the original 640 x 800 portrait. Move the photographed
  // lips and chin around the fixed teeth, tapering displacement at the cheeks.
  function paint(data,out,open,round,weight) {
    const c=.948324, s=.317305;
    for(let j=0,m=0;j<168;j++) for(let i=0;i<192;i++,m+=4) {
      const dx=(i+.5)/3-33.5, dy=(j+.5)/3-24.25;
      let x=dx*c+dy*s, y=dy*c-dx*s;
      const edge=Math.max(0,1-(x/22)**2);
      const mask=edge*edge*Math.max(0,1-(y/24)**2);
      const u=x*(1+.32*round*mask);
      const f=Math.max(0,1-(u/17.7)**2);
      const top=.3+.64*f, base=top+3.95*f;
      const delta=(open*10.6-3.95)*f;
      const bottom=base+delta;
      let v=y, shade=0;
      if(y>=bottom) {
        v=y-(delta-.58*f*Math.max(0,1-open*4))*Math.max(0,1-(y-bottom)/16)**2;
      } else if(y>top && delta<0) {
        v=top+(y-top)*(base-top)/(bottom-top);
      } else if(y>base && delta>0) {
        v=base+.52*f;
        const t=(y-base)/delta;
        shade=Math.min(1,(y-base)*1.2,(bottom-y)*1.2)*(.79+.19*Math.cos(t*3));
      }
      const px=Math.max(0,Math.min(190.99,(33.5+u*c-v*s)*3-.5));
      const py=Math.max(0,Math.min(166.99,(24.25+u*s+v*c)*3-.5));
      const ix=px|0,iy=py|0,a=px-ix,b=py-iy;
      for(let k=0;k<3;k++){
        const n=(iy*192+ix)*4+k;
        const color=(data[n]*(1-a)+data[n+4]*a)*(1-b)+(data[n+768]*(1-a)+data[n+772]*a)*b;
        out[m+k]=color*(1-shade)+shade*(k===0?58:16);
      }
      out[m+3]=255*weight*Math.min(1,edge*4,Math.max(0,(25-Math.abs(y))/6));
    }
  }
  function portrait(canvas) {
    const ctx=canvas.getContext('2d');
    const img=new Image();
    let source,frame;
    img.onload=()=>{
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(img,288,222,64,56,0,0,192,168);
      source=ctx.getImageData(0,0,192,168).data;
      frame=ctx.createImageData(192,168);
    };
    img.src=canvas.closest('figure').querySelector('svg image').getAttribute('href');
    return (open,round,weight)=>{
      if(!source)return;
      paint(source,frame.data,open,round,weight);
      ctx.putImageData(frame,0,0);
      canvas.style.opacity='1';
    };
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
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pose=portrait(mouth);
    let frame=0;
    function still() {
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      delete scene.dataset.speaking;
      mouth.style.removeProperty('opacity');
    }
    function sample(at,field) {
      if(at<0 || at*4>=features.length)return 0;
      return parseInt(features.slice(at*4+field*2,at*4+field*2+2),16)/255;
    }
    function draw() {
      frame=0;
      if (player.paused || player.ended || !scene.isConnected) {still();return;}
      if (reduced.matches || document.body.classList.contains('reduce-motion')) {
        delete scene.dataset.speaking;
        mouth.style.removeProperty('opacity');
      } else {
        // Slight visual lead for speech onset. Absolute time also handles rate changes.
        const t=(player.currentTime+.035)/.02, i=Math.floor(t), p=t-i;
        const blend=field=>sample(i,field)*(1-p)+sample(i+1,field)*p;
        const open=blend(0),round=blend(1);
        const weight=Math.min(1,player.currentTime/.09,Math.max(0,(features.length*.005-player.currentTime)/.12));
        pose(open,round,weight);
        if(open>.06) scene.dataset.speaking='true';
        else delete scene.dataset.speaking;
      }
      frame=requestAnimationFrame(draw);
    }
    function resume() {
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      if (!player.paused && !player.ended && !player.seeking && player.readyState>=2) draw();
    }
    const events = {playing:resume,waiting:still,error:still,pause:still,ended:still,emptied:still,seeking:still,seeked:resume};
    for (const [event,fn] of Object.entries(events)) player.addEventListener(event,fn);
    detach=()=>{
      for (const [event,fn] of Object.entries(events)) player.removeEventListener(event,fn);
      still();
    };
    resume();
  }
  return {render,play,stop};
})();
