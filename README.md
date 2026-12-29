<a id="topo"></a>

<div align="center">
  <img src="assets/logo.svg" alt="Logo do Matiz: faixas de cor de uma cartela de tintas" width="96" />
  <h1>Matiz</h1>
  <p>Cores e acessibilidade direto no navegador: paletas, contraste WCAG, daltonismo e exportação para o seu código.</p>
  <p><a href="https://matiz-cores.vercel.app/"><strong>Usar o Matiz »</strong></a> · <a href="https://migi-i.github.io/matiz/">também no GitHub Pages</a></p>
  <p>
    <img alt="CI" src="https://github.com/Migi-i/matiz/actions/workflows/ci.yml/badge.svg" />
    <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-green.svg" />
  </p>
</div>

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Feito com](#feito-com)
- [Ferramentas](#ferramentas)
- [Como usar](#como-usar)
- [Como rodar localmente](#como-rodar-localmente)
- [Estrutura](#estrutura)
- [Testes](#testes)
- [Segurança](#segurança)
- [Roteiro](#roteiro)
- [Contribuindo](#contribuindo)
- [Licença](#licença)
- [Autor](#autor)

## Sobre o projeto

O Matiz é uma ferramenta de cores que roda inteiramente no seu navegador, sem upload e sem cadastro. A imagem que você envia para extrair uma paleta nunca sai do seu aparelho.

Ele é **gratuito** e foi pensado para quem desenha interfaces e precisa decidir cor com critério: gerar paleta, testar se o texto passa no contraste, simular como quem tem daltonismo enxerga e exportar o resultado pronto para colar no código.

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Feito com

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

Sem framework e sem biblioteca externa: HTML, CSS e JavaScript puros, com as contas de cor e contraste feitas na mão.

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Ferramentas

- **Paletas**: 5 cores em 6 harmonias, travar cor, desfazer, tecla Espaço gera outra, baixar PNG
- **Editar cor**: painel com HEX, RGB e HSL, sliders, variações de luz, seletor do sistema e conta-gotas
- **Contraste WCAG**: vereditos AA e AAA, prévia ao vivo, sugestões e correção automática do texto
- **Matriz de contraste**: todos os pares da paleta de uma vez
- **Daltonismo**: simulação de 4 tipos, com aviso de cores parecidas demais
- **Escala de tons**: do 50 ao 950 a partir de qualquer cor
- **Paleta de imagem**: extrai as cores dominantes de uma imagem enviada
- **Exportar**: CSS, Tailwind, SCSS e JSON
- **Paletas salvas**: guarde favoritas neste navegador e compartilhe por link

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Como usar

1. Abra [matiz-cores.vercel.app](https://matiz-cores.vercel.app/) ou [migi-i.github.io/matiz](https://migi-i.github.io/matiz/).
2. Aperte **Espaço** até uma paleta te agradar, trave as cores que quiser manter.
3. Teste o contraste, ajuste no editor e exporte no formato do seu projeto.

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Como rodar localmente

```bash
git clone https://github.com/Migi-i/matiz.git
cd matiz
npx serve .
```

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Estrutura

```
matiz/
├── index.html
├── css/style.css
├── js/app.js
├── assets/logo.svg
├── tests/smoke.test.mjs
└── .github/workflows/ci.yml
```

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Testes

```bash
node --test tests/smoke.test.mjs
```

Os testes conferem os arquivos principais, as referências do index, a ausência de chamadas de rede e a presença das funções de cor e contraste. Rodam a cada push pelo GitHub Actions.

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Segurança

- Nenhum arquivo é enviado para servidor: a imagem da paleta é lida localmente.
- Sem chamadas de rede, cookies ou armazenamento local no código da ferramenta.
- O único recurso externo é a fonte do Google Fonts.
- Content Security Policy e HTTPS com HSTS na hospedagem.

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Roteiro

- [x] Paletas com harmonias, travar cor e tecla Espaço
- [x] Contraste WCAG com correção automática
- [x] Matriz de contraste e simulação de daltonismo
- [x] Escala de tons e paleta de imagem
- [x] Exportação em CSS, Tailwind, SCSS e JSON
- [x] Salvar paletas favoritas no navegador
- [x] Compartilhar paleta por link

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Contribuindo

Sugestões e correções são bem-vindas: abra uma issue ou faça um fork e um pull request. Se o Matiz te ajudou, uma estrela no repositório ajuda outras pessoas a encontrar.

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

## Autor

**Pedro Henrique Gonçalves**, estudante de ADS na FAETERJ.

- GitHub: [@Migi-i](https://github.com/Migi-i)

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>
