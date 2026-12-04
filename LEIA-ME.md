# AngoExpo: site + painéis (GitHub Pages + Supabase)

## O que está nesta pasta

| Ficheiro | Para que serve |
|---|---|
| `index.html`, `site.css`, `site.js`, `content-defaults.js` | O site oficial (PT/EN). Os textos e imagens de origem estão em `content-defaults.js`; o que gravar no painel (separadores **Site** e **Imagens do site**) tem prioridade. Mostra exemplos enquanto o `config.js` não estiver preenchido. |
| `admin-site.js` | Separadores **Site (textos)** e **Imagens do site** do painel de administração. |
| `painel.html` | Painel da empresa: criar conta, cadastrar o negócio, editar dados, até 5 fotos, ver pedidos de reserva. |
| `admin.html` | Painel do administrador: aprovar ou recusar cadastros, activar depois do pagamento, editar qualquer anúncio e fotos, rever histórias, gerir locais turísticos, ver reservas. |
| `config.js` | Onde cola o URL e a chave do Supabase. |
| `common.js`, `panel.css` | Código e estilo partilhados pelos dois painéis. |
| `supabase/01-esquema.sql` | Cria tabelas, regras de segurança e a pasta de fotos. |
| `supabase/02-tornar-admin.sql` | Torna a sua conta administradora. |
| `supabase/04-link-do-maps.sql` | Acrescenta o campo do link do Google Maps. Corra depois do 03. |
| `logo.jpg` | O logótipo AngoExpo (ícone do site e imagem de partilha). |
| `supabase/03-conteudo-do-site.sql` | Cria a tabela dos textos e imagens editáveis do site. **Corra depois do 01.** |

## Instalação (cerca de 20 minutos)

**1. Base de dados.** No Supabase, abra o seu projecto, vá a **SQL Editor > New query**, cole o conteúdo de `supabase/01-esquema.sql` e carregue em **Run**. Pode correr mais de uma vez sem problema. Depois cole e corra também `supabase/03-conteudo-do-site.sql`.

**2. Ligação.** Vá a **Project Settings > API**. Copie o **Project URL** e a chave **anon public** para o ficheiro `config.js`. Nunca use a chave `service_role`.

**3. GitHub.** Crie um repositório e envie todos os ficheiros desta pasta (menos os `.md`, se quiser). Em **Settings > Pages**, escolha *Deploy from a branch*, ramo `main`, pasta `/ (root)`. O site fica em `https://SEU-UTILIZADOR.github.io/NOME-DO-REPOSITORIO/`.

**4. Endereço do site no Supabase.** Em **Authentication > URL Configuration**, ponha esse endereço em **Site URL** e também em **Redirect URLs**. Deixe a confirmação de e-mail ligada (**Authentication > Providers > Email > Confirm email**). É ela que garante que cada conta tem um e-mail verdadeiro.

**5. Torne-se administrador.**
1. Abra `admin.html` no seu site, escreva o seu e-mail e uma palavra-passe e carregue em **Criar conta**.
2. Confirme o e-mail que o Supabase enviar.
3. No SQL Editor, corra `supabase/02-tornar-admin.sql`. Deve aparecer uma linha com `role = admin`.
4. Volte a `admin.html` e entre.

Faça este passo logo a seguir ao passo 1, antes de divulgar o site.

**6. Teste de ponta a ponta.**
1. Numa janela anónima, abra `painel.html` e crie uma conta de empresa. Adicione um negócio e 1 ou 2 fotos.
2. Em `admin.html`, separador **Negócios**, carregue em **Aprovar** e depois em **Activar (pago)**.
3. Abra `index.html`: o anúncio aparece na sua província e no Top 5. Faça um pedido de reserva e veja-o no painel da empresa.

## Como funciona o fluxo

1. A empresa cria conta e cadastra o negócio. Fica **Pendente** e invisível.
2. Você aprova. Fica **Aprovado**, mas ainda invisível.
3. Recebe o pagamento fora do site e carrega em **Activar**. Só então o anúncio aparece.
4. Para suspender uma empresa que não renovou, carregue em **Desactivar**.

A empresa não consegue mudar o estado, a activação nem o dono do anúncio. Isto é garantido pela base de dados, não só pelo site.

## Notas importantes

- **Conteúdo de exemplo.** Assim que o `config.js` estiver preenchido e o Supabase responder, os exemplos desaparecem e o site mostra só anúncios reais. Se a ligação falhar, mostra os exemplos.
- **Fotos.** Máximo de 5 por negócio. O painel reduz cada foto para 1600 px antes de enviar, para poupar o espaço do plano gratuito.
- **Rotas.** Se o anúncio tiver latitude e longitude, o botão "Como chegar" abre o Google Maps com a rota exacta. Sem coordenadas, usa o nome e a morada. No Google Maps, clique com o botão direito no local para copiar as coordenadas.
- **Histórias.** Qualquer visitante pode enviar uma história, mas ela só aparece depois de você a aprovar em `admin.html`.
- **E-mails de confirmação.** O envio de e-mails que o Supabase traz por defeito tem um limite baixo por hora. Quando começar a ter muitas empresas, configure um servidor de e-mail próprio em **Authentication > SMTP Settings**.
- **Projectos gratuitos.** O Supabase pode pausar projectos gratuitos sem actividade durante algum tempo. Se o site deixar de mostrar anúncios, veja o painel do Supabase e reactive o projecto.
- **Spam.** Os formulários públicos (reservas e histórias) têm limites de tamanho, mas não têm CAPTCHA. Se houver abuso, é o próximo passo.
- **Contactos do site.** Preencha `CONTACT_EMAIL` e `CONTACT_WHATSAPP` no `config.js` para aparecerem na página Contactos. Se ficarem vazios, a página diz "Contactos em breve".
- **Aprovação de alterações.** Hoje, uma empresa aprovada pode editar o seu anúncio e as alterações ficam logo visíveis. Se preferir rever cada alteração, diga-me e eu mudo isto.
- **Termos e privacidade.** Antes de abrir o cadastro ao público, convém ter termos de uso e política de privacidade, porque o site guarda e-mails, nomes e telefones.

## Mudar textos e imagens do site

Em `admin.html`: **Site (textos)** muda as frases do topo, a citação, o texto para empresas, o Sobre nós, contactos e redes sociais, e a frase de cada província. **Imagens do site** tem um quadrado por cada espaço (3 fotos do topo, faixa grande, categorias, províncias): carregue uma foto para a pôr, ou remova para voltar ao desenho de origem. Apagar um texto e gravar repõe o original.

## Localização

Nos formulários do negócio e do local há agora um único campo: **Link da localização no Google Maps**. No Google Maps, abra o local, toque em **Partilhar > Copiar link** e cole. O botão "Como chegar" do site usa esse link. Só são aceites links do Google Maps.
