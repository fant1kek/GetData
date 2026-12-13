const { getData } = require('./getData');
const { updateDataCars } = require('./db/updateDataCars');
const { updateDataMoto } = require('./db/updateDataMoto');
const { getKufarCars } = require('./kufar');

async function getNewCarsAndMoto() {
    try {
        const ads = await getData(process.env.CARSAPI);
        if (ads && ads.adverts && ads.adverts.length > 0) {
            let allAdverts = ads.adverts;
            const hour = parseInt(new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Europe/Moscow',
                hour: 'numeric',
                hour12: false
            }).format(new Date()));
            if(hour >= 8 && hour < 24) {
                const ads2 = await getData(process.env.CARSAPI2);
                if (ads2 && ads2.adverts) {
                    allAdverts = allAdverts.concat(ads2.adverts);
                }
            }
            const data = allAdverts.map(advert => {
                const props = advert.properties || [];
                const getVal = (name) => props.find(p => p.name === name)?.value;
                const getSlug = (name) => props.find(p => p.name === name)?.valueSlug;

                return {
                    id: `av_${advert.id}`,
                    url: advert.publicUrl,
                    brandId: advert.metadata?.brandId,
                    brandName: advert.metadata?.brandSlug,
                    modelId: advert.metadata?.modelId,
                    modelName: advert.metadata?.modelSlug,
                    generationId: advert.metadata?.generationId,
                    generationName: getVal("generation"),
                    year: advert.metadata?.year,
                    city: advert.locationName,
                    region: advert.regionName || advert.locationName,
                    price: advert.price?.usd?.amount,
                    prices: {
                        usd: advert.price?.usd?.amount,
                        byn: advert.price?.byn?.amount,
                        eur: advert.price?.eur?.amount,
                        rub: advert.price?.rub?.amount
                    },
                    type: 'car',
                    engineType: getVal("engine_type"),
                    engineCapacity: getVal("engine_capacity"),
                    transmission: getVal("transmission_type"),
                    bodyType: (getSlug("body_type") || getVal("body_type") || "").toLowerCase(),
                    driveType: (getSlug("drive_type") || getVal("drive_type") || "").toLowerCase(),
                    mileage: advert.mileage ? Number(advert.mileage) : (getVal("mileage") ? Number(String(getVal("mileage")).replace(/[^\d]/g, '')) : null),
                    condition: (getSlug("condition") || getVal("condition") || "").toLowerCase(),
                    isCompany: Boolean(advert.seller?.type === 'company' || advert.company_ad || advert.isCompany)
                };
            });
            await updateDataCars(data);
        } else {
            console.log("Новых объявлений av.by не найдено или API вернул пустой результат");
        }
    } catch (error) {
        console.error("Ошибка в основном цикле av.by авто:", error);
    }

    try {
        const kufarData = await getKufarCars();
        if (kufarData && kufarData.length > 0) {
            await updateDataCars(kufarData);
            console.log(`Успешно обработано и сохранено объявлений Kufar: ${kufarData.length}`);
        }
    } catch (error) {
        console.error("Ошибка при получении Kufar авто:", error);
    }

    try {
        const ads = await getData(process.env.MOTOAPI);
        
        if (ads && ads.adverts && ads.adverts.length > 0) {
            const adverts = ads.adverts;

            const data = adverts.map(advert => {
                const props = advert.properties || [];
                const getVal = (name) => props.find(p => p.name === name)?.value;

                return {
                    id: `moto_av_${advert.id}`,
                    url: advert.publicUrl,
                    brandId: advert.metadata?.brandId,
                    brandName: getVal("brand"),
                    modelId: advert.metadata?.modelId,
                    modelName: getVal("model"),
                    year: advert.year,
                    city: advert.locationName,
                    price: advert.price?.usd?.amount,
                    prices: {
                        usd: advert.price?.usd?.amount,
                        byn: advert.price?.byn?.amount,
                        eur: advert.price?.eur?.amount,
                        rub: advert.price?.rub?.amount
                    },
                    type: 'moto',
                    engineType: getVal("engine_type"),
                    engineCapacity: getVal("engine_capacity"),
                };
            });
            await updateDataMoto(data);
        } else {
            console.log("Новых объявлений мото не найдено или API вернул пустой результат");
        }
    } catch (error) {
        console.error("Ошибка в основном цикле мото:", error);
    }
}

getNewCarsAndMoto();