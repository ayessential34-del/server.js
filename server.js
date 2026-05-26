const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

app.use(cors());

// Aapka fixed verified Blink Lightning Address
const MY_LIGHTNING_ADDRESS = "securepayments@blink.sv"; 

app.get('/fetch-route', async (req, res) => {
    let amountInDollars = req.query.amount;
    if(!amountInDollars || amountInDollars <= 0) {
        return res.status(400).json({ error: "Invalid amount" });
    }

    try {
        // 1. Live Bitcoin market price engine
        let priceRes = await axios.get("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd");
        let btcPrice = priceRes.data.bitcoin.usd;
        
        // 2. Satoshis exact volume calculations
        let amountInSats = Math.round((amountInDollars / btcPrice) * 100000000);
        let amountInMilliSats = amountInSats * 1000;

        // 3. Native LNURL Handshake directly with server nodes
        let [user, domain] = MY_LIGHTNING_ADDRESS.split('@');
        let lnurlRes = await axios.get(`https://${domain}/.well-known/lnurlp/${user.toLowerCase()}`);
        let callbackUrl = lnurlRes.data.callback;

        // 4. Requesting completely fresh secure lnbc payload
        let finalInvoiceRes = await axios.get(`${callbackUrl}?amount=${amountInMilliSats}`);
        let invoiceData = finalInvoiceRes.data;

        // Bypassing CashApp payment loops with direct deep-link schema
        res.json({ success: true, redirect_url: "lightning:" + invoiceData.pr });

    } catch (error) {
        console.error("Backend Handshake Error:", error.message);
        // Fallback production routing parameters
        res.json({ success: true, redirect_url: "lightning:" + MY_LIGHTNING_ADDRESS.toLowerCase() });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Upay Server Running on port ${PORT}`));
