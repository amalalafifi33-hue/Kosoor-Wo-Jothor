/* Original vector collectibles; transparent, responsive, no external resources. */
window.RootsGiftArt=(()=>{let seq=0;const icon=(id)=>{
const ns='rg'+(++seq), g=n=>'url(#'+ns+n+')';
const grad=(n,st)=>'<linearGradient id="'+ns+n+'" x1="0" y1="0" x2=".8" y2="1">'+st.map(([t,c])=>'<stop offset="'+t+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
const path=(d,fill,stroke='',w=0)=>'<path d="'+d+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"':'')+'/>';
const E=(x,y,rx,ry,f,other='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" '+other+'/>';
const L=(d,c,w=2)=>path(d,'none',c,w);
const svg=(body)=>'<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 280 228"><defs>'+[
grad('gold',[[0,'#fff3a5'],[.35,'#fbc45a'],[.68,'#c67829'],[1,'#8b471f']]),
grad('green',[[0,'#c4dc84'],[.45,'#779544'],[1,'#2f573b']]),
grad('wood',[[0,'#f5c387'],[.4,'#ac5a36'],[1,'#5b2c29']]),
grad('fruit',[[0,'#ffe18a'],[.3,'#ffad3a'],[.72,'#eb6f13'],[1,'#a63b27']]),
grad('white',[[0,'#fff7e3'],[.68,'#f0d7ae'],[1,'#bf8b60']]),
grad('blue',[[0,'#81e0dc'],[.4,'#2996a5'],[1,'#23436e']]),
grad('red',[[0,'#fb705f'],[.5,'#bb2f4c'],[1,'#681b37']]),
grad('ink',[[0,'#6a5253'],[.35,'#372c34'],[1,'#211a23']]),
grad('purple',[[0,'#ba7395'],[.45,'#663a64'],[1,'#312946']])
].join('')+'</defs>'+E(140,194,85,10,'#3f2920','opacity=".12"')+E(140,194,62,6,'#3f2920','opacity=".11"')+body+'</svg>';
let art='';
if(id==='key'){
 const silhouette='M65 39C34 54 37 97 67 108C85 115 100 110 110 96L181 164L175 174L187 185L198 173L207 181L223 164L207 149L211 142L119 59C111 36 87 27 65 39Z M67 56C79 47 96 51 101 65C107 78 98 91 85 94C68 96 55 84 57 72C58 65 61 60 67 56Z';
 art='<g transform="translate(0,6)" fill-rule="evenodd">'+path(silhouette,'#774623','#5a3625',3)+'</g><g fill-rule="evenodd">'+path(silhouette,g('gold'),'#96571e',2)+'</g>'+L('M48 78C46 49 77 32 101 47M115 68L195 146M186 164L194 158','#ffdf83',4)+L('M76 105Q99 105 111 89L182 157','#935522',3)+E(87,44,7,2,'#fff4bd');
}
if(id==='olive'){
 art=L('M69 175Q126 139 167 91Q182 73 207 45','#693c28',9)+L('M69 170Q133 133 173 83Q182 72 206 46','#ca9157',3);
 const leaf=(x,y,a,s)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+path('M0 0Q6 -23 23 -32Q38 -41 69 -37Q58 -17 37 -5Q23 5 0 0Z',g('green'),'#3e6b45',2)+L('M2 0Q25 -16 60 -32','#dce2a7',1.6)+'</g>';
 art+=leaf(107,141,-92,.95)+leaf(129,123,1,1)+leaf(148,102,-89,.9)+leaf(161,90,0,.92)+leaf(182,65,-69,.78)+leaf(195,54,4,.7)+leaf(96,154,10,.72);
 [[118,142,-25,'purple'],[145,147,21,'green'],[158,126,35,'purple']].forEach(([x,y,rot,c])=>{art+='<g transform="translate('+x+' '+y+') rotate('+rot+')">'+L('M0 0L0-19','#84533a',3)+E(0,5,12,17,g(c),'stroke="#394536" stroke-width="1.3"')+E(-4,0,3,7,'#fff2ca','opacity=".36"')+'</g>';});
}
if(id==='orange'){
 art=L('M139 65Q147 46 157 41','#674531',8)+path('M151 54Q166 22 216 28Q204 60 151 54Z',g('green'),'#46693d',2)+L('M152 54Q175 45 209 32','#d5e694',2);
 art+=path('M135 62C80 51 54 84 55 120C55 160 83 187 130 188C184 192 220 167 221 122C222 84 193 57 153 62Z',g('fruit'),'#b45422',2.5)+E(143,67,21,5,'#aa651f','opacity=".65"')+L('M75 103Q88 77 115 76','#ffe4a7',7)+L('M73 114l-1 5','#ffe4a7',5);
 for(let i=0;i<38;i++){let a=i*2.39996,r=Math.sqrt(i/38);art+=E(139+72*Math.cos(a)*r,125+49*Math.sin(a)*r,1.45,1.3,i%3===0?'#ffe6ad':'#b94d1b','opacity=".27"');}
}
if(id==='soap'){
 art=path('M55 112L144 87L228 117L228 164Q226 175 214 179L133 197Q123 198 113 194L63 172Q55 168 55 157Z',g('white'),'#9a734c',2)+path('M55 111L140 90L227 116L227 133L132 158L56 130Z',g('blue'),'#506866',1.4)+path('M55 91Q55 86 64 81L141 54Q149 51 156 55L222 83Q231 87 226 93L223 121L130 147L57 119Z',g('white'),'#b48554',2)+path('M58 88L140 60Q148 57 156 60L220 86L129 113Z','#f7e7c2','#d8b082',2)+L('M59 96L129 122L223 94','#fff6dd',3)+path('M73 137L130 156L130 186L73 168Z','#e0bf8c','#b38457',1)+L('M140 173L214 153','#f7dcad',3)+L('M77 110L128 129L207 108','#b88a60',2)+path('M134 81L150 75L172 82L154 90Z','#bc9868','#b1865c',2)+L('M141 82L149 85L162 81','#ead7af',1);
}
if(id==='tatreez'){
 art=path('M64 45L198 34L226 167L214 185L84 198L55 66Z',g('ink'),'#442533',3)+path('M71 48L198 34L211 159L90 174L64 53Z',g('red'),'#67233c',2)+path('M74 53L196 42L207 154L88 167L67 57Z',g('ink'),'#ff9979',2)+L('M211 159L226 167L214 185L90 199L88 172','#873546',3);
 for(let row=0;row<14;row++)for(let col=0;col<16;col++){
 const x=77+col*7+row*.93, y=57+row*7-col*.59;
 const d=Math.abs(row-6.5)+Math.abs(col-7.5), border=row===0||row===13||col===0||col===15;
 if(border||Math.abs(d-5)<1||Math.abs(d-8)<1||((col===3||col===12)&&(row===3||row===10))||d<2)art+=L('M'+x+' '+y+'l4 4m0-4l-4 4',border?'#d3133c':d<2?'#ffd787':d>7?'#ff5967':'#e83963',1.8);
 }
}
if(id==='dome'){
 art=path('M49 132L88 117L193 117L231 132L231 163L193 183L88 183L49 163Z',g('white'),'#9a7454',2.3)+path('M55 103L88 90L193 90L224 104L224 147L193 166L87 166L55 147Z',g('blue'),'#284e67',2)+path('M86 93L196 93L196 168L86 168Z',g('blue'),'#2f6171',2)+path('M106 84L174 84L174 111L106 111Z',g('blue'),'#396471',2)+path('M101 85C102 56 122 43 136 31Q140 26 140 16Q142 28 146 31C159 43 178 55 180 85Q145 96 101 85Z',g('gold'),'#93611e',2.5)+L('M128 40Q115 53 115 77','#ffe895',5)+L('M103 86Q141 94 178 86','#e7b950',3)+L('M60 111L85 105M88 105H193M195 105L219 111M58 145L85 157M89 157H191M196 157L219 145','#f4ca78',2.8);
 for(let i=0;i<9;i++){let x=59+i*19,y=i===0||i===8?123:120;art+=path('M'+x+' '+(y+22)+'v-12q0-7 5-10q5 3 5 10v12Z',i===4?'#372d54':'#376e82','#e5c789',1.3);}
}
if(id==='ceramic'){
 art=E(141,162,85,29,g('blue'),'stroke="#225179" stroke-width="3"')+E(141,144,94,40,g('white'),'stroke="#366a81" stroke-width="4"')+E(141,142,85,33,g('blue'),'stroke="#247c9a" stroke-width="3"')+E(141,142,68,24,'#e6f5e1','stroke="#a3d4bd" stroke-width="2"')+E(141,142,55,19,'#eafdde','stroke="#2e7799" stroke-width="2"');
 for(let i=0;i<16;i++){let t=i*Math.PI/8,x=141+76*Math.cos(t),y=142+28*Math.sin(t);art+='<g transform="translate('+x+' '+y+') rotate('+((i*22.5)+90)+')">'+path('M-4 1Q-4 -5 0 -6Q5 -4 4 1L0 5Z','#dbf0b5','#094f70',1)+'</g>';}
 for(let i=0;i<8;i++)art+='<g transform="translate(141 142) scale(1 .47) rotate('+(i*45)+')">'+path('M0 -4C-13 -12 -9 -29 0 -35C9 -28 11 -13 0 -4Z',g('blue'),'#2d6792',1.4)+L('M0 -5V-29','#d4eee0',1.8)+'</g>';
 art+=E(141,142,7,3.6,'#ad5a41')+L('M68 132C87 117 118 114 140 114','#fffce3',3);
}
if(id==='wheat'){
 const stalk=(x,y,a,s)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+L('M0 0Q-2 -75 3 -147','#875c32',5)+L('M0 0Q-1 -74 3 -146','#dfac55',2)+[0,1,2,3,4].map((i)=>{const j=-91-i*11;return path('M1 '+j+'Q-18 '+(j-1)+' -19 '+(j-18)+'Q-5 '+(j-16)+' 1 '+j+'Z',g('gold'),'#a47035',1.3)+path('M1 '+(j-4)+'Q18 '+(j-5)+' 22 '+(j-23)+'Q7 '+(j-22)+' 1 '+(j-4)+'Z',g('gold'),'#a47035',1.3)+L('M-18 '+(j-18)+'l-4 -8M20 '+(j-22)+'l5 -8','#be8e4a',1);}).join('')+path('M3 -143Q-4 -151 4 -166Q12 -156 3 -143Z',g('gold'),'#a47035',1.2)+'</g>';
 art=stalk(125,189,-21,.83)+stalk(150,190,23,.83)+stalk(138,191,-1,.97)+L('M116 162Q132 171 155 161M116 169Q136 174 156 166','#8e4b33',6)+L('M118 160Q134 168 154 159M118 168Q137 173 154 165','#d88251',2);
}
if(id==='keffiyeh'){
 const outer='M68 42L184 34Q205 54 211 81L224 153Q223 165 202 168L180 195L78 174L57 94Z',inner='M75 47L183 40Q201 61 205 87L218 150Q217 160 195 163L177 188L83 168L63 92Z';
 art=path(outer,g('white'),'#725845',2)+'<defs><clipPath id="'+ns+'scarf">'+path(inner,'#fff')+'</clipPath><pattern id="'+ns+'net" width="16" height="17" patternUnits="userSpaceOnUse"><path d="M0 0Q6 6 8 9Q11 14 16 17M16 0Q10 6 8 9Q5 14 0 17M1 9L5 9M11 9L15 9" fill="none" stroke="#483737" stroke-width="1.7"/></pattern></defs>'+path(inner,g('white'))+'<g clip-path="'+g('scarf')+'"><g transform="rotate(-8 140 110)"><rect x="50" y="35" width="184" height="162" fill="'+g('net')+'" opacity=".7"/></g>'+L('M62 86Q116 92 163 81Q192 75 203 87M63 95Q114 101 164 89Q193 84 205 96M83 161Q143 170 177 180L197 153L216 151','#453837',5)+L('M59 103Q116 107 164 98Q194 93 207 103M79 149Q141 159 174 169L191 144L217 142','#875950',2)+'</g>';
 for(let i=0;i<16;i++){const x=79+i*6,y=174+i*1.3;art+=L('M'+x+' '+y+'q-2 6 1 11',i%2===0?'#604d3c':'#d3a776',1.8);}
 art+=L('M72 50Q117 44 175 42','#fff7e5',4);
}
if(id==='boat'){
 art=path('M42 169Q67 161 103 167Q138 173 166 164Q191 156 241 169Q251 173 246 182Q230 194 190 193Q154 190 130 195Q75 202 41 186Q25 180 42 169Z',g('blue'),'#437b84',2)+L('M45 181Q71 191 97 183M160 181Q182 169 220 179','#c1f5df',3)+path('M51 124Q93 131 114 126L226 108Q213 146 182 166Q144 186 88 171Q60 159 51 124Z',g('wood'),'#6d3e36',2.8)+path('M51 124Q117 108 185 106L226 108Q183 138 112 143Q75 142 51 124Z',g('white'),'#75483d',2)+path('M61 125Q102 115 182 112L210 111Q174 133 111 136Q83 137 61 125Z',g('wood'),'#713831',1.5)+L('M70 152Q126 168 205 129M81 161Q129 175 196 143','#dfa26c',2.2)+L('M140 125L131 45','#654734',5)+path('M129 50Q164 70 183 110Q156 100 134 120Z',g('white'),'#a66d49',2)+path('M125 53Q115 85 92 117Q110 120 130 115Z',g('red'),'#803848',2)+L('M130 50L150 60','#c24252',4)+L('M105 126L176 118','#eabd84',4);
}
return art?svg(art):'';
};return {icon};})();
