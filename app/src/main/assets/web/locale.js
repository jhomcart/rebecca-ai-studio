/* Only labels captured from the packaged HTML and explicit t() calls are translated. */
(() => {
  'use strict';
  const catalog = window.MobileCodexEnglish || {};
  let native = {};
  try { native = JSON.parse(window.Native?.locale?.() || '{}'); } catch {}
  let choice = native.choice || localStorage.getItem('language') || 'system';
  const deviceLanguage = native.systemLanguage || navigator.language || 'en';
  const language = () => {
    const selected = (choice === 'system' ? deviceLanguage : choice).toLowerCase();
    if (selected.startsWith('ko')) return 'ko';
    if (selected.startsWith('pt')) return 'pt-BR';
    return 'en';
  };
  const portuguese = {
    '새 대화':'Nova conversa','프로젝트':'Projetos','일반 대화':'Conversas gerais',
    '대화를 시작하면 여기에 표시됩니다.':'Suas conversas aparecerão aqui.',
    '도구':'Ferramentas','설정':'Configurações','참가자':'Participantes','파일':'Arquivos',
    '어떤 작업을 할까요?':'O que vamos fazer hoje?',
    '아이디어부터 코드, 기기의 파일까지. Codex와 함께 작업하세요.':'Trabalhe em ideias, código e arquivos do dispositivo com a Rebecca.',
    'ChatGPT 계정 연결':'Conectar conta ChatGPT','사용 중인 계정으로 시작하세요':'Comece usando sua conta',
    '작업 폴더 선택':'Selecionar pasta de trabalho','프로젝트 폴더를 연결하세요':'Conecte a pasta do projeto',
    '언어':'Idioma','앱 화면의 언어를 선택합니다. 대화 내용과 파일은 바뀌지 않습니다.':'Escolha o idioma da interface. Suas conversas e arquivos não serão alterados.',
    '기기 설정 따르기':'Seguir idioma do dispositivo','한국어':'Coreano','미국 영어':'Inglês',
    '테마':'Tema','시스템 설정을 따르거나 직접 고릅니다.':'Use o tema do sistema ou escolha manualmente.',
    '일반':'Geral','맞춤 지침':'Instruções personalizadas','계정':'Conta','고급':'Avançado',
    '계정과 사용 한도':'Conta e limites de uso','실행 상태':'Status do mecanismo',
    '연결 종료':'Desconectado','확인 중':'Verificando','사용 한도':'Limites de uso',
    '로그인 후 사용 한도를 조회할 수 있습니다.':'Conecte sua conta para consultar os limites de uso.',
    '새로고침':'Atualizar','현재 계정 로그아웃':'Sair da conta atual',
    'ChatGPT 계정 추가':'Adicionar conta ChatGPT','Codex 시작 / 다시 연결':'Iniciar / reconectar Codex',
    '일반 설정':'Configurações gerais','저장':'Salvar','취소':'Cancelar','닫기':'Fechar',
    '보내기':'Enviar','메시지 보내기':'Enviar mensagem','파일 첨부':'Anexar arquivo',
    '프로젝트 만들기':'Criar projeto','프로젝트 이름을 입력하세요.':'Digite o nome do projeto.',
    '폴더 열기':'Abrir pasta','다시 불러오기':'Recarregar','검색':'Pesquisar',
    '업데이트 확인':'Verificar atualizações','다운로드':'Baixar','업데이트 설치':'Instalar atualização',
    '오류가 발생했습니다.':'Ocorreu um erro.','다시 시도해 주세요.':'Tente novamente.',
    '아래에서 응답해 주세요.':'Responda abaixo.','작업 중':'Em andamento',
    '기기 파일 접근 허용':'Permitir acesso aos arquivos do dispositivo',
    '휴대폰 제어':'Controle do telefone','접근성 설정 열기':'Abrir configurações de acessibilidade',
    '플로팅 대화 열기':'Abrir conversa flutuante','도움말':'Ajuda',
    '폴더 살펴보기':'Explorar pasta','프로젝트 이해하기':'Entender o projeto','변경 사항 검토':'Revisar alterações',
    '최신 메시지':'Mensagem mais recente','완료':'Concluído','에이전트 초대':'Convidar agentes',
    '모델 목록 조회 필요':'É necessário consultar a lista de modelos',
    '이름을 누르면 설정을 바꿀 수 있습니다. 멘션이 없으면 모두 동시에 답합니다.':'Toque no nome para alterar as configurações. Sem uma menção, todos respondem ao mesmo tempo.',
    '작업 폴더':'Pasta de trabalho','그룹 대화':'Conversa em grupo',
    '초대한 에이전트는 지금까지의 대화를 읽고 함께 답합니다. @claude, @gemini로 한 명만 부를 수도 있습니다.':'Os agentes convidados leem a conversa e respondem em conjunto. Você também pode chamar apenas um com @claude ou @gemini.',
    '초대':'Convidar','추론 강도':'Nível de raciocínio','추론 강도 조절 미지원':'Ajuste do nível de raciocínio indisponível',
    '작업 권한':'Permissões de trabalho','추론 설정 정보 없음':'Configuração de raciocínio indisponível',
    '읽기 전용':'Somente leitura','파일을 살펴보고 제안합니다.':'Analisa os arquivos e apresenta sugestões.',
    '프로젝트 쓰기':'Editar projeto','선택한 폴더 안에서 파일을 바꿀 수 있습니다.':'Pode alterar arquivos dentro da pasta selecionada.',
    '전체 접근':'Acesso completo','앱에 허용된 기기 파일과 명령을 사용합니다.':'Usa arquivos e comandos do dispositivo permitidos pelo aplicativo.',
    '파일 관리':'Gerenciar arquivos','대화 관리':'Gerenciar conversas','프로젝트 관리':'Gerenciar projetos',
    '프로젝트 연결':'Vincular projeto','플러그인 · 스킬 · MCP':'Plugins · Skills · MCP',
    '변경 사항':'Alterações','복구 사본':'Cópia de recuperação',
    '아래 코드를 복사한 뒤 브라우저에서 로그인하세요.':'Copie o código abaixo e entre pelo navegador.',
    '연결 준비 중':'Preparando conexão','브라우저에서 로그인':'Entrar pelo navegador',
    '로그인이 완료되면 이 화면으로 돌아오세요.':'Quando terminar o login, volte para esta tela.',
    '계정 설정':'Configurações da conta','시스템':'Sistema','라이트':'Claro','다크':'Escuro',
    '대화 아이콘':'Ícones da conversa','답변과 작업 상태에 캐릭터 아이콘을 표시합니다.':'Exibe ícones de personagem nas respostas e no status das tarefas.',
    '개인 맞춤 지침':'Instruções personalizadas','답변 언어, 말투, 작업 방식 등 모든 대화에 적용할 기본 지침을 작성하세요. 프로젝트의 AGENTS.md와 함께 사용됩니다.':'Defina instruções padrão para o idioma, tom e modo de trabalho em todas as conversas. Elas são usadas junto com o AGENTS.md do projeto.',
    'Codex가 알아야 할 지침':'Instruções que o Codex deve conhecer',
    '앱의 .codex 폴더에 저장하며 다음 요청부터 적용합니다. 비워서 저장하면 현재 파일의 지침을 해제합니다. override를 비우면 기본 AGENTS.md가 다시 적용됩니다.':'Salvo na pasta .codex do aplicativo e aplicado às próximas solicitações. Salvar vazio remove as instruções atuais. Limpar a substituição restaura o AGENTS.md padrão.',
    '실행 종료':'Parar execução','접근성 연결 상태를 확인하는 중입니다.':'Verificando o estado do serviço de acessibilidade.',
    '요청한 작업을 위해 다른 앱의 화면을 읽고 탭·입력·스크롤합니다. 화면 내용과 이미지는 AI 서비스로 전송되며 Codex 기록에 남을 수 있습니다.':'Para executar a tarefa solicitada, o app pode ler telas de outros aplicativos, tocar, digitar e rolar. O conteúdo e as imagens da tela são enviados ao serviço de IA e podem ficar no histórico do Codex.',
    '휴대폰 제어 켜기':'Ativar controle do telefone','제어 중지':'Parar controle',
    '이전 버전의 대화에는 휴대폰 도구가 없습니다. 새 대화를 시작해 주세요.':'Conversas de versões anteriores não têm ferramentas de controle do telefone. Inicie uma nova conversa.',
    '번들 개발 도구':'Ferramentas de desenvolvimento incluídas','개발 도구 정보를 확인하는 중입니다.':'Verificando as ferramentas de desenvolvimento.',
    'Codex 설정 편집':'Editar configurações do Codex','설정을 저장하면 실행 엔진을 다시 시작합니다.':'Ao salvar as configurações, o mecanismo será reiniciado.',
    '현재 버전 확인 중…':'Verificando a versão atual…','배포 저장소':'Repositório de distribuição',
    '공개 GitHub 저장소의 ARM64 릴리스를 확인합니다.':'Verifica as versões ARM64 publicadas no repositório público do GitHub.',
    '시험판 포함':'Incluir versões de teste','이 앱의 설치 허용':'Permitir instalação deste aplicativo',
    '다운로드 삭제':'Excluir download','설치는 Android 확인 화면에서 진행합니다. 현재 앱과 호환되는 서명의 새 버전만 설치할 수 있습니다.':'A instalação é concluída na tela de confirmação do Android. Somente versões com assinatura compatível com o aplicativo atual podem ser instaladas.',
    '버전 확인 중':'Verificando versão','제작: jhomcart':'Desenvolvido por jhomcart',
    'OpenAI 공식 앱이 아닌 독립 클라이언트입니다.':'Cliente independente, não é um aplicativo oficial da OpenAI.',
    'Android용 Codex 포트 0.162.1-termux.1 · Apache-2.0':'Port do Codex para Android 0.162.1-termux.1 · Apache-2.0',
    '요청 처리에 사용되는 파일 내용은 AI 서비스로 전송됩니다.':'O conteúdo dos arquivos usados para processar solicitações é enviado ao serviço de IA.',
    '이동':'Mover','삭제':'Excluir','입력':'Entrada','계속':'Continuar','파일 새로고침':'Atualizar arquivos',
    '현재 대화의 최근 작업 diff':'Diferenças recentes da conversa atual','− 복원할 이전 내용': '− Conteúdo anterior a restaurar',
    '+ 현재 내용':'+ Conteúdo atual','복원':'Restaurar',
    '수정·삭제 전의 파일을 새 파일로 저장할 수 있습니다. 앱을 삭제하면 복구 사본도 삭제됩니다.':'Você pode salvar uma cópia do arquivo antes de alterá-lo ou excluí-lo. Se desinstalar o app, as cópias de recuperação também serão apagadas.',
    '실행':'Executar','중지':'Parar','기기에 설치된 명령을 Android 앱 권한으로 실행합니다.':'Executa comandos instalados no dispositivo com as permissões do aplicativo Android.',
    '마켓플레이스 추가':'Adicionar marketplace','서버 설정':'Configurações do servidor',
    'Codex의 모델, 기능, 스킬, MCP 등 원래 설정을 사용할 수 있습니다. 저장 후 실행 엔진을 다시 시작합니다.':'Permite usar as configurações originais de modelos, recursos, skills e MCP do Codex. O mecanismo será reiniciado após salvar.',
    '저장하고 다시 시작':'Salvar e reiniciar','작업 기록':'Histórico de tarefas','Codex 요청':'Solicitação do Codex',
    '요청 상세':'Detalhes da solicitação','원본 크기':'Tamanho original','기기에 저장':'Salvar no dispositivo',
    '휴대폰 제어 켜짐 · 중지':'Controle do telefone ativo · Parar','취소 / 닫기':'Cancelar / Fechar',
    '공개 GitHub에 전송':'Enviar ao GitHub público','등록된 이슈 열기':'Abrir issue criada',
    'Codex 작업 중':'Codex está trabalhando','작업 중지':'Parar tarefa','다시 연결':'Reconectar',
    '모델':'Modelo','음성':'Voz','자동':'Automático','적용':'Aplicar',
    '로그인 요청을 시작하지 못했습니다. ChatGPT 보안 설정에서 Codex 기기 코드 로그인을 활성화한 뒤 새 코드를 요청해 주세요.':'Não foi possível iniciar o login. Ative o login do Codex por código de dispositivo nas configurações de Segurança do ChatGPT e solicite um novo código.',
    'Português (Brasil)':'Português (Brasil)','브라질 포르투갈어':'Português (Brasil)'
  };
  const t = (key, args = {}) => {
    const lang = language();
    const value = lang === 'ko' ? key : (lang === 'pt-BR' ? (portuguese[key] ?? catalog[key] ?? key) : (catalog[key] ?? key));
    return value.replace(/\{([a-zA-Z]+)\}/g, (token, name) => Object.hasOwn(args, name) ? String(args[name]) : token);
  };
  const bindings = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, raw = node.textContent, key = raw.trim();
    if (!catalog[key]) continue;
    bindings.push({node, key, raw, last:raw});
  }
  for (const node of document.querySelectorAll('*')) {
    for (const attribute of ['aria-label', 'title', 'placeholder', 'data-prompt']) {
      const key = node.getAttribute(attribute);
      if (catalog[key]) bindings.push({node, key, attribute, last:key});
    }
  }
  function apply() {
    document.documentElement.lang = language();
    for (const b of bindings) {
      if (!b.node.isConnected) continue;
      const current = b.attribute ? b.node.getAttribute(b.attribute) : b.node.textContent;
      // A dynamic label has taken ownership. Never overwrite its data with static text.
      if (current !== b.last) continue;
      const value = b.attribute ? t(b.key) : b.raw.replace(b.key, t(b.key));
      if (b.attribute) b.node.setAttribute(b.attribute, value); else b.node.textContent = value;
      b.last = value;
    }
  }
  window.MobileCodexLocale = {t, language, choice:() => choice, apply,
    set(value) { choice = ['system','en','ko','pt-BR'].includes(value) ? value : 'system'; localStorage.setItem('language', choice); apply(); }};
  apply();
})();
