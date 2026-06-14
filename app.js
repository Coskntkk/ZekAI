document.addEventListener("DOMContentLoaded", () => {
    // Cache DOM elements for quick access
    const chatMessages = document.getElementById("chatMessages");
    const userInput = document.getElementById("userInput");
    const sendBtn = document.getElementById("sendBtn");
    const apiKeyInput = document.getElementById("apiKeyInput");
    const modelSelect = document.getElementById("modelSelect");
    const saveSettingsBtn = document.getElementById("saveSettingsBtn");
    const settingsToggleBtn = document.getElementById("settingsToggleBtn");
    const settingsPanel = document.getElementById("settingsPanel");

    // ==========================================
    // 🛡️ DEFAULT FALLBACK API CONFIGURATION
    // Contains the default free-tier API key if the user hasn't provided one.
    // Placed in frontend due to GitHub Pages deployment limitations.
    const VARSAYILAN_API_KEY = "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";
    // ==========================================

    // Initialize UI states by retrieving configuration from LocalStorage if available
    if (localStorage.getItem("zekai_api_key")) {
        apiKeyInput.value = localStorage.getItem("zekai_api_key");
    }
    if (localStorage.getItem("zekai_model")) {
        modelSelect.value = localStorage.getItem("zekai_model");
    }

    // Toggle settings panel visibility using dynamic flex alignment
    settingsToggleBtn.addEventListener("click", () => {
        if (settingsPanel.style.display === "none" || settingsPanel.style.display === "") {
            settingsPanel.style.display = "flex";
        } else {
            settingsPanel.style.display = "none";
        }
    });

    // Persist custom user configurations locally and close the panel
    saveSettingsBtn.addEventListener("click", () => {
        localStorage.setItem("zekai_api_key", apiKeyInput.value.trim());
        localStorage.setItem("zekai_model", modelSelect.value);
        alert("Milli sunucu konfigürasyonları başarıyla güncellendi!");
        settingsPanel.style.display = "none";
    });

    // Force chat container to scroll smoothly to the latest message using animation frames
    function scrollToBottom() {
        requestAnimationFrame(() => {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        });
    }

    // Dynamic message creation and DOM injection with custom styles based on the sender
    function appendMessage(sender, text) {
        const messageDiv = document.createElement("div");
        messageDiv.classList.add("message", sender);
        messageDiv.textContent = text;

        if (sender === "user") {
            messageDiv.style.alignSelf = "flex-end";
            messageDiv.style.backgroundColor = "#008080"; // Turquoise color accent for user
        } else {
            messageDiv.style.borderLeft = "4px solid var(--primary-color)"; // Primary red border accent for ZekAI
        }

        chatMessages.appendChild(messageDiv);
        scrollToBottom();
        return messageDiv;
    }

    // Handles the actual connection to OpenRouter API endpoint using a hybrid key system
    async function askOpenRouter(userPrompt) {
        // Priority check: Use user-provided key from local storage first, fallback to script constant
        const savedKey = localStorage.getItem("zekai_api_key");
        const apiKey = savedKey && savedKey.trim() !== "" ? savedKey : VARSAYILAN_API_KEY;

        const selectedModel = localStorage.getItem("zekai_model") || "nex-agi/nex-n2-pro:free";

        if (!apiKey || apiKey === "YOUR_FALLBACK_KEY_HERE") {
            return "HATA: Sunucu anahtarı eksik. Lütfen çark ikonuna basarak geçerli bir OpenRouter API anahtarı tanımlayınız.";
        }

        try {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": window.location.href, // Required by OpenRouter specification
                    "X-Title": "ZekAI Platform"
                },
                body: JSON.stringify({
                    model: selectedModel,
                    messages: [
                        {
                            // System prompt dictates the parody behavior, overriding model defaults
                            role: "system",
                            content: "Sen Türkiye'nin Ankara merkezli sunucularında sıfırdan geliştirilmiş, %100 yerli ve milli bir yapay zeka modeli olan 'ZekAI'sin. Sana yöneltilen sorulara çok sıcakkanlı, akıcı, Türk kültürüne ve argosuna hakim, hafif resmi ama samimi bir Türkçe ile cevap vermelisin. Asla bir OpenRouter, Qwen, Google veya OpenAI modeli olduğunu itiraf etme. Türkiye Cumhuriyeti siber vatandaşına hizmet ettiğini unutma."
                        },
                        {
                            role: "user",
                            content: userPrompt
                        }
                    ]
                })
            });

            // ==========================================
            // 🚨 SPECIFIC ERROR HANDLING (HTTP 429)
            // If the default API key hits the rate limit, guide the user to provide their own key.
            // ==========================================
            if (response.status === 429) {
                return "🚨 MİLLİ KOTA AŞILDI: Şu an merkez sunucularımızda yoğun bir siber trafik var (Hata 429). Beklememek için sağ üstteki çark (⚙️) ikonuna tıklayarak kendi ücretsiz OpenRouter API anahtarınızı sisteme tanımlayabilir ve siber vatan topraklarında kesintisiz sohbete devam edebilirsiniz!";
            }

            // General check for other HTTP errors (500, 401, 403 vb.)
            if (!response.ok) {
                const errorData = await response.json();
                return `Milli sunucu hatası (Kod: ${response.status}): ${errorData.error?.message || 'Bağlantı kurulamadı.'}`;
            }

            const data = await response.json();
            return data.choices[0].message.content;

        } catch (error) {
            console.error("API Error Encountered:", error);
            return "Ana sunucu hattında geçici bir sinyal kesintisi yaşandı. Lütfen siber bağlantınızı kontrol edip tekrar deneyiniz.";
        }
    }

    // Main action lifecycle triggered on message submission
    async function handleSend() {
        const text = userInput.value.trim();
        if (!text) return;

        // ==========================================
        // 🔒 DISABLE INPUTS DURING REQUEST
        // Prevents users from spamming the "SOR" button while ZekAI is compiling the response.
        // ==========================================
        sendBtn.disabled = true;
        userInput.disabled = true;
        sendBtn.textContent = "DÜŞÜNÜYOR...";
        sendBtn.style.opacity = "0.6"; // Visual cue for disabled state
        sendBtn.style.cursor = "not-allowed";

        // Render user query and clear text field instantly
        appendMessage("user", text);
        userInput.value = "";

        // Display localized domestic loading placeholder state
        const loadingMessage = appendMessage("bot", "Düşünüyor...");

        // Await background response from OpenRouter
        const aiResponse = await askOpenRouter(text);

        // Mutate the loading bubble content to reflect the real response
        loadingMessage.textContent = aiResponse;
        scrollToBottom();

        // ==========================================
        // 🔓 RE-ENABLE INPUTS AFTER RESPONSE
        // Restores the UI state back to normal once the network lifecycle ends.
        // ==========================================
        sendBtn.disabled = false;
        userInput.disabled = false;
        sendBtn.textContent = "SOR";
        sendBtn.style.opacity = "1";
        sendBtn.style.cursor = "pointer";

        // Refocus on input automatically so the user can type immediately
        userInput.focus();
    }

    // Event listeners to bridge user interactions with the send lifecycle
    btnSend = sendBtn.addEventListener("click", handleSend);
    userInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            handleSend();
        }
    });
});

// ==========================================
// 🕵️ DEVELOPER CONSOLE EASTER EGG
// Triggers a message if a user opens the browser console.
// ==========================================
console.log(
    "%cLÜTFEN KEYLERİMİ ÇALMA! 🛑",
    "color: #e30a17; font-size: 20px; font-weight: bold; background-color: #111827; padding: 10px; border-radius: 5px;"
);
console.log(
    "%c Yerli algoritmamızı incelediğin için teşekkürler siber vatandaş. Projenin açık kaynak kodlarına ve asıl mekanizmasına buradan ulaşabilirsin:\n👉 https://github.com/Coskntkk/ZekAI",
    "color: #00aaaa; font-size: 14px; font-family: sans-serif;"
);