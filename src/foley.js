// All sounds are produced locally. No requests for microphone or audio files.
export class Foley{
  start(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(this.ctx){this.ctx.resume().catch(()=>{});return}
    const c=this.ctx=new Audio();
    this.bus=c.createGain();this.bus.gain.value=0;
    const out=c.createDynamicsCompressor(),rumble=c.createBiquadFilter();
    rumble.type='highpass';rumble.frequency.value=34;rumble.Q.value=.66;
    out.threshold.value=-16;out.knee.value=10;out.ratio.value=8;
    out.attack.value=.003;out.release.value=.16;
    this.bus.connect(rumble);rumble.connect(out);out.connect(c.destination);

    // Two short wall reflections and a diffuse return. No feedback loop,
    // so a shutter impact never masks the next knock or changes its side.
    const room=this.room=c.createGain();
    room.connect(this.bus);
    const walls=c.createBiquadFilter();walls.type='lowpass';
    walls.frequency.value=1850;walls.Q.value=.55;room.connect(walls);
    for(const [time,volume,pan] of [[.022,.135,.2],[.041,.10,-.21],[.083,.061,.06]]){
      const echo=c.createDelay(.1),send=c.createGain();
      echo.delayTime.value=time;send.gain.value=volume;
      walls.connect(echo);echo.connect(send);this.route(send,pan,this.bus);
    }
    const air=this.air=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
    const ch=air.getChannelData(0);
    for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*.74;
    this.bed=c.createGain();this.bed.gain.value=.34;this.bed.connect(this.bus);
    this.hiss=this.loop('noise',860,.014,.25);
    this.line=this.loop('sine',49.7,.04);
    this.iron=this.loop('sine',50.16,.032);
    this.high=this.loop('sine',148.85,.006);
    this.pulse=this.loop('triangle',101,.0);
    this.wind=this.loop('noise',295,0,-.23);
    this.track=this.loop('noise',628,0,-.37);
    this.motor=this.loop('triangle',91,0,-.13);
    this.stall=this.loop('triangle',201,0,.08);
    this.fault=this.loop('noise',2225,0,-.44);
    this.set(this.mute,this.calm);
  }
  set(mute,calm){
    this.mute=mute;this.calm=calm;
    if(this.ctx)this.bus.gain.setTargetAtTime(mute?0:calm?.23:.41,this.ctx.currentTime,.018);
  }
  route(source,pan,to){
    if(pan&&this.ctx.createStereoPanner){
      const p=this.ctx.createStereoPanner();p.pan.value=pan;
      source.connect(p);p.connect(to);
    }else source.connect(to);
  }
  loop(type,f,volume,pan=0){
    const c=this.ctx,g=c.createGain();
    g.gain.value=volume;this.route(g,pan,this.bed);
    if(type==='noise'){
      const n=c.createBufferSource(),filter=c.createBiquadFilter();
      filter.type='bandpass';filter.frequency.value=f;filter.Q.value=.83;
      n.buffer=this.air;n.loop=true;n.connect(filter);filter.connect(g);n.start(0,Math.random()*2);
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
    const belt=playing&&!g.out&&g.visitors?.egg.phase;
    const active=belt==='belt'||belt==='reverse';
    const moving=active&&!['door','sprint','impact','breach'].includes(g.mode);
    this.room.gain.setTargetAtTime(playing?1:0,t,.021);
    this.hiss.setTargetAtTime(!playing?.003:cut?.002:(g.monitor?.052:.028)+.024*danger,t,.13);
    this.line.setTargetAtTime(!playing?.007:cut?.009:.041,t,.25);
    this.iron.setTargetAtTime(!playing?.005:cut?.008:.033,t,.18);
    this.high.setTargetAtTime(playing&&!cut?.008+danger*.013:.001,t,.21);
    this.pulse.setTargetAtTime(cut?.002:playing&&(g.cableFault||g.strained)?.068:playing&&g.trip?.048:playing&&g.monitor?.016:0,t,.05);
    this.wind.setTargetAtTime(cut?.003:playing?.079+danger*.105:.009,t,.25);
    this.track.setTargetAtTime(moving?.133:active?.022:0,t,.088);
    this.motor.setTargetAtTime(moving?.047:active?.009:0,t,.135);
    this.stall.setTargetAtTime(playing&&g.overheated?.103:0,t,.08);
    this.fault.setTargetAtTime(playing&&g.cableFault?.07:0,t,.045);
  }
  note(type,hz,end,level,length,delay=0,pan=0,attack=.01,hold=0,q=1.3,to=this.room){
    if(!this.ctx||this.mute)return;
    const c=this.ctx,t=c.currentTime+delay;
    let src,freq,output;
    if(type==='noise'){
      src=c.createBufferSource();src.buffer=this.air;src.loop=true;
      output=c.createBiquadFilter();output.type='bandpass';output.Q.value=q;src.connect(output);freq=output.frequency;
    }else{
      src=c.createOscillator();src.type=type;output=src;freq=src.frequency;
    }
    freq.setValueAtTime(hz,t);freq.exponentialRampToValueAtTime(end,t+length);
    const env=c.createGain();env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level,t+attack);
    if(hold)env.gain.linearRampToValueAtTime(level*.64,t+attack+hold);
    env.gain.exponentialRampToValueAtTime(.00001,t+length);
    output.connect(env);
    this.route(env,pan,to);
    if(type==='noise')src.start(t,Math.random()*2);else src.start(t);
    src.stop(t+length+.03);
  }
  play(event,channel=0,g){
    if(!this.ctx||this.mute)return;
    const p=channel===1?-.76:channel===2?.76:0;
    const vary=(span=.07)=>1+span*(Math.random()*2-1);
    const dry=['switch','dry','boot','won','lost','safe','up','down','tune','key','case','spool','paper','behind','stamp'].includes(event);
    const n=(type,f,end,v,len,d,pan,attack,hold,q)=>this.note(type,f,end,v,len,d,pan,attack,hold,q,dry?this.bus:this.room);
    // Irregular partials of a struck surface, sharing one impact and pitch.
    const strike=(modes,v,t,pos=p)=>{
      const pitch=vary(.023);
      for(const [hz,amp,decay] of modes)n('sine',hz*pitch,hz*pitch*.987,v*amp,decay,t,pos,.003);
    };
    if(event==='chair'||event==='swivel'){
      const wheel=event==='chair'?0:.45;
      n('noise',429,115,.26,.62,.02,wheel,.039);
      for(const [delay,a] of [[.01,.112],[.21,.14],[.53,.071],[.78,.04]]){
        n('triangle',327*vary(.11),199*vary(),a,.27,delay,wheel,.044);
        n('noise',1079,587,a*.92,.213,delay,wheel,.013);
      }
    }else if(event==='transfer'||event==='overload'){
      n('noise',767,157,.41,.24,0,p);
      if(event==='overload')n('sawtooth',84,200,.09,.62,.03,p,.05);
      else strike([[136,.85,.55],[269,.6,.46],[930,.32,.39]],.22,.083);
    }else if(event==='key'||event==='proof'||event==='case'||event==='stamp'){
      for(const time of [0,.091]){
       n('noise',2746,426,.26,.089,time,p,.003);
       strike([[845,.61,.23],[1824,.59,.18],[2811,.2,.31]],.158,time+.005);
      }
      if(event==='case'||event==='stamp'){
        n('noise',422,152,.48,.51,.16,.12,.032);
        n('sine',114,51,.31,.27,.19,.22);
        if(event==='case')n('triangle',245,128,.073,.68,.226,.26,.071);
      }
    }else if(event==='paper'||event==='spool'){
      n('noise',event==='spool'?350:2464,778,.264,.46,.03,-.23,.086,.041);
      strike([[220,.83,.149],[522,.55,.135],[1103,.27,.092]],.17,.024);
    }else if(event==='recede'||event==='behind'){
      const close=event==='behind';
      for(let i=0;i<3;i++){
       const weight=close?.34+.29*i:.81-i*.257,d=[0,.38,.89][i],side=close?(i-1)*.59:p*(1-.19*i);
       n('sine',93,43,.32*weight,.28,d,side,.01);
       n('noise',583,144,.39*weight,.34,d,side,.02);
       n('noise',1328,406,.15*weight,.096,d+.071,side,.006);
      }
    }else if(event==='switch'||event==='dry'){
      const t=this.ctx.currentTime,gain=t-this.switched<.21?.41:1;
      this.switched=t;
      n('noise',1440,680,.24*gain,.11,0,0,.004);
      strike([[421,.78,.085],[873,.28,.041]],.088*gain,0);
      n('noise',948,462,.115*gain,.115,.027,0,.012,.024);
      if(event==='dry')n('triangle',150,105,.093,.16,.1);
    }else if(event==='tune'){
      n('noise',1740,440,.189,.29,.052,0,.019,.038);n('sine',119,46,.084,.32,.13);
    }else if(event==='signalLost'||event==='signalBack'){
      // A broken carrier collapses into static. The return snaps into
      // focus without repeating the power panel's double relay click.
      const lost=event==='signalLost';
      n('noise',lost?2920:943,lost?416:1870,lost?.29:.193,lost?.51:.32,0,0,.012,lost?.102:.104,.82);
      n('triangle',lost?852:96,lost?93:122,lost?.062:.059,lost?.32:.22,.027,0,.016,.047);
      n('noise',1637,376,.21,.083,lost?.011:.151,0,.003);
      if(lost)n('noise',806,184,.224,.29,.204,0,.009,.028);
    }else if(event==='clamp'){
      // Electromagnet pulls in, bolt hits the keeper, pawl clicks shut.
      n('triangle',96,105,.098,.222,0,p,.025,.071);
      n('noise',371,1257,.289,.225,.018,p,.026,.064);
      n('noise',2300,372,.341,.21,.116,p,.003);
      strike([[136,.92,.301],[318,.57,.244],[766,.46,.176],[1631,.17,.131]],.248,.119);
      n('noise',964,261,.296,.35,.119,p,.006,.072);
      n('sine',722,718,.042,.493,.12,p,.004,.077);
      n('noise',2691,1700,.234,.122,.219,p,.002,.009);
      strike([[504,.56,.184],[1152,.44,.251]],.139,.219);
    }else if(event==='unclamp'){
      // A lighter spring release, with a single scrape as the bolt slides out.
      strike([[588,.54,.149],[1293,.35,.209],[2375,.08,.127]],.194,0);
      n('noise',2671,1903,.203,.164,0,p,.003,.022);
      n('noise',1744,321,.263,.357,.013,p,.014,.123,1.71);
      n('triangle',189,82,.085,.224,.021,p,.015,.055);
      strike([[291,.74,.155],[751,.38,.128]],.112,.188);
      n('noise',1591,1344,.186,.141,.201,p,.002,.015);
    }else if(event==='page'){
      // Speaker relay and narrow-band hiss bracket a single metal chime.
      n('noise',1340,572,.241,.094,0,p,.004);
      n('noise',1674,1218,.178,.815,.028,p,.058,.464,2.24);
      strike([[407,.81,.92],[789,.42,.62],[1351,.21,.51],[2176,.079,.38]],.199,.139);
      n('noise',2463,715,.192,.126,.677,p,.004);
    }else if(event==='echo'){
      // Distant scuff. Its hollow repeats decay towards the centre;
      // actual claws scrape progressively nearer on one side.
      const delay=.269*vary(.09);
      for(const [t,v,x] of [[0,1,p*.72],[delay,.52,p*.32],[delay*2,.266,-p*.15]]){
        n('noise',1306,347,.292*v,.411,t,x,.027,.067,1.65);
        n('sine',128,79,.108*v,.328,t+.093,x,.018);
        strike([[263,.86,.45],[477,.36,.359],[922,.14,.24]],.117*v,t+.105,x);
      }
    }else if(event==='ceramic'){
      // A glazed base drags on the shelf and settles against its neighbour.
      const x=p||-.32;
      n('noise',658,1630,.252,.47,0,x,.073,.116,2.71);
      n('noise',1835,2360,.116,.276,.087,x,.042,.061,5.3);
      const glaze=[[842,.88,.61],[1469,.48,.39],[2858,.22,.22]];
      strike(glaze,.138,.234,x);
      strike(glaze,.066,.368,x);
    }else if(event==='glass'){
      for(const [t,v,x] of [[0,.275,-.11],[.24,.198,.07],[1.21,.29,.04]]){
        n('noise',1264,553,v,.11,t,x,.004);
        strike([[241,1,.32],[517,.37,.17],[1007,.19,.73],[2036,.033,.45]],v,t,x);
      }
      n('triangle',64,40,.15,3.07,.11,0,.6);
    }else if(event==='bolt'){
      // One heavy catch sliding away from the transfer window.
      n('noise',1380,244,.33,.48,0,p,.06,.132);
      strike([[303,.43,.108],[721,.24,.14]],.22,0);
      n('noise',2710,620,.33,.117,.27,p,.003);
      strike([[217,.71,.36],[482,.55,.29],[1213,.18,.22]],.224,.27);
      n('noise',385,189,.38,.58,.286,p,.015);
    }else if(event==='pipe'){
      // Claws scraping inside the duct. Progress from the far end to
      // the side of the booth, with a hollow pipe resonance underneath.
      for(const [t,v] of [[0,.24],[.44,.31],[1.16,.38]]){
        const side=p*(.68+v);
        n('noise',2830*vary(),631,v,.49,t,side,.046,.14,2.8);
        n('noise',1240,2180*vary(),v*.54,.32,t+.009,side,.059,.087,4);
        n('noise',515,322,v,.63,t+.04,side,.047,.13);
        strike([[347,.31,.44],[515,.112,.48],[1385,.053,.29]],v,t+.19,side);
      }
    }else if(event==='grate'||event==='latch'){
      for(const t of event==='grate'?[0,.145,.31,.83,1.02]:[0,.08]){
        const v=.21*vary(.22);
        n('noise',3120,990,v*1.3,.12,t,p,.003);
        strike([[197,.56,.159],[733,.68,.27],[1156,.31,.185],[1647,.142,.17]],v,t);
        n('noise',1688,830,v*.83,.088,t+.039,p,.004);
      }
      if(event==='latch')n('noise',997,189,.37,.51,.11,p);
    }else if(event==='skitter'){
      // Light claws on the desk, followed by the chair creaking behind you.
      for(const [delay,x] of [[0,-.48],[.104,-.31],[.274,-.14]]){
        n('noise',2180,760,.32,.082,delay,x,.003);
        n('sine',562,204,.14,.066,delay,x,.004);
      }
      // A chair under load creaks in several little slips rather
      // than a smooth pitched sweep.
      n('noise',445,235,.52,.93,.42,.09,.08,.26);
      const scale=vary(.037);
      for(const [delay,hz,v] of [[.49,358,.077],[.599,406,.091],[.715,383,.074],[.78,357,.067],[.846,319,.059]]){
        n('triangle',hz*scale,hz*.78*scale,v*1.28,.198,delay,-.19,.014,.041);
        n('noise',hz*3,hz*1.95,.206,.18,delay,.1,.009,.023,7);
      }
      strike([[149,.86,.32],[407,.32,.14]],.155,1.112,-.04);
    }else if(event==='roller'){
      const x=channel===1?-.39:.14;
      n('noise',486,98,.42,1.17,0,x,.21,.38);
      n('triangle',46,86,.117,1.36,.04,x,.19,.27);
      n('noise',1496,401,.29,.21,.15,x);
      for(const t of [.32,.61,.882,1.126,1.36]){
        const side=x+t*.17;
        n('triangle',103,62,.21,.23,t,side);
        n('noise',840,412,.24,.19,t,side,.006,.027);
        strike([[253,.76,.146],[683,.32,.132]],.117,t+.019,side);
      }
    }else if(event==='curtain'||event==='scuff'){
      const retreat=event==='scuff';
      n('noise',retreat?954:320,retreat?409:1510,.237,1.08,0,p,.18,.17);
      n('noise',520,142,.42,.95,.34,p,.21);
      if(retreat)strike([[122,.68,.23],[344,.23,.16]],.19,.055);
    }else if(event==='restore'&&g?.cam===8){
      // Rubber brakes, motor reverses, return idler picks up.
      n('noise',859,1920,.234,.39,0,-.08,.052,.087,3);
      n('triangle',179,56,.126,.41,.027,.04,.019,.08);
      strike([[164,.72,.32],[545,.28,.18]],.23,.26);
      n('noise',214,691,.29,.89,.35,-.22,.19,.185);
    }else if(event==='trip'||event==='restore'){
      for(const t of [0,.138])n('noise',2900,380,.41,.256,t,p,.002,.015);
      n('triangle',event==='trip'?263:84,event==='trip'?42:248,.116,.81,.092,p);
    }else if(event==='settle'){
      n('sine',140,38,.196,1.36,.02,0,.23);n('noise',490,79,.17,1.92);
    }else if(event==='drip'){
      n('sine',782,1047,.062,.35,0,p);n('noise',1622,424,.17,.32,0,p);
      n('sine',773,1020,.026,.39,.24,-p*.33);
    }else if(event==='gate'){
      const closing=g?.door?.[channel-1]??true;
      const travel=closing?1/1.95:1/1.6;
      const span=travel*(g?.closed?Math.abs(Number(closing)-g.closed[channel-1]):1);
      const end=Math.max(.025,span);
      n('noise',closing?726:246,closing?188:914,.359,end+.29,0,p,.034,span*.63);
      n('triangle',closing?129:69,closing?69:128,.104,end+.15,0,p,.029,span*.52);
      for(let j=0;j<span-.012;j+=travel/7.15)n('noise',1487,518,.195,.091,j,p,.005);
      n('sine',closing?140:164,closing?46:109,closing?.31:.169,.51,end,p);
      n('noise',795,124,.44,.31,end,p,.004);
      strike([[227,.76,.29],[479,.49,.26],[936,.15,.21]],closing?.21:.13,end+.013);
    }else if(event==='bell'||event==='unseal'){
      const v=event==='bell'?1:.48;
      for(let x of [0,.43]){
       for(let [f,a] of [[293,.23],[583,.07],[815,.045],[1148,.049]])n('sine',f,f*.996,a*v,3.4,x,.12,.016);
       n('noise',953,229,.16*v,.38,x,.11)
      }
    }else if(event==='up'||event==='down'){
      n('noise',event==='up'?320:1100,event==='up'?1170:221,.239,.47,0,0,.095,.067);
      n('sine',125,74,.135,.23,.31);n('noise',1220,288,.194,.21,.33)
    }else if(event==='breath'||event==='breach'||event==='scrape'){
      const scale=vary(.09);
      // Air in the throat and the higher leakage at the teeth follow
      // the same side. The upper bands remain audible on phone speakers.
      n('noise',376,837*scale,.52,.85,0,p,.29,.115,.82);
      n('noise',1721,2241*scale,.14,.76,.073,p,.18,.138);
      n('noise',892*scale,244,.59,1.34,.664,p,.128,.289,.95);
      n('noise',1407,872*scale,.132,.96,.76,p,.13,.263,2.2);
      n('triangle',136*scale,68,.088,1.18,.61,p,.19,.088);
      if(event==='breach')n('sine',94,41,.36,.81,.02,p);
    }else if(event==='far'){
      n('sine',129,43,.179,.41,0,p);n('noise',411,122,.213,.42,0,p);
    }else if(event==='drop'){
      n('triangle',780,46,.15,.38);n('noise',960,88,.28,.3);
    }else if(event==='move'||event==='step'){
      // Sprint steps arrive from the actual animation. Avoid scheduling
      // extra footfalls that could be mistaken for a second visitor.
      const distance=Math.max(0,Math.min(1,((g?.dist??11)-7)/6.38));
      const v=(.39+.59*distance)*vary(.12),x=p*(.67+.33*distance);
      n('sine',108*vary(),46,.278*v,.39,0,x,.008);
      n('noise',468,154,.47*v,.29,0,x,.008,.019);
      n('noise',1146,523,.18*v,.114,.041,x,.004);
      strike([[179,.52,.217],[349,.29,.159]],v*.19,.031,x);
      if(event==='move')n('noise',946,274,.27,.57,.02,x,.077);
    }else if(event==='thud'){
      const v=vary(.116);
      n('sine',113,41,.454*v,.524,0,p,.007);
      n('noise',616,137,.487*v,.483,0,p,.005,.05);
      strike([[178,.87,.44],[307,.51,.617],[522,.27,.36],[883,.19,.272]],.329*v,.009);
      for(const d of [.058,.113,.202])n('noise',1578,738,.13*v,.18,d,p,.003);
    }else if(event==='safe'){
      n('sine',412,411,.147,.44,.15);n('sine',294,295,.128,.84,.288);
    }else if(event==='lost'){
      const v=this.calm?.21:.8;
      n('sine',119,36,.51*v,1.28,.23);
      n('noise',1500,187,.65*v,1.09,.37,0,.031,.164);
      n('sawtooth',154,43,.138*v,.94,.39,0,.02);
      n('triangle',555,114,.102*v,1.11,.393);
      n('noise',350,74,.443*v,.74,.78);
    }else if(event==='won'){
      [294,370,440,587].forEach((f,i)=>{n('sine',f,f,.14,2.8,i*.26,0,.045);n('sine',f*2.01,f*2,.028,1,i*.26)});
    }else if(event==='boot'){
      n('sine',118,88,.24,.8);n('noise',1820,335,.37,.41);n('sine',955,956,.08,.27,.26);
    }
  }
}
