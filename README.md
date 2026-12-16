# Bingo de Outro Mundo

Sorteador de bingo para partidas com cartelas de papel. O cantador adiciona os
participantes, sorteia os números de 1 a 75 e marca quem ganhou — tudo salvo no
próprio navegador.

**Demo:** https://riancandrade.github.io/bingo-de-outro-mundo/

## O que faz

- Sorteia números de 1 a 75 sem repetir, com animação de roleta e cor por coluna (B · I · N · G · O)
- Último número em destaque na bola grande e histórico dos sorteados à direita, 5 por linha
- Quadro fixo de 1 a 75 com os já sorteados apagados
- Participantes com contador de prêmios: clique no nome para marcar a vitória (zera o sorteio e mantém o placar)
- Tema claro/escuro, atalho `Espaço` para sortear e layout responsivo
- Tudo persistido no `localStorage` — F5 não perde a partida

## Stack

HTML, CSS e JavaScript puros. Sem build, sem dependências, sem framework —
pronto para o GitHub Pages.

## Estrutura

```
index.html       estrutura e contrato de ids
css/style.css    design tokens + base + layout + components + utilities (@layer)
js/storage.js    único arquivo que fala com o localStorage
js/bingo.js      sorteio, renderização, participantes e eventos
```

## Rodar localmente

Abra `index.html` direto no navegador ou use a extensão Live Server do VS Code.

## Persistência

| Chave | Conteúdo |
|---|---|
| `bingo-outro-mundo:v1` | `{ version, drawn: [], players: [{ id, name, wins }] }` |
| `bingo-outro-mundo:v1:theme` | `"dark"` ou `"light"` |

O estado é local do navegador: não sincroniza entre aparelhos.

## Deploy

Settings → Pages → Deploy from a branch → `main` / `/ (root)`.

## Próxima versão (v2)

Cartelas no celular sincronizadas com o sorteio. Nesta versão as cartelas são de papel.

## Licença

MIT — veja [LICENSE](LICENSE).
