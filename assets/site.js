'use strict';
/* Campaña de precios rebajados. Entre «desde» y «hasta» (hora de Madrid) la web enseña estos precios y luego vuelve sola a los normales.
   El precio que se cobra lo decide el script de pedidos (CAMPANAS en Codigo.gs): las fechas y los precios tienen que coincidir. */
const CAMPANA={nombre:'Green Friday',desde:'2026-11-26T00:00:00+01:00',hasta:'2026-11-29T23:59:59+01:00',
  precios:{Camiseta:8,Sudadera:18,Braga:5},
  texto:'Camisetas a 8 €, sudaderas a 18 € y bragas polares a 5 €. Hasta el domingo 29 a las 23:59.'};
(function(){
  const t=Date.now();if(t<Date.parse(CAMPANA.desde)||t>Date.parse(CAMPANA.hasta))return;
  document.body.classList.add('en-campana');
  const enPedidos=!!document.querySelector('#pedido-form');
  const franja=document.createElement(enPedidos?'div':'a');franja.className='franja-campana';
  if(!enPedidos)franja.href='pedidos.html';
  const b=document.createElement('strong');b.textContent=CAMPANA.nombre;
  const sp=document.createElement('span');sp.textContent=CAMPANA.texto;
  franja.append(b,sp);
  if(!enPedidos){const ir=document.createElement('span');ir.className='ir';ir.textContent='Ir a la tienda →';franja.append(ir);}
  document.body.prepend(franja);
  // Formulario: el total se calcula con data-precio.
  document.querySelectorAll('input[data-producto]').forEach(i=>{const p=CAMPANA.precios[i.dataset.producto];if(p!=null)i.dataset.precio=String(p);});
  document.querySelectorAll('fieldset').forEach(fs=>{
    const i=fs.querySelector('input[data-producto]'),leg=fs.querySelector('.leg-precio');if(!i||!leg)return;
    const p=CAMPANA.precios[i.dataset.producto];if(p==null)return;
    const m=leg.textContent.match(/^(\d+) €(.*)$/);if(!m)return;
    leg.textContent='';const s=document.createElement('s');s.textContent=m[1]+' €';const n=document.createElement('b');n.className='precio-campana';n.textContent=' '+p+' €';
    leg.append(s,n,document.createTextNode(m[2]));
  });
  // Fichas de producto
  const fichas={'Camiseta':'Camiseta','Sudadera':'Sudadera','Braga polar':'Braga'};
  document.querySelectorAll('.productos article').forEach(a=>{
    const h=a.querySelector('h2'),pr=a.querySelector('.precio');if(!h||!pr)return;
    const p=CAMPANA.precios[fichas[h.textContent.trim()]];if(p==null)return;
    const viejo=pr.textContent.trim();pr.textContent='';const s=document.createElement('s');s.textContent=viejo;
    pr.append(s,document.createTextNode(' '+p+' €'));a.classList.add('rebajado');
  });
})();
document.body.classList.add('js');
const menuButton=document.querySelector('.menu-toggle');
const menu=document.querySelector('#menu');
menuButton.hidden=false;
function closeMenu(){menu.classList.remove('is-open');menuButton.setAttribute('aria-expanded','false');}
menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menu.classList.toggle('is-open',open);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.classList.contains('is-open')){closeMenu();menuButton.focus();}});
menu.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('click',event=>{if(!event.target.closest('.header'))closeMenu();});
let statusTimer;
function notify(message){const status=document.querySelector('#status');status.textContent=message;clearTimeout(statusTimer);statusTimer=setTimeout(()=>{status.textContent='';},4500);}
async function copy(url,button){
  let result=button.parentElement.querySelector('.copied-url');
  if(!result){result=document.createElement('label');result.className='copied-url';const label=document.createElement('span');label.textContent='Enlace directo (selecciónalo y cópialo):';const input=document.createElement('input');input.readOnly=true;input.addEventListener('click',()=>input.select());result.append(label,input);button.parentElement.append(result);}
  result.querySelector('input').value=url;
  notify('Enlace preparado debajo del botón.');
  try{if(!navigator.clipboard)throw new Error('Clipboard unavailable');await Promise.race([navigator.clipboard.writeText(url),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Timeout')),1500))]);notify('Enlace copiado.');}
  catch{notify('No se pudo copiar solo. Selecciona el enlace que aparece debajo.');}
}
document.querySelectorAll('.copy-link').forEach(button=>button.addEventListener('click',()=>{const url=new URL(location.href);url.hash=button.dataset.target;copy(url.href,button);}));
document.querySelectorAll('.copy-url').forEach(button=>button.addEventListener('click',()=>copy(new URL(button.dataset.url,location.href).href,button)));
const contactForm=document.querySelector('#contact-form');
if(contactForm){
  const config=window.ASAMBLEA_CONTACTO||{};
  const sendButton=document.querySelector('#send-message');
  const sendStatus=document.querySelector('#send-status');
  const endpointValid=typeof config.endpoint==='string'&&/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(config.endpoint);
  const ready=endpointValid&&config.privacidadRevisada===true;
  const tema=new URLSearchParams(location.search).get('tema');const temas={caja:'Caja de resistencia',material:'Material solidario'};if(temas[tema])document.querySelector('#subject').value=temas[tema];
  if(ready){sendButton.disabled=false;sendStatus.textContent='';const state=document.querySelector('#contact-state');state.textContent='O usa el formulario: llega al mismo correo.';state.classList.add('activo');}
  contactForm.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!ready){sendStatus.textContent='El formulario todavía no está activo. Mientras tanto, escríbenos a asambleaceipperu@gmail.com.';return;}
    if(!contactForm.reportValidity())return;
    if(!document.querySelector('#message').value.trim()){sendStatus.textContent='Escribe un mensaje antes de enviarlo.';document.querySelector('#message').focus();return;}
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);
    sendButton.disabled=true;sendStatus.textContent='Enviando mensaje…';
    try{
      const response=await fetch(config.endpoint,{method:'POST',body:new FormData(contactForm),headers:{Accept:'application/json'},signal:controller.signal});
      if(!response.ok)throw new Error('Service did not accept the message');
      contactForm.reset();sendStatus.textContent='Mensaje enviado. Gracias por escribirnos.';
    }catch{sendStatus.textContent='No se ha podido enviar. Tu texto sigue aquí: inténtalo de nuevo en unos minutos o pregunta en la asamblea.';}
    finally{clearTimeout(timer);sendButton.disabled=false;}
  });
}

