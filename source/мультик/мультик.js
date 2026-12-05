/* Optional, isolated 3D short. It never writes game progress or launches a shift. */
window.NightFilm = (() => {
  const story = NIGHT_FILM_STORY;
  let total=0; for(const s of story){s.start=total;total+=s.duration;}
  let world, cam, sets={}, first, second, defect, feedScene, feedCamera, feedTarget, feedRobot, door, monitor, energy, officeEntrySign, officeEntryDoor, hallOffice, hallExit, passingLight;
  let playedFx=new Set(), audioEvents=[];
  let active=false, paused=false, ended=false, t=0, lastShot='', cueKey='', muted=false, musicContext, nextBeat=0;
  const voice=new Audio(); voice.preload='auto'; voice.volume=.72;
  const style=document.createElement('style'); style.textContent=`
  #menu{justify-content:flex-start;overflow-y:auto} #menu>*{flex-shrink:0} body.night-film>:not(canvas):not(#nightFilm){visibility:hidden!important;pointer-events:none!important}
  #nightFilm{position:fixed;inset:0;z-index:200000;display:none;color:#f1f5ff;font-family:system-ui;touch-action:manipulation;background:linear-gradient(#050911ee,transparent 23%,transparent 64%,#050911f5)}
  #nightFilm header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;background:#050911bb}
  #nightFilm .film-title{font-size:clamp(13px,2.4vw,20px);font-weight:850} #nightFilm .film-tag{font-size:11px;color:#99aac5;letter-spacing:1px}
  #nightFilm button{font:700 14px system-ui;color:#eaf1ff;background:#172942;border:1px solid #6d8bab;border-radius:10px;padding:10px 14px;cursor:pointer;min-height:42px}
  #nightFilm footer{position:absolute;bottom:0;left:0;right:0;padding:12px max(16px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom));text-align:center}
  #filmCaption{min-height:65px;max-width:780px;margin:0 auto 10px;font-size:clamp(16px,2.5vw,25px);line-height:1.35;text-shadow:0 2px 4px #000;background:#07101bd9;border-radius:12px;padding:10px 16px}
  #filmSpeaker{font-size:12px;letter-spacing:1px;font-weight:900;margin-bottom:4px} #filmControls{display:flex;justify-content:center;align-items:center;gap:8px;max-width:900px;margin:auto}
  #filmSeek{min-width:50px;flex:1;accent-color:#7dd3fc} #filmTime{font:12px monospace;white-space:nowrap} #filmEnd{position:absolute;inset:30% 0 auto;text-align:center;display:none;text-shadow:0 3px 8px #000;font-size:clamp(24px,6vw,48px);font-weight:900}
  @media(max-height:500px){#nightFilm header{padding:5px 12px}#nightFilm footer{padding-top:4px}#filmCaption{min-height:40px;font-size:16px;padding:6px 12px;margin-bottom:4px}#nightFilm button{padding:6px 10px;min-height:36px}}
  `;document.head.append(style);
  const ui=document.createElement('section');ui.id='nightFilm';ui.setAttribute('aria-label','Мультик «Ночные покупки»');
  ui.innerHTML=`<header><div><div class="film-tag">НОЧНАЯ СМЕНА · ОТДЕЛЬНЫЙ МУЛЬТИК</div><div class="film-title" id="filmShot">Ночные покупки</div></div><button id="filmClose">В меню ✕</button></header><div id="filmEnd">ДРУЗЕЙ НЕ БРОСАЮТ<br><span style="font-size:18px">Ночные покупки · Конец</span></div><footer><div id="filmCaption"><div id="filmSpeaker"></div><span id="filmLine"></span></div><div id="filmControls"><button id="filmPause" aria-label="Пауза">Ⅱ</button><button id="filmReplay" aria-label="Смотреть сначала">↺</button><button id="filmMute" aria-label="Выключить звук">♪</button><input id="filmSeek" type="range" min="0" max="${total}" step=".1" value="0" aria-label="Позиция в мультике"><span id="filmTime"></span></div></footer>`;
  document.body.append(ui);
  const el=id=>document.getElementById(id);
  function box(parent,w,h,d,x,y,z,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.65}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function sign(parent,text,x,y,z,w=4,h=.7,color='#8ef3ff'){
    const c=document.createElement('canvas');c.width=768;c.height=160;const g=c.getContext('2d');g.fillStyle='#0c1726';g.fillRect(0,0,768,160);g.strokeStyle=color;g.lineWidth=7;g.strokeRect(8,8,752,144);g.fillStyle=color;g.font='bold 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,384,80,725);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);parent.add(m);return {mesh:m,canvas:c,texture:tex};
  }
  function stage(name){const g=new THREE.Group();sets[name]=g;world.add(g);return g;}
  function lamp(g,x,z){box(g,.1,4,.1,x,2,z,0x40516c);const bulb=box(g,.65,.14,.5,x,4,z,0xffdd9b);bulb.material.emissive.set(0xffcc88);bulb.material.emissiveIntensity=1.5;const l=new THREE.PointLight(0xffd49a,12,10,2);l.position.set(x,3.8,z);g.add(l);}
  function corridor(g){box(g,7,.2,38,0,-.12,0,0x26374a);for(const x of [-3.6,3.6]){box(g,.2,4,38,x,2,0,0x22334b);for(let z=-15;z<16;z+=5){box(g,.05,.09,3,x*.98,1.1,z,0x49b8cc);box(g,.06,2.7,1.5,x*.97,1.35,z+1,0x101a2b);}}for(let z=-14;z<16;z+=6){const b=box(g,1,.05,.3,0,3.8,z,0xbbf6ff);b.material.emissive.set(0x49b8cc);b.material.emissiveIntensity=2;}}
  function build(){
    if(world)return;world=new THREE.Scene();world.background=new THREE.Color(0x050c21);world.fog=new THREE.Fog(0x081225,24,65);
    cam=new THREE.PerspectiveCamera(51,innerWidth/innerHeight,.1,100);
    world.add(new THREE.HemisphereLight(0x9ec9ff,0x34405b,2.1));const moon=new THREE.DirectionalLight(0xbcd8ff,2.6);moon.position.set(-5,12,7);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-18,right:18,top:18,bottom:-18});moon.shadow.bias=-.001;world.add(moon);
    const street=stage('street');box(street,48,.2,80,0,-.2,0,0x15222e);box(street,7,.12,70,0,-.04,0,0x3a4655);
    for(const x of [-5,5])box(street,2,.15,65,x,-.02,0,0x6a7280);
    for(let i=0;i<8;i++){const z=i*8-27;for(const x of [-9,9]){const h=5+i%3*2;box(street,5,h,6,x,h/2,z,0x25354b);for(let yy=2;yy<h;yy+=2)for(let zz=-1.4;zz<=1.4;zz+=2.8){const w=box(street,.06,.9,.8,x>0?6.46:-6.46,yy,z+zz,0x9bb7c8);w.material.emissive.set(i%2?0x183e58:0x735b33);w.material.emissiveIntensity=.9;}}if(i%2===0)lamp(street,-4,z);}
    box(street,10,5,.3,0,2.5,-11,0x35485b);box(street,2.5,3.2,.15,0,1.6,-10.78,0x132d40);for(const x of [-3.1,3.1])box(street,2.5,2,.1,x,2,-10.78,0x88afba);sign(street,'МАРКЕТ · 24',0,4,-10.5,5);officeEntrySign=sign(street,'ОФИС · ВХОД',2,3.4,12,4).mesh;officeEntryDoor=box(street,2.8,3,.2,2,1.5,12,0x08121d);
    const shop=stage('shop');box(shop,13,.2,14,0,-.12,0,0x8e9ba8);box(shop,13,4,.2,0,2,-5,0x39516c);for(const x of [-5,5]){box(shop,1,1.7,9,x,.85,0,0x617488);for(let z=-3;z<4;z+=.7)for(let y=.4;y<1.6;y+=.5){box(shop,.7,.3,.4,x,y,z,(Math.round(z*10)+Math.round(y*10))%2?0xe3aa54:0x6cc2a1);}}
    box(shop,2.8,3,.12,0,1.5,-4.85,0x203648);for(const x of [-1.4,0,1.4])box(shop,.08,3,.15,x,1.5,-4.7,0xbbc5c9);sign(shop,'ВЫХОД · ЗАКРЫТО',0,3.4,-4.68,4,.55,'#ffb498');sign(shop,'СЛУЖЕБНЫЙ ВЫХОД →',2.8,2.5,-3.6,3,.5);
    const office=stage('office');box(office,12,.2,12,0,-.12,0,0x394857);box(office,12,4,.15,0,2,-4.4,0x172b42);box(office,.2,4,12,-5.8,2,0,0x203a52);box(office,3.3,.16,1.3,-1,1.05,-.8,0x835b40);for(const x of [-2.4,.4])box(office,.1,1,.9,x,.5,-.8,0x425167);
    box(office,2.1,1.5,.2,-1,2,-1.25,0x11151c);box(office,.25,.3,.3,-1,1.2,-1.25,0x313e51);box(office,1.5,.05,.45,-1,1.16,-.45,0x18202d);
    box(office,2.2,3.4,.2,2.8,1.7,-4.1,0x040813);door=box(office,2.1,3.3,.2,2.8,1.65,-3.95,0x46596b);sign(office,'КОРИДОР',2.8,3.6,-3.85,2.1,.4);energy=sign(office,'ЭНЕРГИЯ 100%',-3.4,2.8,-2,2,.5,'#99f3c8');
    feedScene=new THREE.Scene();feedScene.background=new THREE.Color(0x07121a);feedScene.add(new THREE.HemisphereLight(0xa6e7dc,0x253842,3));corridor(feedScene);feedRobot=buildRobot();feedRobot.position.set(0,0,-7);feedRobot.rotation.y=Math.PI;feedScene.add(feedRobot);feedCamera=new THREE.PerspectiveCamera(65,2,.1,60);feedCamera.position.set(0,3.2,12);feedCamera.lookAt(0,1,-7);feedTarget=new THREE.WebGLRenderTarget(384,216);monitor=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.1),new THREE.MeshBasicMaterial({map:feedTarget.texture}));monitor.position.set(-1,2,-1.12);office.add(monitor);
    const hall=stage('hall');corridor(hall);hallExit=new THREE.Group();hall.add(hallExit);box(hallExit,2.6,3.7,.2,0,1.85,14,0x06121d);sign(hallExit,'ВЫХОД',0,3.45,13.8,2.4,.6,'#a8ffd5');lamp(hall,2,13);hallOffice=new THREE.Group();hall.add(hallOffice);box(hallOffice,.12,3,2,3.4,1.5,4,0x050a12);const officeSign=sign(hallOffice,'ОФИС · ОТКРЫТО',3.3,3.25,4,2.5,.5,'#a8ffd5');officeSign.mesh.rotation.y=-Math.PI/2;passingLight=new THREE.PointLight(0xff3040,0,12,2);passingLight.position.set(3,1.2,3.5);office.add(passingLight);
    first=makeChar(0x3d9cf3,false);second=makeChar(0xf5a445,false);defect=buildRobot();world.add(first,second,defect);
    for(const [p,c] of [[first,0x392c28],[second,0x68402d]]){const hair=new THREE.Mesh(new THREE.SphereGeometry(.305,16,10,0,Math.PI*2,0,1.15),new THREE.MeshStandardMaterial({color:c}));hair.position.y=1.66;p.add(hair);p.userData.filmMouth=box(p,.1,.035,.02,0,1.52,.28,0x75392e);}
    const bag=box(first.userData.arms[0],.35,.4,.22,0,-.7,0,0xe8c78b);first.userData.filmBag=bag;
    for(const p of [first,second])p.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  }
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  function place(p,x,z,heading=0,y=0){p.position.set(x,y,z);p.rotation.set(0,heading,0);}
  function cameraAt(x,y,z,tx,ty,tz){cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);}
  function paintEnergy(low){const g=energy.canvas.getContext('2d');g.fillStyle='#0c1726';g.fillRect(0,0,768,160);g.fillStyle=low?'#ffd77b':'#99f3c8';g.font='bold 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(low?'ЭНЕРГИЯ 99%':'ЭНЕРГИЯ 100%',384,80);energy.texture.needsUpdate=true;}
  function pose(s,u,dt){
    for(const g of Object.values(sets))g.visible=false;first.visible=second.visible=true;defect.visible=false;
    const id=s.id,p=clamp(u/s.duration);let speed=0;first.userData.filmBag.visible=['shop','blocked','city','office','door','camera','chase'].includes(id);const talking=s.cues.find(c=>u>=c.at&&u<c.at+c.duration);for(const [g,w] of [[first,'a'],[second,'b']])g.userData.filmMouth.scale.y=talking?.who===w?1+Math.abs(Math.sin(t*21))*2.5:1;
    place(first,-.8,1,Math.PI);place(second,.8,1,Math.PI);place(defect,0,-3,Math.PI);
    passingLight.intensity=0;hallOffice.visible=id==='city';hallExit.visible=id!=='city';
    if(['path','escape'].includes(id)){
      sets.street.visible=true;officeEntrySign.visible=officeEntryDoor.visible=id!=='escape';const z=id==='path'?-3-p*6:id==='city'?-6+p*15:2+p*7;const heading=id==='path'?Math.PI:0;
      place(first,-.85,z,heading);place(second,.85,z+.4,heading);speed=id==='path'?2:id==='city'?6:4;
      cameraAt(5,3.5,z+8,0,1.2,z-1);
    }else if(id==='city'){
      sets.hall.visible=true;const z=-8+p*12;place(first,-.7+Math.max(0,p-.8)*10,z,0);place(second,.6+Math.max(0,p-.8)*6,z-.4,0);speed=3.3;cameraAt(-2.6,2.9,z+7,.6,1.3,z+1);
    }else if(['shop','blocked'].includes(id)){
      sets.shop.visible=true;const z=id==='shop'?2-p*3.4:-1.4;
      place(first,-.65,z,Math.PI);place(second,.65,z+.4,Math.PI);speed=id==='shop'?1.5:0;
      cameraAt(4,3.3,5,0,1.1,-2);if(id==='blocked'){defect.visible=true;place(defect,0,-3.5,Math.PI);place(first,-.7+Math.max(0,p-.55)*7,-1.4,Math.PI/2);place(second,.7+Math.max(0,p-.55)*6,-1.1,Math.PI/2);speed=p>.55?6:0;}
    }else if(['office','door','camera'].includes(id)){
      sets.office.visible=true;place(first,-1.8,.85,Math.PI);place(second,.4,1.1,Math.PI);door.position.y=id==='office'?4.5:id==='door'?4.5-clamp((u-5)/2)*2.85:1.65;paintEnergy(id==='camera'||id==='door'&&u>7);
      cameraAt(5.2,3.4,6.1,-.5,1.5,-.8);
      if(id==='camera'){cameraAt(.8,2.9,3.1,-1,1.9,-1.1);feedRobot.visible=u>1&&u<7;feedRobot.position.set(Math.sin(u*1.6)*2,0,-7+u*.8);const quiet=s.cues.at(-1),pass=u-(quiet.at+quiet.duration+.35);if(pass>0&&pass<2.6){passingLight.intensity=14*Math.sin(Math.PI*pass/2.6);passingLight.position.x=4-pass*3.1;first.rotation.y=Math.PI*.7;second.rotation.y=Math.PI*1.25;}}
      else feedRobot.visible=false;
      if(id==='door'&&u>3&&u<7)first.userData.arms[1].rotation.x=-1;
    }else {
      sets.hall.visible=true;defect.visible=true;
      if(id==='chase'){
        const z=-5+p*12;place(first,-.9,z,0);place(second,.8,z-.7,0);place(defect,0,z-4.4,Math.PI);speed=7;cameraAt(2.4,3,z+7,0,1,z-1);
      }else if(id==='vacuum'){
        const pull=clamp((u-2)/4);place(defect,0,-2,Math.PI);place(second,.2,3-pull*2.9,0,pull*.25);place(first,-1.45,4.1,Math.PI*.75);second.rotation.x=-.25*pull;cameraAt(2.8,3,6.6,0,1,1);speed=2;
      }else if(id==='rescue'){
        const release=clamp((u-3)/3),reach=clamp(u/2);place(defect,0,-2,Math.PI);place(second,.4,.2+release*5,0,.2*(1-reach));place(first,-1.45+reach*.55,4.1-reach*3.8+release*5,0);defect.rotation.x=-.07*Math.sin(u*14)*(1-release);cameraAt(2.8,3,7+release*3,0,1,1+release*3);speed=release>0?6:0;
      }
    }
    animateChar(first,speed,t);animateChar(second,speed,t+.2);
    if(id==='vacuum'){second.userData.arms.forEach(a=>a.rotation.x=-2);first.userData.arms[1].rotation.x=-1.4;}
    if(id==='rescue'&&u<5){first.userData.arms[1].rotation.z=.5;second.userData.arms[0].rotation.z=-.5;first.userData.arms[1].rotation.x=-.5;second.userData.arms[0].rotation.x=-.5;}else {first.userData.arms.forEach(a=>a.rotation.z=0);second.userData.arms.forEach(a=>a.rotation.z=0);}
    if(id==='door'&&u>3&&u<7)first.userData.arms[1].rotation.x=-1.2;
    updateFlow(defect.userData,id==='vacuum'&&u>2||id==='rescue'&&u<4,dt);
    defect.userData.sirenL.material.emissiveIntensity=.8+Math.max(0,Math.sin(t*7))*2;
    defect.userData.sirenR.material.emissiveIntensity=.8+Math.max(0,-Math.sin(t*7))*2;
    defect.traverse(o=>{if(o.isMesh&&o.geometry?.type==='CylinderGeometry'&&Math.abs(o.position.y-.26)<.01)o.rotation.x=t*(id==='chase'?9:1);});
  }
  function wheelRustle(duration=1.6,close=false){
    if(!musicContext||muted)return;const ctx=musicContext,n=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=n.getChannelData(0);
    for(let i=0;i<data.length;i++){const x=i/ctx.sampleRate;data[i]=(Math.random()*2-1)*(.35+.65*Math.pow(Math.sin(x*22),8));}
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner();src.buffer=n;filter.type='lowpass';filter.frequency.value=close?1500:820;
    const now=ctx.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(close?.16:.09,now+.18);gain.gain.linearRampToValueAtTime(0,now+duration);pan.pan.setValueAtTime(close?-.85:.25,now);pan.pan.linearRampToValueAtTime(close?.85:.1,now+duration);src.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(ctx.destination);src.start();src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();pan.disconnect();};
  }
  function soundTick(s,u){
    if(muted||paused||!musicContext||musicContext.state!=='running')return;
    const effects=[['office',s.id==='office'?s.cues[2].at-.65:0,'camera-wheels',1.45,false],['camera',s.id==='camera'?s.cues.at(-1).at+s.cues.at(-1).duration+.35:0,'offscreen-pass',2.4,true]];
    for(const [id,at,key,duration,close] of effects)if(s.id===id&&u>=at&&u<at+.5&&!playedFx.has(key)){playedFx.add(key);wheelRustle(duration,close);audioEvents.push({kind:key,at:t});}
    if(musicContext.currentTime<nextBeat)return;
    const scary=!['path','escape'].includes(s.id)&&(s.id!=='shop'||u>=6.5),urgent=['chase','vacuum','rescue'].includes(s.id),ctx=musicContext,now=ctx.currentTime;
    nextBeat=now+(scary?.72:.8);const notes=scary?[55,58.27,82.41,61.74]:[130.81,155.56,196,174.61];
    for(let layer=0;layer<(scary?3:1);layer++){
      const o=ctx.createOscillator(),v=ctx.createGain(),f=ctx.createBiquadFilter();o.type=scary?(layer===1?'sawtooth':'triangle'):'sine';o.frequency.value=notes[Math.floor(t*1.4)%4]*(layer===1?2.015:layer===2?3:1);o.detune.setValueAtTime(-7,now);o.detune.linearRampToValueAtTime(7,now+1.1);f.type='lowpass';f.frequency.value=layer===1?440:1000;
      v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(scary?(layer===1?.013:urgent?.04:.028):.018,now+.12);v.gain.exponentialRampToValueAtTime(.0001,now+(scary?1.3:.7));o.connect(f);f.connect(v);v.connect(ctx.destination);o.start();o.stop(now+1.35);o.onended=()=>{o.disconnect();f.disconnect();v.disconnect();};
    }
  }
  function audioCue(s,u,force=false){
    const cue=s.cues.find(c=>u>=c.at&&u<c.at+c.duration+.65),key=cue?s.id+':'+cue.at:'';
    if(key!==cueKey||force){voice.pause();cueKey=key;
      el('filmSpeaker').textContent=cue?{a:'ПЕРВЫЙ ДРУГ · В СИНЕМ',b:'ВТОРОЙ ДРУГ · В ОРАНЖЕВОМ',robot:'РОБОТ-ДЕФЕКТ'}[cue.who]:'';
      el('filmSpeaker').style.color=cue?{a:'#83caff',b:'#ffc978',robot:'#ff8d97'}[cue.who]:'#fff';el('filmLine').textContent=cue?cue.text:s.id==='path'?'Поздний вечер. Два друга идут за покупками…':s.id==='escape'?'До встречи… днём!':'';
      if(cue){voice.src=cue.audio;voice.currentTime=clamp(u-cue.at,0,cue.duration);if(!paused&&!muted&&u<cue.at+cue.duration)voice.play().catch(()=>{});}
    }
  }
  function render(dt=0){
    if(!active)return;build();if(!paused&&!document.hidden)t=Math.min(total,t+dt);
    const s=story.find(s=>t<s.start+s.duration)||story.at(-1),u=t-s.start;
    if(lastShot!==s.id){lastShot=s.id;el('filmShot').textContent=s.title;}
    pose(s,u,paused?0:dt);audioCue(s,u);soundTick(s,u);
    cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.shadowMap.autoUpdate=true;
    if(sets.office.visible){renderer.setRenderTarget(feedTarget);renderer.render(feedScene,feedCamera);renderer.setRenderTarget(null);}
    renderer.render(world,cam);el('filmSeek').value=t;const fmt=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');el('filmTime').textContent=fmt(t)+' / '+fmt(total);
    if(t>=total&&!ended){ended=true;paused=true;voice.pause();el('filmEnd').style.display='block';el('filmPause').textContent='▶';}
  }
  function play(){if(state!=='menu'&&!active)return;build();active=true;paused=false;ended=false;t=0;playedFx.clear();audioEvents=[];nextBeat=0;cueKey='';lastShot='';state='film';document.body.classList.add('night-film');document.exitPointerLock?.();el('menu').classList.add('hidden');ui.style.display='block';el('filmEnd').style.display='none';el('filmPause').textContent='Ⅱ';try{musicContext||=new (window.AudioContext||window.webkitAudioContext)();musicContext.resume();}catch{}el('filmClose').focus();render(0);}
  function close(){active=false;paused=false;voice.pause();voice.removeAttribute('src');musicContext?.suspend();ui.style.display='none';document.body.classList.remove('night-film');state='menu';for(const k in keys)keys[k]=false;el('menu').classList.remove('hidden');renderer.shadowMap.autoUpdate=false;el('filmBtn').focus();}
  function pause(){if(ended){play();return;}paused=!paused;el('filmPause').textContent=paused?'▶':'Ⅱ';voice.pause();if(paused)musicContext?.suspend();else{musicContext?.resume();cueKey='';audioCue(story.find(s=>t<s.start+s.duration)||story.at(-1),t-(story.find(s=>t<s.start+s.duration)||story.at(-1)).start,true);}}
  function seek(value){t=clamp(value,0,total);ended=false;el('filmEnd').style.display='none';cueKey='';render(0);}
  el('filmClose').onclick=close;el('filmPause').onclick=pause;el('filmReplay').onclick=play;el('filmSeek').oninput=e=>seek(Number(e.target.value));el('filmMute').onclick=()=>{muted=!muted;voice.muted=muted;el('filmMute').textContent=muted?'✕♪':'♪';el('filmMute').setAttribute('aria-label',muted?'Включить звук':'Выключить звук');if(muted)voice.pause();else{cueKey='';render(0);}};
  addEventListener('keydown',e=>{if(!active)return;if(e.code==='Escape'){e.preventDefault();close();}else if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='INPUT'){e.preventDefault();pause();}if(e.code!=='Tab')e.stopImmediatePropagation();},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!paused)pause();});
  const btn=document.createElement('button');btn.id='filmBtn';btn.className='btn';btn.textContent='🎬 МУЛЬТИК · НОЧНЫЕ ПОКУПКИ';btn.style.cssText='background:linear-gradient(#647bc8,#313e78);box-shadow:0 6px 0 #1d2852,0 12px 24px #0007';btn.onclick=play;el('shopBtn').after(btn);
  return {play,close,pause,seek,render,get active(){return active;},get info(){return {time:t,total,paused,ended,shot:lastShot,voice:cueKey,audioEvents:[...audioEvents],stages:story.map(s=>({id:s.id,start:s.start,duration:s.duration,cues:s.cues.map(({audio,...c})=>c)}))};}};
})();
