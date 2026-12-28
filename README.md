<div align="center">

# ⚔️ ACKERMAN-BOT MD ⚔️

<img src="media/menu.jpg" alt="AckermanBot" width="100%">

### Chatbot multifuncional para WhatsApp utilizando a biblioteca Baileys
Economia • Moderação automática • Entretenimento • RPG • Figurinhas • Play com botões

![AUTOR](https://img.shields.io/badge/AUTOR-BENNY-ff2e2e?style=for-the-badge)
![VERSÃO](https://img.shields.io/badge/VERSÃO-2.7.0-1e90ff?style=for-the-badge)
![BAILEYS](https://img.shields.io/badge/BAILEYS-7.3.0-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)

[![WHATSAPP](https://img.shields.io/badge/WHATSAPP-CRIADOR-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/559181626178)
[![CANAL](https://img.shields.io/badge/CANAL-OFICIAL-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://whatsapp.com/channel/0029Vb9Mrr99hXF072USm71Y)

</div>

---

## ⚠️ ATENÇÃO

> [!IMPORTANT]
> Para acessar o bot, é necessário adquirir uma **chave de ativação**.
> A chave é gerada **só para o seu número** de WhatsApp — se compartilhar com outra pessoa, no número dela **não funciona**.
> Para comprar a sua, fale com o criador: [**Benny Soares 📱 559181626178**](https://wa.me/559181626178)

---

## 🎮 INICIAR POR HOSPEDAGEM 💎

A hospedagem precisa ter **Node.js, FFmpeg e yt-dlp** (play e figurinhas dependem deles).

```bash
npm install --no-bin-links
```

```bash
npm start
```

Na primeira vez, o bot pede o número e a chave de ativação. Depois de conectado, **ao reiniciar conecta direto**, sem pedir número de novo.

---

## 📱 INICIAR PELO TERMUX 🌸

Copie e cole **apenas 1 comando por vez** e pressione ENTER.

**1 - COMANDO:** 🌸

```bash
termux-setup-storage
```

**2 - COMANDO:** 🌸

```bash
pkg upgrade -y && pkg update -y
```

**3 - COMANDO:** 🌸

```bash
pkg install -y nodejs ffmpeg yt-dlp git python
```

**4 - COMANDO:** 🌸

```bash
cd /sdcard && git clone https://github.com/bennysoares01-commits/AckermanBot-md-.git
```

**5 - COMANDO:** 🌸

```bash
cd /sdcard/AckermanBot-md-
```

**6 - COMANDO:** 🌸

```bash
npm install --no-bin-links
```

**7 - COMANDO:** 🌸

```bash
npm start
```

---

## 🔌 CONECTAR

Na primeira vez: **1** Código por Pareamento, **2** QrCode, **3** Suporte Criador.

Quem conecta **por código** pareia como Web (revelar visualização única pode não funcionar); por **QrCode**, funciona.

A sessão fica na pasta **`QrCode/`** na raiz. **Não apague nem compartilhe** — é o login do seu WhatsApp.

---

## ⚙️ CONFIGURAR

Edite o `config.js`: nome do bot, dono, números e **prefixo** — mudou lá, todos os comandos e mensagens acompanham. Foto do menu em `media/menu.jpg`.

Banner novo igual ao bot original, azul e roxo, ao ligar no terminal.

Subdonos: só o dono define com `+dono1` até `+dono7` (número, @usuario ou `...` pra remover) e vê tudo no `+infodono`. Subdono usa todos os comandos de adm e, dos de dono, só `seradm`/`sermembro` — e ninguém bane/adverte um subdono.

Tokens das IAs e do **antiporno** ficam em `dono/iabot.js`: gere a chave grátis em `aistudio.google.com/apikey` e cole no campo `antiporno` (pode ser a mesma chave da Wisp). Sem ela, o antiporno funciona só na camada de link; com ela, também analisa imagens.

---

## 🔄 ATUALIZAR

`+update check` e `+update start` (use o seu prefixo), ou:

```bash
npm run up
```

Atualizar não apaga sessão, config, ativação nem dados.

---

## 🛠️ SUPORTE

👤 **Benny Soares** • 📱 [559181626178](https://wa.me/559181626178) • 📢 [Canal oficial](https://whatsapp.com/channel/0029Vb9Mrr99hXF072USm71Y)
