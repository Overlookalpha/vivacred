import ast, pathlib, types, unittest
from datetime import date
source=pathlib.Path(__file__).resolve().parents[1]/'.github/scripts/resumo_diario.py'
node=next(n for n in ast.parse(source.read_text(encoding='utf-8')).body if isinstance(n,ast.FunctionDef) and n.name=='registrar_bonus_aniversario')
node.decorator_list=[]
namespace={'firestore':types.SimpleNamespace(SERVER_TIMESTAMP='server',Increment=lambda n:n),'BONUS_ANIVERSARIO_ISACOIN':5000,'aniversario_e_hoje':lambda v,d:v=='13/12/1980'}
exec(compile(ast.Module(body=[node],type_ignores=[]),'isolated','exec'),namespace)
class Birthdays(unittest.TestCase):
 def run_case(self,extra,late=False):
  data={'dataNascimento':'13/12/1980',**extra};writes=[]
  ref=types.SimpleNamespace(id='ficticio',get=lambda transaction:types.SimpleNamespace(exists=True,to_dict=lambda:data),collection=lambda name:types.SimpleNamespace(document=lambda id:name+'/'+id))
  tx=types.SimpleNamespace(update=lambda ref,value:writes.append(('update',value)),set=lambda ref,value:writes.append((ref,value)))
  return namespace['registrar_bonus_aniversario'](tx,ref,date(2026,12,13),late),writes
 def test_credit_and_receipt(self):
  status,w=self.run_case({});self.assertEqual(status,'concedido');self.assertEqual(w[0][1]['isaCoins'],5000);self.assertEqual(w[1][0],'historicoIsaCoins/aniversario_2026');self.assertEqual(w[1][1]['quantidade'],5000)
 def test_denial_and_idempotency(self):
  status,w=self.run_case({},True);self.assertEqual(status,'negado_atraso');self.assertEqual(len(w),1);self.assertNotIn('isaCoins',w[0][1])
  status,w=self.run_case({'bonusAniversarioProcessadoAno':2026});self.assertEqual(status,'ja_processado');self.assertFalse(w)
if __name__=='__main__':unittest.main()
