import test from 'node:test';
import assert from 'node:assert/strict';
import {carregarHistoricoGeralIsaCoins,filtrarHistoricoGeral,diaLancamento} from '../historico-isacoins-geral.mjs';
const docs=rows=>({docs:rows.map(r=>({id:r.id,data:()=>r}))});
test('reúne todos os clientes, sem duplicar recibos, preservando estorno e datas',async()=>{
 const records={usuarios:[{id:'u',nome:'Cliente A',pais:'BR',isaCoins:2640,historicoAjustesIsaCoins:[{id:'antigo',userId:'u',quantidade:5000,criadoEm:'2026-12-10',motivo:'Aniversário'},{id:'estorno',userId:'u',quantidade:-5000,criadoEm:'2026-12-13',motivo:'Correção'}]},{id:'v',nome:'Cliente B',pais:'PT'}],historicoPagamentos:[{id:'p',userId:'u',isaCoinsCreditadas:200,numeroParcela:2,em:'2026-11-24',dataPagamentoReal:'2026-11-23'}],saques:[{id:'s',userId:'v',status:'pago',isaCoins:10000,pagoEm:'2026-12-12'}],'usuarios/u/historicoIsaCoins':[{id:'pagamento_p',userId:'u',quantidade:200,criadoEm:'2026-11-24',motivo:'Parcela 2'}],'usuarios/v/historicoIsaCoins':[]};
 const before=JSON.stringify(records),api={db:{},collection:(_,name)=>name,getDocsFromServer:async name=>docs(records[name]||[])};
 const {rows,clientes}=await carregarHistoricoGeralIsaCoins(api);assert.equal(clientes,2);assert.equal(rows.length,4);assert.equal(rows[0].quantidade,-5000);assert.equal(rows.at(-1).dataPagamentoReal,'2026-11-23');assert.equal(rows.filter(r=>r.quantidade===200).length,1);assert.equal(JSON.stringify(records),before);
});
test('filtra cliente, motivo, tipo e data no fuso correto; data ausente não é inventada',()=>{
 const rows=[{nome:'Rosane',motivo:'Aniversário',origem:'cadastro_legado',pais:'BR',quantidade:5000,data:new Date('2026-12-13T01:00:00Z')},{nome:'Viviane',motivo:'Correção',pais:'PT',quantidade:-5000,data:new Date('2026-12-13T01:00:00Z')},{nome:'Sem data',motivo:'Parcela',quantidade:100,data:null}];
 assert.equal(diaLancamento(rows[0]),'2026-12-12');assert.equal(diaLancamento(rows[1]),'2026-12-13');assert.equal(filtrarHistoricoGeral(rows,{busca:'aniversario',tipo:'credito'}).length,1);assert.equal(filtrarHistoricoGeral(rows,{tipo:'estorno'})[0].nome,'Viviane');assert.equal(filtrarHistoricoGeral(rows,{de:'2026-12-13',ate:'2026-12-13'}).length,1);
});
test('não mostra relatório incompleto como se estivesse completo quando uma leitura falha',async()=>{
 const api={db:{},collection:(_,name)=>name,getDocsFromServer:async name=>{if(name==='usuarios/u/historicoIsaCoins')throw Error('offline');return docs(name==='usuarios'?[{id:'u'}]:[]);}};await assert.rejects(carregarHistoricoGeralIsaCoins(api),/offline/);
});
test('identifica registros de cliente removido sem misturar com outro cadastro',async()=>{
 const api={db:{},collection:(_,name)=>name,getDocsFromServer:async name=>docs(name==='historicoPagamentos'?[{id:'p',userId:'removido',isaCoinsCreditadas:100}]:[])};
 const {rows}=await carregarHistoricoGeralIsaCoins(api);assert.equal(rows[0].userId,'removido');assert.match(rows[0].nome,/sem cadastro/);
});
