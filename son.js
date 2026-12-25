// Toute la musique est fabriquée par le téléphone ; seules les voix sont dans voix.m4a.
const AMBIANCES=[
 {nom:"Pop",      etoiles:0, bpm:88,k:"x...x...x...x...",s:"....x.......x...",h:"x.x.x.x.x.x.x.x.",b:"x.....x.x.....x.",onde:"triangle",acc:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],ton:48},
 {nom:"Lo-fi",    etoiles:3, bpm:80,k:"x......x..x.....",s:"....x.......x...",h:"x.xx..x.x.x..xx.",b:"x.......x..x....",onde:"sine",acc:[[2,5,9,12],[7,11,14,17],[0,4,7,11],[9,12,16,19]],ton:48},
 {nom:"Reggaeton",etoiles:8, bpm:92,k:"x...x...x...x...",s:"...x..x....x..x.",h:"x.x.x.x.x.x.x.x.",b:"x..x..x.x..x..x.",onde:"square",acc:[[9,12,16],[5,9,12],[0,4,7],[7,11,14]],ton:45},
 {nom:"Trap",     etoiles:16,bpm:84,k:"x......x..x.....",s:"........x.......",h:"x.x.xxx.x.x.xxxx",b:"x......x..x.....",onde:"sine",acc:[[0,3,7],[0,3,7],[8,12,15],[7,11,14]],ton:45},
 {nom:"Disco",    etoiles:30,bpm:92,k:"x...x...x...x...",s:"....x.......x...",h:"..x...x...x...x.",b:"x.x.x.x.x.x.x.x.",onde:"sawtooth",acc:[[9,12,16],[2,5,9],[7,11,14],[0,4,7]],ton:45},
];
const Son={
  ctx:null,voix:null,decal:0,
  // À appeler pendant un appui : l'iPhone refuse le son sinon.
  reveiller(){
    if(!this.ctx){
      try{navigator.audioSession.type="playback"}catch(e){} // joue même avec le bouton silencieux
      this.ctx=new (window.AudioContext||window.webkitAudioContext)();
      const c=this.ctx.createDynamicsCompressor(); c.connect(this.ctx.destination); this.sortie=c;
      const n=this.ctx.sampleRate*.3|0,b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++)d[i]=Math.random()*2-1; this.bruit=b;
    }
    if(this.ctx.state!=="running")this.ctx.resume().catch(()=>{});
    return this.charger();
  },
  charger(){
    return this.attente??=(async()=>{
      const r=await fetch("voix.m4a"); if(!r.ok)throw Error("voix");
      const brut=await r.arrayBuffer();
      const b=await new Promise((ok,non)=>this.ctx.decodeAudioData(brut,ok,non));
      const d=b.getChannelData(0); let i=0; while(i<d.length&&Math.abs(d[i])<.3)i++;
      this.decal=i/b.sampleRate-.2; this.voix=b;
    })().catch(e=>{this.attente=null;throw e});
  },
  clip(k,t,dest=this.sortie){
    if(!this.voix)return 0;
    const[s,d]=CLIPS[k],n=this.ctx.createBufferSource(); n.buffer=this.voix; n.connect(dest); n.start(t,s+this.decal,d+.04); return d;
  },
  stop(){ if(this.dire_){this.dire_.disconnect();this.dire_=null} },
  async dire(cles){
    try{await this.reveiller()}catch(e){return}
    this.stop(); const g=this.ctx.createGain(); g.connect(this.sortie); this.dire_=g;
    let t=this.ctx.currentTime+.05; for(const k of cles)t+=this.clip(k,t,g)+.12;
  },
  note(f,t,d,v,onde,dest){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=onde;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(dest);o.start(t);o.stop(t+d+.02)},
  bravo(){if(this.ctx){const t=this.ctx.currentTime;this.note(660,t,.15,.15,"triangle",this.sortie);this.note(990,t+.09,.25,.15,"triangle",this.sortie)}},
  mesure(a,num,t0,pas,dest){
    const midi=n=>440*2**((n-69)/12),acc=a.acc[num%a.acc.length];
    for(let i=0;i<16;i++){
      const t=t0+i*pas;
      if(a.k[i]==="x"){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g).connect(dest);o.start(t);o.stop(t+.25)}
      if(a.s[i]==="x")this.frappe(t,.16,.3,1500,dest);
      if(a.h[i]==="x")this.frappe(t,.04,.09,7500,dest);
      if(a.b[i]==="x"){const f=this.ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=420;f.connect(dest);this.note(midi(a.ton+acc[0]-12),t,pas*2.2,.42,a.onde,f)}
    }
    for(const n of acc)for(const p of [0,6,10])this.note(midi(a.ton+n+12),t0+p*pas,pas*4,.06,"triangle",dest);
  },
  frappe(t,d,v,hz,dest){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=this.bruit;f.type="highpass";f.frequency.value=hz;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(dest);s.start(t);s.stop(t+d+.01)},
  // plan : une entrée par mesure {v, mode:"intro"|"ecoute"|"toi"|"tout"} ; chaque mesure a 4 temps
  chanter(plan,a,lent,surTemps,surFin){
    const g=this.ctx.createGain(),m=this.ctx.createGain();m.gain.value=.5;m.connect(g);g.connect(this.sortie);
    const temps=60/(a.bpm*(lent?.78:1)),debut=this.ctx.currentTime+.15;let fait=0,dernier=-1,actif=true;
    const boucle=()=>{
      if(!actif)return; const now=this.ctx.currentTime;
      while(fait<plan.length&&debut+fait*4*temps<now+.6){
        const p=plan[fait],t=debut+fait*4*temps; this.mesure(a,fait,t,temps/4,m);
        if(p.v&&p.mode!=="toi")p.v.k.forEach((k,i)=>this.clip(k,t+i*temps,g)); fait++;
      }
      const n=Math.floor((now-debut)/temps);
      if(n>=plan.length*4){arret();surFin();return}
      if(n>dernier&&n>=0){dernier=n;surTemps(plan[n>>2],n%4,n>>2)}
    };
    const minuterie=setInterval(boucle,25);
    const arret=()=>{actif=false;clearInterval(minuterie);g.gain.setTargetAtTime(0,this.ctx.currentTime,.05);setTimeout(()=>g.disconnect(),300)};
    return arret;
  }
};
