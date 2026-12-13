import test from 'node:test';
import assert from 'node:assert/strict';
import {aniversariantes,mensagemAniversario} from '../aniversarios-admin.mjs';
import {reunirHistoricoIsaCoins} from '../historico-isacoins.mjs';
test('data corrigida entra no lembrete de 19/12 e não repete o aniversário antigo',()=>{
 const u={nome:'Cliente fictícia',dataNascimento:'19/12/1984',pais:'BR'};
 assert.equal(aniversariantes([u],new Date('2026-12-13T15:00:00Z'))[0].dias,6);
 assert.equal(aniversariantes([u],new Date('2026-12-19T15:00:00Z'))[0].dias,0);
 assert.equal(aniversariantes([u],new Date('2026-12-10T15:00:00Z')).length,0);
});
test('mensagem não promete crédito antes da concessão nem com bônus negado',()=>{
 const u={nome:'Teste'};assert.doesNotMatch(mensagemAniversario(u,2026),/foi creditado/);
 assert.match(mensagemAniversario({...u,bonusAniversarioProcessadoAno:2026,bonusAniversarioStatus:'concedido'},2026),/5.000 Isacoins foi creditado/);
 assert.doesNotMatch(mensagemAniversario({...u,bonusAniversarioProcessadoAno:2025,bonusAniversarioStatus:'concedido'},2026),/foi creditado/);
 assert.match(mensagemAniversario({...u,bonusAniversarioProcessadoAno:2026,bonusAniversarioStatus:'negado_atraso'},2026),/não foi liberado/);
});
test('fuso do cliente, virada do ano, testes e datas inválidas',()=>{
 const u={nome:'Teste',dataNascimento:'31/12/1980',pais:'BR'};
 assert.equal(aniversariantes([u],new Date('2027-01-01T01:00:00Z'))[0].dias,0);
 assert.equal(aniversariantes([{...u,pais:'PT'}],new Date('2027-01-01T01:00:00Z')).length,0);
 assert.equal(aniversariantes([{...u,dataNascimento:'31/02/1980'},{...u,teste:true}]).length,0);
});
test('histórico mantém crédito original e estorno sem alterar saldo ou duplicar o novo aniversário',()=>{
 const user={isaCoins:2640,historicoAjustesIsaCoins:[{id:'original',userId:'u',quantidade:5000,motivo:'Aniversário original',criadoEm:'2026-12-10'},{id:'estorno',userId:'u',quantidade:-5000,motivo:'Data corrigida',criadoEm:'2026-12-13'}]};
 const rows=reunirHistoricoIsaCoins('u',user);assert.equal(rows.length,2);assert.equal(rows.reduce((s,r)=>s+r.quantidade,0),0);assert.equal(user.isaCoins,2640);
});
