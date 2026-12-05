import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {prepararWhatsAppParcela} from '../mensagem-cobranca-whatsapp.mjs';
const now=new Date('2026-12-05T12:00:00Z');
const loan={pais:'BR',nomeCliente:'Cliente fictício',telefoneCliente:'5551999991234',status:'ativo',pix:'NAO_USAR_PIX_CLIENTE'};
const parcel={numero:3,emprestimoId:'emprestimo-teste',vencimento:new Date('2026-12-30T12:00:00Z'),valor:200,pago:50,status:'pendente'};
test('cobrança solicitada 25 dias antes mantém saldo, vencimento, destinatário e Pix de recebimento',()=>{
 const before=structuredClone(parcel);const result=prepararWhatsAppParcela(parcel,loan,now,{solicitada:true});
 const text=result.mensagem.replaceAll('\u00a0',' '),url=new URL(result.url);
 assert.equal(result.diasRestantes,25);assert.match(text,/Conforme solicitado/);assert.match(text,/antecipar/);
 assert.match(text,/30\/12\/2026/);assert.match(text,/R\$ 150,00/);assert.match(text,/Parcela: 3/);
 assert.match(text,/emprestimo-teste/);assert.match(text,/51998920455/);assert.doesNotMatch(text,/NAO_USAR|atraso|desconto/);
 assert.equal(url.pathname,'/5551999991234');assert.equal(url.searchParams.get('text'),result.mensagem);assert.deepEqual(parcel,before);
});
test('cada cliente usa seu telefone e Portugal mantém euros sem instrução Pix brasileira',()=>{
 const r=prepararWhatsAppParcela(parcel,{...loan,pais:'PT',nomeCliente:'Teste PT',telefoneCliente:'351931714823'},now,{solicitada:true});
 assert.equal(new URL(r.url).pathname,'/351931714823');assert.match(r.mensagem,/Teste PT/);assert.match(r.mensagem,/€/);assert.doesNotMatch(r.mensagem,/Chave Pix/);
});
test('parcelas encerradas não geram cobrança solicitada',()=>{for(const status of ['pago','perdido','cancelado','finalizado'])assert.throws(()=>prepararWhatsAppParcela({...parcel,status},loan,now,{solicitada:true}));});
test('código do painel é válido e botão futuro chama o modelo solicitado',()=>{
 const html=fs.readFileSync(new URL('../admin.html',import.meta.url),'utf8');
 for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)){const source=match[1].replace(/^import[\s\S]*?from\s*["'][^"']+["'];?\s*$/gm,'');new vm.Script(source);}
 assert.match(html,/window\.enviarCobrancaParcela = .*openContact\(parcelaId,\{solicitada:true\}\)/);
 const block=html.slice(html.indexOf('listaParcelas.forEach((parcela)=>{'),html.indexOf('div.innerHTML =',html.indexOf('listaParcelas.forEach((parcela)=>{')));
 assert.match(block,/Enviar cobrança/);assert.doesNotMatch(block,/if\(new Date\(\) > venc && parcela.pago < parcela.valor\)\{[^}]*Enviar cobrança/);
});

