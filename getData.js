require('dotenv').config({ path: './config/.env' });

async function getData(api) {
    try {
        const headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        };
        if (api.includes('av.by')) {
            headers["x-segmentation"] = "routing=web_auto;platform=web;application=ad_view;taxonomy-version=2";
        }
        const response = await fetch(api, { headers });
        if (!response.ok) {
            console.error(`Ошибка API: ${response.status}`);
            return null;
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Ошибка запроса:', error);
        return null;
    }
}

module.exports = { getData };