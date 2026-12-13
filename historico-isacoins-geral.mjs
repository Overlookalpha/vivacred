import {reunirHistoricoIsaCoins} from './historico-isacoins.mjs';
const fold=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function diaLancamento(row){
 if(!row.data)return '';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:row.pais==='PT'?'Europe/Lisbon':'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(row.data);
 const d=Object.fromEntries(parts.map(x=>[x.type,x.value]));return d.year+'-'+d.month+'-'+d.day;
}
export function filtrarHistoricoGeral(rows,{busca='',tipo='',de='',ate=''}={}){
 return rows.filter(r=>{
  if(busca&&!fold([r.nome,r.motivo,r.emprestimoId,r.numeroParcela].join(' ')).includes(fold(busca)))return false;
  if(tipo==='credito'&&r.quantidade<=0||tipo==='estorno'&&(r.quantidade>=0||r.origem==='saques')||tipo==='saque'&&r.origem!=='saques')return false;
  const dia=diaLancamento(r);return (!de||dia&&dia>=de)&&(!ate||dia&&dia<=ate);
 });
}
export async function carregarHistoricoGeralIsaCoins(api){
 const read=async path=>(await api.getDocsFromServer(api.collection(api.db,path))).docs.map(d=>({...d.data(),id:d.id}));
 const [users,pagamentos,saques]=await Promise.all([read('usuarios'),read('historicoPagamentos'),read('saques')]);
 const clientes=new Map(users.map(u=>[u.id,u]));
 for(const p of [...pagamentos,...saques])if(typeof p.userId==='string'&&p.userId&&!p.userId.includes('/')&&!clientes.has(p.userId))clientes.set(p.userId,{id:p.userId,nome:'Cliente sem cadastro · '+p.userId,pais:p.pais||'BR'});
 const list=[...clientes.values()],rows=[];let next=0;
 // Bound simultaneous per-client queries; never write, infer balances or run credits.
 async function worker(){while(next<list.length){const user=list[next++];const lancamentos=await read('usuarios/'+user.id+'/historicoIsaCoins');
  const ps=pagamentos.filter(p=>p.userId===user.id),ss=saques.filter(s=>s.userId===user.id);
  for(const entry of reunirHistoricoIsaCoins(user.id,user,{lancamentos,pagamentos:ps,saques:ss})){
   const payment=entry.chave.startsWith('pagamento_')?ps.find(p=>'pagamento_'+p.id===entry.chave):null;
   rows.push({...entry,userId:user.id,nome:user.nome||'Cliente sem nome',pais:user.pais||'BR',dataPagamentoReal:payment?.dataPagamentoReal||null});
  }
 }}
 await Promise.all(Array.from({length:Math.min(4,list.length)},worker));
 rows.sort((a,b)=>(b.data?.getTime()||0)-(a.data?.getTime()||0)||String(a.nome).localeCompare(String(b.nome)));
 return {rows,clientes:users.length};
}
