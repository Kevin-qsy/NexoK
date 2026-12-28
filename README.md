# NexoGent

Aplicativo para organizar missões, personagens, notas, mapas e combates da Guilda de Exploração da Nova Terra.

## Publicação no GitHub Pages

1. Extraia o ZIP e coloque seu conteúdo na raiz do repositório. O arquivo `index.html` deve ficar ao lado das pastas `assets`, `js` e `vendor`. Inclua os arquivos CSS e o arquivo oculto `.nojekyll`.
2. Confirme o envio dos arquivos na branch `main`. Se usar uma branch diferente, selecione a mesma no próximo passo.
3. No repositório, abra **Settings → Pages**. Em **Source**, escolha **Deploy from a branch**. Selecione a branch e a pasta **/ (root)**. Clique em **Save**.
4. Quando a publicação terminar, abra o endereço indicado pelo GitHub Pages.

O projeto usa arquivos estáticos e caminhos relativos. A publicação dispensa Python, instalação de pacotes e compilação.

## Transferir dados da versão local

As informações ficam no navegador de cada pessoa. A versão publicada começa vazia no primeiro acesso. Não há sincronização entre mestres ou dispositivos.

Para levar suas missões e fichas para o site, use **Configurações e backup → Criar backup ZIP** na versão local do NexoGent. Abra o site publicado no navegador de destino e escolha **Configurações e backup → Restaurar**. Selecione o backup gerado na versão local.

Restaurar substitui os dados do NexoGent no navegador de destino. Se já tiver conteúdo nele, faça uma cópia antes. Guarde os backups fora do repositório.

## Primeiro acesso

Cadastre os personagens em **Jogadores**. Em **Registro de Missões**, clique em **Criar missão**, dê um nome, marque os participantes e salve. Clique em **Abrir notas** para preparar a sessão.

Os componentes de terceiros e suas licenças estão em `vendor/`.
