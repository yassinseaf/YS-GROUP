(() => {
 const root=document.documentElement, intro=document.getElementById('ysIntro');
 if(!intro)return;
 root.classList.add('ys-intro-lock');
 const stage=document.getElementById('ysIntroStage'), fallback=document.getElementById('ysIntroFallback');
 const caption=document.getElementById('ysIntroCaption'), line=document.getElementById('ysIntroLine');
 const progress=document.getElementById('ysIntroProgress'), floor=document.getElementById('ysIntroFloor');
 const flash=document.getElementById('ysIntroFlash'), rings=[...intro.querySelectorAll('.shockwave')];
 const soundBtn=document.getElementById('ysIntroSound'), phrase='للخزن ومكن عد النقود';
 let ctx=null, sound=false, done=false, logo=null, renderer=null, scene=null, camera=null;
 const block=e=>{if([' ','ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key)){e.preventDefault();}};
 const wheel=e=>e.preventDefault();
 window.addEventListener('keydown',block,true);window.addEventListener('wheel',wheel,{passive:false,capture:true});window.addEventListener('touchmove',wheel,{passive:false,capture:true});
 function soundHit(){
  if(!sound||!ctx)return;const t=ctx.currentTime,g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);g.connect(ctx.destination);
  const o=ctx.createOscillator(),og=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(112,t);o.frequency.exponentialRampToValueAtTime(36,t+.48);og.gain.setValueAtTime(.9,t);og.gain.exponentialRampToValueAtTime(.001,t+.8);o.connect(og);og.connect(g);o.start(t);o.stop(t+.82);
  const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.28),ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.4);
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),ng=ctx.createGain();n.buffer=b;f.type='lowpass';f.frequency.value=260;ng.gain.setValueAtTime(.45,t);ng.gain.exponentialRampToValueAtTime(.001,t+.28);n.connect(f);f.connect(ng);ng.connect(g);n.start(t);
 }
 soundBtn.addEventListener('click',async()=>{try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();await ctx.resume();sound=true;soundBtn.textContent='الصوت مفعّل ♪';soundBtn.disabled=true;soundBtn.style.opacity='.55'}catch(e){soundBtn.textContent='الصوت غير متاح'}});
 function typeCaption(){line.textContent='';[...phrase].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c===' '?'\u00a0':c;s.style.animationDelay=(i*55)+'ms';line.appendChild(s)});}
 const particles=intro.querySelector('.intro-particles');
 for(let i=0;i<34;i++){const p=document.createElement('i');p.className='particle';p.dataset.a=(Math.PI*2*i/34+Math.random()*.12);p.dataset.d=90+Math.random()*210;p.dataset.l=35+Math.random()*145;particles.appendChild(p);}
 function finish(){if(done)return;done=true;intro.classList.add('is-leaving');window.removeEventListener('keydown',block,true);window.removeEventListener('wheel',wheel,true);window.removeEventListener('touchmove',wheel,true);setTimeout(()=>{intro.remove();root.classList.remove('ys-intro-lock')},900);}
 function reveal(){typeCaption();gsap.to(caption,{opacity:1,y:0,duration:.55,ease:'power3.out'});gsap.to(progress,{width:'100%',duration:4.5,ease:'none'});gsap.delayedCall(3.25,finish);}
 function impact(){
  soundHit();gsap.to(floor,{opacity:1,duration:.35});gsap.fromTo(flash,{opacity:.9,scale:.1},{opacity:0,scale:9,duration:.65,ease:'power2.out'});
  rings.forEach((r,i)=>gsap.fromTo(r,{opacity:.85,scale:.1},{opacity:0,scale:19,duration:1.1,delay:i*.1,ease:'power2.out'}));
  [...particles.children].forEach(p=>{const a=+p.dataset.a,d=+p.dataset.d,l=+p.dataset.l;gsap.fromTo(p,{opacity:1,x:0,y:0},{opacity:0,x:Math.cos(a)*d,y:Math.sin(a)*d-l,duration:.85,ease:'power2.out'});});
 }
 async function startThree(){
  try{
   const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
   scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);camera.position.set(0,0,13);
   renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;stage.appendChild(renderer.domElement);
   scene.add(new THREE.AmbientLight(0xffffff,2));const key=new THREE.DirectionalLight(0xffd27a,3.2);key.position.set(-4,6,8);scene.add(key);const rim=new THREE.PointLight(0x7eb7dc,2.2,30);rim.position.set(5,-1,5);scene.add(rim);
   const tex=await new THREE.TextureLoader().loadAsync('ys-logo.webp');tex.colorSpace=THREE.SRGBColorSpace;const w=7.2,h=w*tex.image.height/tex.image.width;logo=new THREE.Group();const geo=new THREE.PlaneGeometry(w,h);
   for(let i=8;i>=1;i--){const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.02,color:0x72520e,roughness:.42,metalness:.58,side:THREE.DoubleSide}));m.position.set(0,-i*.014,-i*.035);logo.add(m);}
   const face=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.02,roughness:.24,metalness:.22,side:THREE.DoubleSide}));face.position.z=.015;logo.add(face);
   logo.position.set(0,6,0);logo.rotation.set(-.32,.08,-.07);scene.add(logo);fallback.style.display='none';
   const render=()=>{if(!done){requestAnimationFrame(render);renderer.render(scene,camera)}};render();
   addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
   const tl=gsap.timeline();tl.to(logo.position,{y:-1.05,duration:1.42,ease:'power3.in'},.15).to(logo.rotation,{x:0,y:0,z:0,duration:1.42,ease:'power2.out'},.15).to(logo.scale,{x:1,y:1,z:1,duration:1.42,ease:'power2.out'},.15).to(logo.position,{y:-.66,duration:.2,ease:'power2.out'},1.57).to(logo.position,{y:-.98,duration:.24,ease:'power2.inOut'},1.77).to(logo.position,{y:-.9,duration:.16,ease:'power1.out'},2.01).call(impact).call(reveal);
  }catch(e){
   fallback.style.opacity='1';gsap.fromTo(fallback,{y:-innerHeight*.75,rotationX:28,scale:.8,opacity:0},{y:innerHeight*.15,rotationX:0,scale:1,opacity:1,duration:1.65,ease:'bounce.out',onComplete:()=>{impact();reveal();}});
  }
 }
 if(window.gsap)startThree();else{fallback.style.opacity='1';setTimeout(()=>{impact();reveal()},1200);}
 setTimeout(()=>{if(!done){typeCaption();finish()}},9000);
})();