/* Formulario de pedidos: resumen y total en vivo; envío a la hoja de Google (si está configurada) o, si no, a Formspree. */
const pedidoForm=document.querySelector('#pedido-form');
if(pedidoForm){
  const config=window.ASAMBLEA_CONTACTO||{};
  const hoja=typeof config.pedidos==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.pedidos)?config.pedidos:'';
  const formspree=typeof config.endpoint==='string'&&/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(config.endpoint)&&config.privacidadRevisada===true?config.endpoint:'';
  const enviar=document.querySelector('#ped-enviar');const estado=document.querySelector('#ped-estado');
  const vista=document.querySelector('#ped-vista');const cantidades=[...pedidoForm.querySelectorAll('input[data-producto]')];
  const euros=n=>n.toLocaleString('es-ES')+' €';
  const num=i=>Math.max(0,Math.min(50,Math.floor(+i.value||0)));
  const MINIMO=10;
  const GRUPOS=[['Camiseta','Camisetas'],['Sudadera','Sudaderas'],['Tote','Tote bags'],['Braga','Bragas polares'],['Chapa','Chapas'],['Rifa','Rifa']];
  function calcular(){
    const out=[];let total=0;
    for(const [prod,nombre] of GRUPOS){
      const items=cantidades.filter(i=>i.dataset.producto===prod&&num(i)>0);
      const n=items.reduce((a,i)=>a+num(i),0);if(!n)continue;
      const importe=n*(+items[0].dataset.precio);total+=importe;
      if(prod==='Rifa')out.push(`Rifa: ${n} ${n===1?'participación':'participaciones'} (${euros(importe)})`);
      else if(!items[0].dataset.detalle)out.push(`${nombre}: ${n} (${euros(importe)})`);
      else out.push(`${nombre}: ${items.map(i=>`${num(i)} × ${i.dataset.detalle}`).join(', ')} (${euros(importe)})`);
    }
    return {lineas:out,total};
  }
  function actualizar(){
    cantidades.forEach(i=>{if(i.value!==''&&String(num(i))!==i.value)i.value=num(i);});
    const {lineas,total}=calcular();const p=vista.querySelector('p');p.replaceChildren();
    document.querySelector('#ped-total').textContent=euros(total);
    if(!lineas.length)p.textContent='Todavía no has elegido nada.';
    else lineas.forEach((t,k)=>{if(k)p.append(document.createElement('br'));p.append(t);});
    let aviso=vista.querySelector('.minimo');
    if(total>0&&total<MINIMO){if(!aviso){aviso=document.createElement('p');aviso.className='minimo';vista.append(aviso);}aviso.textContent=`La compra mínima es de ${euros(MINIMO)}: te faltan ${euros(MINIMO-total)}.`;}
    else if(aviso)aviso.remove();
    return {lineas,total};
  }
  const recogeBox=document.querySelector('#ped-recoge-box');const recoge=document.querySelector('#ped-recoge');
  const recogida=()=>(pedidoForm.querySelector('input[name="recogida"]:checked')||{}).value||'';
  function verRecoge(){const otro=recogida()==='Alguien del cole';if(recogeBox){recogeBox.hidden=!otro;recoge.required=otro;}}
  pedidoForm.addEventListener('change',verRecoge);
  pedidoForm.addEventListener('input',actualizar);
  if(hoja||formspree)enviar.disabled=false;else estado.textContent='Las reservas todavía no están activas. Escríbenos a asambleaceipperu@gmail.com.';
  pedidoForm.addEventListener('submit',async ev=>{
    ev.preventDefault();
    const {lineas,total}=actualizar();
    if(!lineas.length){estado.textContent='Elige al menos una camiseta, una sudadera, una tote bag o unas chapas.';return;}
    if(total<MINIMO){estado.textContent=`La compra mínima es de ${euros(MINIMO)}. Te faltan ${euros(MINIMO-total)}: añade algo más a tu reserva.`;return;}
    const radio=pedidoForm.querySelector('input[name="recogida"]');
    if(radio&&!recogida()){radio.reportValidity();estado.textContent='Elige cómo vas a recogerlo.';return;}
    if(recoge&&recoge.required&&!recoge.value.trim()){recoge.value='';recoge.reportValidity();return;}
    for(const id of ['#ped-nombre','#ped-email','#ped-privacidad']){const el=document.querySelector(id);if(!el.checkValidity()){el.reportValidity();return;}}
    const ref='P-'+new Date().toISOString().slice(5,10).replace('-','')+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
    document.querySelector('#ped-ref').value=ref;
    const rec=recogida()==='Alguien del cole'?`Lo recoge ${recoge.value.trim()}`:'Lo recoge en el cole quien reserva';
    document.querySelector('#ped-resumen').value=lineas.join('\n')+`\nTotal: ${euros(total)}\nRecogida: ${rec}`;
    document.querySelector('#ped-importe').value=String(total);
    document.querySelector('#ped-asunto').value=`Pedido ${ref} · ${document.querySelector('#ped-nombre').value.trim()} · ${euros(total)}`;
    const ctrl=new AbortController();const t=setTimeout(()=>ctrl.abort(),25000);
    enviar.disabled=true;estado.textContent='Enviando la reserva…';
    try{
      const datos=new FormData(pedidoForm);
      if(hoja){
        // Google Apps Script no permite leer la respuesta desde otro dominio: se envía en modo no-cors.
        await fetch(hoja,{method:'POST',mode:'no-cors',body:new URLSearchParams(datos),signal:ctrl.signal});
      }else{
        const r=await fetch(formspree,{method:'POST',body:datos,headers:{Accept:'application/json'},signal:ctrl.signal});
        if(!r.ok)throw new Error('Formspree');
      }
      pedidoForm.reset();actualizar();verRecoge();
      const ok=document.createElement('span');ok.className='ok';
      ok.textContent=`Reserva enviada. Tu número es ${ref} y el importe, ${euros(total)}. Te escribiremos desde asambleaceipperu@gmail.com para confirmarla y explicarte cómo pagar.`;
      estado.replaceChildren(ok);
    }catch{estado.textContent='No se ha podido enviar. Tu reserva sigue aquí: inténtalo de nuevo o escríbenos a asambleaceipperu@gmail.com.';}
    finally{clearTimeout(t);enviar.disabled=false;}
  });
  actualizar();
}

