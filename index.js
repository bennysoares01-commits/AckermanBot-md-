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
    if(!fs.existsSync(arq)) fs.writeFileSync(arq,`// Tokens das IAs do bot (Wisp e Dust).
//
// Gere sua chave gratis em: aistudio.google.com/apikey
// Depois cole a chave entre as aspas abaixo e salve o arquivo.
// Pode usar a mesma chave nas duas IAs ou uma chave pra cada uma.
// Nao precisa reiniciar o bot: ele le este arquivo a cada uso.
//
// NUNCA envie este arquivo pra ninguem nem suba ele pro GitHub:
// quem tiver seu token usa sua cota da IA.

module.exports = {
  // Token da IA Wisp
  wisp: "",

  // Token da IA Dust
  dust: ""
};
`);
  }catch(e){}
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
// 📱 Comando +apps (v2.2.0): links dos apps do criador pra
// galera baixar pelo GitHub. O arquivo é escrito no cache a
// cada início, depois da extração — o handler carrega os
// comandos da pasta automaticamente, então ele aparece sem
// mexer no núcleo do bot. Prefixo e nome vêm do config.
function garantirApps(){
  try{
    const pasta=path.join(CORE,'comandos','membros');
    fs.mkdirSync(pasta,{recursive:true});
    fs.writeFileSync(path.join(pasta,'apps.js'),`// Comando: apps - apps do criador (Benny) pra baixar
module.exports = {
  name: 'apps',
  category: 'membros',
  description: 'Mostra os apps do criador pra baixar pelo GitHub.',
  alias: ['app', 'aplicativos'],
  async execute(sock, msg, args, ctx) {
    const { from, reply } = ctx || {};
    const cfg = global.configBot || {};
    const nomeBot = cfg.nomeBot || 'Ackerman-Bot';
    let texto = '📱 \`𝐴𝑃𝑃𝑆 𝐷𝑂 𝐶𝑅𝐼𝐴𝐷𝑂𝑅\` 📱\\n\\n';
    texto += 'Baixe os apps do Benny pelo GitHub:\\n\\n';
    texto += '➥📂 \`𝐷𝑢𝑠𝑡𝐹𝑖𝑙𝑒𝑠\`\\n';
    texto += '> Arquivos, editor de código, rádio e música\\n';
    texto += '> https://github.com/bennysoares01-commits/DustFiles\\n\\n';
    texto += '➥💻 \`𝑊𝑖𝑠𝑝𝑀𝑢𝑥\`\\n';
    texto += '> Terminal pra rodar o bot no celular\\n';
    texto += '> https://github.com/bennysoares01-commits/WispMux\\n\\n';
    texto += '➥🤖 \`𝐴𝑐𝑘𝐴𝑝𝑝\`\\n';
    texto += '> Painel do ' + nomeBot + ' no celular\\n';
    texto += '> https://github.com/bennysoares01-commits/AckApp\\n\\n';
    texto += '> \`♆𝐴𝑐𝑘𝑒𝑟𝑚𝑎𝑛𝑆𝑦𝑠𝑡𝑒𝑚\`';
    try { await sock.sendMessage(from, { react: { text: '📱', key: msg.key } }); } catch (e) {}
    return reply(texto);
  }
};
`);
  }catch(e){}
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
  garantirApps();
  if(!(await menuConexao())) process.exit(0);
  process.env.ACKERMAN_QRCODE_PATH=path.join(RAIZ,'QrCode');
  process.env.ACKERMAN_RAIZ=RAIZ;
  if(_rl){try{_rl.close();}catch(e){} _rl=null;}
  process.chdir(CORE);
  require(path.join(CORE,'index.js'));
})().catch(e=>{console.error(VERMELHO+'[ACKERMAN] Erro ao iniciar: '+e.message+R);process.exit(1);});
}
module.exports={_ativar:ativar,_validarChave:validarChave,_normalizarNumero:normalizarNumero,_sessaoRegistrada:sessaoRegistrada,_menuConexao:menuConexao,_garantirApps:garantirApps};
