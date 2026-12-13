import {validarTelefone} from './painel-emprestimos.mjs';
import {mostrarMensagemWhatsApp} from './abrir-whatsapp-ui.mjs';
export function mensagemAniversario(user,ano){
 const status=Number(user.bonusAniversarioProcessadoAno)===ano?user.bonusAniversarioStatus:null;
 const frases=[`Olá, ${user.nome||'cliente'}! 🎂 A equipe IsaCred deseja um feliz aniversário, com muita saúde, alegria e realizações!`];
 if(status==='concedido')frases.push('🎁 O seu bônus de aniversário de 5.000 Isacoins foi creditado na sua conta.');
 else if(status==='negado_atraso')frases.push('O bônus de aniversário não foi liberado porque foram identificadas parcelas em atraso. Se precisar conferir os pagamentos, fale conosco.');
 else frases.push('O bônus de aniversário é analisado pelo sistema conforme as regras e a situação das parcelas. Confira sua conta após o processamento.');
 frases.push('Agradecemos por fazer parte da IsaCred. Aproveite o seu dia!');return frases.join('\n\n');
}
export function aniversariantes(users,now=new Date()){
 return users.flatMap(user=>{
  if(user.tipoRegistro==='teste'||user.teste===true)return [];
  const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(user.dataNascimento||''));if(!m)return [];
  const dia=Number(m[1]),mes=Number(m[2]),nasc=new Date(Date.UTC(Number(m[3]),mes-1,dia));if(nasc.getUTCDate()!==dia||nasc.getUTCMonth()!==mes-1)return [];
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:user.pais==='PT'?'Europe/Lisbon':'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}),parts=Object.fromEntries(f.formatToParts(now).map(x=>[x.type,x.value]));
  const year=Number(parts.year),today=Date.UTC(year,Number(parts.month)-1,Number(parts.day));let next=Date.UTC(year,mes-1,dia);if(next<today)next=Date.UTC(year+1,mes-1,dia);
  const dias=Math.round((next-today)/86400000);return dias<=7?[{...user,dias,ano:new Date(next).getUTCFullYear(),diaMes:m[1]+'/'+m[2]}]:[];
 }).sort((a,b)=>a.dias-b.dias||String(a.nome).localeCompare(String(b.nome)));
}
export function iniciarAniversariosAdmin(api,host){
 const node=(tag,text,parent)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;parent?.append(n);return n;};
 node('h3','🎂 Aniversários e mensagens prontas',host);node('p','Hoje e nos próximos 7 dias. O botão prepara a conversa; você confere e envia pelo WhatsApp. Nenhuma mensagem é enviada automaticamente.',host);
 const status=node('p','Carregando aniversários…',host);status.setAttribute('role','status');const update=node('button','Atualizar aniversários',host);update.type='button';update.style.minHeight='44px';const body=node('div',null,host);
 async function refresh(){update.disabled=true;try{
  const snap=await api.getDocsFromServer(api.collection(api.db,'usuarios'));const rows=aniversariantes(snap.docs.map(d=>({...d.data(),id:d.id})),api.now?.()||new Date());body.replaceChildren();status.textContent=rows.length+' aniversário(s) nos próximos 7 dias, incluindo hoje.';
  for(const user of rows){const card=node('section',null,body);card.style.cssText='padding:14px;margin:10px 0;border:1px solid var(--border,#ddd);border-radius:10px;overflow-wrap:anywhere';node('strong',(user.dias===0?'Hoje':user.dias===1?'Amanhã':'Em '+user.dias+' dias')+' · '+user.nome+' · '+user.diaMes,card);
   const text=mensagemAniversario(user,user.ano);node('p',user.dias===0?'Mensagem pronta para hoje.':'Prévia: atualize no dia do aniversário para conferir o bônus antes de enviar.',card);
   const preview=node('textarea',null,card);preview.readOnly=true;preview.value=text;preview.rows=6;preview.setAttribute('aria-label','Mensagem de aniversário');preview.style.cssText='width:100%;box-sizing:border-box;font-size:16px;margin:10px 0';
   const b=node('button','WhatsApp · felicitar cliente',card);b.type='button';b.style.minHeight='44px';
   if(user.dias!==0){b.disabled=true;node('small','Envio disponível no dia do aniversário.',card);}else{
    try{validarTelefone(user.telefone,user.pais||'BR');}catch{b.disabled=true;node('small','Corrija o telefone com código do país no cadastro para abrir o WhatsApp.',card);}
    b.onclick=async()=>{b.disabled=true;try{const current=await api.getDocFromServer(api.doc(api.db,'usuarios',user.id));if(!current.exists())throw Error('Cadastro não encontrado.');const u=current.data();if(!aniversariantes([u],api.now?.()||new Date()).some(x=>x.dias===0))throw Error('A data de aniversário mudou. Atualize os avisos.');const mensagem=mensagemAniversario(u,user.ano),telefone=validarTelefone(u.telefone,u.pais||'BR').replace(/\D/g,'');(api.mostrarMensagemWhatsApp||mostrarMensagemWhatsApp)({mensagem,url:'https://wa.me/'+telefone+'?text='+encodeURIComponent(mensagem)});}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};
   }
  }
 }catch{status.textContent='Não foi possível carregar os aniversários. Tente atualizar.';}finally{update.disabled=false;}}
 update.onclick=refresh;void refresh();return {refresh};
}
