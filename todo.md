# Poster AI Generator - Todo List

## Fase 1: Infraestrutura e Banco de Dados
- [x] Definir schema de banco de dados (tabelas: projects, designs, uploads, generations, qa_reviews)
- [x] Criar migrations SQL para todas as tabelas
- [x] Implementar query helpers em server/db.ts
- [ ] Configurar armazenamento S3 para fotos e imagens geradas

## Fase 2: Backend - Procedimentos tRPC
- [x] Criar router para gerenciamento de projetos (create, list, get, update, delete)
- [x] Criar router para designs (list, get, getByStyle)
- [x] Criar router para upload de fotos (upload, delete, list)
- [x] Criar router para geração de prompts (composePrompt)
- [x] Criar router para integração com APIs de IA (generateImage, listModels)
- [x] Criar router para gerenciamento de variantes (list, compare, select)
- [x] Criar router para QA e aprovação (submitReview, getReview, approve)
- [ ] Implementar testes vitest para todos os routers

## Fase 3: Frontend - Layout e Navegação
- [x] Definir design visual da plataforma (cores, tipografia, layout)
- [x] Criar layout principal com header e navegação
- [x] Implementar autenticação visual (login, logout, perfil de usuário)
- [x] Criar página de dashboard com lista de projetos

## Fase 4: Frontend - Galeria de Estilos
- [x] Criar componente de galeria com os 10 estilos de design
- [ ] Adicionar imagens de pré-visualização para cada estilo
- [x] Implementar seleção de estilo com preview interativo
- [ ] Criar página de detalhes do estilo selecionado

## Fase 5: Frontend - Upload e Edição de Fotos
- [x] Criar componente de upload de fotos (1, 2 ou 3 imagens)
- [ ] Implementar recorte de fotos com interface intuitiva
- [ ] Adicionar posicionamento e escala das fotos
- [ ] Criar pré-visualização das fotos no layout do pôster

## Fase 6: Frontend - Edição de Textos
- [x] Criar formulário de edição de textos por estilo (headline, subtítulo, labels, etc.)
- [ ] Implementar validação de campos de texto
- [ ] Adicionar pré-visualização de textos no layout do pôster
- [ ] Criar templates de texto sugeridos para cada estilo

## Fase 7: Frontend - Geração de Prompt e Seleção de IA
- [x] Criar interface para composição do prompt final
- [x] Implementar seletor de modelo de IA (DALL-E, Stable Diffusion, etc.)
- [ ] Adicionar botão de geração com indicador de progresso
- [ ] Exibir prompt gerado para revisão do usuário antes de enviar

## Fase 8: Frontend - Visualização e Comparação de Variantes
- [x] Criar interface para exibição de até 4 variantes
- [ ] Implementar comparação lado a lado de variantes
- [ ] Adicionar seletor de variante preferida
- [ ] Criar histórico de gerações por projeto

## Fase 9: Frontend - Fluxo de QA e Aprovação
- [x] Criar formulário de revisão com rubrica de 5 critérios
- [x] Implementar scoring de semelhança do sujeito
- [x] Adicionar avaliação de fidelidade ao estilo
- [x] Implementar avaliação de copy, composição e novidade
- [x] Criar interface de aprovação/rejeição com notas

## Fase 10: Frontend - Histórico e Controle de Versões
- [ ] Criar página de histórico de projetos
- [ ] Implementar visualização de versões anteriores
- [ ] Adicionar notas de revisão reutilizáveis
- [ ] Criar sistema de tags/categorias para projetos

## Fase 11: Frontend - Exportação de Imagens
- [ ] Criar interface de exportação com opções de formato
- [ ] Implementar seletor de resolução (web, print, social media)
- [ ] Adicionar download direto da imagem
- [ ] Criar opção de compartilhamento de link

## Fase 12: Testes e Refinamento
- [ ] Escrever testes vitest para componentes críticos
- [ ] Realizar testes de usabilidade
- [ ] Otimizar performance de upload e geração
- [ ] Implementar tratamento de erros e fallbacks

## Fase 13: Deploy e Documentação
- [ ] Preparar arquivos para deploy na Hostinger
- [ ] Criar documentação de instalação e configuração
- [ ] Gerar guia de uso para usuários finais
- [ ] Configurar variáveis de ambiente para produção

## Notas Importantes
- O sistema deve suportar os 10 estilos exatamente como descritos no PDF
- Cada estilo tem um Base Prompt fixo que não pode ser alterado
- O Subject Adapter é o mecanismo para adaptar fotos ao estilo
- O fluxo de QA deve cobrir os 5 critérios: semelhança, fidelidade, copy, composição, novidade
- Armazenamento de fotos e imagens deve ser feito via S3 (não local)
- Integração com APIs de IA deve ser flexível para suportar múltiplos modelos
