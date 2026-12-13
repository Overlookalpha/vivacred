import {carregarHistoricoIsaCoins} from './historico-isacoins.mjs';
export function criarHistoricoIsaCoins(api){
 let active=false;
 const node=(tag,text,parent)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;parent?.append(n);return n;};
 async function abrir(uid){if(active)return;active=true;const d=node('dialog');d.setAttribute('aria-label','Histórico de Isacoins');d.style.cssText='width:min(850px,96vw);max-height:90vh;overflow:auto;box-sizing:border-box;padding:20px;border-radius:14px;border:1px solid #ccc;overflow-wrap:anywhere';
  const close=node('button','Fechar',d);close.type='button';close.style.minHeight='44px';const finish=()=>{d.close();d.remove();active=false;};close.onclick=finish;d.addEventListener('cancel',e=>{e.preventDefault();finish();});
  const title=node('h2','Histórico de Isacoins',d),status=node('p','Carregando os registros…',d);status.setAttribute('role','status');const body=node('div',null,d);document.body.append(d);d.showModal();
  try{const {user,rows}=await carregarHistoricoIsaCoins(api,uid);title.textContent='Isacoins · '+(user.nome||'Cliente');status.textContent='Saldo disponível: '+Number(user.isaCoins||0).toLocaleString('pt-BR')+' ISC · Reservadas para saque: '+Number(user.isaCoinsReservadas||0).toLocaleString('pt-BR')+' ISC';
   node('p','Consulta somente de leitura. Mostra créditos e saques comprovados pelos registros disponíveis. O saldo não é recalculado: créditos antigos sem registro não podem ser reconstruídos. Os totais abaixo não representam todo o histórico da conta.',body);
   node('p','Créditos identificados: '+rows.filter(r=>r.quantidade>0).reduce((s,r)=>s+r.quantidade,0).toLocaleString('pt-BR')+' ISC · Saques pagos identificados: '+(-rows.filter(r=>r.quantidade<0&&r.origem==='saques').reduce((s,r)=>s+r.quantidade,0)).toLocaleString('pt-BR')+' ISC · Estornos identificados: '+(-rows.filter(r=>r.quantidade<0&&r.origem!=='saques').reduce((s,r)=>s+r.quantidade,0)).toLocaleString('pt-BR')+' ISC',body);
   if(user.bonusAniversarioStatus==='negado_atraso')node('p','Bônus de aniversário de '+user.bonusAniversarioProcessadoAno+': não concedido por parcela atrasada. Não houve crédito de aniversário nesse processamento.',body);
   if(!rows.length)node('p','Nenhum lançamento com comprovação disponível. Isso não significa saldo zero.',body);
   for(const row of rows){const card=node('section',null,body);card.style.cssText='padding:14px;margin:10px 0;border:1px solid #ddd;border-radius:10px';
    node('strong',(row.quantidade>0?'+':'')+row.quantidade.toLocaleString('pt-BR')+' ISC · '+row.motivo,card);
    node('p',row.data?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:user.pais==='PT'?'Europe/Lisbon':'America/Sao_Paulo'}).format(row.data)+(user.pais==='PT'?' · Portugal':' · Brasília'):'Data não registrada',card);
    if(row.emprestimoId)node('p','Empréstimo: '+row.emprestimoId+(row.numeroParcela?' · Parcela '+row.numeroParcela:''),card);
    if(row.componentes){const c=row.componentes;node('p','Incluído no total: '+(c.base!=null?'parcela '+c.base+' · ':'')+'antecipação '+(c.antecipacao||0)+' · quitação '+(c.quitacao||0)+' · indicação '+(c.indicacao||0)+' ISC. Estes bônus não são somados novamente.',card);}
    if(row.observacao)node('small',row.observacao,card);
   }
  }catch(e){status.textContent='Não foi possível consultar os registros. '+e.message;}
 }
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-isacoins-cliente]');if(!b)return;e.preventDefault();void abrir(b.dataset.isacoinsCliente);});
 return {abrir};
}
