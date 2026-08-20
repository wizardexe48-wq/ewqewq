const express = require("express");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL;
const USER_ID = "975951847653257246";

let running = false;
let startTime = null;
let timer = null;

function elapsed() {
    if (!startTime) return 0;
    return Math.floor((Date.now() - startTime) / 1000);
}

function formatTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;

    return `${h} saat ${m} dakika ${s} saniye`;
}

async function sendWebhook(text) {
    const response = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            content: text
        })
    });

    if (!response.ok) {
        throw new Error(`Webhook hatası: ${response.status}`);
    }
}

app.get("/api/status", (req, res) => {
    res.json({
        running,
        seconds: elapsed()
    });
});

app.post("/api/start", async (req, res) => {
    if (running) {
        return res.json({
            success: false,
            message: "Sayaç zaten çalışıyor."
        });
    }

    running = true;
    startTime = Date.now();

    try {
        await sendWebhook(
            `<@${USER_ID}> sayaç başladı! ⏱️`
        );

        timer = setInterval(async () => {
            if (!running) return;

            try {
                await sendWebhook(
                    `<@${USER_ID}> Sayaç: **${formatTime(elapsed())}**`
                );
            } catch (err) {
                console.error(err.message);
            }
        }, 60000);

        res.json({
            success: true
        });

    } catch (err) {
        running = false;
        startTime = null;

        res.status(500).json({
            success: false,
            message: "Webhook gönderilemedi."
        });
    }
});

app.post("/api/stop", async (req, res) => {
    if (!running) {
        return res.json({
            success: false,
            message: "Sayaç zaten durmuş."
        });
    }

    const finalTime = formatTime(elapsed());

    running = false;

    if (timer) {
        clearInterval(timer);
        timer = null;
    }

    startTime = null;

    try {
        await sendWebhook(
            `<@${USER_ID}> sayaç durdu! ⏹️ Son süre: **${finalTime}**`
        );
    } catch (err) {
        console.error(err.message);
    }

    res.json({
        success: true,
        time: finalTime
    });
});

app.listen(PORT, () => {
    console.log(`Panel çalışıyor: ${PORT}`);
});