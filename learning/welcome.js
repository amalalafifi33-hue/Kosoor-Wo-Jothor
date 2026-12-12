window.WelcomeFamily = (()=>{
  const levels={"welcome-sequence.mp3": "07beec934438e8afeeffedcc8b60008fedccee87cddeeca46b977eea9760000000000000000000007fb66bffecaaa95fd3006dcbbca2002cdffbab5444dec308eccbccccab9024fdb69ca00aecdccddc9aabb9cddcacc209ecdc9afbcccdd74cecaabcaadeedc800010000000000000bafc5331acdd703dec8000de7323dfffbffdaa979ccc859eda8aea86200000000000000009fecbaa9cd61bdaa99994200bc98ab8658ffffffcc88a500009c889afd9005cdb76acdcccabbb95000bc6333dffffd2000000000000000000001efff9a72219dd802cfffba98acdddccdffe411aca9aa209c969cc79cc8000aed67debcdb9855eb32000cffefb9889980003deddcdfd300000000002fedfec508c947ccdffeefffe502bdeb208cbaabaabc6000fe8bcb94005c9323afffff5000000000002fdcedb10107d866af608dba4008d7225eff9dca9999a40ab703cdda003cb9aec920000000000dedefda0026dcc8dffffca59dca999aa978abcc7000000000eedeec900cb66bcdeeeeefffed76dcbcb769b988bcddbec502dc75322aa7789874000000000000000000122dd30bcba41cc75eecaea000edcc7459aab96acdd76cddcbabdc707b4445ca655ab9afebb9009cbcbabdb98710337edddb208dccbbbccd8029ec87bcb5000000000002ceeeefeb957cdedbaa989888406ddbdca2002000000000000decddca36dddaacdbbdb008ff58ba9cdcb44aa87cfdcb5018b900cc5445db9acba66adedb9986420000000000000007fe2634efdae63419998500000000000000001ffffffb6208fe3698ec528b9869dd96bdeff6ffffffffffe3208f96103c826fffc3224904bffcceea0289510495225abb97330000000000000000008bffec346ffefc37ff71afedc97acbaca432befffeafa13a78741059438aafffeabbca7bcefffacfe65326c501236ca520000000000000cdba8efffcb7520000000dfffff03fa33dfeffffffc9300000000119d79ffc00bf52ef508fd9a554cd909ea229b322ffffd95300000000000000adb14ab8bbdfffeeecbefd77cfffb1142ff001bffa08fffebf620960038862000000000000000000effdfbefa0369dbbba703cdbacff938dc4210000000000007b421a957623189765ad7df901ce76db0001fffffff312cfcdc864410000", "welcome.mp3": "07cefda34449f8bffffffddd9b60009ffecdef97ceeffda56b978eeb9860000000000000000000007fc77bffedbbb95fe3017edbcca2002deffbab6444eec309fdccccddbb9024feb7adb00afdddcdddabbbbaceddadd209fddd9bfcccddd74cedbaccbbeefec900010000000000000bbfc5442addd803dfc9000ee7333dfffbffeaba79ccc85afda8bfa8630000000000000000affdbbaade71ceaaa9a94200cda9bc8658ffffffcc98b500009d88aafea005ddb76adecddbbbca6001bc6443dffffe3100000000000000000001ffffab7322aee802dfffca98bdeeeddefff511adbaaa209da79cc8add8000bfd67dfcddba855eb42001dffffca999a80003dfeedefe300000000002feefec509d947dceffefffff502ceeb208dbbbbbbbd6000ff8bdca4005d9433bfffff5000000000002fedfec10108e977bf709dcb4008e7225fff9edba9aaa40ab703deda004cc9bfda30000000000efeffeb0037edc9effffdb6aedaaa9aa979bbdc8000000000ffefeda01cc66cddfffefffffe87ddcdb86aca89bceebed602ed76333ba778a985100000000000000000132dd30cdba41cd85efcbea000fdcd846aabb97adde76ceddcbcdc708c5445da655ababfebc9009dccbabdc99820338feedb208dccbbbdce9029ec87cdb5000000000002dfefefec957ddeebba999998407eecdcb2002000000000000dedeeda46dedabdecceb008ff58bbacedc44bb87cfedb5019b900cc5445ec9adca77aeeeb99865200000000000000", "name-narrator.mp3": "008c0201fe647d4000dd7200000000000000000affff429f6622af60a96887dffefc7117b88dfffeb009bb94000683147beffffcbeffed826a77887610000740024457410000000000000000", "a04b83aa4c55a61a6012.mp3": "0009ca97affeba7520000000afffff02eb22afdefffedc8400000000016b76efc007f70ae706dc8a541ac904ca207a411efffd843000000000000007ba509979abddedccaacec76aeeeb4032de1009dda03defd8e6207700168630000000000000000008ffceabeb0158baaa98009ca9aef934cb6200000000000006951188466121687558b8afa009c85ab2000cffffff5119dbbb854310000"};
  function render(){
    const family=FractionExplorerScene.render(p=>p,true);
    return `<div class="heritage-mascot family-welcome" aria-hidden="true">${family}
      <svg class="family-guide" viewBox="0 0 240 320" focusable="false">
        <image href="book/kasroon.webp" width="240" height="320"/>
        <g class="family-lids"><path fill="#ff9f28" d="M65 120Q63 93 83 94Q103 94 103 119L100 132L67 134Z M124 118Q122 86 141 88Q159 88 158 118L126 123Z"/>
        <path d="M68 115Q84 125 100 113M126 109Q140 119 156 105" stroke="#622416" stroke-width="3" fill="none"/></g>
        <g class="family-lips"><path fill="#ff9611" d="M94 126Q113 131 138 122Q136 162 116 161Q96 160 94 126"/>
        <g class="guide-jaw"><path fill="#541514" d="M98 131Q116 138 135 126Q130 156 116 156Q102 155 98 131"/><path fill="#fff3dc" d="M100 132Q113 137 133 128Q124 139 103 136"/><path fill="#eb6554" d="M105 148Q116 142 128 148Q117 162 105 148"/></g></g>
      </svg></div>`;
  }
  // 20 ms frames measured from each recorded voice. The two tracks encode
  // vowel energy and a low/high spectral ratio for lip rounding.
  const speech={"welcome-sequence.mp3":["013568aaa951011114ab758cdca999aaabcb98a83000027bcdc9779bca5467878adccb74346654459dca98764100000000000000000000000000000017cb7444589bcba977665447863000269b97767652000026789bda68a6311126acc941037988877789aa8666410017ccb8568996201389988889bccb97679a98667889baabb941037998886559a877778acb6348cdca767aba99bcdddcca720000000000000000000000001599cd9410001479bca62016aba85200028b841000168999768acda77986569abba743478865557bb9864200000000000000000000000016bec97899988886213897666656874100004ab97789a85333478abcbaaabaa9656631000002565200149cca5100158bb96458abcb88aa97779974200013785200014899accb841000000000000000000000000000000027abdec88841000369cb61002799aaaa9754569cccccca9999997310028ba8789851028ba7568ab9678aba6200015898544689779bba8653249ca510000016aba9acca8665568851000138cccbbaa9996300000000000000015bdcb99aa841049a74358a98889acca99abca510049a88641016aa977898767aa7200015a97568a975310024774100027bddcbba72000000000000000015cecb99aa7300000278520015862027bba8520013774100149bcca7acb97666678741169951014accb83001368998acca7410000000000000029ddba99aa84101138bba86788999ab986449cca87766788765456899a97310000000000016cedcaaaa951028b95458aa88889ccba99accca6436ab98778655788654568abccbbcca51028bc953200026874334678764100000000000000000000000000000028ca4127ba8653139cb7447aca78aa610027cca87643358988a975579bbcb644799987789abcb8301686211127a9533335665579bcbaa73002688777778acba977520000125acabbb951015898777778aa876310039ba9657aba7410000000000000000038ba98789bcba64358aa999988876667766531016bcb99aa973000010000000000000000028cda8889975348cccb9769bca8acb720039dd855566668bccb842356654469bccb95100145652015ab8432249cb989aba755679bcba98765544321000000000000000000000015bec6332014adb87884100014677653100000000000000000000000029cba99beda531004cfd6210028b95211576554359ba85457899bcc89effffedeffeffeb8310028dc6310002784226beefd731101463115aeecaabccc94102675210135641001478777653210000000000000000000000000013568bcb97411258a9acda535beea5239dca9a975567899766531003789acdec99db6213654553100014641134569deeeeb76778886666788789a89beeb62000039a610000125aa853100000000000000000014ac9765569acdc9754321000000000028bb9aaa96114884101589889aabbaa9765310000000000000016aa645898730037962149a61015888797422257973115764112454100169999aa86432100000000000000000000269a721489878aa87779dda8888778acb7557acb9875210124ab7200147acb72039ba98756753102684100147875320000000000000000000000000028ba989978bdb5112469a97799985113677666688863125898420110000000000000000026851002797444310001587655567654588510037863356631000148998889986200026887776544433100000000","3aefffd9aba300001236cffffffffffffc510028b51004ceeefffffffffffffffffebbeffffffffffffd98cefc3000111000000000000000000000000135755aefffffffffffffffffc4003cfffffffffc51016dffffffffea30003cffffd75cfffffffffffffffffd723cfd6222127dc45cfffffffffd88dffffffffffffffebbefc54aefffffffffffffffffffeb766657dfe98ceedcdefffffd6101210000000000000000003cffffc500003cffffffc33cfffffc3026dffd51003cffffffffffffc510000015cfffffffffffffe930000000000000000000000000003aeefffea559efffc7cfffffffffffc3000048300016dffffffffffffffffffffffffc300138dfc30027dfffc4003cfc4000000139efffffffffffc3004cffd61003cffffffffc300000000000000000000000000000003cfffffffe92003cfffffc429efffffffffffffffdbdfffffffffc3003cfffffeffc337300000028effffffc3003cfffffffffffffffffffffebba3000014cffffffedeffffe94452001476432248dfffc4000000000000016dffffffffffc7cc5247535cfffffffffffffffc416dffffc303cffffffffffffffc3003cffffffffffc3026dffc40003cfffffffd620000000000000016dfffffffffc300016dfc3003cffc33cffffe9215cffd6103cffffffffffffffffffe96cffd7115cffffc303cfffd8456bed610000000000004cffffffffffe92014778dfffffffffffffffffffffffffc877327a756aefea300000000026decbeffffffc56a51132137dffffffffffffffffc7cfedefd61000014646b9657cfffedeb33bbadfc30000001100122333452000000000000000000000000000003cfffb6beffffd89effffffffffffffc427dfffffea3015cffc300000015beffffffffffffebcec54a720000147dffffffffffffffffffea34cfffffffffd86459c72028dffffffffffc44cffffffffffffffd7204ce820000038b7200000000000000003beffffffffffffffffffffffedeffd98beffd75cfffffffffc40000000000000000000003cedeffffffffeec7559dffffffffffc54cffffffffffffffedefffffffffffffffffc424cfffe96cffffffffffffffffffffeb7aefffffffffffffffc40000000000000000017dffffc31213bceffffea6227dd6101210000000000000000000000003bdefffc416bded82114751003acdd613bcbed72389aeffffffeccefc73210000027dfdcb410134200000003cffdab96313bb3003cffb6a93245543226b835cfc42523cfd8513cffffffe821113442110001100000000000003cffc89efffe96cedeffeffc43338ca65200002aefffecdfffffea46dffffffd9557dc7adefffd878649a4128efeb752004cfffd9ada3000000014651159433225312100000000000000010000011001000000139eeddeffffedefffffc300000000016dfffffffc59ee9203cfffffffffffffffe9200000000000003abbefffffe835cfffc34cfc403cfffeb82003cfffea6cffd7426dc3003cfffffffc521000000000000000000003cffefc785100003cffffffffffffffd61000027dfffc4347cdefffc33cfebdfc46dfffffffea3028dffc328efb4100000000000000000000000000017dffffffffeccec4210016dfffc88a79efffffffffffffffffc534410000001100000003cecec3028abeffd71004cd71004befffffffc43cffffffffc51398cffffffffffc3004cfffffffffd84100000000"],"welcome.mp3":["013578abba61011114ac768cdcba9aabbbcca9a83000027bddc9779cda5468888bddcb84346654459dca98764100000000000000000000000000000027cb854468abccb98777644786300026aba8777652000036789cda69a7311126bdc941037998888889ba8766410027cdb856899620148998888abcdca7689aa866788abaabb941038aa988756ab878888acb6348cdda778abb99cddeedca720000000000000000000000001599dd941000158accb72016acb86300038b941000169999868acdb77996579bbba743479875558cb9864200000000000000000000000026ced989aa998886214898666666874100004ac9878aa95433479acccaabbbb965663100000257520014adda5100159cb96458abcb99bb97789975200014796200014899accb841000000000000000000000000000000027abdec8984100037adc61002799aaaa9755679dddddcba999997310028ca8789951028ba8668ab9689bca720001589864468988acca8653349ca510000016bcbabddb8765568851000249cdccbba9996300000000000000015cedcaaba94104aa74358ba8889bdcb99acda51014aa98741016bb977899778ab7200016aa7679aa75310024785100027cddcbba72000000000000000015cedb99aa7300000278520016862027bca8520013775100149ccca8bdca776667884126a961014bddc93001378999bddb8410000000000000029edca99ab94101238ccb96789999ab986459ccb8777779986545689aaa7410000000000017dedcbabb951028b95458bb9888acdca99acdcb7436aba8888755798755568acddccddb61028cc953200137974334688764200000000000000000000000000000029ca4128ba8753139cb7447bdb79ba620027dda88643468989aa7667abccb74579a988789accb8301696211137b9543335666679cdbba73002688877789bccb988620000126bcbbcb951015898887778bb98741003abb9668aba8410000000000000000038cb98889bcca74358aa99a998876677776541016bdcaabaa73000010000000000000000028ddb989aa85348cddc9779cdb8bcb82003aed955566668bccc942367654569cdcba6100146653115ab8433249cb989bca765679bccba977654432100000000000000000000000","3aefffd9aba300001236cffffffffffffc510028b51004ceeefffffffffffffffffebbeffffffffffffd98cefc3000111000000000000000000000000135755aefffffffffffffffffc5003cfffffffffc51016dffffffffeb30003cffffd75cfffffffffffffffffd723cfd6222128dc45cfffffffffd88dffffffffffffffebbefc54aefffffffffffffffffffeb766657dfea8ceedcddfffffd6101210000000000000000003cffffc400003cffffffc33cfffffc3026dffc51003cffffffffffffc510000015cfffffffffffffe930000000000000000000000000003aeefffea559efffc7cfffffffffffc3000048300016dffffffffffffffffffffffffc300137dfc30017dfffc4003cfc4000000139efffffffffffc3004cffd61003cffffffffc300000000000000000000000000000003cfffffffe92003cfffffc429efffffffffffffffdbdfffffffffc3003cfffffeffc337300000028effffffc3003cfffffffffffffffffffffebba3000014cffffffedeffffe94452001476432248dfffc4000000000000016dffffffffffc7cc5247535cfffffffffffffffc416dffffc303cffffffffffffffc3003cffffffffffc3026dffc40003cfffffffd620000000000000016dfffffffffc300016dfc3003cffc33cffffe9215cffd6103cffffffffffffffffffe96cffd7115cffffc303cfffd8456bed610000000000004cffffffffffe92014778dfffffffffffffffffffffffffc977327a767aefea300000000026decbeffffffc56a51132137dffffffffffffffffc7cfedefd61000014646ba657cfffedeb33bbadfc30000001100122333452000000000000000000000000000003cfffb6beffffd89effffffffffffffc427dfffffea3015cffc300000015beffffffffffffebcec54a720000148dffffffffffffffffffea34cfffffffffd85459c72028dffffffffffc44cffffffffffffffd7204ce820000038b7200000000000000003beffffffffffffffffffffffedeffd98beffd75cfefffffffc40000000000000000000003cedeffffffffeec7559dffffffffffc54cffffffffffffffedefffffffffffffffffc424cfffe96cffffffffffffffffffffeb7aefffffffffffffffc40000000000000000000"],"name-narrator.mp3":["0001563000013785333575100002797520000000000000000000000000137999985101575332102786203775566445788887775200025544468998899510135666421000024310013469a999998766789998764225664455555420000001552000011223532100000000000000000000000000","0003cffc3003cfffebeffd71149efd89da4100000000000000000000003cfffffffc33cfffe9203cffd78a4017dfffffffffffd51017dfedefffffffffc33cffffe820014bb40015cfffffffffffffffffffffc300000028ed8441000012111000000000000000000000000000000000000000"],"razan-instructions.mp3":["015bec6332014adb87884100014677653100000000000000000000000029cba99beda531004cfd6210028b95211576554359ba85457899bcc89effffedeffeffeb8310028dc6310002784226beefd731101463115aeecaabccc94102675210135641001478777653210000000000000000000000000013568bcb97411258a9acda535beea5239dca9a975567899766531003789acdec99db6213654553100014641134569deeeeb76778886666788789a89beeb62000039a610000125aa853100000000000000","17dffffc31213bceffffea6227dd6101210000000000000000000000003bdefffc416bded82114751003acdd613bcbed72389aeffffffeccefc73210000027dfdcb410134200000003cffdab96313bb3003cffb6a93245543226b835cfc42523cfd8513cffffffe821113442110001100000000000003cffc89efffe96cedeffeffc43338ca65200002aefffecdfffffea46dffffffd9557dc7adefffd878649a4128efeb752004cfffd9ada30000000146511594332253121000000000000000100000110010"]};
  function pose(node,open,round){
    // Coordinates in original photo pixels after correcting the head tilt.
    // Keep the natural upper lip and teeth. The corners never move.
    const depth=4.7+open*(5.25-.75*round);
    const span=10.8-round*open*4.2;
    const upper='M-17.2 0 Q-12 3.7 -6 4 Q0 5.3 6 4 Q12 3.5 17.4 0';
    const lower='M-17.2 0 C-12 2 -'+span+' '+depth+' 0 '+depth+' S12 2 17.4 0';
    node.children[0].setAttribute('d',upper+' C12 2 '+span+' '+depth+' 0 '+depth+' S-12 2 -17.2 0Z');
    node.children[1].setAttribute('d','M-5.2 '+(depth-.36)+' Q0 '+(depth-3.3*open)+' 5.2 '+(depth-.36)+' Q0 '+(depth+.24)+' -5.2 '+(depth-.36)+'Z');
    node.children[2].setAttribute('d',lower);
    node.style.opacity=String(Math.min(1,open*6));
  }
  function gestures(img){
    const joints=[[575,391,127,150,575,487],[559,793,130,89,463,742],[347,982,102,112,317,890],[789,973,106,116,842,889],[214,1114,98,98,147,1057],[965,1099,97,100,1043,1044]];
    return joints.map(([x,y,w,h,px,py],i)=>`
      <mask id="fam-j${i}" maskUnits="userSpaceOnUse" x="${x-w}" y="${y-h}" width="${2*w}" height="${2*h}"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#fj-soft-head)"/></mask>
      <g mask="url(#fam-j${i})"><g class="family-joint${i===0?' grandma-head':i===1?' grandma-hands':''}" style="transform-origin:${px}px ${py}px;animation-duration:${7.2+i*.81}s;animation-delay:-${i*2.39}s">${img}
      ${i?'':`<g class="family-lids"><path fill="#e89971" d="M539 369Q558 365 569 385L545 382Z M597 389Q611 384 623 403L598 401Z"/><path d="M540 374Q551 384 568 383 M597 393Q608 403 622 398" stroke="#622e24" fill="none" stroke-width="3"/></g>
      <defs>
        <linearGradient id="smile-depth" x2="0" y2="1"><stop stop-color="#411411"/><stop offset="1" stop-color="#852f29"/></linearGradient>
        <linearGradient id="smile-rim"><stop stop-color="#8c3928" stop-opacity="0"/><stop offset=".26" stop-color="#bb5f4b"/><stop offset=".55" stop-color="#eb9076"/><stop offset=".78" stop-color="#c95749"/><stop offset="1" stop-color="#923428" stop-opacity="0"/></linearGradient>
      </defs>
      <g transform="scale(1.753125 1.7525) translate(321.5 246.25) rotate(18.5)">
        <g class="granny-jaw"><path fill="url(#smile-depth)"/><path fill="#b15952"/><path fill="none" stroke="url(#smile-rim)" stroke-width="1.65"/></g>
      </g>`}
      </g></g>`).join('');
  }
  // Match the chapter cuts of the existing continuous welcome recording.
  const welcomeCuts = [33.00263, 40.94385];
  const separateInstructions = new Set(['name-narrator.mp3','razan-instructions.mp3']);
  const mediaPaths = ['audio/journey/welcome-sequence.mp3','audio/journey/welcome.mp3',
    'audio/journey/name-narrator.mp3','audio/journey/razan-instructions.mp3','media/a04b83aa4c55a61a6012.mp3'];
  function mediaKey(player) {
    const source = player.currentSrc || player.src || '';
    const exported = mediaPaths.find(path=>window.BOOK_FILES?.[path]===source);
    return (exported || source).split(/[?#]/,1)[0].split('/').pop();
  }
  function speaker(key,time) {
    if (key==='welcome-sequence.mp3')
      return time<welcomeCuts[0] ? 'grandma' : time<welcomeCuts[1] ? 'salma' : 'guide';
    if (key==='welcome.mp3') return 'grandma';
    if (separateInstructions.has(key)) return 'salma';
    if (key==='a04b83aa4c55a61a6012.mp3') return 'guide';
    return '';
  }
  // These coordinates stay attached to Salma's moving head in the family image.
  function salmaMouth() {
    return '<g transform="scale(1.753125 1.7525) translate(545 438) rotate(22)">' +
      '<g class="salma-jaw"><path fill="#633025" stroke="#a8644d" stroke-width=".65"/>' +
      '<path fill="#a95147"/><path fill="#fff0d5"/></g></g>';
  }
  function poseSalma(node,open,round) {
    const depth=2.7+open*(3.2-.65*round);
    const width=7.8-round*open*2.4;
    node.children[0].setAttribute('d','M-12 0 Q-7 2.6 0 2.35 Q7 2.6 12 0 C8 2 '+width+' '+depth+' 0 '+depth+' S-8 2 -12 0Z');
    node.children[1].setAttribute('d','M-4.7 '+(depth-.45)+' Q0 '+(depth-2*open)+' 4.7 '+(depth-.45)+' Q0 '+(depth+.1)+' -4.7 '+(depth-.45)+'Z');
    node.children[2].setAttribute('d','M-9 1.4 Q0 3.1 9 1.4 Q5 3.5 0 3.42 Q-5 3.5 -9 1.4Z');
    node.style.opacity=String(Math.min(.98,open*5.8));
  }
  const sampleTrack=(row,t,rate)=>{
    const position=t*rate, n=Math.floor(position), x=position-n;
    return ((1-x)*(parseInt(row[n]||'0',16)||0)+x*(parseInt(row[n+1]||'0',16)||0))/15;
  };
  // Short speaking gestures at phrase accents in the existing Lamia recording.
  // Columns: start, duration, horizontal and vertical displacement, tilt.
  const nods = [
    [.22,1.48,1,6,2.3], [3.55,1.62,-3,-1,-1.9], [7.14,1.78,1,5,2.6],
    [9.63,1.8,3,3,1.65], [13.12,1.91,-2,5,-2.8], [16.0,1.84,2,5,1.35],
    [19.66,1.78,-3,2,-2.05], [21.74,1.61,2,5,2.45], [25.24,1.71,-2,3,-1.55],
    [27.78,1.82,2,5,2.45], [30.67,1.72,-1,4,-1.6]
  ];
  const handGestures = [
    [.62,1.83,5,-8,-1.05], [4.63,1.8,-4,-7,-2.7], [9.22,2.15,4,-10,-1.38],
    [13.56,2.22,-4,-6,-2.5], [16.97,1.95,4,-8,-.9], [21.15,2.4,5,-10,-1.78],
    [25.21,1.88,-4,-7,-2.54], [30.17,2.10,4,-7,-1.65]
  ];
  function gestureAt(node,t,cues,scale){
    if(!node)return;
    const cue=cues.find(([start,duration])=>t>start&&t<start+duration);
    if(!cue){node.style.removeProperty('transform');return;}
    const [start,duration,x,y,tilt]=cue;
    const phase=(t-start)/duration;
    const ease=u=>u*u*(3-2*u);
    const rise = phase < .42 ? ease(phase/.42) : phase > .60 ? ease((1-phase)/.40) : 1;
    const strength=rise*scale;
    node.style.transform='translate('+(x*strength).toFixed(2)+'px,'+(y*strength).toFixed(2)+
      'px) rotate('+(tilt*strength).toFixed(2)+'deg)';
  }
  // Anticipate Salma's first words during the short gap after Grandma.
  // This is a visual turn only; playback and each speaker cut stay unchanged.
  const smoothStep = x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
  function salmaTurn(node,key,t,duration,quiet){
    if(!node)return;
    const continuous=key==='welcome-sequence.mp3';
    if(!continuous&&!separateInstructions.has(key)){
      node.style.removeProperty('transform');
      return;
    }
    const start=continuous?welcomeCuts[0]:0;
    const end=continuous?welcomeCuts[1]:(Number.isFinite(duration)?duration:8);
    const lead=continuous ? .74 : 0;
    const approach=smoothStep((t-start+lead)/(continuous ? .70 : .50));
    const settle=continuous?1-smoothStep((t-end)/.71):1-smoothStep((t-end+.34)/.34);
    const turned=approach*settle;
    if(turned<.003){node.style.removeProperty('transform');return;}
    const since=Math.max(0,t-start);
    const nod=Math.sin(Math.PI*smoothStep((since-2.07)/1.2))*.76+
      Math.sin(Math.PI*smoothStep((since-5.20)/1.45))*.90;
    const strength=turned*(quiet ? .84 : 1);
    const x=(10.5*strength).toFixed(2), y=((3.25+nod*3.4)*strength).toFixed(2);
    const tilt=((4.9-nod*2.2)*strength).toFixed(2), yaw=(-2.5*strength).toFixed(2);
    node.style.transform='translate('+x+'px,'+y+'px) rotate('+tilt+'deg) skewX('+yaw+'deg) scaleX('+
      (1+.035*strength).toFixed(4)+')';
  }
  function bind(...players){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let active=null, stop=()=>{};
    for(const player of players) {
      for(const event of ['pause','ended','emptied']) {
        player.addEventListener(event,()=>{if(active===player)stop();});
      }
      player.addEventListener('playing',()=>{
        const key=mediaKey(player);
        const scene=document.querySelector('.family-welcome');
        if(!scene||!speaker(key,0))return;
        const jaws={grandma:scene.querySelector('.granny-jaw'),salma:scene.querySelector('.salma-jaw'),guide:scene.querySelector('.guide-jaw')};
        const lips=scene.querySelector('.family-lips');
        const grandmaHead=scene.querySelector('.grandma-head'), grandmaHands=scene.querySelector('.grandma-hands');
        const salmaHead=scene.querySelector('.salma-address');
        if(!Object.values(jaws).every(Boolean)||!lips)return;
        stop();
        active=player;
        let frame=0, lastSpeaker='';
        function clearMouths(){
          for(const jaw of Object.values(jaws))jaw.removeAttribute('style');
          lips.removeAttribute('style');
          grandmaHead?.style.removeProperty('transform');
          grandmaHands?.style.removeProperty('transform');
          salmaHead?.style.removeProperty('transform');
          delete scene.dataset.voice;
          lastSpeaker='';
        }
        stop=()=>{
          cancelAnimationFrame(frame);
          clearMouths();
          active=null;
        };
        function tick(){
          if(!scene.isConnected||player.paused||player.ended||document.body.classList.contains('fj-overlay-activity'))return stop();
          const t=player.currentTime;
          const role=speaker(key,t);
          const silent=reduced.matches||document.body.classList.contains('reduce-motion');
          if(silent) {if(lastSpeaker)clearMouths();}
          else {
            if(lastSpeaker!==role) {
              clearMouths();
              scene.dataset.voice=role;
              lastSpeaker=role;
            }
            const quiet=document.body.classList.contains('calm-journey');
            salmaTurn(salmaHead,key,t,player.duration,quiet);
            const poseData=speech[key];
            const voiceLevels=levels[key];
            const rhythm=voiceLevels ? sampleTrack(voiceLevels,t,100/3) : 0;
            if(role==='guide'){
              lips.style.opacity='1';
              jaws.guide.style.opacity='1';
              jaws.guide.style.transform='scale('+(1-.08*rhythm)+','+(.12+rhythm*1.04)+')';
            } else {
              const open=poseData?sampleTrack(poseData[0],t,50):rhythm;
              const round=poseData?sampleTrack(poseData[1],t,50):.4;
              if(role==='grandma'){
                pose(jaws.grandma,open,round);
                gestureAt(grandmaHead,t,nods,quiet ? .82 : 1);
                gestureAt(grandmaHands,t,handGestures,quiet ? .81 : 1);
              } else poseSalma(jaws.salma,open,round);
            }
          }
          frame=requestAnimationFrame(tick);
        }
        tick();
      });
    }
  }
  return {render,gestures,bind,salmaMouth};
})();
