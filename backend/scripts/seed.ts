/**
 * Cria a escola de exemplo (ver src/exemplo.ts) e roda o gerador para conferir que ela tem solução.
 *
 *   npm run seed
 *
 * Pode ser executado várias vezes: a escola de exemplo anterior sem dono é substituída.
 */
import { PrismaClient } from '@prisma/client';
import { resolverGrade } from '../src/generator';
import { carregarMaterias } from '../src/school-data';
import { criarEscolaExemplo, HORARIOS, NOME_ESCOLA_EXEMPLO } from '../src/exemplo';

const prisma = new PrismaClient();

async function main() {
  const antigas = await prisma.school.deleteMany({ where: { name: NOME_ESCOLA_EXEMPLO, dono: null } });
  if (antigas.count > 0) console.log(`🧹 Escola de exemplo anterior removida.`);

  const { school, professores, disciplinas, turmas, atribuicoes } = await criarEscolaExemplo(prisma);
  console.log(`🏫 Escola criada: ${school.name}`);
  console.log(`👩‍🏫 ${professores} professores, ${disciplinas} disciplinas, ${turmas} turmas, ${atribuicoes} atribuições.`);

  console.log('🧠 Testando o gerador...');
  const resultado = await resolverGrade(await carregarMaterias(prisma, school.id), HORARIOS);
  if (resultado.completa) {
    console.log(`✅ Grade sem conflitos encontrada em ${resultado.tempoMs} ms.`);
  } else {
    console.log(`⚠️  Grade gerada com conflitos:\n- ${resultado.conflitos.join('\n- ')}`);
  }
}

main()
  .catch(err => {
    console.error('❌ Falha no seed:', err.message ?? err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
