import {carregarHistoricoGeralIsaCoins,filtrarHistoricoGeral} from './historico-isacoins-geral.mjs';
export function criarHistoricoGeralIsaCoins(api){
 let active=false;
 const node=(tag,text,parent)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;parent?.append(n);return n;};
 async function abrir(){if(active)return;active=true;const d=node('dialog');d.setAttribute('aria-label','Histórico geral de Isacoins');d.style.cssText='width:min(1050px,96vw);max-height:92vh;overflow:auto;box-sizing:border-box;padding:18px;border:1px solid #ddd;border-radius:14px;overflow-wrap:anywhere';
  const close=node('button','Fechar histórico geral',d);close.type='button';close.style.minHeight='44px';const finish=()=>{d.close();d.remove();active=false;};close.onclick=finish;d.addEventListener('cancel',e=>{e.preventDefault();finish();});
  node('h2','🪙 Histórico geral de Isacoins',d);node('p','Todos os clientes no mesmo lugar, do lançamento mais recente para o mais antigo. A data principal é a do crédito, estorno ou saque confirmado; quando disponível, a data real do pagamento aparece separadamente.',d);
  node('p','Somente consulta: não altera saldos. Registros antigos incompletos não são inventados, e os totais deste relatório não representam todo o histórico financeiro.',d);
  const status=node('p','Carregando os lançamentos de todos os clientes…',d);status.setAttribute('role','status');const update=node('button','Atualizar histórico',d);update.type='button';update.style.minHeight='44px';
  const filters=node('div',null,d);filters.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px;margin:12px 0';
  const field=(title,tag)=>{const label=node('label',title,filters),input=node(tag,null,label);input.style.cssText='display:block;width:100%;min-height:44px;box-sizing:border-box;font-size:16px;margin-top:5px';return input;};
  const search=field('Buscar cliente, motivo ou parcela','input');search.type='search';search.placeholder='Ex.: Viviane ou aniversário';
  const type=field('Tipo de lançamento','select');for(const [v,t] of [['','Todos'],['credito','Créditos'],['estorno','Estornos'],['saque','Saques pagos']]){const o=node('option',t,type);o.value=v;}
  const from=field('Data inicial do lançamento','input');from.type='date';const to=field('Data final do lançamento','input');to.type='date';
  const summary=node('p','',d),body=node('div',null,d),more=node('button','Mostrar mais lançamentos',d);more.type='button';more.style.minHeight='44px';more.hidden=true;
  let rows=[],count=50,loaded=false;
  function render(){if(!loaded)return;body.replaceChildren();if(from.value&&to.value&&from.value>to.value){summary.textContent='A data final deve ser igual ou posterior à inicial.';more.hidden=true;return;}
   const found=filtrarHistoricoGeral(rows,{busca:search.value,tipo:type.value,de:from.value,ate:to.value}),shown=found.slice(0,count);
   const total=fn=>found.filter(fn).reduce((s,r)=>s+Math.abs(r.quantidade),0).toLocaleString('pt-BR');
   summary.textContent=`${found.length} lançamento(s) no filtro · Créditos: ${total(r=>r.quantidade>0)} ISC · Estornos: ${total(r=>r.quantidade<0&&r.origem!=='saques')} ISC · Saques pagos: ${total(r=>r.origem==='saques')} ISC.`;
   if(!found.length)node('p','Nenhum lançamento disponível para este filtro.',body);
   for(const r of shown){const card=node('article',null,body);card.style.cssText='padding:14px;margin:10px 0;border:1px solid #ddd;border-radius:10px';
    node('h3',r.nome,card);node('strong',(r.quantidade>0?'+':'')+r.quantidade.toLocaleString('pt-BR')+' ISC · '+r.motivo,card);
    node('p',r.data?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:r.pais==='PT'?'Europe/Lisbon':'America/Sao_Paulo'}).format(r.data)+(r.pais==='PT'?' · Portugal':' · Brasília'):'Data do lançamento não registrada',card);
    if(r.emprestimoId)node('p','Empréstimo: '+r.emprestimoId+(r.numeroParcela?' · Parcela '+r.numeroParcela:''),card);
    if(r.dataPagamentoReal)node('p','Data real do pagamento registrada: '+String(r.dataPagamentoReal).split('-').reverse().join('/'),card);
    if(r.observacao)node('small',r.observacao,card);
   }
   more.hidden=shown.length>=found.length;
  }
  for(const input of [search,type,from,to])input.addEventListener('input',()=>{count=50;render();});more.onclick=()=>{count+=50;render();};
  async function refresh(){update.disabled=true;status.textContent='Consultando os registros atuais…';try{const result=await carregarHistoricoGeralIsaCoins(api);rows=result.rows;loaded=true;render();status.textContent='Atualizado às '+new Date().toLocaleTimeString('pt-BR')+' · '+result.clientes+' cadastro(s) consultado(s).';}catch{status.textContent='Não foi possível carregar o histórico completo. Tente atualizar; registros anteriores, se visíveis, podem estar desatualizados.';}finally{update.disabled=false;}}
  update.onclick=refresh;document.body.append(d);d.showModal();await refresh();
 }
 document.addEventListener('click',e=>{if(!e.target.closest?.('[data-historico-isacoins-geral]'))return;e.preventDefault();void abrir();});return {abrir};
}