/* Instagram: el perfil se inserta solo cuando la persona lo pide (así no se carga nada de Meta sin pulsar). */
document.querySelectorAll('[data-ig-cargar]').forEach(boton=>boton.addEventListener('click',()=>{
  const url=boton.dataset.igCargar;const feed=document.querySelector('[data-ig-feed]');if(!feed||!/^https:\/\/www\.instagram\.com\/[\w.]+\/$/.test(url))return;
  const bq=document.createElement('blockquote');bq.className='instagram-media';bq.dataset.instgrmPermalink=url;bq.dataset.instgrmVersion='14';
  const a=document.createElement('a');a.href=url;a.rel='noopener';a.textContent='Ver nuestras publicaciones en Instagram';bq.append(a);
  feed.classList.add('ig-embed');feed.replaceChildren(bq);boton.closest('.ig-cargar').remove();
  if(window.instgrm&&window.instgrm.Embeds)window.instgrm.Embeds.process();
  else{const sc=document.createElement('script');sc.async=true;sc.src='https://www.instagram.com/embed.js';document.body.append(sc);}
}));

/* Disponibilidad: el script de pedidos dice, para cada talla, si está en stock, en camino o por encargar (no da cantidades). */
(function(){
  const form=document.querySelector('#pedido-form');
  const url=(window.ASAMBLEA_CONTACTO||{}).pedidos;
  if(!form||typeof url!=='string'||!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url))return;
  // Textos que se ven en la web (mandan sobre los del script). Las chapas no llevan etiqueta: siempre se pueden hacer.
  const TEXTOS={stock:'En stock',camino:'En camino · hasta 2 semanas',encargo:'Encargado · llega antes de 2 semanas'};
  window.__disponibilidad=function(d){
    if(!d||!d.ok||!d.estados)return;
    const textos=Object.assign({},d.textos||{},TEXTOS);let alguna=false;
    Object.keys(d.estados).forEach(function(clave){
      const estado=d.estados[clave];if(!/^(stock|camino|encargo)$/.test(estado)||/^chapa_/.test(clave))return;
      const input=form.querySelector('input[name="'+clave.replace(/"/g,'')+'"]');if(!input)return;
      const sitio=input.closest('label')||input.parentElement;if(!sitio||sitio.querySelector('.disp'))return;
      const s=document.createElement('small');s.className='disp disp-'+estado;s.textContent=String(textos[estado]||estado);
      sitio.append(s);alguna=true;
    });
    if(alguna){
      const intro=form.querySelector('fieldset');
      if(intro&&!form.querySelector('.disp-nota')){const p=document.createElement('p');p.className='disp-nota';
        p.textContent='Junto a cada talla verás si está en stock, en camino o encargada. Todo se puede reservar.';intro.before(p);}
    }
  };
  const s=document.createElement('script');s.src=url+'?disponibilidad=1&callback=__disponibilidad';s.async=true;
  s.onerror=function(){};document.body.append(s);
})();
