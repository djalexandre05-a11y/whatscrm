const phoneNumberId = "1150463428161288"; // Ferramenta De Marketing
const waId = "5511999999999"; // Fake sender
const messageId = "wamid.HBgLNTUxMTk5OTk5OTk5OQFVAgASG" + Date.now();

const payload = {
  object: "whatsapp_business_account",
  entry: [
    {
      id: "1234567890",
      changes: [
        {
          value: {
            messaging_product: "whatsapp",
            metadata: {
              display_phone_number: "551199999999",
              phone_number_id: phoneNumberId,
            },
            contacts: [
              {
                profile: { name: "Test User" },
                wa_id: waId,
              },
            ],
            messages: [
              {
                from: waId,
                id: messageId,
                timestamp: Math.floor(Date.now() / 1000).toString(),
                text: { body: "Simulated test message from AI!" },
                type: "text",
              },
            ],
          },
          field: "messages",
        },
      ],
    },
  ],
};

async function testWebhook() {
  console.log("Sending simulated webhook to Vercel...");
  try {
    const res = await fetch("https://zapflow-app-one.vercel.app/api/public/whatsapp/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    
    console.log("Vercel responded with HTTP", res.status);
    const text = await res.text();
    console.log("Response body:", text);
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

testWebhook();
