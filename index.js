const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys")

const qrcode = require("qrcode-terminal")
const fs = require("fs")

// simpan status user
const userState = {}

// anti spam
const cooldown = {}

async function startBot() {

  const { state, saveCreds } =
    await useMultiFileAuthState("session")

  const sock = makeWASocket({
    auth: state
  })

  // save session
  sock.ev.on("creds.update", saveCreds)

  // koneksi
  sock.ev.on("connection.update", (update) => {

    const { connection, qr, lastDisconnect } = update

    // tampilkan QR
    if (qr) {
      qrcode.generate(qr, { small: true })
    }

    // reconnect otomatis
    if (connection === "close") {

      const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !==
        DisconnectReason.loggedOut

      console.log("❌ Koneksi terputus")

      if (shouldReconnect) {
        console.log("🔄 Reconnecting...")
        startBot()
      }

    } else if (connection === "open") {

      console.log("✅ Bot Connected")
    }
  })

  // pesan masuk
  sock.ev.on("messages.upsert", async ({ messages }) => {

    const msg = messages[0]

    if (!msg.message) return

    // abaikan pesan dari bot sendiri
    if (msg.key.fromMe) return

    const sender = msg.key.remoteJid

    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text

    if (!text) return

    console.log("Pesan:", text)

    // =========================
    // SUB MENU CONTOH HASIL CETAK
    // =========================

    if (userState[sender] === "contoh") {

      // PAPER TRAY CUSTOM
      if (text === "1") {

        await sock.sendMessage(sender, {
          image: fs.readFileSync("./papertraycustom.png"),
          caption: "Contoh Paper Tray Custom 😊"
        })

        delete userState[sender]
        return
      }

      // PAPER TRAY POLOS
      if (text === "2") {

        await sock.sendMessage(sender, {
          image: fs.readFileSync("./papertraypolos.png"),
          caption: "Contoh Paper Tray Polos 😊"
        })

        delete userState[sender]
        return
      }

      // salah pilih
      await sock.sendMessage(sender, {
        text:
`Pilihan tidak tersedia.

1️⃣ Paper Tray Custom
2️⃣ Paper Tray Polos`
      })

      return
    }

    // =========================
    // MENU 1
    // =========================

    if (text === "1") {

      await sock.sendMessage(sender, {
        text: "Admin akan segera membantu 😊"
      })

      return
    }

    // =========================
    // MENU 2
    // =========================

    if (text === "2") {

      await sock.sendMessage(sender, {
        document: fs.readFileSync("./pricelist.pdf"),
        mimetype: "application/pdf",
        fileName: "Pricelist.pdf",
        caption: "Berikut pricelist kami 😊"
      })

      return
    }

    // =========================
    // MENU 3
    // =========================

    if (text === "3") {

      userState[sender] = "contoh"

      await sock.sendMessage(sender, {
        text:
`Pilih kategori hasil cetak:

1️⃣ Paper Tray Custom
2️⃣ Paper Tray Polos`
      })

      return
    }

    // =========================
    // ANTI SPAM MENU
    // =========================

    const now = Date.now()

    if (
      cooldown[sender] &&
      now - cooldown[sender] < 30000
    ) {
      return
    }

    cooldown[sender] = now

    // =========================
    // MENU UTAMA
    // =========================

    await sock.sendMessage(sender, {
      text:
`Halo 👋

Selamat datang di NanStorePack

Silakan pilih menu:

1️⃣ Tanya Admin
2️⃣ Pricelist
3️⃣ Contoh Hasil Cetak`
    })

  })

}

startBot()