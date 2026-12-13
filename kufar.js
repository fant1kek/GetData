const fs = require('fs');
const path = require('path');
const { getData } = require('./getData');

function loadBrands() {
    try {
        const file = path.join(__dirname, 'json', 'brandsCar.json');
        if (fs.existsSync(file)) {
            return JSON.parse(fs.readFileSync(file, 'utf8'));
        }
    } catch (e) {
        console.error('Ошибка загрузки brandsCar.json:', e);
    }
    return [];
}

function loadModels(brandId) {
    try {
        const file = path.join(__dirname, 'json', 'carModelIdJSON', `${brandId}.json`);
        if (fs.existsSync(file)) {
            return JSON.parse(fs.readFileSync(file, 'utf8'));
        }
    } catch (e) {
        // ignore
    }
    return [];
}

function normalizeStr(str) {
    if (!str) return '';
    return str.toString().toLowerCase().trim().replace(/[\s\-_]+/g, '');
}

async function getKufarCars() {
    const url = 'https://api.kufar.by/search-api/v2/search/rendered-paginated?cat=2010&cur=USD&lang=ru&size=30&sort=lst.d';
    const result = await getData(url);
    if (!result || !result.ads || !result.ads.length) {
        console.log("Kufar API не вернул объявлений");
        return [];
    }

    const brands = loadBrands();
    const cars = [];

    for (const ad of result.ads) {
        const params = ad.ad_parameters || [];
        const getParam = (pId) => {
            const p = params.find(item => item.p === pId);
            return p ? p.vl : null;
        };

        const yearVal = getParam('regdate');
        const year = yearVal ? Number(yearVal) : null;

        const cityVal = getParam('area') || getParam('region');
        const city = cityVal ? String(cityVal) : null;

        const engineTypeVal = getParam('cars_engine');
        const engineType = engineTypeVal ? String(engineTypeVal).toLowerCase() : null;

        const capacityVal = getParam('cars_capacity');
        let engineCapacity = null;
        if (capacityVal) {
            const clean = String(capacityVal).replace(/[^\d,\.]/g, '').replace('.', ',');
            if (clean) engineCapacity = clean;
        }

        const gearboxVal = getParam('cars_gearbox');
        const transmission = gearboxVal ? String(gearboxVal).toLowerCase() : null;

        const bodyVal = getParam('cars_type');
        const bodyType = bodyVal ? String(bodyVal).toLowerCase() : null;

        const driveVal = getParam('cars_drive');
        const driveType = driveVal ? String(driveVal).toLowerCase() : null;

        const regionVal = getParam('region');
        const region = regionVal ? String(regionVal) : null;

        const cityVal = getParam('area') || getParam('region');
        const city = cityVal ? String(cityVal) : null;

        const mileageVal = getParam('mileage');
        const mileage = mileageVal ? Number(String(mileageVal).replace(/[^\d]/g, '')) : null;

        const conditionVal = getParam('condition');
        const condition = conditionVal ? String(conditionVal).toLowerCase() : null;

        const isCompany = Boolean(ad.company_ad);

        const calculator = ad.calculator || [];
        const getCalcPrice = (curr) => {
            const item = calculator.find(c => c.currency === curr);
            if (item && item.price != null) {
                return Math.round(Number(item.price) / 100);
            }
            return null;
        };

        const usd = getCalcPrice('USD') ?? (ad.price_usd ? Math.round(Number(ad.price_usd) / 100) : null);
        const byn = getCalcPrice('BYN') ?? (ad.price_byn ? Math.round(Number(ad.price_byn) / 100) : null);
        const eur = getCalcPrice('EUR');
        const rub = getCalcPrice('RUB');

        const price = usd || 0;
        const adId = ad.ad_id;
        const adLink = ad.ad_link;

        // Brand & model resolution
        let brandNameKufar = getParam('cars_brand');
        let modelNameKufar = getParam('cars_model');

        let brandObj = null;
        let modelObj = null;

        if (brandNameKufar) {
            const normBrand = normalizeStr(brandNameKufar);
            brandObj = brands.find(b => normalizeStr(b.name) === normBrand || normalizeStr(b.slug) === normBrand);
        }

        // If brand not found in parameters, try subject
        if (!brandObj && ad.subject) {
            const subjLower = ad.subject.toLowerCase();
            brandObj = brands.find(b => {
                const bName = b.name.toLowerCase();
                return subjLower.includes(bName);
            });
        }

        if (brandObj) {
            const models = loadModels(brandObj.id);
            if (modelNameKufar) {
                const normModel = normalizeStr(modelNameKufar);
                modelObj = models.find(m => normalizeStr(m.name) === normModel || normalizeStr(m.slug) === normModel);
            }
            if (!modelObj && models.length > 0) {
                // Try matching from subject
                const subjLower = ad.subject.toLowerCase();
                // Sort models by length desc to match longer names first
                const sortedModels = [...models].sort((a, b) => b.name.length - a.name.length);
                for (const m of sortedModels) {
                    if (subjLower.includes(m.name.toLowerCase())) {
                        modelObj = m;
                        break;
                    }
                }
            }
        }

        if (brandObj && modelObj) {
                cars.push({
                    id: `kufar_${adId}`,
                    url: adLink,
                    brandId: brandObj.id,
                    brandName: brandObj.name,
                    modelId: modelObj.id,
                    modelName: modelObj.name,
                    year: year,
                    city: city,
                    price: price,
                    prices: {
                        usd: usd,
                        byn: byn,
                        eur: eur,
                        rub: rub
                    },
                    type: 'car',
                    engineType: engineType,
                    engineCapacity: engineCapacity,
                    transmission: transmission,
                    bodyType: bodyType,
                    driveType: driveType,
                    region: region,
                    mileage: mileage,
                    condition: condition,
                    isCompany: isCompany
                });
        }
    }

    return cars;
}

module.exports = { getKufarCars };
