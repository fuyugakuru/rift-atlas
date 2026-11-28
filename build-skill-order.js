// Shared player build leveling grid: one skill point per champion level.
(() => {
  'use strict';
  const names=['Первое умение','Второе умение','Третье умение','Ультимейт'];
  function valid(sequence, champion, partial=false){
    if(!Array.isArray(sequence))return false;
    if(!sequence.length)return true;
    if(sequence.length!==15)return false;
    const ranks=[0,0,0,0],jayce=champion==='jayce';
    return sequence.every((skill,index)=>{
      if(partial&&skill===0)return true;
      if(!Number.isInteger(skill)||skill<1||skill>(jayce?3:4))return false;
      const rank=++ranks[skill-1],level=index+1;
      return skill===4 ? rank<=3&&level>=1+rank*4 : rank<=(jayce?5:4)&&level>=rank*2-1;
    });
  }
  function grid(champion, initial=[], onChange){
    let sequence=initial.length===15?[...initial]:Array(15).fill(0);
    const root=document.createElement('div');root.className='bso';
    const message=document.createElement('p');message.className='bso-message';message.setAttribute('role','status');
    const table=document.createElement('table');table.className='bso-grid';
    const caption=document.createElement('caption');caption.textContent='Прокачка навыков по уровням';table.append(caption);
    function draw(){
      table.querySelectorAll('thead,tbody').forEach(n=>n.remove());
      const thead=document.createElement('thead'),head=document.createElement('tr');thead.append(head);table.append(thead);head.append(document.createElement('th'));
      for(let level=1;level<=15;level++){const th=document.createElement('th');th.scope='col';th.textContent=level;head.append(th);}
      const body=document.createElement('tbody');table.append(body);
      for(let skill=1;skill<=(champion==='jayce'?3:4);skill++){
        const row=document.createElement('tr'),label=document.createElement('th');body.append(row);label.scope='row';label.textContent=skill===4?'R':skill;label.title=names[skill-1];row.append(label);
        let rank=0;
        for(let i=0;i<15;i++){
          const cell=document.createElement('td'),selected=sequence[i]===skill;row.append(cell);if(selected)rank++;
          const control=document.createElement(onChange?'button':'span');control.className='bso-cell';control.textContent=selected?rank:'·';
          control.setAttribute('aria-label',`${names[skill-1]}, уровень ${i+1}${selected?', ранг '+rank:''}`);
          if(selected)control.classList.add('is-selected');
          if(onChange){control.type='button';control.setAttribute('aria-pressed',String(selected));control.onclick=()=>{
            const next=[...sequence];next[i]=selected?0:skill;
            if(!valid(next,champion,true)){message.textContent='Этот ранг ещё недоступен на выбранном уровне. Проверь предыдущие улучшения.';return;}
            sequence=next;message.textContent='';draw();onChange(sequence.some(Boolean)?[...sequence]:[]);
          };}
          cell.append(control);
        }
      }
    }
    root.append(table);
    if(onChange){const clear=document.createElement('button');clear.type='button';clear.className='pb-button';clear.textContent='Без прокачки';clear.onclick=()=>{sequence=Array(15).fill(0);message.textContent='';draw();onChange([]);};root.append(clear,message);}
    draw();
    return {element:root,set(value){sequence=value?.length===15?[...value]:Array(15).fill(0);message.textContent='';draw();}};
  }
  function append(parent,build,champion){
    if(!build?.skill_order?.length)return;
    const details=document.createElement('details');details.className='bso-details';
    const title=document.createElement('summary');title.textContent='Прокачка навыков';details.append(title,grid(champion||build.champion_id,build.skill_order).element);parent.append(details);
  }
  window.RiftBuildSkills={valid,grid,append};
})();
