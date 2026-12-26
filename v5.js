(function(){
'use strict';
function layout5Runtime(){
  return {
    // User supplied dimensions, not an as-built survey. SVG positions are mapped
    // from the submitted annotation to the original floor-plan wall anchors.
    dimensions:[
      {name:'거실 상단',cm:318,x:818,y:59,px:371,axis:'x'},
      {name:'거실 하단',cm:290,x:832,y:406,px:347,axis:'x'},
      {name:'주방 수납장 옆',cm:85,x:440,y:610,px:106,axis:'y'}
    ],
    mapLabel(r){
      if(r.name)return r.name;
      if(/^closet|sg10-closet/.test(r.item))return '옷장';
      return {sofa:'소파',bed:'침대',deskS:'책상',book:'책장',tv:'TV',fridge:'냉장고',wash:'세탁기·건조기',air:'에어드레서',table:'테이블','sg10-gray-cabinet':'수납장','v5-aquarium':'어항','v5-stand-ac':'스탠드 에어컨','v5-wall-ac':'벽걸이 에어컨','v5-dehumidifier':'제습기','v5-outlet':'콘센트'}[r.item]||layMap.get(r.item).name;
    },
    types:[
      {id:'v5-generic',name:'직접 추가 가구',dim:[600,450,850],color:'#d4b790',glyph:'□'},
      {id:'v5-aquarium',name:'어항 · 물고기 10마리',dim:[900,450,1100],color:'#4c9fae',glyph:'🐟'},
      {id:'v5-stand-ac',name:'삼성 스탠드 에어컨',dim:[370,425,1830],color:'#e2e6de',glyph:'❄'},
      {id:'v5-wall-ac',name:'안방 벽걸이 에어컨',dim:[850,240,300],color:'#dfe7eb',glyph:'❄',lift:1800},
      {id:'v5-dehumidifier',name:'제습기',dim:[380,295,600],color:'#c7ced3',glyph:'◉'},
      {id:'v5-outlet',name:'콘센트',dim:[115,35,75],color:'#ffe2a3',glyph:'●',lift:300}
    ],
    defaults:[
      {item:'v5-aquarium',x:683,y:113,angle:0},
      {item:'v5-stand-ac',x:969,y:123,angle:0},
      {item:'v5-wall-ac',x:1052,y:547,angle:90},
      {item:'v5-dehumidifier',x:407,y:694,angle:0},
      {item:'v5-outlet',x:1062,y:677,angle:90}
    ],
    sizing(r){
      const b=layMap.get(r.item);
      const h={bed:550,sofa:800,deskS:740,book:1800,tv:1100,fridge:1810,wash:1000,table:740}[r.item]||800;
      return {name:r.name||b.name,dim:[r.width||b.dim[0],r.depth||b.dim[1],r.height||b.dim[2]||h]};
    },
    styleFor(r){
      const t=this.types.find(o=>o.id===r.item);
      if(t)return t.color;
      if(/^closet|wardrobe|closet|sg10-closet/.test(r.item))return '#e1c39f';
      return {bed:'#b9a6cc',sofa:'#9bb9ad',deskS:'#a88d6f',book:'#b39977',tv:'#71858a',fridge:'#c5d1d9',wash:'#c5d1d9',table:'#b8a083','sg10-gray-cabinet':'#9da8b2'}[r.item]||'#adbdc8';
    },
    install(ctx){
      const {target,svg,p,a,rows,select,arm,save,scaleFor,feedback}=ctx;
      const scroller=svg.parentElement;
      const ui=document.createElement('section');ui.className='v5-tools';
      ui.innerHTML='<div class="v5-top"><div><strong>2.5D 배치 작업실</strong><small>기존 평면도 유지 · 이름 수정 및 자동 저장</small></div><div class="v5-mode"><button type="button" data-v5view="2" aria-pressed="true">2D 평면</button><button type="button" data-v5view="3" aria-pressed="false">2.5D 보기</button></div></div><div class="v5-tray"><p>가구·가전 추가 <small>기본 규격·위치는 가정이며, 2D에서 배치할 위치를 누르세요.</small></p><div class="v5-catalog"></div></div><div class="v5-view" hidden><div class="v5-camera"><button type="button" data-v5camera="-1" aria-label="2.5D 축소">−</button><button type="button" data-v5camera="0">배율 초기화</button><button type="button" data-v5camera="1" aria-label="2.5D 확대">+</button><label><input type="checkbox" class="v5-walls">벽 보기</label></div><canvas class="v5-canvas" tabindex="0" aria-label="고정된 사선에서 보는 2.5D 가구 배치"></canvas><p class="v5-help">고정 시점 · ± 버튼으로 확대·축소 · 가구를 누르면 치수 편집</p><p class="v5-notice">벽 높이는 시각화용이며, 제품 기본 규격과 신규 위치는 편집 가능한 배치 가정입니다. 콘센트 표시는 실제 전기 위치가 아니며, 설치 전 실측이 필요합니다.</p></div><div class="v5-edit"><form class="v5-form"><label class="v5-selector">편집할 가구<select name="item" aria-label="편집할 가구"><option value="">선택</option></select></label><label>이름<input name="name" maxlength="80" required placeholder="가구명"></label><label>가로(mm)<input name="width" type="number" inputmode="numeric" min="10" max="10000" required></label><label>세로·깊이(mm)<input name="depth" type="number" inputmode="numeric" min="10" max="10000" required></label><label>높이(mm)<input name="height" type="number" inputmode="numeric" min="10" max="10000" required></label><button type="button" class="v52-rename">이름만 저장</button><button type="submit">속성 저장</button><button type="button" class="v5-delete">삭제</button></form><p class="v5-state" aria-live="polite">도면 또는 목록에서 가구를 선택하세요.</p></div>';
      scroller.before(ui);
      const tray=ui.querySelector('.v5-tray'),side=target.querySelector('.le-side'),mq=matchMedia('(max-width:680px)');
      const projection=ui.querySelector('.v5-view');
      ui.insertBefore(ui.querySelector('.v5-edit'),projection);
      const slotTray=()=>{if(mq.matches||!side)ui.insertBefore(tray,projection);else side.querySelector('.le-head').after(tray);};
      slotTray();mq.addEventListener('change',slotTray);
      const get=s=>ui.querySelector(s), canvas=get('canvas'), painter=canvas.getContext('2d'), view=get('.v5-view'), help=get('.v5-state'), form=get('form'), fields=form.elements, walls=get('.v5-walls');
      const k=()=>select();
      let is3=false, last=-2, rowSignature='', zoom=1, pointer=null, projected=[], raf=0, previousDimensions=null;
      const img=new Image(); img.addEventListener('load',schedule);img.src=p.src;
      const isSg=a.name===sg10Plan45;
      const namesButton=target.querySelector('[data-do=names]');
      ui.querySelector('.v5-mode').append(namesButton);
      // The dimension layer contains text badges only (no red annotation lines).
      if(isSg){
        const ns='http://www.w3.org/2000/svg',dimLayer=document.createElementNS(ns,'g');
        dimLayer.classList.add('v52-dimensions');dimLayer.setAttribute('aria-label','사용자 측정 치수');
        for(const d of v5.dimensions){
          const tag=document.createElementNS(ns,'text');tag.setAttribute('class','v52-dimension');tag.setAttribute('x',d.x);tag.setAttribute('y',d.y);tag.setAttribute('text-anchor','middle');tag.textContent=d.cm+'cm';
          const tip=document.createElementNS(ns,'title');tip.textContent=d.name+' · 사용자 기재 '+d.cm+'cm (실측 재확인 필요)';tag.append(tip);dimLayer.append(tag);
        }
        svg.append(dimLayer);
        const note=document.createElement('details');note.className='v52-measurement';
        note.innerHTML='<summary>추가 치수 318 · 290 · 85cm / 축척 검증</summary><p>첨부 도면에 기재한 세 치수를 해당 위치에 표시했습니다. 빨간 선은 표시하지 않았으며, 기존 가구 위치·크기 및 도면 축척은 변경하지 않았습니다.</p><table><thead><tr><th>구간</th><th>입력</th><th>기존 기본 축척 환산(약)</th></tr></thead><tbody>'+v5.dimensions.map(d=>'<tr><td>'+d.name+'</td><td>'+d.cm+'cm</td><td>'+Math.round(d.px/(d.axis==='x'?p.scaleX:p.scaleY)/10)+'cm</td></tr>').join('')+'</tbody></table><p>첨부 이미지의 선 길이를 기존 도면 벽 기준점으로 환산한 참고값입니다. 기존 거실·주방 기본 축척과 차이가 있어 실측 치수와 일치한다고 단정할 수 없습니다. 다른 방의 실측 축척으로 비교해도 구간별 편차가 있습니다. 가구 구매 전 현장 실측이 필요합니다.</p>';
        ui.querySelector('.v5-top').after(note);
      }
      const wallGeometry=[
        [167,86,553,86],[594,86,1171,86],[1171,86,1171,423],[1171,423,1072,423],[1072,423,1072,799],
        [1072,799,168,799],[168,799,168,750],[168,750,32,750],[32,750,32,389],[32,389,168,389],
        [168,389,168,86],[168,389,524,389],[524,86,524,313],[524,360,524,389],
        [468,554,599,554],[638,554,663,554],[468,554,468,799],
        [663,423,663,449],[663,497,663,799],[663,423,1072,423],[1004,86,1004,155],[1004,350,1004,423]
      ];
      get('.v5-walls').closest('label').hidden=!isSg;
      function btn(label,id){const b=document.createElement('button');b.type='button';b.dataset.v5add=id;b.textContent=label;return b;}
      tray.querySelector('.v5-catalog').append(...v5.types.map((o,n)=>btn((n===0?'+ ':o.glyph+' ')+o.name,o.id)));
      function reset(){zoom=1;schedule();}
      function mode(next){is3=next;view.hidden=!next;scroller.hidden=next;ui.querySelectorAll('[data-v5view]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.v5view==='3')===next)));if(next)schedule();}
      function refresh(){
        namesButton.setAttribute('aria-pressed',String(ctx.showNames()));
        const r=rows()[k()], signature=JSON.stringify(rows().map(o=>[o.item,o.name]));
        if(signature!==rowSignature){rowSignature=signature;fields.namedItem('item').replaceChildren(new Option('선택',''),...rows().map((o,i)=>new Option(v5.sizing(o).name+' #'+(i+1),i)));}
        fields.namedItem('item').value=r?String(k()):'';
        if(k()!==last||r!==previousDimensions){last=k();previousDimensions=r; if(r){const v=v5.sizing(r);[fields.name.value,fields.width.value,fields.depth.value,fields.height.value]=[v5.mapLabel(r),...v.dim];}else for(const key of ['name','width','depth','height'])fields[key].value='';}
        for(const el of [...fields].slice(1))el.disabled=!r;
        if(is3)schedule();
      }
      fields.namedItem('item').addEventListener('change',()=>{if(fields.namedItem('item').value==='')select(-1);else select(Number(fields.namedItem('item').value));});
      form.addEventListener('submit',e=>{e.preventDefault();const r=rows()[k()];if(!r||!form.reportValidity())return;const name=fields.name.value.trim();if(!name){help.textContent='이름을 입력하세요.';return;}Object.assign(r,{name,width:+fields.width.value,depth:+fields.depth.value,height:+fields.height.value});save();help.textContent=name+' 속성을 저장했습니다.';});
      get('.v52-rename').onclick=()=>{const r=rows()[k()];if(!r)return;const name=fields.name.value.trim();if(!name||name.length>80){help.textContent='이름을 1~80자로 입력하세요.';return;}r.name=name;save();help.textContent=name+' 이름만 저장했습니다. 위치와 규격은 그대로입니다.';};
      get('.v5-delete').onclick=()=>{if(!rows()[k()])return;const label=v5.sizing(rows()[k()]).name;ctx.remove();help.textContent=label+' 삭제 · 기존 도구의 삭제 취소로 복원할 수 있습니다.';};
      target.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.v5view){mode(b.dataset.v5view==='3');return;}if(b.dataset.v5add){mode(false);arm(b.dataset.v5add);help.textContent=layMap.get(b.dataset.v5add).name+' · 2D 평면에서 위치를 누르세요.';scroller.scrollIntoView({block:'nearest'});return;}if(b.dataset.v5camera){const amount=Number(b.dataset.v5camera);if(!amount){reset();return;}zoom=Math.max(.58,Math.min(2.2,zoom*(amount>0?1.15:1/1.15)));schedule();}});
      walls.onchange=schedule;
      canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;pointer={x:e.clientX,y:e.clientY,originalX:e.clientX,originalY:e.clientY,id:e.pointerId};});
      const finish=(e,hit)=>{if(pointer?.id!==e.pointerId)return;const motion=Math.hypot(e.clientX-pointer.originalX,e.clientY-pointer.originalY);pointer=null;if(hit&&motion<5){const rect=canvas.getBoundingClientRect(),u=e.clientX-rect.left,v=e.clientY-rect.top;const face=[...projected].reverse().find(f=>f.index>=0&&inside(u,v,f.points));if(face)select(face.index);}};
      canvas.addEventListener('pointerup',e=>finish(e,true));canvas.addEventListener('pointercancel',e=>finish(e,false));
      canvas.addEventListener('keydown',e=>{if(['+','='].includes(e.key))zoom=Math.min(2.2,zoom*1.11);else if(e.key==='-')zoom=Math.max(.58,zoom/1.11);else return;e.preventDefault();e.stopPropagation();schedule();});
      const ro=new ResizeObserver(schedule);ro.observe(canvas);
      function inside(x,y,ps){let yes=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const [xi,yi]=ps[i],[xj,yj]=ps[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)yes=!yes;}return yes;}
      function schedule(){if(!is3||raf)return;raf=requestAnimationFrame(()=>{raf=0;paint();});}
      function paint(){
        const ww=canvas.clientWidth,hh=canvas.clientHeight;if(!painter||!ww||!hh)return;
        const dp=Math.min(2,devicePixelRatio||1),W=Math.round(ww*dp),H=Math.round(hh*dp);
        if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
        const c=painter,yaw=-Math.PI/6,pitch=Math.atan(1/Math.sqrt(2)),cy=Math.cos(yaw),sy=Math.sin(yaw),ce=Math.cos(pitch),se=Math.sin(pitch),mx=p.w/2,my=p.h/2;
        const aspect=Math.hypot(p.w,p.h),sc=Math.min(ww/(aspect*1.07),hh/(aspect*.83))*zoom;
        const proj=(x,y,z=0)=>{x-=mx;y-=my;const d=x*sy+y*cy;return [ww*.50+(x*cy-y*sy)*sc,hh*.55+(d*se-z*ce)*sc,d*ce+z*se];};
        const poly=(points)=>{c.beginPath();points.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();};
        c.setTransform(dp,0,0,dp,0,0);c.clearRect(0,0,ww,hh);c.fillStyle='#f0f3f2';c.fillRect(0,0,ww,hh);
        const base=[proj(0,0),proj(p.w,0),proj(p.w,p.h),proj(0,p.h)];
        c.save();c.shadowColor='#1e333454';c.shadowBlur=18;c.shadowOffsetY=9;poly(base);c.fillStyle='#fff';c.fill();c.restore();
        if(img.complete&&img.naturalWidth){const [o,x,,y]=base;c.save();c.transform((x[0]-o[0])/p.w,(x[1]-o[1])/p.w,(y[0]-o[0])/p.h,(y[1]-o[1])/p.h,o[0],o[1]);c.drawImage(img,0,0,p.w,p.h);c.restore();}
        let faces=[];
        function prism(tx,ty,w,d,h,z,angle,color,index,fish=false){
          const r=angle*Math.PI/180, ca=Math.cos(r),sa=Math.sin(r), pts=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
          const at=(x,y,a)=>proj(tx+ca*x-sa*y,ty+sa*x+ca*y,a);
          const lo=pts.map(([x,y])=>at(x,y,z)),hi=pts.map(([x,y])=>at(x,y,z+h));
          const shades=['aa','c7','b5','ce'];
          for(let j=0;j<4;j++){const t=(j+1)%4;faces.push({points:[lo[j],lo[t],hi[t],hi[j]],color:color+shades[j],index});}
          faces.push({points:hi,color,index,marks:fish?Array.from({length:10},(_,n)=>at((n%5-2)*w*.16,(n<5?-.18:.19)*d,z+h+1)):null});
        }
        if(isSg&&walls.checked)for(const [x1,y1,x2,y2]of wallGeometry){const dx=x2-x1,dy=y2-y1;prism((x1+x2)/2,(y1+y2)/2,Math.hypot(dx,dy),6,77,0,Math.atan2(dy,dx)*180/Math.PI,'#acafaa',-1);}
        for(const [i,r] of rows().entries()){
          const v=v5.sizing(r),xs=scaleFor(r,'x'),ys=scaleFor(r,'y'), t=v5.types.find(o=>o.id===r.item), kscale=Math.sqrt(xs*ys);
          if(Math.abs(xs-ys)<.0001){prism(r.x,r.y,v.dim[0]*xs,v.dim[1]*ys,v.dim[2]*kscale,(t?.lift||0)*kscale,r.angle,v5.styleFor(r),i,r.item==='v5-aquarium');}
          else {
            const w=v.dim[0],d=v.dim[1],z=(t?.lift||0)*kscale,h=v.dim[2]*kscale,ang=r.angle*Math.PI/180, ca=Math.cos(ang),sa=Math.sin(ang);
            const at=(x,y,l)=>proj(r.x+xs*(ca*x-sa*y),r.y+ys*(sa*x+ca*y),l);
            const pts=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
            const lo=pts.map(q=>at(...q,z)),hi=pts.map(q=>at(...q,z+h)),color=v5.styleFor(r);
            for(let j=0;j<4;j++){const t=(j+1)%4;faces.push({points:[lo[j],lo[t],hi[t],hi[j]],color:color+['aa','c7','b5','ce'][j],index:i});}
            faces.push({points:hi,color,index:i,marks:r.item==='v5-aquarium'?Array.from({length:10},(_,n)=>at((n%5-2)*w*.16,(n<5?-.18:.19)*d,z+h+1)):null});
          }
        }
        const depth=f=>f.points.reduce((s,r)=>s+r[2],0)/f.points.length;
        faces.sort((a,b)=>depth(a)-depth(b));projected=faces;
        for(const f of faces){poly(f.points);c.fillStyle=f.color;c.fill();c.strokeStyle=f.index===k()?'#073b52':'#23363866';c.lineWidth=f.index===k()?1.8:.65;c.stroke();if(f.marks){for(const [x,y]of f.marks){c.fillStyle='#f4a645';c.beginPath();c.ellipse(x,y,2.1,1.3,0,0,6.283);c.fill();c.beginPath();c.moveTo(x-1,y);c.lineTo(x-3.5,y-1.5);c.lineTo(x-3.5,y+1.5);c.fill();}}}
        if(ctx.showNames()){
          c.font='600 11px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
          for(const r of rows()){
            const v=v5.sizing(r),t=v5.types.find(o=>o.id===r.item),ks=Math.sqrt(scaleFor(r,'x')*scaleFor(r,'y')),pt=proj(r.x,r.y,(v.dim[2]+(t?.lift||0))*ks);
            c.strokeStyle='#fffdf6';c.lineWidth=3;c.strokeText(v5.mapLabel(r),pt[0],pt[1]);c.fillStyle='#20362f';c.fillText(v5.mapLabel(r),pt[0],pt[1]);
          }
        }
        canvas.dataset.names=String(ctx.showNames());canvas.dataset.yaw=yaw.toFixed(4);canvas.dataset.zoom=zoom.toFixed(3);canvas.dataset.furniture=String(rows().length);
      }
      refresh();return {refresh,schedule};
    }
  };
}
const css=String.raw`<style id="workbench5-css">
.v5-tools{border:1px solid #cbd7d3;border-radius:14px;margin:16px 0 12px;background:#fbfdfc;overflow:hidden;color:#20362f}
.v5-top,.v5-tray,.v5-edit,.v5-camera{padding:12px 15px}.v5-top{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#edf5f1}.v5-top strong{display:block;font-size:17px}.v5-tools small{font-size:12px;color:#4f6a60;font-weight:normal}.v5-mode,.v5-catalog,.v5-camera{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.v5-tools button,.v5-tray button{color:#21453c;border:1px solid #afc8bd;border-radius:8px;background:white;padding:7px 10px;font-weight:700;font-size:13px;cursor:pointer}.v5-tools button[aria-pressed="true"],.v5-tools form button[type=submit]{color:white;background:#17604c;border-color:#17604c}.v5-tray p{margin:0 0 6px;font-weight:700}.le-side .v5-tray{border-bottom:1px solid #dbe5df;background:#edf5f1}.v5-tray p small{display:block;font-size:12px;font-weight:400;color:#4f6a60}.le-side .v5-catalog{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.le-side .v5-catalog button{text-align:left;overflow-wrap:anywhere;min-height:39px;padding:6px}.v5-edit{border-top:1px solid #dbe5df}.v5-form{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.v5-tools label{font-size:12px;font-weight:700}.v5-form label{display:grid;gap:3px}.v5-form input,.v5-form select{max-width:170px;border:1px solid #b9cfc4;border-radius:7px;padding:7px 8px;background:white;color:#243d34;min-height:35px}.v5-form input[type=number]{width:96px}.v5-tools button:disabled{opacity:.48;cursor:default}.v5-state,.v5-help,.v5-notice{font-size:12px;margin:8px 0 0;color:#495e56}.v5-state{min-height:18px}.v5-help,.v5-notice{padding:0 15px 8px}.v5-canvas{width:100%;height:clamp(270px,57vw,560px);display:block;touch-action:pan-y;cursor:pointer;background:#edf3ee}.v5-tools [hidden],.le-scroll[hidden]{display:none!important}.v5-delete{color:#944534!important}.v5-tools :focus-visible{outline:2px solid #125f7b;outline-offset:2px}
 .v52-dimensions{pointer-events:none}.v52-dimension{font:700 21px system-ui,sans-serif;fill:#164f75;stroke:#fffdf6;stroke-width:5px;stroke-linejoin:round;paint-order:stroke}.v52-measurement{padding:8px 15px;border-top:1px solid #dbe5df;font-size:12px;color:#395c52}.v52-measurement summary{font-weight:700;cursor:pointer}.v52-measurement table{border-collapse:collapse;width:100%;max-width:540px}.v52-measurement th,.v52-measurement td{border:1px solid #cbd7d3;padding:4px 8px;text-align:left}.le-map-label{font-size:13px!important;paint-order:stroke;stroke-width:4px!important}.v52-rename{background:#e5f4ee!important;border-color:#7eb3a3!important}
@media(max-width:540px){.v5-top{align-items:flex-start}.v5-top strong{font-size:15px}.v5-mode{justify-content:flex-end}.v5-tools button{min-height:36px}.v5-form input[type=number]{width:84px}.v5-selector{flex-basis:100%}.v5-canvas{height:320px}}
</style>`;
function patchLayout5(source,{selectInitial=true}={}){
  const change=(before,after)=>{if(!source.includes(before))throw Error('호환되는 기존 도면 형식을 찾지 못했습니다: '+before.slice(0,45));source=source.replace(before,()=>after)};
  change('</style>','</style>'+css);
  const hook="const layItems=[";
  change(hook,'const v5=('+layout5Runtime.toString()+')();\n'+hook);
  change('const layMap=new Map(layItems.map(r=>[r.id,r]));',String.raw`for(const r of v5.types){
    const product='art-'+r.id;
    const shapes=r.id==='v5-aquarium'?Array.from({length:10},(_,n)=>'<path d="M'+(54+n%5*22)+' '+(59+Math.floor(n/5)*70)+' l-5 -3 v6 z" fill="#ef9b4f"/><ellipse cx="'+(57+n%5*22)+'" cy="'+(59+Math.floor(n/5)*70)+'" rx="5" ry="3" fill="#ffd577"/>').join(''):'<text x="100" y="112" text-anchor="middle" fill="#184343" font-size="65">'+r.glyph+'</text>';
    const art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect x="3" y="3" width="194" height="194" rx="25" fill="'+r.color+'" stroke="#41615a" stroke-width="6"/>'+shapes+'</svg>';
    const url=URL.createObjectURL(new Blob([art],{type:'image/svg+xml'}));iconUrls112[product]=url;
    DATA.sprites[product]={ux:1,uz:1};DATA.layoutArt[r.id]={product};layItems.push({...r,room:'추가 가구·설비',qty:1});
  }
  const layMap=new Map(layItems.map(r=>[r.id,r]));`);
  change('revision:45,apartments:DATA.apts','revision:50,apartments:DATA.apts');
  change('const layStorageKey = layKey + ":file:" + embeddedLayout.fileId;', 'const layLegacyStorageKey=layKey+":file:"+embeddedLayout.fileId;const layStorageKey=layLegacyStorageKey+":v5";');
  change('localStorage.getItem(layStorageKey);if(s)', 'localStorage.getItem(layStorageKey)||localStorage.getItem(layLegacyStorageKey);if(s)');
  change("const src=a.name===sg10Plan45&&(obj.revision||0)<45?layoutMigrate45(a.placed):a.placed;return src.filter",
   "let src=a.name===sg10Plan45&&(obj.revision||0)<45?layoutMigrate45(a.placed):a.placed;if(a.name===sg10Plan45&&(obj.revision||0)<50){const existing=new Set(src.map(r=>r.item));src=[...src,...v5.defaults.filter(d=>!existing.has(d.item)).slice(0,Math.max(0,250-src.length))];}return src.filter");
  const validate='return {item:r.item,x:r.x,y:r.y,angle:r.angle,flip:!!r.flip,reference:i===0&&r.reference===true};';
  change(validate,"const extra={};if(typeof r.name==='string'&&r.name.trim()&&r.name.trim().length<=80)extra.name=r.name.trim();for(const key of ['width','depth','height'])if(Number.isFinite(r[key])&&r[key]>=10&&r[key]<=10000)extra[key]=r[key];return {item:r.item,x:r.x,y:r.y,angle:r.angle,flip:!!r.flip,reference:i===0&&r.reference===true,...extra};");
  change('let selected=-1,armed=null,factor=1,drag=null','let v5View=null;let selected=-1,armed=null,factor=1,drag=null');
  change('showNames=false,pendingRestore=null','showNames=true,pendingRestore=null');
  change('data-do="names" aria-pressed="false"','data-do="names" aria-pressed="true"');
  change('item=r&&layMap.get(r.item);target.querySelector' ,'item=r&&v5.sizing(r);target.querySelector');
  change("창을 닫기 전에 JSON으로 백업하세요.", "창을 닫기 전에 JSON으로 백업하세요.");
  change("배치 JSON으로 백업하세요.';}", "배치 JSON으로 백업하세요.';v5View?.refresh();}");
  change('const v=layMap.get(r.item),img=DATA.sprites','const v=v5.sizing(r),img=DATA.sprites');
  change('${esc(layMap.get(r.item).name)}</text>','${esc(v5.mapLabel(r))}</text>');
  change('rows().push({item,x:xy.x','rows().push({...(template||{}),item,x:xy.x');
  change('const name=layMap.get(rows()[selected].item).name;', 'const name=v5.sizing(rows()[selected]).name;');
  change('const r=rows()[selected],pt=coord(e);r.x=','const r=rows()[selected],pt=coord(e);r.x=');
  change('layViews[i]={sync:state,reopen:',"v5View=v5.install({target,svg,p,a,rows,select:(...args)=>{if(!args.length)return selected;selected=args[0];armed=null;draw();},arm:id=>{selected=-1;armed=id;draw();},save,scaleFor,showNames:()=>showNames,feedback:feedback113,remove});\n layViews[i]={sync:state,reopen:");
  if(selectInitial)change('overview114();appendEvidence19();','nav.children[DATA.apts.findIndex(o=>o.name===sg10Plan45)]?.click();overview114();appendEvidence19();');
  source=source.replaceAll('배치 비교 v4.4','배치 비교 v5.2');
  return source;
}
if(typeof module==='object'&&module.exports){module.exports={patchLayout5,layout5Runtime};return;}
(async()=>{const frame=document.querySelector('#layout5'), msg=document.querySelector('#boot5');if(!frame)return;try{const r=await fetch('./index.html',{cache:'no-cache'});if(!r.ok)throw Error('기존 도면을 열지 못했습니다.');const source=await r.text();frame.srcdoc=patchLayout5(source);frame.hidden=false;msg.hidden=true;}catch(e){msg.textContent=e.message+' 기존 2D 페이지를 이용할 수 있습니다.';const a=document.createElement('a');a.href='./index.html';a.textContent=' 기존 2D 열기';msg.append(a);}})();
})();
