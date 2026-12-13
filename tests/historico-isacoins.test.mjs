import test from 'node:test';
import assert from 'node:assert/strict';
import {reunirHistoricoIsaCoins,carregarHistoricoIsaCoins,creditarIsaCoinsComHistorico} from '../historico-isacoins.mjs';
test('pagamento e recibo único não duplicam moedas; aniversário não usa a data atual do cadastro',()=>{
 const user={bonusAniversarioStatus:'concedido',bonusAniversarioProcessadoAno:2026,bonusAniversarioProcessadoEm:'2026-12-10T23:43:45Z',dataNascimento:'19/12/1984'};
 const data={lancamentos:[{id:'pagamento_p',userId:'u',quantidade:200,criadoEm:'2026-11-24',motivo:'Parcela 1'}],pagamentos:[{id:'p',userId:'u',isaCoinsCreditadas:200,em:'2026-11-24'},{id:'outro',userId:'x',isaCoinsCreditadas:999}]};
 const rows=reunirHistoricoIsaCoins('u',user,data);assert.equal(rows.length,2);assert.equal(rows.reduce((s,r)=>s+r.quantidade,0),5200);assert.equal(rows[0].data.toISOString(),'2026-12-10T23:43:45.000Z');
});
test('negação não vira crédito; data ausente não é inventada; saque reservado não duplica saída',()=>{
 const rows=reunirHistoricoIsaCoins('u',{bonusAniversarioStatus:'negado_atraso'},{pagamentos:[{id:'p',userId:'u',isaCoinsCreditadas:100}],saques:[{id:'s',userId:'u',status:'pago',isaCoins:10000,moedasReservadas:true},{id:'pendente',userId:'u',status:'pendente',isaCoins:10000}]});
 assert.equal(rows.length,2);assert.equal(rows[0].data,null);assert.equal(rows.filter(x=>x.quantidade<0).length,1);
});
test('consulta é somente leitura e mantém saldo sem presumir origem',async()=>{
 let reads=0;const api={db:{},doc:(_,c,id)=>c+'/'+id,collection:(_,c)=>c,query:(c,f)=>({c,f}),where:(...args)=>args,getDocFromServer:async()=>({exists:()=>true,data:()=>({isaCoins:7640})}),getDocsFromServer:async()=>{reads++;return {docs:[]};}};
 const d=await carregarHistoricoIsaCoins(api,'u');assert.equal(d.user.isaCoins,7640);assert.equal(d.rows.length,0);assert.equal(reads,3);
});
function fixture(fail=false){const rows=new Map([['usuarios/u',{isaCoins:100}]]);const api={db:{},auth:{currentUser:{uid:'admin'}},doc:(_,c,id)=>c+'/'+id,serverTimestamp:()=>new Date('2026-12-13'),runTransaction:async(_,fn)=>{const staged=[];let wrote=false;const result=await fn({get:async k=>{assert.equal(wrote,false);return {exists:()=>rows.has(k),data:()=>rows.get(k)};},update:(k,v)=>{wrote=true;staged.push([k,{...rows.get(k),...v}]);},set:(k,v)=>{wrote=true;staged.push([k,v]);}});if(fail)throw Error('falha simulada');for(const [k,v] of staged)rows.set(k,v);return result;}};return {api,rows};}
test('novos créditos e recibos são atômicos e uma repetição não credita duas vezes',async()=>{
 const {api,rows}=fixture();for(let i=0;i<2;i++)await creditarIsaCoinsComHistorico(api,'u',200,'Parcela fictícia','op');assert.equal(rows.get('usuarios/u').isaCoins,300);assert.equal(rows.get('usuarios/u/historicoIsaCoins/op').quantidade,200);
});
test('falha no crédito não deixa saldo ou histórico pela metade',async()=>{const {api,rows}=fixture(true);await assert.rejects(creditarIsaCoinsComHistorico(api,'u',200,'Teste','op'));assert.equal(rows.get('usuarios/u').isaCoins,100);assert.equal(rows.size,1);await assert.rejects(creditarIsaCoinsComHistorico(api,'u',1.5,'Teste','op'));});
