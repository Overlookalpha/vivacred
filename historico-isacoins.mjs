const timestamp=v=>{const d=v?.toDate?.()||(v?new Date(v):null);return d&&!Number.isNaN(+d)?d:null;};
const inteiro=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):null;
export function reunirHistoricoIsaCoins(uid,user,{lancamentos=[],pagamentos=[],saques=[]}={}){
 const rows=new Map(),add=x=>{if(!rows.has(x.chave))rows.set(x.chave,x);};
 for(const x of lancamentos){if(x.userId!==uid||!inteiro(x.quantidade))continue;add({...x,chave:x.id,data:timestamp(x.criadoEm),registrado:true});}
 for(const x of (user.historicoAjustesIsaCoins||[])){if(x.userId!==uid||!Number.isSafeInteger(Number(x.quantidade))||Number(x.quantidade)===0)continue;add({...x,chave:x.id,data:timestamp(x.criadoEm),registrado:true});}
 for(const p of pagamentos){if(p.userId!==uid||!inteiro(p.isaCoinsCreditadas))continue;
  add({chave:'pagamento_'+p.id,quantidade:Number(p.isaCoinsCreditadas),data:timestamp(p.em),motivo:'Pagamento da parcela '+(p.numeroParcela||'—'),emprestimoId:p.emprestimoId,parcelaId:p.parcelaId,numeroParcela:p.numeroParcela,componentes:{antecipacao:p.bonusAntecipacaoISC||0,quitacao:p.bonusQuitacaoISC||0,indicacao:p.bonusIndicacaoISC||0},origem:'historico_pagamentos',registrado:true});
 }
 if(user.bonusAniversarioStatus==='concedido')add({chave:'aniversario_'+user.bonusAniversarioProcessadoAno,quantidade:5000,data:timestamp(user.bonusAniversarioProcessadoEm),motivo:'Bônus de aniversário · '+user.bonusAniversarioProcessadoAno,origem:'cadastro_legado',observacao:'Concessão registrada no cadastro; quantidade de 5.000 ISC conforme a regra do bônus. Não é um novo crédito.'});
 for(const s of saques){if(s.userId!==uid||!inteiro(s.isaCoins))continue;
  if(s.status==='pago')add({chave:'saque_'+s.id,quantidade:-Number(s.isaCoins),data:timestamp(s.pagoEm||s.baixaMoedasEm),motivo:'Saque pago',origem:'saques',observacao:s.moedasReservadas?'Moedas reservadas na solicitação e depois pagas; não são dois débitos.':'Baixa do saldo registrada no pagamento do saque.'});
 }
 return [...rows.values()].sort((a,b)=>(b.data?.getTime()||0)-(a.data?.getTime()||0));
}
export async function carregarHistoricoIsaCoins(api,uid){
 const snapshot=await api.getDocFromServer(api.doc(api.db,'usuarios',uid));if(!snapshot.exists())throw Error('Cliente não encontrado.');
 const read=async collection=>{const s=await api.getDocsFromServer(api.query(api.collection(api.db,collection),api.where('userId','==',uid)));return s.docs.map(d=>({...d.data(),id:d.id}));};
 const records=await api.getDocsFromServer(api.collection(api.db,'usuarios/'+uid+'/historicoIsaCoins'));
 const [pagamentos,saques]=await Promise.all([read('historicoPagamentos'),read('saques')]);
 const user=snapshot.data(),lancamentos=records.docs.map(d=>({...d.data(),id:d.id}));
 return {user,rows:reunirHistoricoIsaCoins(uid,user,{lancamentos,pagamentos,saques})};
}
// Used only for new admin credits. The existing credit and its receipt commit together.
export async function creditarIsaCoinsComHistorico(api,uid,quantidade,motivo,id){
 if(!inteiro(quantidade)||!String(motivo||'').trim())throw Error('Informe uma quantidade inteira positiva e o motivo.');
 const userRef=api.doc(api.db,'usuarios',uid),entry=api.doc(api.db,'usuarios/'+uid+'/historicoIsaCoins',id);
 return api.runTransaction(api.db,async tx=>{const [u,h]=await Promise.all([tx.get(userRef),tx.get(entry)]);if(h.exists())return;
  if(!u.exists())throw Error('Cliente não encontrado.');const saldo=Number(u.data().isaCoins||0),novo=saldo+Number(quantidade);
  if(!Number.isSafeInteger(saldo)||saldo<0||!Number.isSafeInteger(novo))throw Error('Saldo inválido. Nenhuma moeda foi alterada.');
  tx.update(userRef,{isaCoins:novo});tx.set(entry,{userId:uid,quantidade:Number(quantidade),motivo:String(motivo).trim(),origem:'admin',criadoEm:api.serverTimestamp(),por:api.auth.currentUser.uid});
 });
}
