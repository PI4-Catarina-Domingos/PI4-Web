# Checklist Ana Costa — estado de execução

Atualizado em 02/12/2026. A checklist original foi tratada como âmbito solicitado; as caixas só são consideradas concluídas quando existe um resultado verificável no repositório. Sem commits, push, publicação institucional ou contacto a terceiros.

## 1. Conteúdos — WEB-01 / WEB-02

- [x] Inventário dos conteúdos e dependências criado em `ANA-COSTA-WEB-01-02.md`.
- [x] Termos visíveis da aplicação Web uniformizados para «encomendas», «trabalhos» e «etapas» nos locais revistos.
- [x] Rascunho institucional e textos alternativos base preparados para revisão.
- [x] Formatos recomendados e regras de uso de imagem registados.
- [ ] Serviços e contactos do laboratório confirmados; o nome «Atelier» do protótipo não coincide com o possível candidato público Aesthetics DesignLab.
- [ ] Fotografias recebidas e autorização de publicação confirmada.
- [ ] Texto institucional final aprovado por Ana/Catarina/laboratório.
- [ ] Conteúdos finais versionados com commit e push.

## 2. Identidade visual

- [x] Pacote de marca proposto em SVG/PNG: assinaturas claras, escuras e monocromáticas, símbolo e favicon.
- [x] Paleta e tipografia documentadas em `../../public/brand/MANUAL.md`.
- [x] Favicon ligado à shell Web; ícone e splash Android substituídos.
- [x] Assets copiados para os repositórios Web e Mobile.
- [ ] Nome comercial e direção visual confirmados pelo laboratório/equipa.
- [ ] Ícone iOS preparado; o repositório móvel disponível não contém uma pasta `ios/`.
- [ ] Aplicação da identidade revista em todas as interfaces e website institucional.

## 3. App móvel — perfil Clínica

- [ ] Lista, detalhe e pesquisa de médicos/pacientes implementados no Flutter.
- [ ] Formulário de paciente e odontograma integrados.
- [ ] Contratos API disponíveis: API atual não tem recursos de médicos, pacientes ou odontograma; as decisões D02, D09, D19, D20 e D22 continuam abertas no planeamento.
- [ ] Tratamento integrado de carregamento/erro/vazio e remoção de dados demonstrativos para estes módulos.
- [x] Perfil Colaborador existente mantém o comportamento atual.

## 4. Website institucional

- [x] Inventário e rascunho de conteúdo criados.
- [ ] Implementação do website público: PI4-Web neste workspace é a aplicação de gestão; não existe estrutura de website institucional identificada.
- [ ] Conteúdo de laboratório, serviços, equipa, contactos e localização validado.
- [ ] Fotografias autorizadas, experiência mobile e acessibilidade revistas no website final.

## 5. Integração e entrega

- [x] `flutter analyze`: sem problemas.
- [x] `flutter test`: 14 testes aprovados (suite existente do perfil Colaborador).
- [x] `flutter build apk --debug`: APK compilado.
- [x] `npm.cmd run build` no Web: compilação concluída.
- [ ] Teste visual no emulador: `emulator-5554` ficou offline; build não instalado/testado em ecrã.
- [ ] Testes dos novos módulos Clínica: não existem até os módulos/contratos estarem implementados.
- [ ] Capturas de ecrã, atualização do relatório semanal, commits e pushes individuais.

## Próximos bloqueios concretos

1. Confirmar se o laboratório é Aesthetics DesignLab, Atelier ou outra entidade.
2. Fornecer serviços, contactos oficiais, nomes da equipa e fotografias com autorização por canal.
3. Aprovar as decisões de API/modelo sobre cadastro e dados clínicos antes de implementar interfaces persistentes.
4. Confirmar a estrutura/destino do website institucional e a validação de conteúdo com Catarina.
