/* Painel único - desenvolvido por Adilton Andre. (c) 2026 Todos os direitos reservados.
 *
 * APPS FIXOS. App novo entra pelo próprio painel: Apps > Adicionar app (veja docs/GUIA-DO-PAINEL.md).
 * Nada aqui é segredo: quem protege é o servidor de cada app, que só atende a conta do dono.
 *
 *   id        apelido curto, sem espaço, que nunca muda
 *   servidor  endereço do Apps Script do app (termina em /exec)
 *   link      endereço do app para o cliente
 *   dados     frase usada quando o cliente vence ou é suspenso
 *   renovar   o que volta a funcionar quando ele paga
 *   limite    o que o app limita por cliente: 'usuários' ou 'empresas' (sem a linha, não há limite)
 *   atalho    [texto, endereço] de uma página de administração do próprio app
 *   guarda    true em um só: o servidor dele guarda a lista dos apps adicionados pelo painel
 *   google    número do projeto no Google Cloud (só para o atalho)
 */
window.PAINEL = {
  CLIENT_ID: '403416463249-312j9inhrnhr4e1kr0s74krpck0v1joi.apps.googleusercontent.com',   // login do painel (público)
  APPS: [
    {
      id: 'gaveta', nome: 'Gaveta', cor: '#0f5445',
      servidor: 'https://script.google.com/macros/s/AKfycbw2kfph2sVNxJfTpp7TvPzZWFoEOZ1Oofb6-vd0h8w8m489oK2CKkDUyeAzzHSz-FHJJg/exec',
      link: 'https://adiltonandreapps.github.io/gaveta/',
      dados: 'Seus documentos continuam no seu Google Drive.', renovar: 'guardar novos documentos',
      limite: 'usuários'
    },
    {
      id: 'prumo', nome: 'Prumo', cor: '#5f7a00',
      servidor: 'https://script.google.com/macros/s/AKfycbwyw96gn155SzGdIeXZMP4Rg9HbaRTbanqZNL-kBJ4Jt2aLAbYYH6k_1ZNlKhFD0FRt/exec',
      link: 'https://adiltonandreapps.github.io/prumo/',
      dados: 'Suas finanças continuam na sua planilha do Google.', renovar: 'fazer novos lançamentos',
      google: '403416463249'
    },
    {
      id: 'confete', nome: 'Confete', cor: '#6D28D9',
      servidor: 'https://script.google.com/macros/s/AKfycbzKHhSB7b_DWSOwoFh9mdsq-7PFlJDPrAGE4bpPsK38vRlZLHWgBsVnc0o39wPbeqCKoQ/exec',
      link: 'https://adiltonandreapps.github.io/confete/',
      dados: 'Seus aniversariantes continuam no seu Google Drive.', renovar: 'fazer cartões e enviar os parabéns',
      limite: 'empresas', guarda: true, google: '417106031489',
      atalho: ['Empresas e robô dos stories', 'https://adiltonandreapps.github.io/confete/#dev']
    }
  ]
};
