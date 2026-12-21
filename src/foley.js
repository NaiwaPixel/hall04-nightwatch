// All sounds are produced locally. No requests for microphone or audio files.
export class Foley{
  start(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(this.ctx){this.ctx.resume().catch(()=>{});return}
    const c=this.ctx=new Audio();
    this.bus=c.createGain();this.bus.gain.value=.38;
    const out=c.createDynamicsCompressor();
    out.threshold.value=-19;out.knee.value=13;out.ratio.value=6;
    this.bus.connect(out);out.connect(c.destination);
    const air=this.air=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
    const ch=air.getChannelData(0);
    for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*.74;
    this.hiss=this.loop('noise',860,.035);
    this.line=this.loop('sine',49.7,.064);
    this.iron=this.loop('sine',50.16,.05);
    this.high=this.loop('sine',148.85,.008);
    this.pulse=this.loop('triangle',101,.0);
    this.wind=this.loop('noise',340,.0);
    this.set(this.mute,this.calm);
  }
  set(mute,calm){
    this.mute=mute;this.calm=calm;
    if(this.ctx)this.bus.gain.setTargetAtTime(mute?0:calm?.23:.41,this.ctx.currentTime,.018);
  }
  loop(type,f,volume){
    const c=this.ctx,g=c.createGain();
    g.gain.value=volume;g.connect(this.bus);
    if(type==='noise'){
      const n=c.createBufferSource(),filter=c.createBiquadFilter();
      filter.type='bandpass';filter.frequency.value=f;filter.Q.value=.83;
      n.buffer=this.air;n.loop=true;n.connect(filter);filter.connect(g);n.start();
    }else{
      const o=c.createOscillator();o.type=type;o.frequency.value=f;o.connect(g);o.start();
    }
    return g.gain;
  }
  setBed(playing,g){
    if(!this.ctx)return;
    const t=this.ctx.currentTime;
    const danger=playing?(g.mode==='door'||g.mode==='breach'?1:g.dist>9?.54:g.mode==='far'?.16:0):0;
    const cut=playing&&(g.out||g.silence>0);
    this.hiss.setTargetAtTime(!playing?.004:cut?.002:.042+.045*danger,t,.12);
    this.line.setTargetAtTime(!playing?.012:cut?.015:.073,t,.25);
    this.iron.setTargetAtTime(!playing?.01:cut?.008:.061,t,.18);
    this.high.setTargetAtTime(playing&&!cut?.011+danger*.02:.001,t,.21);
    this.pulse.setTargetAtTime(cut?.004:playing&&g.trip?.067:playing&&g.monitor?.027:0,t,.05);
    this.wind.setTargetAtTime(cut?.004:playing?.026+danger*.16:.009,t,.3);
  }
  note(type,hz,end,level,length,delay=0,pan=0,attack=.01){
    if(!this.ctx||this.mute)return;
    const c=this.ctx,t=c.currentTime+delay;
    let src,freq,output;
    if(type==='noise'){
      src=c.createBufferSource();src.buffer=this.air;src.loop=true;
      output=c.createBiquadFilter();output.type='bandpass';output.Q.value=1.3;src.connect(output);freq=output.frequency;
    }else{
      src=c.createOscillator();src.type=type;output=src;freq=src.frequency;
    }
    freq.setValueAtTime(hz,t);freq.exponentialRampToValueAtTime(end,t+length);
    const env=c.createGain();env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level,t+attack);
    env.gain.exponentialRampToValueAtTime(.00001,t+length);
    output.connect(env);
    if(pan&&c.createStereoPanner){
      const p=c.createStereoPanner();p.pan.value=pan;env.connect(p);p.connect(this.bus);
    }else env.connect(this.bus);
    if(type==='noise')src.start(t,Math.random()*2);else src.start(t);
    src.stop(t+length+.03);
  }
  play(event,channel=0){
    const p=channel===1?-.78:channel===2?.78:.08;
    const n=(...a)=>this.note(...a);
    if(event==='switch'||event==='dry'){
      n('noise',2200,600,.52,.17);n('triangle',event==='switch'?780:190,150,.112,.095);
      if(event==='dry')n('triangle',150,105,.093,.16,.1);
    }else if(event==='tune'){
      n('noise',2860,170,.36,.32,.078);n('sine',119,46,.13,.43,.15);
    }else if(event==='glass'){
      for(const t of [0,.24,1.21]){
        n('noise',1264,553,.4,.112,t);n('sine',241,179,.42,.31,t);n('sine',1007,994,.056,.73,t);
      }
      n('triangle',64,40,.15,3.07,.11,0,.6);
    }else if(event==='curtain'||event==='scuff'){
      n('noise',170,932,.25,1.38,0,p,.28);n('noise',520,142,.43,1.09,.36,p,.33);
    }else if(event==='trip'||event==='restore'){
      for(const t of [0,.138])n('noise',3123,380,.61,.268,t,p);
      n('triangle',event==='trip'?263:84,event==='trip'?42:248,.13,.91,.092,p);
    }else if(event==='settle'){
      n('sine',140,38,.196,1.36,.02,0,.23);n('noise',490,79,.17,1.92);
    }else if(event==='drip'){
      n('sine',782,1047,.062,.35,0,p);n('noise',1622,424,.17,.32,0,p);
      n('sine',773,1020,.026,.39,.24,-p*.33);
    }else if(event==='gate'){
      n('noise',627,188,.51,.81,0,p,.25);n('sawtooth',75,54,.079,.58,0,p,.11);
      for(let j=0;j<7;j++)n('noise',1541,518,.229,.095,j*.064,p);
      n('sine',140,32,.59,.58,.49,p);n('noise',795,124,.66,.33,.488,p)
    }else if(event==='lamp'){
      n('noise',3200,580,.64,.086,0,p);n('triangle',431,222,.18,.09,.024,p);
    }else if(event==='bell'||event==='unseal'){
      const v=event==='bell'?1:.48;
      for(let x of [0,.43]){
       for(let [f,a] of [[293,.23],[583,.07],[815,.045],[1148,.049]])n('sine',f,f*.996,a*v,3.4,x,.12,.016);
       n('noise',953,229,.16*v,.38,x,.11)
      }
    }else if(event==='up'||event==='down'){
      n('noise',event==='up'?320:1500,event==='up'?1570:221,.55,.52,0,0,.12);
      n('sine',125,74,.23,.23,.31);n('noise',1220,288,.37,.21,.33)
    }else if(event==='breath'||event==='breach'||event==='scrape'){
      n('noise',167,720,.56,1.24,0,p,.43);n('noise',810,233,.67,1.75,.72,p,.26);
      n('triangle',139,71,.124,1.26,.53,p,.31);
      if(event==='breach')n('sine',62,24,.9,1.41,.02,p);
    }else if(event==='far'){
      n('sine',129,43,.179,.41,0,p);n('noise',411,122,.213,.42,0,p);
    }else if(event==='drop'){
      n('triangle',780,46,.15,.38);n('noise',960,88,.28,.3);
    }else if(event==='move'||event==='step'||event==='thud'){
      const boom=event==='thud'?1.12+.34*Math.random():event==='move'?1:.68;
      for(const delay of event==='move'?[0,.43]:[0]){
        n('sine',112,42,.56*boom,.46,delay,p);
        n('noise',353,122,.62*boom,.54,delay,p);
        n('noise',1540,624,.15*boom,.12,delay+.043,p);
        n('sine',90,49,.126*boom,.62,delay+.15,-p*.64);
      }
      if(event!=='step')n('noise',992,89,.27,1.28,.023,p,.13);
    }else if(event==='safe'){
      n('sine',412,411,.147,.44,.15);n('sine',294,295,.128,.84,.288);
    }else if(event==='lost'){
      const v=this.calm?.18:1;
      n('sine',119,22,.69*v,1.5,.23);
      n('noise',1750,138,.84*v,1.16,.37,0,.031);
      n('sawtooth',169,38,.19*v,.97,.39,0,.02);
      n('triangle',555,114,.11*v,1.11,.393);
      n('noise',350,74,.45*v,.81,.81);
    }else if(event==='won'){
      [294,370,440,587].forEach((f,i)=>{n('sine',f,f,.24,2.8,i*.26,0,.045);n('sine',f*2.01,f*2,.048,1,i*.26)});
    }else if(event==='boot'){
      n('sine',118,88,.24,.8);n('noise',1820,335,.37,.41);n('sine',955,956,.08,.27,.26);
    }
  }
}
