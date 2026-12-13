import test from 'node:test';
import assert from 'node:assert/strict';
import {criarHistoricoIsaCoins} from '../historico-isacoins-ui.mjs';
test('painel exibe cliente, data, quantidade e motivo por texto, sem operações de escrita',async()=>{
 const nodes=[];globalThis.document={body:{append(){}},addEventListener(){},createElement(tag){const n={tag,style:{},textContent:'',children:[],append(x){this.children.push(x);},setAttribute(){},addEventListener(){},showModal(){},close(){},remove(){}};nodes.push(n);return n;}};
 const data={nome:'Cliente fictícia <script>',pais:'BR',isaCoins:7640,bonusAniversarioStatus:'concedido',bonusAniversarioProcessadoAno:2026,bonusAniversarioProcessadoEm:new Date('2026-12-10T23:43:45Z')};
 const api={db:{},doc:(_,c,id)=>c+'/'+id,collection:(_,c)=>c,query:c=>c,where(){},getDocFromServer:async()=>({exists:()=>true,data:()=>data}),getDocsFromServer:async c=>({docs:c==='historicoPagamentos'?[{id:'p',data:()=>({userId:'u',numeroParcela:2,emprestimoId:'emprestimo-ficticio',isaCoinsCreditadas:200,em:new Date('2026-11-24T12:00:00Z')})}]:[]})};
 await criarHistoricoIsaCoins(api).abrir('u');const text=nodes.map(n=>n.textContent).join('\n');
 assert.match(text,/Cliente fictícia <script>/);assert.match(text,/5.000 ISC/);assert.match(text,/200 ISC/);assert.match(text,/Pagamento da parcela 2/);assert.match(text,/24\/11\/2026/);assert.match(text,/10\/12\/2026/);assert.match(text,/não é recalculado/);assert.equal(data.isaCoins,7640);
});
