const GLYPHS = {
  reposts:'M4 10V8a3 3 0 0 1 3-3h12m-3-3 3 3-3 3M20 14v2a3 3 0 0 1-3 3H5m3 3-3-3 3-3',
  posts:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  likes:'M12 21 3.6 12.5C-2 6 6 0 12 6c6-6 14 0 8.4 6.5Z',
  favorites:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
  dms:'M21 11a9 8 0 0 1-9 8H9l-5 3 1-6a9 8 0 1 1 16-5ZM8 10h8m-8 4h5',
  activity:'M3 11a9 9 0 1 1 2 7M3 5v6h5m4-4v6l4 2',
  settings:'M9 4 10 2h4l1 2 2 1 2-.2 2 3.4-1.5 2v3.6l1.5 2-2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.4 1.5-2v-3.6L3 8.2l2-3.4 2 .2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  filters:'M3 7h6m4 0h8M3 17h11m4 0h3M13 7a2 2 0 1 0-4 0 2 2 0 0 0 4 0m5 10a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  close:'M6 6l12 12M18 6 6 18', minimize:'M5 12h14',back:'M11 5l-7 7 7 7M4 12h16',
  scan:'M9 3H5q-2 0-2 2v4m18 0V5q0-2-2-2h-4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4M2 12h20',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  open:'M14 4h6v6m0-6L10 14m-1-9H5a2 2 0 0 0-2 2v12q0 2 2 2h12q2 0 2-2v-4',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  play:'M7 4v16l13-8z',
  exclude:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12h8',
  views:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  check:'M5 12l5 5 10-11',pause:'M8 5v14m8-14v14',stop:'M5 5h14v14H5z',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2',
  repeat:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  down:'M6 9l6 6 6-6', sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  shield:'M12 2 4 5v6c0 6 5 9 8 11 3-2 8-5 8-11V5zM8 12l3 3 5-6',
  logo:'M8 5h13l-8 14H6a3 3 0 0 1-3-3l3-5h7M14 5l-8 14'
};
function icon(key,size=18) {
  const make = tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const svg=make('svg');
  for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'currentColor',
    'stroke-width':key==='logo'?2.6:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
  const path=make('path');
  path.setAttribute('d',GLYPHS[key]);
  svg.append(path);
  if (key==='logo') {
    path.setAttribute('stroke','#ff385e');
    const mark=make('path');
    mark.setAttribute('stroke','#2acec6');
    mark.setAttribute('d','M3 5h1M2 10h1');
    svg.append(mark);
  }
  return svg;
}

// Never interpret a caption, account name, error or persisted value as markup.
function h(tag,attrs,...children) {
  const el=document.createElement(tag);
  if (typeof attrs==='string') el.className=attrs;
  else for (const [key,value] of Object.entries(attrs||{})) {
    if (value==null || value===false) continue;
    el.setAttribute(key,value===true?'':String(value));
  }
  el.append(...children.flat().filter(x=>x!=null && x!==false));
  return el;
}
const div=(cls,...children)=>h('div',cls,...children);
const txt=(content,cls='')=>h('span',cls,content);
const btn=(key,label,glyph,cls='',attrs={})=>h('button',{type:'button','data-act':key,class:cls,...attrs},glyph&&icon(glyph,16),label);
const tool=(key,title,glyph,attrs={})=>btn(key,null,glyph,'tool',{title,'aria-label':title,...attrs});
const field=(name,value='',attrs={})=>h('input',{name,value,...attrs});
const optionList=(name,options,value,attrs={})=>h('select',{name,...attrs},Object.entries(options).map(([k,label])=>h('option',{value:k,selected:k===value},label)));
const linkOut=(href,label,cls='')=>h('a',{href,class:cls,target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer'},label,icon('open',14));
const switcher=(name,checked,label)=>h('label','switch',field(name,'',{type:'checkbox',checked}),txt('','track'),label);
