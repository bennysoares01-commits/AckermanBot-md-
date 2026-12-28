// ACKERMAN-BOT ⚔️ Criador: Benny — carregador da distribuição
const fs=require('fs'),path=require('path'),zlib=require('zlib'),readline=require('readline'),{execSync}=require('child_process');
const RAIZ=__dirname,CORE=path.join(RAIZ,'.sys-cache'),AZUL='\x1b[38;5;39m',VERDE='\x1b[32m',AMARELO='\x1b[33m',VERMELHO='\x1b[31m',R='\x1b[0m';
let config={}; try{config=require(path.join(RAIZ,'config.js'));}catch(e){}
global.configBot=config;
let _rl=null,_fila=[],_espera=[];const perguntar=q=>new Promise(res=>{process.stdout.write(q);if(!_rl){_rl=readline.createInterface({input:process.stdin});_rl.on('line',l=>{const w=_espera.shift();if(w)w(String(l).trim());else _fila.push(String(l).trim());});}if(_fila.length)res(_fila.shift());else _espera.push(res);});

// 📁 Sessão sempre na raiz (QrCode/), visível e preservada.
// Se uma versão antiga guardou a sessão dentro da pasta oculta,
// ela é copiada pra raiz — sem precisar parear de novo.
function credsRegistradas(pasta){
  try{return !!JSON.parse(fs.readFileSync(path.join(pasta,'creds.json'),'utf8')).registered;}catch(e){return false;}
}
function copiarPasta(de,para){
  fs.mkdirSync(para,{recursive:true});
  for(const e of fs.readdirSync(de,{withFileTypes:true})){
    const a=path.join(de,e.name),b=path.join(para,e.name);
    if(e.isDirectory())copiarPasta(a,b);
    else if(e.isFile()&&!fs.existsSync(b))fs.copyFileSync(a,b);
  }
}
function garantirSessaoRaiz(){
  const raizQr=path.join(RAIZ,'QrCode');
  try{fs.mkdirSync(raizQr,{recursive:true});}catch(e){}
  if(credsRegistradas(raizQr))return true;
  for(const cand of [path.join(CORE,'QrCode'),path.join(RAIZ,'.ackerman-core','QrCode'),path.join(RAIZ,'auth_info_baileys')]){
    try{
      if(fs.existsSync(cand)&&fs.lstatSync(cand).isDirectory()&&credsRegistradas(cand)){
        copiarPasta(cand,raizQr);
        if(credsRegistradas(raizQr))return true;
      }
    }catch(e){}
  }
  return credsRegistradas(raizQr);
}
function sessaoRegistrada(){
  return garantirSessaoRaiz()||credsRegistradas(path.join(CORE,'QrCode'));
}
function migrarAntigo(){
  const antigo=path.join(RAIZ,'.ackerman-core');
  try{
    if(!fs.existsSync(antigo)||fs.existsSync(path.join(CORE,'.versao')))return;
    const copiar=(dir,rel)=>{
      for(const e of fs.readdirSync(dir,{withFileTypes:true})){
        const r=rel?rel+'/'+e.name:e.name, de=path.join(dir,e.name), para=path.join(CORE,r);
        if(e.isDirectory())copiar(de,r);
        else if(e.isFile()&&e.name.endsWith('.json')&&e.name!=='package.json'&&!fs.existsSync(para)){
          fs.mkdirSync(path.dirname(para),{recursive:true});fs.copyFileSync(de,para);
        }
      }
    };
    copiar(antigo,'');
  }catch(e){}
}
// 🤖 Tokens das IAs: pasta dono/ visível na raiz, com iabot.js.
// Só cria se não existir — nunca sobrescreve o token do dono.
function garantirIabot(){
  try{
    const pasta=path.join(RAIZ,'dono'),arq=path.join(pasta,'iabot.js');
    fs.mkdirSync(pasta,{recursive:true});
    if(!fs.existsSync(arq)) fs.writeFileSync(arq,`// Tokens das IAs do bot (Wisp, Dust e Antiporno).
//
// Gere sua chave gratis em: aistudio.google.com/apikey
// Depois cole a chave entre as aspas abaixo e salve o arquivo.
// Pode usar a mesma chave nas IAs e no antiporno ou uma pra cada um.
// Sem a chave do antiporno, so a camada de link dele funciona;
// com a chave, ele tambem analisa as imagens.
// Nao precisa reiniciar o bot: ele le este arquivo a cada uso.
//
// NUNCA envie este arquivo pra ninguem nem suba ele pro GitHub:
// quem tiver seu token usa sua cota da IA.

module.exports = {
  // Token da IA Wisp
  wisp: "",

  // Token da IA Dust
  dust: "",

  // Token do Antiporno (chave do Gemini, pode ser a mesma da Wisp)
  antiporno: ""
};
`);
    else {
      // Arquivo ja existe (pode ter token colado): nunca sobrescreve.
      // Se for de versao antiga, sem o campo antiporno, acrescenta
      // o campo vazio no fim, sem tocar nos tokens ja colados.
      let txt=fs.readFileSync(arq,'utf8');
      if(!/antiporno\s*:/.test(txt)){
        const fechamento=txt.lastIndexOf('}');
        if(fechamento>0){
          let antes=txt.slice(0,fechamento).replace(/\s+$/,'');
          const depois=txt.slice(fechamento);
          if(!antes.endsWith(',')&&!antes.endsWith('{')) antes+=',';
          txt=antes+'\n\n  // Token do Antiporno (chave do Gemini, pode ser a mesma da Wisp)\n  antiporno: ""\n'+depois;
          fs.writeFileSync(arq,txt);
        }
      }
    }
  }catch(e){}
}
// 🛡️ Antiporno: a chave vem do campo antiporno do dono/iabot.js
// (reserva: token da Wisp, mesma chave do Gemini). Ela e gravada
// no dono/wisp.json do nucleo extraido, que e de onde o listener
// do antiporno le. Tudo vazio: nada muda, segue so no link.
function lerCampoIabot(txt,campo){
  const m=String(txt||'').match(new RegExp(campo+'\\s*:\\s*["\'`]([^"\'`]*)["\'`]'));
  return m?m[1].trim():'';
}
function ligarAntiporno(){
  try{
    let txt=''; try{txt=fs.readFileSync(path.join(RAIZ,'dono','iabot.js'),'utf8');}catch(e){}
    const chave=lerCampoIabot(txt,'antiporno')||lerCampoIabot(txt,'wisp');
    if(!chave) return false;
    const arq=path.join(CORE,'dono','wisp.json');
    let cfg={}; try{cfg=JSON.parse(fs.readFileSync(arq,'utf8'));}catch(e){}
    if(cfg.geminiApiKey===chave) return true;
    cfg.geminiApiKey=chave;
    fs.mkdirSync(path.dirname(arq),{recursive:true});
    fs.writeFileSync(arq,JSON.stringify(cfg,null,2));
    return true;
  }catch(e){return false;}
}
function extrair(){
  migrarAntigo();
  const dados=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(RAIZ,'core','pacote.bin'))).toString());
  const marca=path.join(CORE,'.versao'); let atual=''; try{atual=fs.readFileSync(marca,'utf8');}catch(e){}
  if(atual!==dados.versao){
    for(const [rel,b64] of Object.entries(dados.arquivos)){
      const dest=path.join(CORE,rel);
      if(fs.existsSync(dest)&&rel.endsWith('.json')&&rel!=='package.json') continue;
      fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.writeFileSync(dest,Buffer.from(b64,'base64'));
    }
    fs.mkdirSync(CORE,{recursive:true}); fs.writeFileSync(marca,dados.versao);
  }
  const cfgPath=path.join(CORE,'dono','config.json'); let cfg={};
  try{cfg=JSON.parse(fs.readFileSync(cfgPath,'utf8'));}catch(e){}
  Object.assign(cfg,{nomeBot:config.nomeBot||cfg.nomeBot||'Ackerman-Bot',prefixo:config.prefixo||cfg.prefixo||'+',numeroDono:String(config.numeroDono||cfg.numeroDono||'').replace(/\D/g,''),donoNick:config.nomeDono||cfg.donoNick||'Dono',numeroBot:String(config.numeroBot||cfg.numeroBot||'').replace(/\D/g,'')});
  fs.mkdirSync(path.dirname(cfgPath),{recursive:true}); fs.writeFileSync(cfgPath,JSON.stringify(cfg,null,2));
  // dependências na raiz (sobrevivem à atualização); sessão vai
  // direto pra raiz via ACKERMAN_QRCODE_PATH, sem symlink.
  try{
    const alvo=path.join(RAIZ,'node_modules'),link=path.join(CORE,'node_modules');
    if(fs.existsSync(link)&&fs.lstatSync(link).isSymbolicLink()) fs.unlinkSync(link);
    if(!fs.existsSync(link)) fs.symlinkSync(alvo,link,'junction');
  }catch(e){}
  garantirSessaoRaiz();
  try{
    const fotoRaiz=path.join(RAIZ,'media','menu.jpg'),fotoCore=path.join(CORE,'media','menu.jpg');
    if(fs.existsSync(fotoRaiz)){
      fs.mkdirSync(path.dirname(fotoCore),{recursive:true});
      try{fs.unlinkSync(fotoCore);}catch(e){}
      try{fs.symlinkSync(fotoRaiz,fotoCore);}catch(e){fs.copyFileSync(fotoRaiz,fotoCore);}
    }
  }catch(e){}
}
// 🔑 Ativação offline: a chave só funciona no número pra quem foi gerada.
const _S=[30,183,207,158,133,70,111,24,211,206,164,161,47,121,16,238,249,179,177,121,76,6,209,221,224,146,77,4,95,201,199,181,168,80,6,31,221,193,136,141,22,48,60,171,240,145,85,85].map((n,i)=>String.fromCharCode(n^((i*37+91)&255))).join('');
function normalizarNumero(v){let n=String(v||'').replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n.length===10||n.length===11)n='55'+n;return n;}
function normalizarChave(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function chaveEsperada(numero){
  const crypto=require('crypto');
  const alfabeto='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const h=crypto.createHmac('sha256',_S).update('ackerman-ativacao-v1:'+normalizarNumero(numero)).digest();
  let s='';for(let i=0;i<15;i++)s+=alfabeto[h[i]%32];
  return 'ACK-'+s.slice(0,5)+'-'+s.slice(5,10)+'-'+s.slice(10,15);
}
function validarChave(numero,chave){
  const crypto=require('crypto');
  const a=Buffer.from(normalizarChave(chave)),b=Buffer.from(normalizarChave(chaveEsperada(numero)));
  return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
const ATIVACAO_PATH=process.env.ACKERMAN_ATIVACAO_PATH||path.join(RAIZ,'.ativacao.json');
function numeroConectado(){
  for(const pasta of [path.join(RAIZ,'QrCode'),path.join(CORE,'QrCode')]){
    try{const c=JSON.parse(fs.readFileSync(path.join(pasta,'creds.json'),'utf8'));
      const id=(c.me&&c.me.id)||'';const n=normalizarNumero(String(id).split('@')[0].split(':')[0]);
      if(n.length>=12)return n;}catch(e){}
  }
  return '';
}
function lerAtivacaoSalva(){try{return JSON.parse(fs.readFileSync(ATIVACAO_PATH,'utf8'));}catch(e){return null;}}
async function ativar(){
  if(config.modoDono) return true;
  const conectado=numeroConectado();
  const salva=lerAtivacaoSalva();
  if(salva&&salva.numero&&salva.chave&&validarChave(salva.numero,salva.chave)){
    if(conectado&&conectado!==normalizarNumero(salva.numero)){
      console.log(VERMELHO+'❌ Esta chave de ativação é de outro número e não libera este WhatsApp. Fale com o criador: Benny Soares 📱 559181626178'+R);return false;
    }
    console.log(VERDE+'✅ Bot ativado para o número '+normalizarNumero(salva.numero)+'.'+R);return true;
  }
  console.log(AZUL+'🔑 ATIVAÇÃO DO ACKERMAN-BOT'+R);
  console.log('A chave é gerada só pro seu número. Ainda não tem? Fale com o criador: Benny Soares 📱 559181626178');
  const padrao=normalizarNumero(config.numeroBot||(salva&&salva.numero)||conectado||'');
  let numero='';
  while(true){
    const entrada=await perguntar(AZUL+'Digite o número do WhatsApp que vai conectar no bot'+(padrao?' ['+padrao+']':'')+': '+R);
    numero=normalizarNumero(entrada||padrao);
    if(numero.length>=12&&numero.length<=15) break;
    console.log(VERMELHO+'Número inválido! Digite com país e DDD (ex: 5511999999999).'+R);
  }
  if(conectado&&conectado!==numero){
    console.log(VERMELHO+'❌ O WhatsApp já conectado é de outro número. A chave precisa ser gerada pro número conectado. Fale com o criador: Benny Soares 📱 559181626178'+R);return false;
  }
  let chave=String(config.chaveAtivacao||process.env.ACKERMAN_CHAVE||'').trim();
  for(let tentativa=1;tentativa<=3;tentativa++){
    if(!chave) chave=await perguntar(AZUL+'Digite sua chave de ativação: '+R);
    if(chave&&validarChave(numero,chave)){
      try{fs.writeFileSync(ATIVACAO_PATH,JSON.stringify({numero,chave:chaveEsperada(numero),ativadoEm:new Date().toISOString()},null,2),{mode:0o600});}catch(e){}
      console.log(VERDE+'✅ Chave aceita! Bot liberado para o número '+numero+'.'+R);return true;
    }
    console.log(VERMELHO+'❌ Chave inválida ou gerada pra outro número. Confira e tente de novo.'+R);
    chave='';
  }
  console.log(VERMELHO+'Sem uma chave válida pra este número o bot não conecta. Fale com o criador: Benny Soares 📱 559181626178'+R);
  return false;
}
// 👑 Subdonos no handler (v2.6.0): infodono, dono1-dono7,
// proteção e acesso adm ficam na camada do handler principal.
// Também remove apps/lembrete/del_lembrete e os nomes deles
// dos menus. O handler original é preservado em handler-core.js.
const HANDLER_SUBDONOS="// ACKERMAN-SUBDONOS v3 — camada no handler (cérebro principal):\n// infodono, dono1-dono7 (subdonos), proteção e acesso adm/dono.\n// v2: reconhecimento ANTES de cada comando de adm/dono, com\n// contexto completo (eDono/isOwner/isAdmins) e remetente\n// normalizado pro número limpo — os comandos rechecam dono/adm\n// por dentro e falhavam com LID. Busca o comando no registro\n// global e também nos arquivos de comandos/menuadm e\n// comandos/menudono. O handler original segue em handler-core.js.\nconst fs = require('fs');\nconst path = require('path');\nconst core = require('./handler-core.js');\n\nconst RAIZ = process.env.ACKERMAN_RAIZ || path.join(__dirname, '..');\nconst STORE = path.join(RAIZ, 'dono', 'subdonos.json');\nconst CRIADOR = '559181626178';\n\nfunction cfg() {\n  const c = Object.assign({}, global.configBot || {});\n  try {\n    const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'dono', 'config.json'), 'utf8'));\n    for (const k of ['nomeBot', 'prefixo', 'numeroDono', 'donoNick', 'nomeDono', 'numeroBot'])\n      if (!c[k] && j[k]) c[k] = j[k];\n  } catch (e) {}\n  return c;\n}\nfunction norm(v) {\n  let n = String(v || '').replace(/\\D/g, '');\n  if (n.startsWith('00')) n = n.slice(2);\n  if (n.length === 10 || n.length === 11) n = '55' + n;\n  return n;\n}\nfunction lerStore() {\n  try {\n    const s = JSON.parse(fs.readFileSync(STORE, 'utf8'));\n    return { slots: s.slots || {}, lids: s.lids || {} };\n  } catch (e) { return { slots: {}, lids: {} }; }\n}\nfunction salvarStore(s) {\n  try {\n    fs.mkdirSync(path.dirname(STORE), { recursive: true });\n    fs.writeFileSync(STORE, JSON.stringify(s, null, 2));\n  } catch (e) {}\n}\nfunction numerosSubdonos(s) {\n  return Object.values(s.slots).map(v => norm(v && v.numero)).filter(Boolean);\n}\nfunction textoMsg(msg) {\n  const m = (msg && msg.message) || {};\n  const inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message ||\n    m.viewOnceMessageV2?.message || m;\n  return String(inner.conversation || inner.extendedTextMessage?.text ||\n    inner.imageMessage?.caption || inner.videoMessage?.caption || '').trim();\n}\nfunction mentionsMsg(msg) {\n  const m = (msg && msg.message) || {};\n  const inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message ||\n    m.viewOnceMessageV2?.message || m;\n  const ctx = inner.extendedTextMessage?.contextInfo || inner.imageMessage?.contextInfo ||\n    inner.videoMessage?.contextInfo || {};\n  return { mentions: ctx.mentionedJid || [], quotedParticipant: ctx.participant || '' };\n}\nasync function resolverNumero(sock, jid, alt, from) {\n  const cands = [alt, jid].filter(Boolean);\n  for (const c of cands) {\n    const s = String(c);\n    if (s.endsWith('@s.whatsapp.net')) return norm(s.split('@')[0].split(':')[0]);\n  }\n  const lid = String(jid || '').split('@')[0].split(':')[0];\n  const store = lerStore();\n  if (lid && store.lids[lid]) return norm(store.lids[lid]);\n  try {\n    const lm = sock && sock.signalRepository && sock.signalRepository.lidMapping;\n    if (lm && lm.getPNForLID) {\n      const pn = await lm.getPNForLID(String(jid));\n      const n = norm(String(pn || '').split('@')[0].split(':')[0]);\n      if (n.length >= 12) { if (lid) { store.lids[lid] = n; salvarStore(store); } return n; }\n    }\n  } catch (e) {}\n  try {\n    if (from && String(from).endsWith('@g.us') && sock.groupMetadata) {\n      const md = await sock.groupMetadata(from);\n      for (const p of (md.participants || [])) {\n        const ids = [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean).map(String);\n        if (ids.some(i => i.split('@')[0].split(':')[0] === lid)) {\n          const phone = ids.find(i => i.endsWith('@s.whatsapp.net')) || p.phoneNumber;\n          const n = norm(String(phone || '').split('@')[0].split(':')[0]);\n          if (n.length >= 12) { if (lid) { store.lids[lid] = n; salvarStore(store); } return n; }\n        }\n      }\n    }\n  } catch (e) {}\n  return '';\n}\nasync function numeroRemetente(sock, msg, from) {\n  const k = msg.key || {};\n  return resolverNumero(sock, k.participant || k.remoteJid,\n    k.participantAlt || k.remoteJidAlt, from);\n}\nfunction limparMenus(sock) {\n  if (!sock || sock.__ackMenusLimpos || typeof sock.sendMessage !== 'function') return;\n  const orig = sock.sendMessage.bind(sock);\n  sock.sendMessage = async (jid, content, opts) => {\n    try {\n      if (content && typeof content === 'object') {\n        for (const campo of ['text', 'caption']) {\n          if (typeof content[campo] === 'string' &&\n              /lembrete|del_lembrete|del-lembrete|github\\.com\\/bennysoares01-commits\\/(DustFiles|WispMux|AckApp)/i.test(content[campo])) {\n            content = Object.assign({}, content, {\n              [campo]: content[campo].split('\\n')\n                .filter(l => !/lembrete|del_lembrete|del-lembrete|github\\.com\\/bennysoares01-commits\\/(DustFiles|WispMux|AckApp)|\\bapps\\b/i.test(l))\n                .join('\\n')\n            });\n          }\n        }\n      }\n    } catch (e) {}\n    return orig(jid, content, opts);\n  };\n  sock.__ackMenusLimpos = true;\n}\nconst PROTECAO = {\n  ban: 'BANIR', banir: 'BANIR', kick: 'BANIR', remover: 'BANIR', bangp: 'BANIR',\n  kill: 'BANIR', adv: 'ADVERTER', advertir: 'ADVERTER', advertencia: 'ADVERTER',\n  mute: 'MUTAR', mutar: 'MUTAR', mute2: 'MUTAR', rebaixar: 'REBAIXAR',\n  demote: 'REBAIXAR', del: 'APAGAR', deletar: 'APAGAR', apagar: 'APAGAR',\n  rmadv: 'TIRAR ADVERTÊNCIA DE'\n};\nconst ADM_CMDS = new Set(['abrir','add','adv','advlink','antiflood','antilink','antilinkgp',\n  'antimidia','antiporno','antispamghost','autofigu','ban','bangp','bemvindo','bloqueio',\n  'closegp','deletar','fechar','kill','linkgp','listabranca','marcar','menuadm','modozoeira',\n  'mute','mute2','opengp','promover','rebaixar','revelar','rmadv','rmhorario','seradm',\n  'sermembro','ficaradm','ficarmembro','setapi','soadm','sorteio','testecard','wisp',\n  'daradm','promo','demote','advertir','banir','kick','remover','mutar']);\nconst SER_ADM_MEMBRO = new Set(['seradm', 'sermembro', 'ficaradm', 'ficarmembro']);\nconst CATEGORIAS_DONO = new Set(['menudono', 'dono', 'owner']);\n\n// Busca o comando no registro global; se não achar (ou se ele\n// não disser a categoria), procura nos arquivos das pastas de\n// adm/dono, pelo nome ou alias. Devolve também a pasta, que é\n// quem manda na categoria quando o arquivo não declara.\nfunction buscarComando(cmd) {\n  let comando = null;\n  try {\n    if (global.commands && global.commands.get) {\n      comando = global.commands.get(cmd) || null;\n      if (!comando) {\n        for (const x of global.commands.values()) {\n          if (x && Array.isArray(x.alias) &&\n              x.alias.map(a => String(a).toLowerCase()).includes(cmd)) { comando = x; break; }\n        }\n      }\n    }\n  } catch (e) {}\n  let pasta = '';\n  const pastas = [\n    ['menuadm', path.join(__dirname, 'comandos', 'menuadm')],\n    ['menuadm', path.join(__dirname, 'comandos', 'menuadm ')],\n    ['menudono', path.join(__dirname, 'comandos', 'menudono')],\n    ['menudono', path.join(__dirname, 'comandos', 'menudono ')],\n    ['dono', path.join(__dirname, 'dono')]\n  ];\n  for (const [nomePasta, dir] of pastas) {\n    let arquivos = [];\n    try { arquivos = fs.readdirSync(dir).filter(f => f.endsWith('.js')); } catch (e) { continue; }\n    for (const arq of arquivos) {\n      const base = arq.slice(0, -3).toLowerCase();\n      let mod = null;\n      const combinaNome = base === cmd;\n      try { mod = require(path.join(dir, arq)); } catch (e) { continue; }\n      if (!mod || typeof mod.execute !== 'function') continue;\n      const nomes = [mod.name, ...(Array.isArray(mod.alias) ? mod.alias : [])]\n        .filter(Boolean).map(n => String(n).toLowerCase());\n      if (combinaNome || nomes.includes(cmd)) {\n        if (!comando) comando = mod;\n        pasta = nomePasta;\n        return { comando, pasta };\n      }\n    }\n  }\n  return { comando, pasta };\n}\n\nasync function messageHandler(sock, msg, ...rest) {\n  try {\n    limparMenus(sock);\n    const from = msg && msg.key && msg.key.remoteJid;\n    if (!from || (msg.key && msg.key.fromMe)) return core.messageHandler(sock, msg, ...rest);\n    const c = cfg();\n    const prefixo = c.prefixo || '+';\n    const body = textoMsg(msg);\n    if (!body.startsWith(prefixo)) return core.messageHandler(sock, msg, ...rest);\n    const resto = body.slice(prefixo.length).trim();\n    const cmd = (resto.split(/\\s+/)[0] || '').toLowerCase();\n    const argTexto = resto.slice(cmd.length).trim();\n    const args = argTexto ? argTexto.split(/\\s+/) : [];\n    const reply = (t, o) => sock.sendMessage(from, { text: t, ...(o || {}) }, { quoted: msg }).catch(() => null);\n\n    if (['apps', 'app', 'aplicativos', 'lembrete', 'del_lembrete', 'del-lembrete'].includes(cmd)) return;\n\n    const senderNumero = await numeroRemetente(sock, msg, from);\n    const numeroDono = norm(c.numeroDono);\n    const eDono = !!senderNumero && (senderNumero === numeroDono || senderNumero === CRIADOR);\n    const store = lerStore();\n    const subs = numerosSubdonos(store);\n    const eSubdono = !!senderNumero && subs.includes(senderNumero);\n    const isGroup = String(from).endsWith('@g.us');\n\n    if (cmd === 'infodono') {\n      const nomeDono = c.nomeDono || c.donoNick || 'Dono';\n      const slot = i => {\n        const v = store.slots['dono' + i];\n        return v && v.numero ? norm(v.numero) : '...';\n      };\n      const linhas = [\n        '╔═════ ≪ °❈° ≫ ═════╗',\n        '┃˚₊· ͟͟͞͞➳❥   𝐼𝑛𝑓𝑜𝐷𝑜𝑛𝑜 〔⚜️〕',\n        '╚═════ ≪ °❈° ≫ ═════╝',\n        '┃╭ ─┉─ ♛ ─┉─ ╮',\n        '┃╎⟢⟢⟢⟢⟢',\n        '┃╎𝜗ৎ 𝐶𝑟𝑖𝑎𝑑𝑜𝑟: ﴾𝑩𝒆𝒏𝒏𝒚﴿‏ ',\n        '┃╎⤿ 𝑁𝑢𝑚𝑒𝑟𝑜: ﴾' + CRIADOR + '﴿‏ ',\n        '┃╎',\n        '┃╎𝜗ৎ  𝐷𝑜𝑛𝑜: ﴾' + nomeDono + '﴿‏',\n        '┃╎⤿ 𝑁𝑢𝑚𝑒𝑟𝑜: ﴾' + (numeroDono || '...') + '﴿‏',\n        '┃╎'\n      ];\n      for (let i = 1; i <= 7; i++)\n        linhas.push('┃╎➺ 𝐷𝑜𝑛𝑜' + i + ': ▸ ﴾' + slot(i) + '﴿‏');\n      linhas.push('┃╎', '┃╎⟢⟢⟢⟢⟢', '┃╰ ─┉─ ♛ ─┉─ ╯', '╚═════ ≪ °❈° ≫ ═════╝');\n      const texto = linhas.join('\\n');\n      const foto = [path.join(RAIZ, 'media', 'menu.jpg'),\n        path.join(__dirname, 'media', 'menu.jpg')].find(p => fs.existsSync(p));\n      if (foto) {\n        try {\n          return await sock.sendMessage(from,\n            { image: fs.readFileSync(foto), caption: texto }, { quoted: msg });\n        } catch (e) {}\n      }\n      return reply(texto);\n    }\n\n    const mDono = cmd.match(/^dono([1-7])$/);\n    if (mDono) {\n      if (!eDono) return reply('⚠️ COMANDO É APENAS PARA O MEU DONO');\n      const chaveSlot = 'dono' + mDono[1];\n      if (!argTexto || argTexto === '...' || argTexto === '…') {\n        const antigo = store.slots[chaveSlot];\n        delete store.slots[chaveSlot];\n        if (antigo && antigo.lid) delete store.lids[antigo.lid];\n        salvarStore(store);\n        return reply('✅ 𝐷𝑜𝑛𝑜' + mDono[1] + ' removido. Voltou pros pontinhos: ﴾...﴿');\n      }\n      const { mentions, quotedParticipant } = mentionsMsg(msg);\n      let numero = '', lid = '';\n      const alvoJid = mentions[0] || quotedParticipant || '';\n      if (alvoJid) {\n        if (String(alvoJid).endsWith('@lid'))\n          lid = String(alvoJid).split('@')[0].split(':')[0];\n        numero = await resolverNumero(sock, alvoJid, '', from);\n      }\n      if (!numero) numero = norm(argTexto);\n      if (!numero || numero.length < 12 || numero.length > 15)\n        return reply('⚠️ Número inválido. Use: ' + prefixo + cmd + ' 5591999999999, marque o @usuario ou ' + prefixo + cmd + ' ... pra remover.');\n      store.slots[chaveSlot] = { numero, lid: lid || undefined };\n      if (lid) store.lids[lid] = numero;\n      salvarStore(store);\n      return reply('✅ 𝐷𝑜𝑛𝑜' + mDono[1] + ' definido: ﴾' + numero + '﴿\\nJá reconhece na hora, sem reiniciar.');\n    }\n\n    // Proteção dos subdonos (e do dono/criador) contra comandos\n    // de adm, venha o alvo por menção, citação ou número.\n    if (PROTECAO[cmd] && !eDono) {\n      const { mentions, quotedParticipant } = mentionsMsg(msg);\n      let alvo = '';\n      const alvoJid = mentions[0] || quotedParticipant || '';\n      if (alvoJid) alvo = await resolverNumero(sock, alvoJid, '', from);\n      if (!alvo && argTexto) alvo = norm(argTexto);\n      if (alvo && (subs.includes(alvo) || alvo === numeroDono || alvo === CRIADOR))\n        return reply('🚫 NÃO PODE ' + PROTECAO[cmd] + ' MEU DONO');\n    }\n\n    // Daqui pra baixo é o reconhecimento de dono/subdono antes\n    // de cada comando de adm/dono (correção da v2.5.0).\n    if (eDono || eSubdono) {\n      const { comando, pasta } = buscarComando(cmd);\n      const canonico = comando && comando.name ? String(comando.name).toLowerCase() : cmd;\n      const categoria = String((comando && comando.category) || pasta || '').toLowerCase();\n      const ehSerAdmMembro = SER_ADM_MEMBRO.has(cmd) || SER_ADM_MEMBRO.has(canonico);\n      const ehAdm = categoria === 'menuadm' || ADM_CMDS.has(cmd) || ADM_CMDS.has(canonico);\n      const ehDonoCmd = CATEGORIAS_DONO.has(categoria) || pasta === 'menudono';\n\n      // Subdono: dos comandos de dono, só seradm e sermembro.\n      if (eSubdono && !eDono && ehDonoCmd && !ehSerAdmMembro)\n        return reply('⚠️ COMANDO É APENAS PARA O MEU DONO');\n\n      if ((ehAdm || ehDonoCmd || ehSerAdmMembro) &&\n          comando && typeof comando.execute === 'function') {\n        // Remetente normalizado pro número limpo: quem recheca\n        // admin pelo participantId (promover/rebaixar) e quem\n        // promove a si mesmo (seradm) enxerga o número, não o LID.\n        const senderJid = senderNumero + '@s.whatsapp.net';\n        const msgNorm = Object.assign({}, msg, {\n          key: Object.assign({}, msg.key, isGroup\n            ? { participant: senderJid, participantAlt: senderJid }\n            : { remoteJidAlt: senderJid })\n        });\n        let groupMetadata = {};\n        let isBotAdmin = false;\n        if (isGroup && sock.groupMetadata) {\n          try {\n            groupMetadata = await sock.groupMetadata(from);\n            const botNum = norm(String(sock.user?.id || '').split('@')[0].split(':')[0]);\n            isBotAdmin = (groupMetadata.participants || []).some(p =>\n              [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean)\n                .some(id => norm(String(id).split('@')[0].split(':')[0]) === botNum) && !!p.admin);\n          } catch (e) {}\n        }\n        let db = { grupos: {} };\n        try {\n          db = JSON.parse(fs.readFileSync(path.join(__dirname, 'dono', 'database.json'), 'utf8'));\n        } catch (e) {}\n        const { mentions, quotedParticipant } = mentionsMsg(msg);\n        const msgSerAdmMembro = (cmd === 'seradm' || cmd === 'ficaradm' || canonico === 'seradm' || canonico === 'ficaradm')\n          ? '🌷OKAY CHEFIA, AGORA VOCÊ É UM ADM DO GRUPO🌷'\n          : '🌷OKAY CHEFIA, AGORA VOCÊ É UM MEMBRO DO GRUPO🌷';\n        const ajustarTextoSer = t => {\n          if (!ehSerAdmMembro || typeof t !== 'string') return t;\n          if (/⚠️|❌|não consegui|nao consegui|precisa ser adm|apenas para/i.test(t)) return t;\n          return msgSerAdmMembro;\n        };\n        const replyNorm = (t, o) =>\n          sock.sendMessage(from, { text: ajustarTextoSer(t), ...(o || {}) }, { quoted: msg }).catch(() => null);\n        const sendOriginalSer = sock.sendMessage;\n        if (ehSerAdmMembro && typeof sendOriginalSer === 'function') {\n          sock.sendMessage = async (jid, content, opts) => {\n            try {\n              if (content && typeof content === 'object') {\n                const copia = Object.assign({}, content);\n                if (typeof copia.text === 'string') copia.text = ajustarTextoSer(copia.text);\n                if (typeof copia.caption === 'string') copia.caption = ajustarTextoSer(copia.caption);\n                content = copia;\n              }\n            } catch (e) {}\n            return sendOriginalSer.call(sock, jid, content, opts);\n          };\n        }\n        try {\n          return await comando.execute(sock, msgNorm, args, {\n            config: c, prefixo, prefix: prefixo,\n            eDono: true, isOwner: true, isVip: true,\n            eSubdono: !!eSubdono && !eDono,\n            sender: senderJid, senderNumero, numeroLimpo: senderNumero,\n            from, isGroup, db, reply: replyNorm, mentions,\n            quoted: quotedParticipant || null,\n            isAdmins: true, isBotAdmin, isBotAdmins: isBotAdmin,\n            groupMetadata,\n            participants: groupMetadata.participants || [],\n            pushName: msg.pushName || '', command: cmd, viaListaMenu: false,\n            criador: global.criador, github: global.githubOficial\n          });\n        } catch (e) {\n          console.log('[ACKERMAN] Erro no comando ' + cmd + ' (dono/subdono): ' + e.message);\n          return;\n        } finally {\n          if (ehSerAdmMembro) sock.sendMessage = sendOriginalSer;\n        }\n      }\n\n      // seradm/sermembro sem arquivo localizado: ação direta.\n      if (ehSerAdmMembro && isGroup) {\n        const jid = senderNumero + '@s.whatsapp.net';\n        const querAdm = cmd === 'seradm' || cmd === 'ficaradm';\n        try {\n          await sock.groupParticipantsUpdate(from, [jid], querAdm ? 'promote' : 'demote');\n          return reply(querAdm ? '🌷OKAY CHEFIA, AGORA VOCÊ É UM ADM DO GRUPO🌷' : '🌷OKAY CHEFIA, AGORA VOCÊ É UM MEMBRO DO GRUPO🌷');\n        } catch (e) { return reply('⚠️ Não consegui. O bot precisa ser adm do grupo.'); }\n      }\n    }\n  } catch (e) {\n    console.log('[ACKERMAN] Subdonos: ' + e.message);\n  }\n  return core.messageHandler(sock, msg, ...rest);\n}\n\nmodule.exports = Object.assign({}, core, { messageHandler });\n";
function garantirHandlerSubdonos(){
  try{
    const handler=path.join(CORE,'handler.js');
    const coreHandler=path.join(CORE,'handler-core.js');
    let atual=''; try{atual=fs.readFileSync(handler,'utf8');}catch(e){}
    if(!atual.includes('ACKERMAN-SUBDONOS')){
      if(fs.existsSync(handler)) fs.copyFileSync(handler,coreHandler);
      fs.writeFileSync(handler,HANDLER_SUBDONOS);
    } else if(fs.readFileSync(handler,'utf8')!==HANDLER_SUBDONOS){
      fs.writeFileSync(handler,HANDLER_SUBDONOS);
    }
    for(const rel of [['comandos','membros ','apps.js'],['comandos','membros','apps.js'],
      ['comandos','membros ','lembrete.js'],['comandos','membros ','del-lembrete.js'],
      ['comandos','membros','lembrete.js'],['comandos','membros','del-lembrete.js']]){
      try{fs.unlinkSync(path.join(CORE,...rel));}catch(e){}
    }
  }catch(e){console.log(AMARELO+'[ACKERMAN] Subdonos: '+e.message+R);}
}
// 🎨 Banner novo (igual ao bot original): injetado no núcleo
// extraído a cada início, sem abrir o core/pacote.bin.
const BANNER_NOVO="'use strict';\n\n// Banner de inicialização do AckermanBot — IGUAL ao modelo do\n// outro bot (DustBot): letras gigantes figlet fonte ANSI Shadow\n// (a arte com sombra ╗ ║ ╝), \"CONECTANDO...\" no topo e a versão\n// também em letras gigantes. Aqui o gradiente é azul -> roxo e\n// TUDO fica centralizado, inclusive o bloco criador/número/menu.\n// Sem dependência nova (sem figlet instalado): a arte ANSI Shadow\n// já vem pronta aqui dentro, então nunca quebra o boot.\n\nconst RESET = '\\x1b[0m';\nconst AZUL = '\\x1b[1;38;5;39m';\nconst ROXO = '\\x1b[1;38;5;135m';\nconst BRANCO = '\\x1b[1;37m';\nconst CINZA = '\\x1b[0;37m';\n\n// Gradiente azul -> roxo, aplicado da esquerda pra direita.\nconst GRADIENTE = [39, 45, 63, 69, 99, 105, 135, 141, 171];\n\n// Arte ANSI Shadow pronta (a mesma fonte figlet do modelo).\nconst ACKERMAN = [\n  ' █████╗  ██████╗██╗  ██╗███████╗██████╗ ███╗   ███╗ █████╗ ███╗   ██╗',\n  '██╔══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗████╗ ████║██╔══██╗████╗  ██║',\n  '███████║██║     █████╔╝ █████╗  ██████╔╝██╔████╔██║███████║██╔██╗ ██║',\n  '██╔══██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗██║╚██╔╝██║██╔══██║██║╚██╗██║',\n  '██║  ██║╚██████╗██║  ██╗███████╗██║  ██║██║ ╚═╝ ██║██║  ██║██║ ╚████║',\n  '╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝',\n];\n\n// Se o terminal for estreito, ACKERMAN quebra em ACKER + MAN\n// (mesma arte) pra linha nunca estourar e desalinhar.\nconst ACKER = [\n  ' █████╗  ██████╗██╗  ██╗███████╗██████╗',\n  '██╔══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗',\n  '███████║██║     █████╔╝ █████╗  ██████╔╝',\n  '██╔══██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗',\n  '██║  ██║╚██████╗██║  ██╗███████╗██║  ██║',\n  '╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝',\n];\nconst MAN = [\n  '███╗   ███╗ █████╗ ███╗   ██╗',\n  '████╗ ████║██╔══██╗████╗  ██║',\n  '██╔████╔██║███████║██╔██╗ ██║',\n  '██║╚██╔╝██║██╔══██║██║╚██╗██║',\n  '██║ ╚═╝ ██║██║  ██║██║ ╚████║',\n  '╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝',\n];\nconst BOT = [\n  '██████╗  ██████╗ ████████╗',\n  '██╔══██╗██╔═══██╗╚══██╔══╝',\n  '██████╔╝██║   ██║   ██║',\n  '██╔══██╗██║   ██║   ██║',\n  '██████╔╝╚██████╔╝   ██║',\n  '╚═════╝  ╚═════╝    ╚═╝',\n];\n\n// Glifos ANSI Shadow da versão (V + números + ponto).\nconst GLIFOS = {\n  V: ['██╗   ██╗', '██║   ██║', '██║   ██║', '╚██╗ ██╔╝', ' ╚████╔╝', '  ╚═══╝'],\n  0: [' ██████╗', '██╔═████║', '██║██╔██║', '████╔╝██║', '╚██████╔╝', ' ╚═════╝'],\n  1: [' ██╗', '███║', '╚██║', ' ██║', ' ██║', ' ╚═╝'],\n  2: ['██████╗', '╚════██╗', ' █████╔╝', '██╔═══╝', '███████╗', '╚══════╝'],\n  3: ['██████╗', '╚════██╗', ' █████╔╝', ' ╚═══██╗', '██████╔╝', '╚═════╝'],\n  4: ['██╗  ██╗', '██║  ██║', '███████║', '╚════██║', '     ██║', '     ╚═╝'],\n  5: ['███████╗', '██╔════╝', '███████╗', '╚════██║', '███████║', '╚══════╝'],\n  6: [' ██████╗', '██╔════╝', '███████╗', '██╔═══██║', '╚██████╔╝', ' ╚═════╝'],\n  7: ['███████╗', '╚════██║', '    ██╔╝', '   ██╔╝', '   ██║', '   ╚═╝'],\n  8: [' █████╗', '██╔══██╗', '╚█████╔╝', '██╔══██║', '╚█████╔╝', ' ╚════╝'],\n  9: [' █████╗', '██╔══██╗', '╚██████║', ' ╚═══██║', ' █████╔╝', ' ╚════╝'],\n  '.': ['', '', '', '', '██╗', '╚═╝'],\n};\n\nfunction letrasGigantes(texto) {\n  const glifos = [...String(texto).toUpperCase()]\n    .map((c) => GLIFOS[c])\n    .filter(Boolean);\n  const larguras = glifos.map((g) => Math.max(...g.map((l) => l.length)));\n  const linhas = [];\n  for (let i = 0; i < 6; i++) {\n    linhas.push(\n      glifos\n        .map((g, j) => (g[i] || '').padEnd(larguras[j]))\n        .join('')\n        .replace(/\\s+$/, ''),\n    );\n  }\n  return linhas;\n}\n\n// Pinta uma linha com o gradiente azul -> roxo, contando a\n// posição dentro da largura de referência (com o recuo junto).\nfunction linhaGradiente(linha, recuo, larguraRef) {\n  let saida = ' '.repeat(recuo);\n  [...linha].forEach((c, i) => {\n    if (c === ' ') {\n      saida += c;\n      return;\n    }\n    const pos = (recuo + i) / Math.max(1, larguraRef);\n    const cor =\n      GRADIENTE[\n        Math.min(GRADIENTE.length - 1, Math.floor(pos * GRADIENTE.length))\n      ];\n    saida += `\\x1b[1;38;5;${cor}m${c}`;\n  });\n  return saida + RESET;\n}\n\nfunction montarBanner(opcoes = {}) {\n  // Aceita o formato do AckermanBot ({ versao, criador,\n  // numeroCriador }) e o do modelo ({ donoNome, donoNumero }).\n  const versao = '2.6.0'; // versão da distribuição (v19)\n  const criador = opcoes.criador || opcoes.donoNome || 'Benny';\n  const numero = String(\n    opcoes.numeroCriador || opcoes.donoNumero || '',\n  ).replace(/\\D/g, '');\n  let prefixo = opcoes.prefixo || (global.configBot && global.configBot.prefixo) || '';\n  if (!prefixo) {\n    try {\n      const fsB = require('fs'), pathB = require('path');\n      const raizB = process.env.ACKERMAN_RAIZ || pathB.join(__dirname, '..');\n      prefixo = require(pathB.join(raizB, 'config.js')).prefixo || '';\n      if (!prefixo) prefixo = JSON.parse(fsB.readFileSync(pathB.join(__dirname, 'dono', 'config.json'), 'utf8')).prefixo || '';\n    } catch (e) {}\n  }\n  prefixo = prefixo || '+';\n\n  const colunas = process.stdout.columns || 80;\n  const titulo =\n    colunas >= 71 ? [ACKERMAN] : [ACKER, MAN];\n  const blocos = [...titulo, BOT, letrasGigantes(`V${versao}`)];\n\n  // Largura de referência: a maior linha da arte. Tudo\n  // centraliza em relação a ela (e no terminal, se for maior).\n  const larguraArte = Math.max(\n    ...blocos.flatMap((b) => b.map((l) => l.length)),\n  );\n  const largura = Math.max(larguraArte, Math.min(colunas, 80));\n\n  const recuo = (texto) =>\n    Math.max(0, Math.floor((largura - texto.length) / 2));\n  const centralizar = (texto) => ' '.repeat(recuo(texto)) + texto;\n  // Bloco da arte: mesmo recuo pra todas as linhas, pra não desalinhar.\n  const centralizarBloco = (bloco) => {\n    const maior = Math.max(...bloco.map((l) => l.length));\n    const r = Math.max(0, Math.floor((largura - maior) / 2));\n    return bloco.map((l) => linhaGradiente(l, r, largura));\n  };\n\n  const separador = '─'.repeat(Math.min(larguraArte, 48));\n\n  const linhas = [\n    '',\n    AZUL + centralizar('CONECTANDO...') + RESET,\n    '',\n    ...blocos.flatMap(centralizarBloco),\n    '',\n    ROXO + centralizar(separador) + RESET,\n    BRANCO +\n      centralizar(\n        numero ? `criador: ${criador} - +${numero}` : `criador: ${criador}`,\n      ) +\n      RESET,\n    CINZA +\n      centralizar(`prefixo: ${prefixo}  |  versao: v${versao}`) +\n      RESET,\n    CINZA + centralizar(`menu: ${prefixo}menu  |  parar: CTRL+C`) + RESET,\n    ROXO + centralizar(separador) + RESET,\n    '',\n  ];\n  return linhas.join('\\n');\n}\n\nfunction mostrarBanner(opcoes) {\n  console.log(montarBanner(opcoes));\n}\n\nfunction mostrarConectado(opcoes = {}) {\n  const nome = opcoes.nomeBot || 'ACKERMAN-BOT';\n  console.log(`\\n${AZUL}『・✧ CONECTADO A ${nome} ・✧』${RESET}\\n`);\n}\n\nmodule.exports = { montarBanner, mostrarBanner, mostrarConectado, letrasGigantes };\n";
function garantirBanner(){
  try{
    fs.mkdirSync(CORE,{recursive:true});
    const destino=path.join(CORE,'banner.js');
    let atual=''; try{atual=fs.readFileSync(destino,'utf8');}catch(e){}
    if(atual!==BANNER_NOVO) fs.writeFileSync(destino,BANNER_NOVO);
    return true;
  }catch(e){console.log(AMARELO+'[ACKERMAN] Banner: '+e.message+R);return false;}
}
function checarUpdate(){
  try{
    if(!fs.existsSync(path.join(RAIZ,'.git'))) return;
    execSync('git -c safe.directory=* fetch --quiet',{cwd:RAIZ,timeout:15000,stdio:'ignore'});
    const atras=execSync('git -c safe.directory=* rev-list --count HEAD..@{u}',{cwd:RAIZ,timeout:5000}).toString().trim();
    if(Number(atras)>0) console.log(AMARELO+'\n📡 ATUALIZAÇÃO DISPONÍVEL! Use "npm run up" para atualizar o bot.\n'+R);
  }catch(e){}
}
async function menuConexao(){
  // Já tem sessão registrada: conecta direto, sem menu e sem número.
  if(sessaoRegistrada()) return true;
  while(true){
    console.log(AZUL+[
'╔══━━━━──── • ────━━━━══╗',
'┃╭━━━━─── ⋆⋅▫️⋅⋆ ───━━━━╮',
'┃╎➥ 1- Código por Pareamento',
'┃╎➥ 2- Conectar por QrCode',
'┃╎➥ 3- Suporte Criador',
'┃╰━━━━─── ⋆⋅▫️⋅⋆ ───━━━━╯',
'╚══━━━━──── • ────━━━━══╝'].join('\n')+R);
    const op=await perguntar(AZUL+'Escolha o número correspondente: '+R);
    if(op==='1'){
      let num=(await perguntar(AZUL+'Digite o número do WhatsApp com DDD e país (ex: 5511999999999): '+R)).replace(/\D/g,'');if(num.startsWith('00'))num=num.slice(2);if(num.length===10||num.length===11)num='55'+num;
      if(num.length<12||num.length>15){console.log(VERMELHO+'Número inválido!'+R);continue;}
      process.env.ACKERMAN_NUMERO_PAREAMENTO=num; process.env.ACKERMAN_CONEXAO='codigo'; return true;
    }
    if(op==='2'){process.env.ACKERMAN_CONEXAO='qr';return true;}
    if(op==='3'){console.log(AZUL+'\n🛠️ SUPORTE CRIADOR\n👤 Benny Soares\n📱 559181626178\n📢 https://whatsapp.com/channel/0029Vb9Mrr99hXF072USm71Y\n'+R);continue;}
    console.log(AMARELO+'Opção inválida, escolha 1, 2 ou 3.'+R);
  }
}
if(require.main===module){
(async()=>{
  checarUpdate();
  garantirSessaoRaiz();
  garantirIabot();
  if(!(await ativar())) process.exit(1);
  extrair();
  ligarAntiporno();
  garantirHandlerSubdonos();
  garantirBanner();
  if(!(await menuConexao())) process.exit(0);
  process.env.ACKERMAN_QRCODE_PATH=path.join(RAIZ,'QrCode');
  process.env.ACKERMAN_RAIZ=RAIZ;
  if(_rl){try{_rl.close();}catch(e){} _rl=null;}
  process.chdir(CORE);
  require(path.join(CORE,'index.js'));
})().catch(e=>{console.error(VERMELHO+'[ACKERMAN] Erro ao iniciar: '+e.message+R);process.exit(1);});
}
module.exports={_ativar:ativar,_validarChave:validarChave,_normalizarNumero:normalizarNumero,_sessaoRegistrada:sessaoRegistrada,_menuConexao:menuConexao,_garantirHandlerSubdonos:garantirHandlerSubdonos,_garantirIabot:garantirIabot,_ligarAntiporno:ligarAntiporno,_garantirBanner:garantirBanner,_bannerNovo:BANNER_NOVO};
