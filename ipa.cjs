const puppeteer = require('puppeteer');
const fs = require('fs');

const PROPERTY_URL = 'https://www.booking.com/hotel/br/pousada-casa-da-praia-guaruja1.pt-br.html';
const DAYS = 30;
const OUTPUT_FILE = 'booking_results.txt';

(async () => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    const today = new Date();
    const results = [];

    for (let i = 0; i < DAYS; i++) {
        const checkin = new Date(today);
        checkin.setDate(today.getDate() + i);
        const checkout = new Date(today);
        checkout.setDate(today.getDate() + i + 1);

        const checkinStr = checkin.toISOString().split('T')[0];
        const checkoutStr = checkout.toISOString().split('T')[0];

        const url = `${PROPERTY_URL}?checkin=${checkinStr}&checkout=${checkoutStr}&group_adults=2&no_rooms=1&group_children=0`;

        try {
            await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
            await new Promise(resolve => setTimeout(resolve, 3000)); // espera 3s

            const priceEl = await page.$("[data-testid='price-and-discounted-price']");
            let preco = null;
            if (priceEl) {
                preco = await page.evaluate(el => el.textContent, priceEl);
                preco = preco.replace(/\D+/g, '');
            }

            const isUnavailable = await page.$('text=Esgotado') || await page.$('text=Não disponível');
            const status = isUnavailable ? 'indisponivel' : 'disponivel';

            results.push({ data: checkinStr, status, preco: preco || 'N/A' });

        } catch (err) {
            console.log(`Erro ao acessar ${url}:`, err.message);
            results.push({ data: checkinStr, status: 'erro', preco: 'N/A' });
        }
    }

    await browser.close();

    const outputText = results.map(r => `Data: ${r.data}, Status: ${r.status}, Preço: ${r.preco}`).join('\n');
    fs.writeFileSync(OUTPUT_FILE, outputText, 'utf8');

    console.log(`✅ Resultados salvos em ${OUTPUT_FILE}`);
})();
