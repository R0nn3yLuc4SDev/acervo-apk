# Acervo APK — versão inicial

Projeto inicial de encurtador com painel local, Cloudflare Pages Functions, Firebase/Firestore e Adsterra.

## Estrutura

- `admin.html`: painel administrativo local (não publicar na pasta `public`).
- `public/`: arquivos públicos do site.
- `functions/[slug].js`: página de espera e redirecionamento.
- `functions/api/stats.js`: endpoint de estatísticas protegido pelo Firebase Auth.
- `firestore.rules`: regras de acesso do Firestore.
- `schema.sql`: tabela D1 para contagem atômica de cliques.

## 1. Criar o Firebase

1. Crie um projeto no Firebase Console.
2. Ative Authentication > Email/Password.
3. Crie manualmente seu usuário administrador em Authentication.
4. Copie o UID desse usuário.
5. Crie um banco Cloud Firestore.
6. Publique `firestore.rules`, substituindo `SUBSTITUA_PELO_UID_DO_ADMIN` pelo UID real.
7. Registre um app Web e copie a configuração para `admin.html`.
8. Crie um documento `settings/public` (pode começar vazio).

A chave `apiKey` do Firebase Web é uma configuração pública, não uma senha. A segurança real vem das regras do Firestore e da autenticação.

## 2. Configurar o admin.html

Abra `admin.html` em um editor e substitua os valores `COLOQUE_...` na configuração Firebase e `WORKER_BASE_URL` pela URL do seu site, por exemplo `https://acervo-apk.pages.dev`.

O painel foi feito para ser mantido localmente. Se o navegador bloquear requisições quando aberto por `file://`, execute um servidor local (por exemplo, Live Server no VS Code) e abra `http://localhost`. Não envie o arquivo do painel para a pasta `public`.

## 3. Criar o banco de estatísticas D1

No painel Cloudflare, crie um banco D1 e execute o conteúdo de `schema.sql`.

Adicione o binding D1 chamado `DB` ao projeto Pages.

## 4. Variáveis do Cloudflare Pages

Em Settings > Variables and Secrets, configure para Production e Preview:

- `FIREBASE_PROJECT_ID`: ID do projeto Firebase.
- `FIREBASE_API_KEY`: API key do app Web Firebase.
- `ADMIN_UID`: UID do usuário administrador.

O binding D1 deve se chamar exatamente `DB`.

## 5. Publicar no Cloudflare Pages

O projeto usa Pages Functions. O upload manual de arquivos pelo dashboard não publica Functions. Use integração Git ou Wrangler.

Com Wrangler instalado e autenticado:

```bash
npx wrangler pages project create acervo-apk
npx wrangler pages deploy public --project-name acervo-apk
```

Mantenha a pasta `functions/` na raiz do projeto durante o deploy com Wrangler. Confira a documentação atual do Pages Functions para o fluxo de deploy da sua conta.

## 6. Adsterra

1. Cadastre o domínio do site na conta Publisher da Adsterra.
2. Aguarde a aprovação do domínio e gere os códigos dos formatos permitidos.
3. Entre no `admin.html`, na seção Anúncios.
4. Cole cada código no espaço correspondente e salve.

O painel armazena os códigos no documento `settings/public`. Use somente códigos fornecidos pela sua conta Adsterra. Não cole scripts de origem desconhecida.

A aprovação do domínio e a permissão de uso em páginas intermediárias dependem das políticas atuais da Adsterra. Não há garantia de aprovação ou receita.

## Importante sobre custos

Os planos gratuitos têm limites e condições que podem mudar. O Firebase, Cloudflare Pages, D1 e Workers não devem ser tratados como ilimitados. Monitore cotas, tráfego e faturamento no painel de cada provedor.

## Limitações desta versão inicial

- O contador registra um acesso por carregamento do link; não é um sistema antifraude completo.
- O painel exibe estatísticas totais por link, sem geolocalização ou identificação pessoal.
- O destino é validado para aceitar somente HTTP/HTTPS.
- O código de espera é servido pelo Pages Function e não expõe o painel administrativo.
- Antes de produção, adicione política de privacidade, termos, contato e proteção adicional contra abuso.
