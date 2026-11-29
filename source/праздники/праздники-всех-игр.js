/* Calendar and scene adapters. Gameplay, collisions and saved progress belong to each game. */
(function () {
  'use strict';
  const config = JSON.parse(document.currentScript.dataset.config);
  const calendar = MarkHolidays.create({ birthday: config.birthday, menu: config.menu, generic: true });
  const adapters = new Set();
  let player = null, audio = null, policy = () => false, policyError = null;
  const theme = () => MarkHolidays.info[calendar.id];
  function stopMusic() { player?.stop(); player = null; }
  function music() {
    let enabled = false;
    try { enabled = !!policy(); policyError=null; } catch (error) { policyError=error.message; }
    if (!calendar.id || !enabled || document.hidden || !audio || audio.state !== 'running') { stopMusic(); return; }
    if (player?.id !== calendar.id) { stopMusic(); player = calendar.playMusic(audio, audio.destination, true); }
  }
  function unlock() {
    if (!calendar.id) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().then(music).catch(() => {});
  }
  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('keydown', unlock, { passive: true });
  document.addEventListener('visibilitychange', music);
  function artSVG(id, x, y, size) {
    const color = theme()?.colors || ['#fff'];
    const art = {
      halloween: '<ellipse cx="0" cy="4" rx="23" ry="20" fill="#f88a23"/><path d="M-12 0l8-7 2 9zm14 2l2-9 8 7zM-10 12q10 9 20 0" fill="#381e48"/><path d="M0-16l3-10" stroke="#7bae67" stroke-width="5"/>',
      newyear: '<path d="M0-30L-20 0h9l-17 20h56L11 0h9z" fill="#368568"/><path d="M-18 2h36M-22 15h44" stroke="#e8faff" stroke-width="4"/><circle cx="0" cy="-22" r="4" fill="#ffe07c"/><circle cx="-8" cy="10" r="3" fill="#ff718d"/><circle cx="10" cy="-2" r="3" fill="#ffe07c"/>',
      easter: '<path d="M-20 7C-24-12-9-31 0-31s24 19 20 38c-3 23-37 23-40 0z" fill="#ffa9d1"/><path d="M-19-3h38M-19 13h38" stroke="#fff0a9" stroke-width="6"/><path d="M-14 4l7-6 7 6 7-6 7 6" fill="none" stroke="#80cbb5" stroke-width="4"/>',
      birthday: '<ellipse cy="20" rx="29" ry="7" fill="#efb757"/><path d="M-25-3v23q25 12 50 0V-3" fill="#f78eb4"/><ellipse cy="-3" rx="25" ry="9" fill="#fff1d5"/><path d="M-13-3v-20M0-4v-22M13-3v-20" stroke="#77cddd" stroke-width="4"/><path d="M-13-27v-3M0-29v-3M13-27v-3" stroke="#ffb84f" stroke-width="5" stroke-linecap="round"/>'
    }[id] || '';
    return `<g transform="translate(${x} ${y}) scale(${size})">${art}</g>`;
  }
  function dressSVG(svg) {
    svg.querySelectorAll('[data-season-art]').forEach(n => n.remove());
    if (!calendar.id) return;
    const ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g');
    g.dataset.seasonArt = calendar.id; g.style.pointerEvents = 'none';
    // Frame stays outside the puzzle's interactive area and never changes a colour clue.
    g.innerHTML = `<path d="M8 80V8H792V80M8 480v72h784v-72" fill="none" stroke="${theme().colors[0]}" stroke-width="8" stroke-dasharray="12 8"/>` +
      [artSVG(calendar.id, 30, 32, .65), artSVG(calendar.id, 770, 32, .65), artSVG(calendar.id, 30, 524, .65), artSVG(calendar.id, 770, 524, .65)].join('');
    svg.append(g);
  }
  function pickupSVG(x,y) {
    if(calendar.id==='easter')return artSVG('easter',x,y,.3);
    const art={newyear:'<path d="M-10-5L9 6M-6 8L7-8M-12 1L10-2M0-9L2 9" stroke="#417a45" stroke-width="2"/>',halloween:'<path d="M-8-5H8V5H-8zM-8-3L-15-7V7L-8 3M8-3L15-7V7L8 3" fill="#e580bb" stroke="#fff0a7" stroke-width="1.5"/>',birthday:'<path d="M-10-5h7v6h-7zM0 0h6v7H0zM4-9h5v5H4zM-8 6h4v4h-4z" fill="#dbab74" stroke="#fff1cc" stroke-width="2"/>'}[calendar.id]||'';
    return `<g transform="translate(${x} ${y})">${art}</g>`;
  }
  const style = document.createElement('style');
  style.textContent = 'body[data-holiday]:not([data-holiday=""]) #menu,body[data-holiday]:not([data-holiday=""]) #меню,body[data-holiday]:not([data-holiday=""]) #levels{background-image:radial-gradient(ellipse at 8% 8%,var(--season-glow),transparent 60%)}#season-frame{position:fixed;inset:0;z-index:19;pointer-events:none;border:5px solid var(--season-color);box-sizing:border-box;box-shadow:inset 0 0 25px var(--season-glow)}#season-frame svg{position:absolute;width:64px;height:64px;overflow:visible}#season-frame svg:nth-child(1){left:2px;top:4px}#season-frame svg:nth-child(2){right:2px;top:4px}#season-frame svg:nth-child(3){left:2px;bottom:4px}#season-frame svg:nth-child(4){right:2px;bottom:4px}@media(max-width:600px){#season-frame{border-width:3px}#season-frame svg{width:35px;height:35px}}';
  document.head.append(style);
  function dressPage() {
    document.getElementById('season-frame')?.remove();
    document.documentElement.style.setProperty('--season-color', theme()?.colors[0] || 'transparent');
    document.documentElement.style.setProperty('--season-glow', calendar.id ? theme().colors[1] + '55' : 'transparent');
    if (calendar.id && config.flat) {
      const d = document.createElement('div'); d.id = 'season-frame'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = Array.from({length:4}, () => `<svg viewBox="-35 -35 70 70">${artSVG(calendar.id, 0, 0, 1)}</svg>`).join(''); document.body.append(d);
    }
    document.querySelectorAll('#scene>svg').forEach(dressSVG);
  }
  function attach(THREE, renderer, scene, opts = {}) {
    if (!renderer || !scene || renderer.userData?.markSeasonScenes?.has(scene)) return;
    renderer.userData ||= {}; renderer.userData.markSeasonScenes ||= new Set(); renderer.userData.markSeasonScenes.add(scene);
    const factory = MarkHolidays.create({ THREE, scene, birthday: config.birthday, calendar, ui: false });
    const floors = new Map(), pick = new Map(), skins = new Map();
    let sky=null, fog=null;
    let last = -Infinity, lastId = calendar.id;
    const size = new THREE.Vector3(), center = new THREE.Vector3(), normal = new THREE.Vector3(), quaternion = new THREE.Quaternion();
    function inScene(o) { for (let p=o; p; p=p.parent) if (p === scene) return true; return false; }
    function visible(o) { for (let p=o; p; p=p.parent) if (!p.visible) return false; return true; }
    function clear() {
      for (const [o,v] of floors) { v.g.removeFromParent(); factory.art.dispose(v.g); if (v.material) { o.material=v.original; v.material.dispose(); } if(o.userData.seasonAnchor)o.removeFromParent(); }
      floors.clear();
      if(sky && scene.background===sky.applied)scene.background=sky.original;
      if(fog && scene.fog===fog.object)scene.fog.color.copy(fog.original);
      sky=fog=null;
      for(const [o,v] of skins){o.material=v.original;v.mask.dispose();v.g.removeFromParent();}
      skins.clear();
      for (const [o,v] of pick) { o.visible=v.visible; v.g.removeFromParent(); }
      pick.clear();
    }
    function batch(g) {
      // Static garlands and props use two draw calls per room, including on a phone.
      g.updateMatrixWorld(true);const inverse=g.matrixWorld.clone().invert(),groups=[[],[]];
      g.traverse(o=>{if(o.isMesh && o.geometry && !Array.isArray(o.material))groups[o.material.emissive?.getHex()?1:0].push(o);});
      const merged=[];
      for(let k=0;k<2;k++){
        const positions=[],normals=[],colors=[];
        for(const o of groups[k]){
          const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),matrix=new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld);geo.applyMatrix4(matrix);
          if(!geo.attributes.normal)geo.computeVertexNormals();const p=geo.attributes.position,n=geo.attributes.normal,c=o.material.color;
          for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r,c.g,c.b);}geo.dispose();
        }
        if(positions.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
          const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,side:THREE.DoubleSide,emissive:k?0xffffff:0,emissiveIntensity:k?.3:0});merged.push(new THREE.Mesh(geometry,material));}
      }
      factory.art.dispose(g);g.clear();g.add(...merged);
    }
    function decorate(o, bounds) {
      const w=bounds.max.x-bounds.min.x, d=bounds.max.z-bounds.min.z;
      const unit=Math.max(.22,Math.min(opts.unit||1,Math.min(w,d)/6)), inset=unit*.7;
      const g=new THREE.Group(); g.name='calendar-room-'+calendar.id; g.userData.markSeason=true;
      scene.add(g); g.position.set((bounds.min.x+bounds.max.x)/2,bounds.max.y+.035,(bounds.min.z+bounds.max.z)/2);
      const ww=Math.min(w,opts.span||65), dd=Math.min(d,opts.span||65);
      const y=unit*2.9;
      factory.art.garland(g,[-ww/2+inset,y,-dd/2+inset],[ww/2-inset,y,-dd/2+inset],Math.min(18,Math.max(5,Math.round(ww/unit))));
      factory.art.garland(g,[-ww/2+inset,y,-dd/2+inset],[-ww/2+inset,y,dd/2-inset],12);
      for (const s of [-1,1]) {
        const p=new THREE.Group(); p.position.set(s*(ww/2-inset),0,-dd/2+inset); p.scale.setScalar(unit*.65);g.add(p);
        if(calendar.id==='newyear')factory.art.tree(p);else p.add(factory.obstacle(s>0?1:0));
        if(calendar.id==='birthday')factory.art.balloon(p,.6,2.5,0,s>0?1:0);
        if(calendar.id==='easter')factory.art.petals(p,.8,.3);
        if(calendar.id==='halloween') {factory.art.web(p,0,2.4,0,.65);factory.art.bat(p,.7,2.5,.2,.7);}
      }
      let material=null, original=o.material;
      if(!opts.keepColors && original?.color && !Array.isArray(original)) {
        material=original.clone(); material.color.lerp(new THREE.Color(theme().tint),calendar.id==='halloween'?.32:.18);o.material=material;
      }
      batch(g);floors.set(o,{g,material,original,bounds:bounds.clone()});
    }
    function scan(camera, now) {
      if (calendar.id!==lastId) { clear(); lastId=calendar.id; }
      for (const [o,v] of floors) {
        const b=v.bounds,far=Math.hypot(Math.max(b.min.x-camera.position.x,0,camera.position.x-b.max.x),Math.max(b.min.z-camera.position.z,0,camera.position.z-b.max.z))>(opts.distance||120)+100;
        if(!inScene(o)||far&&!opts.backdrop){v.g.removeFromParent();factory.art.dispose(v.g);if(v.material){o.material=v.original;v.material.dispose();}floors.delete(o);}
        else v.g.visible=visible(o);
      }
      if(!calendar.id)return;
      if(opts.outdoor && scene.background?.isColor){
        const color=new THREE.Color({halloween:'#181124',newyear:'#10213d',easter:'#badff0',birthday:'#e6b7aa'}[calendar.id]);
        if(!sky || scene.background!==sky.applied){const original=scene.background,applied=color.clone();scene.background=applied;sky={original,applied,color};}
        else if(!sky.applied.equals(sky.color)){sky.original=sky.applied.clone();sky.applied.copy(sky.color);}
        if(scene.fog){if(!fog || fog.object!==scene.fog)fog={object:scene.fog,original:scene.fog.color.clone(),applied:color.clone()};else if(!scene.fog.color.equals(fog.applied))fog.original.copy(scene.fog.color);scene.fog.color.copy(color);fog.applied.copy(color);}
      }
      if(now-last<650)return;last=now; scene.updateMatrixWorld(true);
      scene.traverse(o=>{if(o.userData.seasonPickup && o.isMesh && !skins.has(o)){
        const original=o.material;if(Array.isArray(original)||!original)return;
        const g=factory.wrapPickup(new THREE.Group(),'battle');g.userData.markSeason=true;g.name='calendar-pickup-'+calendar.id;
        const bounds=new THREE.Box3().setFromObject(o),extent=bounds.getSize(new THREE.Vector3());
        o.geometry.computeBoundingBox();const local=o.geometry.boundingBox.getSize(new THREE.Vector3());
        const scale=Math.max(.1,Math.max(local.x,local.z)*1.8);g.scale.set(scale,scale/Math.max(.05,o.scale.y),scale);
        const mask=original.clone();mask.visible=false;o.material=mask;o.add(g);skins.set(o,{g,mask,original});
      }});
      for(const [o,v]of skins)if(!inScene(o)){v.mask.dispose();v.g.removeFromParent();skins.delete(o);}
      const candidates=[];
      if(opts.backdrop && !floors.size) {
        const marker=new THREE.Object3D();scene.add(marker);marker.name='season-workshop-anchor';marker.userData.seasonAnchor=true;
        decorate(marker,new THREE.Box3(new THREE.Vector3(-32,-.5,-65),new THREE.Vector3(32,-.5,-15)));
      }
      if(!opts.backdrop)scene.traverse(o=>{
        if(!o.isMesh || o.isInstancedMesh || floors.has(o) || !visible(o) || !o.geometry || o.userData.markSeason)return;
        for(let p=o;p;p=p.parent)if(p.userData.markSeason)return;
        const type=o.geometry.type;
        if(!['PlaneGeometry','BoxGeometry','CylinderGeometry','CircleGeometry'].includes(type))return;
        const b=new THREE.Box3().setFromObject(o);b.getSize(size);b.getCenter(center);
        if(Math.min(size.x,size.z)<(opts.minFloor||3) || size.y>Math.min(size.x,size.z)*.12 || center.y>camera.position.y+1)return;
        if(type==='PlaneGeometry'||type==='CircleGeometry'){normal.set(0,0,1).applyQuaternion(o.getWorldQuaternion(quaternion));if(normal.y<.85)return;}
        const distance=Math.hypot(Math.max(b.min.x-camera.position.x,0,camera.position.x-b.max.x),Math.max(b.min.z-camera.position.z,0,camera.position.z-b.max.z));
        if(distance>(opts.distance||120))return;
        candidates.push({o,b,distance});
      });
      candidates.sort((a,b)=>a.distance-b.distance);
      // Rooms outside the current camera's neighbourhood are dressed when approached.
      for(const c of candidates.slice(0,opts.limit||24))if(floors.size<(opts.maxRooms||80))decorate(c.o,c.b);
    }
    const render=renderer.render;
    renderer.render=function(s,c,...args){if(s===scene)scan(c,performance.now());return render.call(this,s,c,...args);};
    const adapter={scene,refresh(){clear();last=-Infinity;},get rooms(){return floors.size;},pickup(o,scale=1){
      if(!o || !o.parent || pick.has(o) || !calendar.id)return;
      const g=factory.wrapPickup(new THREE.Group(),'battle');g.scale.setScalar(scale);g.position.copy(o.position);o.parent.add(g);g.userData.markSeason=true;
      const visible=o.visible; o.visible=false;pick.set(o,{g,visible});return g;
    },get factory(){return factory;}};
    adapters.add(adapter); return adapter;
  }
  calendar.onChange=()=>{stopMusic();dressPage();adapters.forEach(a=>a.refresh());window.dispatchEvent(new Event('mark-holiday-change'));music();};
  window.MarkSeason={get id(){return calendar.id;},calendar,config,attach,dressSVG,artSVG,pickupSVG,adapters,stopMusic,setMusicPolicy(fn){policy=fn;music();},get musicPlaying(){return !!player;},get musicError(){return policyError;}};
  dressPage();setInterval(music,150);
})();
