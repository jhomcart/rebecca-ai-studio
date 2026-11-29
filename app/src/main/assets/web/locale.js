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
    '플로팅 대화 열기':'Abrir conversa flutuante','도움말':'Ajuda'
  };
  const t = (key, args = {}) => {
    const lang = language();\n    const value = lang === 'ko' ? key : (lang === 'pt-BR' ? (portuguese[key] ?? catalog[key] ?? key) : (catalog[key] ?? key));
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
