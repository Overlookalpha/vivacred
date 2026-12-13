import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {criarHistoricoGeralIsaCoins} from '../historico-isacoins-geral-ui.mjs';
function fixture(){const nodes=[];function make(tag){const n={tag,style:{},textContent:'',value:'',children:[],events:{},append(x){this.children.push(x);},replaceChildren(){this.children=[];},setAttribute(){},addEventListener(name,fn){this.events[name]=fn;},showModal(){this.open=true;},close(){this.open=false;},remove(){}};nodes.push(n);return n;}
 const body=make('body');globalThis.document={body,createElement:make,addEventListener(){}};
 const values={usuarios:[{id:'u',nome:'Cliente A',bonusAniversarioStatus:'concedido',bonusAniversarioProcessadoAno:2026,bonusAniversarioProcessadoEm:'2026-12-10T12:00:00Z'},{id:'v',nome:'Cliente B'}],historicoPagamentos:[{id:'p',userId:'v',isaCoinsCreditadas:200,numeroParcela:2,em:'2026-11-24T12:00:00Z',dataPagamentoReal:'2026-11-23'}]};
 const api={db:{},collection:(_,name)=>name,getDocsFromServer:async name=>({docs:(values[name]||[]).map(r=>({id:r.id,data:()=>r}))})};
 const text=n=>[n.textContent,...n.children.map(text)].join('\n');return {nodes,body,api,text:()=>text(body)};}
test('relatório separado mostra todos os clientes; filtro não exige abrir cada cliente',async()=>{
 const f=fixture();await criarHistoricoGeralIsaCoins(f.api).abrir();assert.match(f.text(),/Cliente A/);assert.match(f.text(),/Cliente B/);assert.match(f.text(),/5.000 ISC/);assert.match(f.text(),/200 ISC/);assert.match(f.text(),/23\/11\/2026/);
 const search=f.nodes.find(n=>n.tag==='input'&&n.type==='search');search.value='Cliente B';search.events.input();assert.doesNotMatch(f.text(),/Cliente A/);assert.match(f.text(),/Pagamento da parcela 2/);
});
test('Configurações tem acesso independente e mantém o histórico individual',()=>{
 const source=readFileSync(new URL('../admin.html',import.meta.url),'utf8'),section=source.slice(source.indexOf('<div id="telaConfig"'),source.indexOf('<!-- SAQUES -->'));
 assert.match(section,/data-historico-isacoins-geral/);assert.match(section,/Abrir histórico geral de Isacoins/);assert.match(source,/data-isacoins-cliente/);
});
