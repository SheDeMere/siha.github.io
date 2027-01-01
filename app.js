const STORAGE_KEY_ADMIN_PIN = 'decarat_admin_pin_v1';
        function getStoredAdminPin() {
            try {
                return localStorage.getItem(STORAGE_KEY_ADMIN_PIN) || '1234';
            } catch (e) {
                return '1234';
            }
        }
        function saveStoredAdminPin(pin) {
            try {
                localStorage.setItem(STORAGE_KEY_ADMIN_PIN, pin);
            } catch (e) {}
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
        }

        const STORAGE_KEY_AUTH_CODE = 'decarat_cached_access_code_v1';
        const STORAGE_KEY_ALLOWED_KEYS = 'decarat_cached_keys_v1';
        const STORAGE_KEY_FABRICS_CATALOG = 'decarat_fabrics_catalog_v1';
        const STORAGE_KEY_LAMP_CATALOG = 'decarat_lamp_catalog_v1';
        const STORAGE_KEY_EXTRA_SERVICES = 'decarat_extra_services_v1';
        const STORAGE_KEY_CURTAINS_CATALOG = 'decarat_curtains_catalog_v1';
        const STORAGE_KEY_LIGHT_LINES_CATALOG = 'decarat_light_lines_catalog_v1';
        const STORAGE_KEY_MASTER_PRICES_MAP = 'decarat_master_prices_map_v1';
        const MASTER_PRICE_OUTBOX_PREFIX = 'siha_master_price_outbox_';
        const STORAGE_KEY_BLUEPRINTS_MAP = 'decarat_blueprints_map_v1';

        const LAMP_FALLBACK_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Crect width='160' height='160' rx='24' fill='%23f5f5f4'/%3E%3Ccircle cx='80' cy='80' r='36' fill='%23d1fae5' stroke='%23059669' stroke-width='4'/%3E%3Ccircle cx='80' cy='80' r='14' fill='%23059669'/%3E%3C/svg%3E";

        const CEILING_PROFILE_NAMES = {
            level: 'Периметр двухуровневого потолка',
            ringTotal: 'Периметр колец'
        };
        const DEFAULT_PRICES = {
            fabrics: {
                msd: { name: 'MSD', price: 0 },
                bauf: { name: 'BAUF', price: 0 },
                classic: { name: 'Классик', price: 0 },
                matte: { name: 'Матовое MSD Premium', price: 650 },
                satin: { name: 'Сатиновое перламутр', price: 700 },
                glossy: { name: 'Глянцевое зеркальное', price: 750 },
                fabric: { name: 'Тканевое Descor (Германия)', price: 1450 }
            },
            profiles: {
                classic: { name: 'Классический алюминий', price: 0 },
                shadow: { name: 'Теневой EuroKraab', price: 450 },
                floating: { name: 'Парящий контур Pro LED', price: 550 },
                recessedTrack: { name: 'Встраиваемый трек', price: 2200 },
                magneticTrack: { name: 'Магнитный трек', price: 2200 },
                ...Object.fromEntries(Object.entries(CEILING_PROFILE_NAMES).map(([key,name])=>[key,{name,price:null}]))
            },
            lamps: {
                gx53: { name: 'Встраиваемый GX53 LED', price: 450 },
                tube: { name: 'Накладной тубус', price: 1200 },
                track: { name: 'Магнитный трек (1м)', price: 2200 }
            },
            led: {
                single: { name: 'Одноцветная Premium 12V', price: 950 },
                rgb: { name: 'Многоцветная RGB с пультом ДУ', price: 1350 },
                cct: { name: 'С регулировкой температуры (CCT)', price: 1550 }
            },
            extras: {
                corner: 150,
                pipe: 350,
                chandelier: 650,
                cornice: 1400,
                mask: 90,
                vent: 450,
                fire: 350
            }
        };

        window.DEFAULT_PRICES = DEFAULT_PRICES;
        window.PRICES = JSON.parse(JSON.stringify(DEFAULT_PRICES));

        // Базовые (общие) эталонные цены админа, поверх которых накладываются персональные цены мастера
        let BASE_SHARED_PRICES = JSON.parse(JSON.stringify(DEFAULT_PRICES));

        const DEFAULT_FABRICS_LIST = [
            {id:'msd',name:'MSD',shortName:'MSD',desc:'Полотно MSD',price:0,badge:'',img:'',placeholderTitle:'MSD',placeholderStyle:'bg-stone-100 text-stone-600'},
            {id:'bauf',name:'BAUF',shortName:'BAUF',desc:'Полотно BAUF',price:0,badge:'',img:'',placeholderTitle:'BAUF',placeholderStyle:'bg-stone-100 text-stone-600'},
            {id:'classic',name:'Классик',shortName:'Классик',desc:'Полотно Классик',price:0,badge:'',img:'',placeholderTitle:'Классик',placeholderStyle:'bg-stone-100 text-stone-600'},
            {
                id: 'matte',
                name: 'Матовое MSD Premium',
                shortName: 'Матовое MSD Premium',
                desc: 'Идеально ровная штукатурка без бликов. Классика для спален и гостиных.',
                price: 650,
                badge: '',
                img: '',
                placeholderTitle: 'Матовое полотно',
                placeholderStyle: 'bg-stone-100 text-stone-600'
            },
            {
                id: 'satin',
                name: 'Сатиновое перламутр',
                shortName: 'Сатиновое перламутр',
                desc: 'Мягкий шёлковый отблеск, деликатно рассеивающий свет светильников.',
                price: 700,
                badge: '',
                img: '',
                placeholderTitle: 'Сатиновое полотно',
                placeholderStyle: 'bg-emerald-50 text-emerald-700'
            },
            {
                id: 'glossy',
                name: 'Глянцевое зеркальное',
                shortName: 'Глянцевое зеркальное',
                desc: 'Визуально увеличивает высоту потолка и наполняет комнату воздухом.',
                price: 750,
                badge: '',
                img: '',
                placeholderTitle: 'Глянцевое полотно',
                placeholderStyle: 'bg-stone-200 text-stone-700'
            },
            {
                id: 'fabric',
                name: 'Тканевое Descor (Германия)',
                shortName: 'Тканевое Descor',
                desc: 'Дышащее полиэстеровое полотно премиум-класса, монтаж без нагрева.',
                price: 1450,
                badge: '',
                img: '',
                placeholderTitle: 'Ткань Descor',
                placeholderStyle: 'bg-stone-800 text-emerald-300'
            }
        ];

        // Keep the existing calculator selection first for new installations.
        DEFAULT_FABRICS_LIST.push(...DEFAULT_FABRICS_LIST.splice(0,3));
        window.DEFAULT_FABRICS_LIST = DEFAULT_FABRICS_LIST;

        // Upgrade older catalogs once; preserve edited entries and later deletions.
        function upgradeFabricCatalog(items,version) {
            const result=items.map(f=>({...f,badge:''}));
            if(Number(version)<2 || !version){
                for(const id of ['msd','bauf','classic']){
                    if(!result.some(f=>f.id===id))result.push({...DEFAULT_FABRICS_LIST.find(f=>f.id===id)});
                }
            }
            return result;
        }

        function loadFabricsCatalogFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_FABRICS_CATALOG);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const items=upgradeFabricCatalog(parsed,localStorage.getItem('siha_fabrics_catalog_version'));
                        localStorage.setItem(STORAGE_KEY_FABRICS_CATALOG,JSON.stringify(items));
                        localStorage.setItem('siha_fabrics_catalog_version','2');
                        return items;
                    }
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(DEFAULT_FABRICS_LIST));
        }

        let FABRICS_LIST = loadFabricsCatalogFromCache();
        window.FABRICS_LIST = FABRICS_LIST;
        let BASE_SHARED_FABRICS = JSON.parse(JSON.stringify(FABRICS_LIST));

        function saveFabricsCatalogToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_FABRICS_CATALOG, JSON.stringify(FABRICS_LIST));
                localStorage.setItem('siha_fabrics_catalog_version','2');
            } catch (e) {}
        }

        function getFabricById(fabricId) {
            return FABRICS_LIST.find(f => f.id === fabricId) || FABRICS_LIST[0];
        }

        const DEFAULT_LAMP_VARIANTS_CATALOG = {
            gx53: {
                title: 'GX53 — Встраиваемые споты',
                defaultVariantId: 'gx53_ourlight_dr55_black',
                items: [
                    {
                        id: 'gx53_ourlight_dr55_black',
                        name: 'OurLight DR55 чёрный (10W)',
                        desc: 'Круглый встраиваемый спот GX53, матовый чёрный корпус',
                        unit: 'шт',
                        price: 450,
                        isBasePriceLinked: true,
                        img: 'catalog/gx53/01-ourlight-dr55-10w-black.png'
                    },
                    {
                        id: 'gx53_leader_36w',
                        name: 'Leader GX53 36W',
                        desc: 'Встраиваемая круглая модель с декоративным металлическим кольцом',
                        unit: 'шт',
                        price: 550,
                        img: 'catalog/gx53/02-leader-36w.png'
                    },
                    {
                        id: 'gx53_leader_white_open',
                        name: 'Leader белый открытый',
                        desc: 'Белый встраиваемый корпус GX53 с пружинными фиксаторами',
                        unit: 'шт',
                        price: 500,
                        img: 'catalog/gx53/03-leader-white-open.png'
                    },
                    {
                        id: 'gx53_ourlight_15w_black',
                        name: 'OurLight 15W чёрный',
                        desc: 'Тонкий чёрный спот для ровного общего освещения',
                        unit: 'шт', price: 550,
                        img: 'catalog/gx53/04-ourlight-15w-black.png'
                    },
                    {
                        id: 'gx53_leader_black_open',
                        name: 'Leader чёрный открытый',
                        desc: 'Чёрный корпус GX53 с посадочным кольцом и пружинами',
                        unit: 'шт', price: 550,
                        img: 'catalog/gx53/05-leader-black-open.png'
                    },
                    {
                        id: 'gx53_leader_crystal',
                        name: 'Leader GX53 Crystal',
                        desc: 'Декоративный хрустальный рассеиватель для акцентного света',
                        unit: 'шт', price: 650,
                        img: 'catalog/gx53/06-leader-gx53-crystal.png'
                    },
                    {
                        id: 'gx53_white_round_springs',
                        name: 'Круглый белый на пружинах',
                        desc: 'Белый металлический встраиваемый спот GX53',
                        unit: 'шт', price: 450,
                        img: 'catalog/gx53/07-white-round-metal-springs.png'
                    },
                    {
                        id: 'gx53_black_round_springs',
                        name: 'Круглый чёрный на пружинах',
                        desc: 'Чёрный металлический встраиваемый спот GX53',
                        unit: 'шт', price: 500,
                        img: 'catalog/gx53/08-black-round-metal-springs.png'
                    },
                    {
                        id: 'gx53_ledspower_white_black',
                        name: 'LEDspower R02BW',
                        desc: 'Белый рассеиватель и чёрное основание, посадка GX53',
                        unit: 'шт', price: 600,
                        img: 'catalog/gx53/09-ledspower-gx53-r02bw.png'
                    },
                    {
                        id: 'gx53_ledspower_black_white',
                        name: 'LEDspower R02WB',
                        desc: 'Чёрный рассеиватель и белое основание, посадка GX53',
                        unit: 'шт', price: 600,
                        img: 'catalog/gx53/10-ledspower-gx53-r02wb.png'
                    },
                    {
                        id: 'gx53_feron_dl3102_black',
                        name: 'Feron DL3102 чёрный',
                        desc: 'Глубокий чёрный корпус с мягким рассеянным светом',
                        unit: 'шт', price: 700,
                        img: 'catalog/gx53/11-feron-dl3102-black.png'
                    },
                    {
                        id: 'gx53_feron_dl3301_black',
                        name: 'Feron DL3301 чёрный',
                        desc: 'Декоративный спот с прозрачным оптическим рассеивателем',
                        unit: 'шт', price: 800,
                        img: 'catalog/gx53/12-feron-dl3301-black.png'
                    },
                    {
                        id: 'gx53_feron_dl2811_silver',
                        name: 'Feron DL2811 серебро',
                        desc: 'Поворотный серебристый встраиваемый спот',
                        unit: 'шт', price: 900,
                        img: 'catalog/gx53/13-feron-dl2811-silver.png'
                    },
                    {
                        id: 'gx53_feron_dl2811_black',
                        name: 'Feron DL2811 чёрный',
                        desc: 'Поворотный чёрный встраиваемый спот',
                        unit: 'шт', price: 900,
                        img: 'catalog/gx53/14-feron-dl2811-black.png'
                    },
                    {
                        id: 'gx53_ourlight_10w_white',
                        name: 'OurLight 10W белый',
                        desc: 'Белый ультратонкий светильник GX53 с ровным светом',
                        unit: 'шт', price: 450,
                        img: 'catalog/gx53/15-ourlight-10w-white.png'
                    },
                    { id: 'gx53_new_16', name: 'Maytoni DL130-GX53-B ORB', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1590, img: 'catalog/gx53/16-maytoni-dl130-gx53-b.png' },
                    { id: 'gx53_new_17', name: 'Maytoni DL130-GX53-W ORB', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1590, img: 'catalog/gx53/17-maytoni-dl130-gx53-w.png' },
                    { id: 'gx53_new_18', name: 'Maytoni DL130-GX53-MG ORB', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1590, img: 'catalog/gx53/18-maytoni-dl130-gx53-mg.png' },
                    { id: 'gx53_new_19', name: 'Maytoni DL086-GX53-RD-B HOOP', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1200, img: 'catalog/gx53/19-maytoni-dl086-gx53-rd-b.png' },
                    { id: 'gx53_new_20', name: 'Maytoni DL086-GX53-RD-W HOOP', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1200, img: 'catalog/gx53/20-maytoni-dl086-gx53-rd-w.png' },
                    { id: 'gx53_new_21', name: 'Maytoni DL086-GX53-SQ-B HOOP', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1200, img: 'catalog/gx53/21-maytoni-dl086-gx53-sq-b.png' },
                    { id: 'gx53_new_22', name: 'Maytoni DL086-GX53-SQ-W HOOP', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1200, img: 'catalog/gx53/22-maytoni-dl086-gx53-sq-w.png' },
                    { id: 'gx53_new_23', name: 'Maytoni DL027-GX53-B SLIM', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1190, img: 'catalog/gx53/23-maytoni-dl027-gx53-b.png' },
                    { id: 'gx53_new_24', name: 'Maytoni DL027-GX53-W SLIM', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1190, img: 'catalog/gx53/24-maytoni-dl027-gx53-w.png' },
                    { id: 'gx53_new_25', name: 'Feron 29715 DL388', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 382, img: 'catalog/gx53/25-feron-29715.png' },
                    { id: 'gx53_new_26', name: 'Feron 29717 DL393', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 364, img: 'catalog/gx53/26-feron-29717.png' },
                    { id: 'gx53_new_27', name: 'Feron 41284 HL453', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 657, img: 'catalog/gx53/27-feron-41284.png' },
                    { id: 'gx53_new_28', name: 'Feron 41285 HL453', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 623, img: 'catalog/gx53/28-feron-41285.png' },
                    { id: 'gx53_new_29', name: 'Maytoni DL019-GX53-B INTRO', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1680, img: 'catalog/gx53/29-maytoni-dl019-gx53-b.png' },
                    { id: 'gx53_new_30', name: 'Maytoni DL019-GX53-W INTRO', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1680, img: 'catalog/gx53/30-maytoni-dl019-gx53-w.png' },
                    { id: 'gx53_new_31', name: 'Maytoni DL126-GX53-B SHARE', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1190, img: 'catalog/gx53/31-maytoni-dl126-gx53-b.png' },
                    { id: 'gx53_new_32', name: 'Maytoni DL126-GX53-W SHARE', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1190, img: 'catalog/gx53/32-maytoni-dl126-gx53-w.png' },
                    { id: 'gx53_new_33', name: 'Arte Lamp A2264PL-1WH IMAI', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1260, img: 'catalog/gx53/33-arte-lamp-a2264pl-1wh.png' },
                    { id: 'gx53_new_34', name: 'Arte Lamp A4513PL-1BK ATIK', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1200, img: 'catalog/gx53/34-arte-lamp-a4513pl-1bk.png' },
                    { id: 'gx53_new_35', name: 'Maytoni DL144-GX53-B INTRO', desc: 'Встраиваемый светильник под лампу GX53', unit: 'шт', price: 1890, img: 'catalog/gx53/35-maytoni-dl144-gx53-b.png' }
                ]
            },
            tube: {
                title: 'Цилиндрические накладные тубусы',
                defaultVariantId: 'tube_white',
                items: [
                    {
                        id: 'tube_white',
                        name: 'Тубус White цилиндр (GU10)',
                        desc: 'Алюминиевый корпус, направленный акцентный свет',
                        unit: 'шт',
                        price: 1200,
                        isBasePriceLinked: true,
                        img: 'https://cdn.basicdecor.ru/files/media/product_pictures/1000/1000/569076.webp'
                    },
                    {
                        id: 'tube_black',
                        name: 'Тубус Black матовый (GU10)',
                        desc: 'Стильный чёрный цилиндр с глубокой посадкой лампы',
                        unit: 'шт',
                        price: 1350,
                        img: 'https://cdn.basicdecor.ru/files/media/product_pictures/1000/1000/569074.webp'
                    },
                    {
                        id: 'tube_brass',
                        name: 'Тубус Латунь / Золото (GU10)',
                        desc: 'Дизайнерская отделка для акцентных зон и кухни',
                        unit: 'шт',
                        price: 1650,
                        img: 'https://cdn.basicdecor.ru/files/media/product_pictures/1000/1000/569078.webp'
                    }
                ]
            },
            track: {
                title: 'Магнитные трековые системы 48V',
                defaultVariantId: 'track_rail',
                items: [
                    {
                        id: 'track_rail',
                        name: 'Магнитный шинопровод встраиваемый (1 м)',
                        desc: 'Скрытый монтаж в плоскость полотна + блок питания',
                        unit: 'м',
                        price: 2200,
                        isBasePriceLinked: true,
                        img: 'https://cdn.basicdecor.ru/files/media/product_pictures/1000/1000/544888.webp'
                    },
                    {
                        id: 'track_linear',
                        name: 'Линейный светильник в трек (12W)',
                        desc: 'Равномерная заливка светом, магнитная фиксация',
                        unit: 'шт',
                        price: 2450,
                        img: 'https://cdn.basicdecor.ru/files/media/product_pictures/1000/1000/544896.webp'
                    },
                    {
                        id: 'track_spot',
                        name: 'Поворотный магнитный спот (10W)',
                        desc: 'Направленный световой пучок с поворотом на 360°',
                        unit: 'шт',
                        price: 2800,
                        img: 'https://cdn.basicdecor.ru/files/media/product_pictures/1000/1000/544900.webp'
                    }
                ]
            }
        };

        window.DEFAULT_LAMP_VARIANTS_CATALOG = DEFAULT_LAMP_VARIANTS_CATALOG;

        function loadLampCatalogFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_LAMP_CATALOG);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.gx53 && parsed.tube && parsed.track) {
                        // Existing installations keep their catalog edits, while newly bundled
                        // GX53 models appear even when an older catalog is saved locally.
                        if (!Array.isArray(parsed.gx53.items)) parsed.gx53.items = [];
                        const knownIds = new Set(parsed.gx53.items.map(item => item.id));
                        DEFAULT_LAMP_VARIANTS_CATALOG.gx53.items.forEach(item => {
                            if (item.id.startsWith('gx53_new_') && !knownIds.has(item.id)) {
                                parsed.gx53.items.push({ ...item });
                            }
                        });
                        return parsed;
                    }
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(DEFAULT_LAMP_VARIANTS_CATALOG));
        }

        let LAMP_VARIANTS_CATALOG = loadLampCatalogFromCache();
        window.LAMP_VARIANTS_CATALOG = LAMP_VARIANTS_CATALOG;
        let BASE_SHARED_LAMPS = JSON.parse(JSON.stringify(LAMP_VARIANTS_CATALOG));

        function saveLampCatalogToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_LAMP_CATALOG, JSON.stringify(LAMP_VARIANTS_CATALOG));
            } catch (e) {}
        }

        const DEFAULT_EXTRA_SERVICES_LIST = [
            { id: 'led_power_supply', name: 'Блок питания светодиодной ленты', desc: 'За штуку', price: 0, unit: 'fixed', inStep4: false, isBuiltin: true },
            { id: 'shadow_diffuser', name: 'Теневой диффузор', desc: 'За штуку', price: 0, unit: 'fixed', inStep4: false, isBuiltin: true },
            { id: 'power_supply_grille', name: 'Решётка под блок питания', desc: 'За штуку', price: 0, unit: 'fixed', inStep4: false, isBuiltin: true },
            { id: 'corner', name: 'Дополнительный угол (свыше 4-х)', desc: '', price: 150, unit: 'fixed', inStep4: false, isBuiltin: true },
            { id: 'pipe', name: 'Обвод труб отопления', desc: '', price: 350, unit: 'fixed', inStep4: false, isBuiltin: true },
            { id: 'chandelier', name: 'Монтаж центральной люстры', desc: 'Усиленная закладная платформа + подключение', price: 650, unit: 'fixed', inStep4: false, isBuiltin: true },
            { id: 'cornice', name: 'Ниша под скрытый карниз (ПК-5)', desc: 'Скрытое крепление штор', price: 1400, unit: 'fixed', inStep4: true, isBuiltin: true },
            { id: 'mask', name: 'Маскировочная лента по периметру', desc: 'Белая или чёрная вставка', price: 90, unit: 'per_m', inStep4: true, isBuiltin: true },
            { id: 'vent', name: 'Вентиляционная решётка / анемостат', desc: 'Вытяжка в санузел или кухню', price: 450, unit: 'fixed', inStep4: true, isBuiltin: true },
            { id: 'fire', name: 'Платформа под датчик пожарной сигнализации', desc: 'Аккуратный вывод датчика', price: 350, unit: 'fixed', inStep4: true, isBuiltin: true }
        ];

        window.DEFAULT_EXTRA_SERVICES_LIST = DEFAULT_EXTRA_SERVICES_LIST;

        function loadExtraServicesFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_EXTRA_SERVICES);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return parsed;
                    }
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(DEFAULT_EXTRA_SERVICES_LIST));
        }

        let EXTRA_SERVICES_LIST = loadExtraServicesFromCache();
        window.EXTRA_SERVICES_LIST = EXTRA_SERVICES_LIST;
        let BASE_SHARED_EXTRAS = JSON.parse(JSON.stringify(EXTRA_SERVICES_LIST));

        function saveExtraServicesToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_EXTRA_SERVICES, JSON.stringify(BASE_SHARED_EXTRAS));
            } catch (e) {}
        }

        function getExtraServiceById(serviceId) {
            return EXTRA_SERVICES_LIST.find(s => s.id === serviceId);
        }

        const DEFAULT_CURTAINS_LIST = [
            { id: 'curtain_pk5', name: 'ПК-5 (двухрядная ниша)', desc: 'Скрытый алюминиевый профиль под шторы', price: 1400, isBuiltin: true },
            { id: 'curtain_pk14', name: 'ПК-14 (трёхрядная ниша)', desc: 'Усиленный профиль с нишей для 3 рядов', price: 1850, isBuiltin: true },
            { id: 'curtain_am1', name: 'АМ-1 (однорядная гардина)', desc: 'Компактная встроенная шина под 1 ряд', price: 1100, isBuiltin: true },
            { id: 'curtain_slott', name: 'Ниша Slott с LED-подсветкой', desc: 'Бесщелевая ниша под шторы с местом под ленту', price: 2400, isBuiltin: true }
        ];

        window.DEFAULT_CURTAINS_LIST = DEFAULT_CURTAINS_LIST;

        function loadCurtainsCatalogFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_CURTAINS_CATALOG);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return parsed;
                    }
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(DEFAULT_CURTAINS_LIST));
        }

        let CURTAINS_LIST = loadCurtainsCatalogFromCache();
        window.CURTAINS_LIST = CURTAINS_LIST;
        let BASE_SHARED_CURTAINS = JSON.parse(JSON.stringify(CURTAINS_LIST));

        function saveCurtainsCatalogToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_CURTAINS_CATALOG, JSON.stringify(CURTAINS_LIST));
            } catch (e) {}
        }

        function getCurtainById(curtainId) {
            return CURTAINS_LIST.find(c => c.id === curtainId) || CURTAINS_LIST[0];
        }

        const DEFAULT_LIGHT_LINES_LIST = [
            { id: 'll_warm', name: 'Тёплый (3000K)', color: '#fcd34d', price: 2500, isBuiltin: true },
            { id: 'll_neutral', name: 'Нейтральный (4000K)', color: '#fafaf9', price: 2500, isBuiltin: true },
            { id: 'll_cool', name: 'Холодный (6000K)', color: '#bae6fd', price: 2500, isBuiltin: true },
            { id: 'll_cct', name: 'CCT (3000–6000K)', color: 'linear-gradient(135deg, #fcd34d 50%, #bae6fd 50%)', price: 2900, isBuiltin: true },
            { id: 'll_rgb', name: 'RGB (многоцветный)', color: 'linear-gradient(135deg, #f43f5e, #10b981, #3b82f6)', price: 3200, isBuiltin: true }
        ];

        window.DEFAULT_LIGHT_LINES_LIST = DEFAULT_LIGHT_LINES_LIST;

        function loadLightLinesCatalogFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_LIGHT_LINES_CATALOG);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return parsed;
                    }
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(DEFAULT_LIGHT_LINES_LIST));
        }

        let LIGHT_LINES_LIST = loadLightLinesCatalogFromCache();
        window.LIGHT_LINES_LIST = LIGHT_LINES_LIST;
        let BASE_SHARED_LIGHT_LINES = JSON.parse(JSON.stringify(LIGHT_LINES_LIST));

        // Портфолио выполненных работ. Это не каталог товаров: только фото, раздел и подпись.
        const STORAGE_KEY_READY_WORKS = 'decarat_ready_works_v4';
        const READY_WORK_CATEGORIES = { led: 'Световые линии', lamps: 'Светильники', floating: 'Парящие', track: 'Трек', twolevel: 'Двухуровневый потолок' };
        // If the app is hosted on Vercel the API is same-origin. For GitHub
        // Pages set window.SIHA_MAIL_PROXY_BASE to the deployed Vercel URL.
        const SIHA_MAIL_PROXY_BASE = String(window.SIHA_MAIL_PROXY_BASE || '');
        function escAttr(value) { return String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
        function isMailPublicUrl(value) { try { const u = new URL(value); return u.hostname === 'cloud.mail.ru' && u.pathname.startsWith('/public/'); } catch (e) { return false; } }
        function normalizeImageUrl(value) {
            try {
                const u = new URL(value);
                const parts = u.pathname.split('/').filter(Boolean);
                if (u.hostname === 'github.com' && parts.length >= 5 && parts[2] === 'blob') {
                    return `https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts.slice(3).join('/')}`;
                }
            } catch (e) {}
            return value;
        }
        function mailProxyUrl(value, mode = 'image') {
            const base = SIHA_MAIL_PROXY_BASE || (location.hostname.endsWith('.vercel.app') ? '' : '');
            if (!base || !isMailPublicUrl(value)) return value;
            return `${base.replace(/\/$/, '')}/api/mail-folder?mode=${encodeURIComponent(mode)}&url=${encodeURIComponent(value)}`;
        }
        function mergeReadyWorksCatalog(defaults,records){
            const byImage=new Map(defaults.filter(item=>item&&item.img).map(item=>[item.img,{...item}]));
            records.forEach(item=>{
                if(!item||typeof item.img!=='string')return;
                const bundled=byImage.get(item.img);
                if(bundled){
                    byImage.set(item.img,{...item,...bundled,category:READY_WORK_CATEGORIES[item.category]?item.category:bundled.category});
                }else if(item.img.startsWith('data:image/')){
                    byImage.set(item.img,{...item,category:READY_WORK_CATEGORIES[item.category]?item.category:'led'});
                }
            });
            return Array.from(byImage.values());
        }
        function loadReadyWorksFromCache() {
            const defaults = Array.isArray(window.SIHA_DEFAULT_READY_WORKS) ? window.SIHA_DEFAULT_READY_WORKS : [];
            try {
                const raw = localStorage.getItem(STORAGE_KEY_READY_WORKS);
                const parsed = raw ? JSON.parse(raw) : null;
                if (Array.isArray(parsed)) {
                    return mergeReadyWorksCatalog(defaults,parsed);
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(defaults));
        }
        let READY_WORKS_LIST = loadReadyWorksFromCache();
        window.READY_WORKS_LIST = READY_WORKS_LIST;
        let BASE_SHARED_WORKS = JSON.parse(JSON.stringify(READY_WORKS_LIST));
        function saveReadyWorksToCache() { try { localStorage.setItem(STORAGE_KEY_READY_WORKS, JSON.stringify(READY_WORKS_LIST)); } catch (e) {} }
        function setReadyWorksCategory(category) {
            document.querySelectorAll('.siha-ready-tab').forEach(btn => btn.classList.toggle('is-active', btn.dataset.readyCategory === category));
            renderReadyWorks(category);
        }
        function openReadyWorksModal() {
            const modal = document.getElementById('ready-works-modal');
            if (!modal) return;
            modal.classList.remove('hidden'); modal.style.display = 'flex';
            setReadyWorksCategory('led');
        }
        function closeReadyWorksModal() {
            const modal = document.getElementById('ready-works-modal');
            if (!modal) return;
            modal.classList.add('hidden'); modal.style.display = 'none';
        }
        let READY_PHOTO_ITEMS = [];
        let READY_PHOTO_INDEX = 0;
        document.addEventListener('keydown', event => {
            const viewer = document.getElementById('ready-photo-lightbox');
            if (!viewer || viewer.classList.contains('hidden')) return;
            if (event.key === 'Escape') { event.preventDefault(); closeReadyPhoto(); }
            if (event.key === 'ArrowLeft') { event.preventDefault(); moveReadyPhoto(-1); }
            if (event.key === 'ArrowRight') { event.preventDefault(); moveReadyPhoto(1); }
        });
        function openReadyPhoto(index) {
            const modal = document.getElementById('ready-photo-lightbox');
            const image = document.getElementById('ready-photo-lightbox-img');
            if (!modal || !image || !READY_PHOTO_ITEMS.length) return;
            READY_PHOTO_INDEX = Math.max(0, Math.min(Number(index) || 0, READY_PHOTO_ITEMS.length - 1));
            image.src = READY_PHOTO_ITEMS[READY_PHOTO_INDEX];
            const counter = document.getElementById('ready-photo-lightbox-counter');
            if (counter) counter.textContent = `${READY_PHOTO_INDEX + 1} / ${READY_PHOTO_ITEMS.length}`;
            modal.classList.remove('hidden'); modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
        function moveReadyPhoto(step) { if (!READY_PHOTO_ITEMS.length) return; openReadyPhoto((READY_PHOTO_INDEX + step + READY_PHOTO_ITEMS.length) % READY_PHOTO_ITEMS.length); }
        function closeReadyPhoto() {
            const modal = document.getElementById('ready-photo-lightbox');
            const image = document.getElementById('ready-photo-lightbox-img');
            if (image) image.src = '';
            if (modal) { modal.classList.add('hidden'); modal.style.display = 'none'; }
            document.body.style.overflow = '';
        }
        function renderReadyWorks(category = 'led') {
            const grid = document.getElementById('ready-works-grid'); if (!grid) return;
            const items = READY_WORKS_LIST.filter(item => item.category === category);
            if (!items.length) { grid.innerHTML = `<div class="siha-ready-empty"><div class="text-2xl mb-2">✦</div><strong>Пока нет примеров в этом разделе</strong><p class="mt-1">Администратор может добавить фотографии в разделе «Выполненные работы».</p></div>`; return; }
            const esc = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
            READY_PHOTO_ITEMS = items.map(item => mailProxyUrl(item.fullImg || item.img));
            grid.innerHTML = items.map((item, index) => { const url = mailProxyUrl(item.img); return `<article class="siha-ready-card"><button type="button" class="cursor-zoom-in" onclick="openReadyPhoto(${index})" aria-label="Открыть фото"><img src="${escAttr(url)}" alt="Выполненная работа" loading="lazy"></button></article>`; }).join('');
        }

        function saveLightLinesCatalogToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_LIGHT_LINES_CATALOG, JSON.stringify(LIGHT_LINES_LIST));
            } catch (e) {}
        }

        function getLightLineById(shadeId) {
            return LIGHT_LINES_LIST.find(l => l.id === shadeId) || LIGHT_LINES_LIST[0];
        }

        // ================= ИНДИВИДУАЛЬНЫЕ ЦЕНЫ МАСТЕРОВ (ПО ПИН-КОДУ МАСТЕРА) =================
        function loadMasterPricesMapFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_MASTER_PRICES_MAP);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') return parsed;
                }
            } catch (e) {}
            return {};
        }

        window.MASTER_PRICES_MAP = loadMasterPricesMapFromCache();

        function saveMasterPricesMapToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_MASTER_PRICES_MAP, JSON.stringify(window.MASTER_PRICES_MAP || {}));
                return true;
            } catch (e) { return false; }
        }

        function getCurrentMasterKeyId() {
            // Если вошел администратор и не выбрал профиль мастера — работаем с общими базовыми ценами
            if (window.isAdminLoggedIn && !window.isMasterEditorMode) {
                return null;
            }
            if (window.activeMasterSession && window.activeMasterSession.role === 'master' && window.activeMasterSession.code) {
                return String(window.activeMasterSession.code).trim().toUpperCase();
            }
            return null;
        }

        const masterPriceMaps=['fabrics','profiles','led','lamps','extras','curtains','lightLines'];
        const masterPriceFields=[...masterPriceMaps,'extraServicesCatalog','shadowDiffuserUnitVersion','legacyShadowDiffuserPricePerMeter'];
        const masterPriceSyncs=new Map();
        const volatileMasterPriceJobs=new Map();

        function masterPriceOutboxKey(owner){
            return MASTER_PRICE_OUTBOX_PREFIX+encodeURIComponent(owner);
        }

        function readPendingMasterPrices(owner){
            if(volatileMasterPriceJobs.has(owner))return volatileMasterPriceJobs.get(owner);
            try{
                const job=JSON.parse(localStorage.getItem(masterPriceOutboxKey(owner))||'null');
                return Array.isArray(job?.changes)&&job.changes.length?job:null;
            }catch(error){return null;}
        }

        function applyMasterPriceChanges(prices,changes){
            const result=JSON.parse(JSON.stringify(prices||{}));
            for(const {field,key,value} of changes){
                if(!masterPriceFields.includes(field))continue;
                if(key===undefined){
                    if(value===undefined)delete result[field];
                    else result[field]=JSON.parse(JSON.stringify(value));
                }else if(masterPriceMaps.includes(field)){
                    const values=result[field]??={};
                    if(value===undefined)delete values[key];
                    else Object.defineProperty(values,key,{value,enumerable:true,writable:true,configurable:true});
                }
            }
            return result;
        }

        function queueMasterPriceChanges(owner,before,after,replaceFields=[]){
            const previous=readPendingMasterPrices(owner);
            const changes=new Map(previous?.changes.map(change=>[JSON.stringify([change.field,change.key]),change]));
            const record=(field,key,value)=>{
                const index=JSON.stringify([field,key]);
                changes.delete(index);
                changes.set(index,{field,key,value});
            };
            for(const field of masterPriceFields){
                if(replaceFields.includes(field)){
                    for(const [index,change] of changes)if(change.field===field)changes.delete(index);
                    record(field,undefined,after[field]);
                }else if(masterPriceMaps.includes(field)){
                    const oldValues=before[field]||{},newValues=after[field]||{};
                    for(const key of new Set([...Object.keys(oldValues),...Object.keys(newValues)])){
                        if(oldValues[key]!==newValues[key])record(field,key,newValues[key]);
                    }
                }else if(JSON.stringify(before[field])!==JSON.stringify(after[field])){
                    record(field,undefined,after[field]);
                }
            }
            if(!changes.size)return false;
            const job={revision:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`,changes:[...changes.values()]};
            try{
                localStorage.setItem(masterPriceOutboxKey(owner),JSON.stringify(job));
                volatileMasterPriceJobs.delete(owner);
                return true;
            }catch(error){
                volatileMasterPriceJobs.set(owner,job);
                return false;
            }
        }

        function syncPendingMasterPrices(owner=getCurrentMasterKeyId()){
            if(!owner)return Promise.resolve(false);
            if(masterPriceSyncs.has(owner))return masterPriceSyncs.get(owner);
            const canSync=()=>navigator.onLine!==false&&window.isSessionUnlocked&&owner===getCurrentMasterKeyId()&&
                window.cloudSync?.enabled&&window.cloudSync.syncMasterPriceChanges;
            if(!canSync())return Promise.resolve(false);
            const task=Promise.resolve().then(async()=>{
                while(canSync()){
                    const job=readPendingMasterPrices(owner);
                    if(!job)return true;
                    const prices=await window.cloudSync.syncMasterPriceChanges(owner,job.changes);
                    const latest=readPendingMasterPrices(owner);
                    if(latest?.revision===job.revision){
                        localStorage.removeItem(masterPriceOutboxKey(owner));
                        volatileMasterPriceJobs.delete(owner);
                    }
                    window.MASTER_PRICES_MAP[owner]=applyMasterPriceChanges(prices,
                        latest&&latest.revision!==job.revision?latest.changes:[]);
                    saveMasterPricesMapToCache();
                    if(window.isSessionUnlocked&&owner===getCurrentMasterKeyId())refreshPricesForSessionAndUi();
                }
                return !readPendingMasterPrices(owner);
            }).catch(error=>{
                console.warn('Не удалось отправить изменения личных цен:',error);
                return false;
            }).finally(()=>masterPriceSyncs.delete(owner));
            masterPriceSyncs.set(owner,task);
            return task;
        }

        window.addEventListener('online',()=>syncPendingMasterPrices());
        window.addEventListener('focus',()=>syncPendingMasterPrices());

        function captureCurrentPricesAsSharedBase() {
            BASE_SHARED_PRICES = JSON.parse(JSON.stringify(window.PRICES));
            BASE_SHARED_FABRICS = JSON.parse(JSON.stringify(FABRICS_LIST));
            BASE_SHARED_LAMPS = JSON.parse(JSON.stringify(LAMP_VARIANTS_CATALOG));
            BASE_SHARED_EXTRAS = JSON.parse(JSON.stringify(EXTRA_SERVICES_LIST));
            BASE_SHARED_CURTAINS = JSON.parse(JSON.stringify(CURTAINS_LIST));
            BASE_SHARED_LIGHT_LINES = JSON.parse(JSON.stringify(LIGHT_LINES_LIST));
        }

        function equalLegacyRingPrice(outer,inner){
            return Number.isFinite(outer)&&outer>=0&&outer===inner?outer:null;
        }

        function applyEffectivePricesForCurrentSession() {
            const profiles=BASE_SHARED_PRICES.profiles??={};
            if(!profiles.ringTotal){
                profiles.ringTotal={...DEFAULT_PRICES.profiles.ringTotal,
                    price:equalLegacyRingPrice(profiles.ringOuter?.price,profiles.ringInner?.price)};
            }
            window.PRICES = JSON.parse(JSON.stringify(BASE_SHARED_PRICES));
            Object.keys(DEFAULT_PRICES.profiles).forEach(pKey => {
                if (!window.PRICES.profiles[pKey]) {
                    window.PRICES.profiles[pKey] = JSON.parse(JSON.stringify(DEFAULT_PRICES.profiles[pKey]));
                }
                if (!BASE_SHARED_PRICES.profiles[pKey]) {
                    BASE_SHARED_PRICES.profiles[pKey] = JSON.parse(JSON.stringify(DEFAULT_PRICES.profiles[pKey]));
                }
            });
            FABRICS_LIST = JSON.parse(JSON.stringify(BASE_SHARED_FABRICS));
            window.FABRICS_LIST = FABRICS_LIST;
            LAMP_VARIANTS_CATALOG = JSON.parse(JSON.stringify(BASE_SHARED_LAMPS));
            window.LAMP_VARIANTS_CATALOG = LAMP_VARIANTS_CATALOG;
            // Добавляем новые позиции к ранее сохранённому или загруженному общему прайсу.
            ['led_power_supply', 'shadow_diffuser', 'power_supply_grille'].forEach(id => {
                if (!BASE_SHARED_EXTRAS.some(item => item.id === id)) {
                    const item = DEFAULT_EXTRA_SERVICES_LIST.find(entry => entry.id === id);
                    if (item) BASE_SHARED_EXTRAS.push({ ...item });
                }
            });
            const oldDiffuser = BASE_SHARED_EXTRAS.find(item => item.id === 'shadow_diffuser');
            const diffuserMigrated = oldDiffuser && oldDiffuser.unit === 'per_m';
            if (diffuserMigrated) {
                oldDiffuser.legacyPricePerMeter = oldDiffuser.price;
                oldDiffuser.price = 0;
                oldDiffuser.unit = 'fixed';
                oldDiffuser.desc = 'За штуку';
            }
            EXTRA_SERVICES_LIST = JSON.parse(JSON.stringify(BASE_SHARED_EXTRAS));
            window.EXTRA_SERVICES_LIST = EXTRA_SERVICES_LIST;
            if (!Array.isArray(BASE_SHARED_CURTAINS) || BASE_SHARED_CURTAINS.length === 0) {
                BASE_SHARED_CURTAINS = JSON.parse(JSON.stringify(DEFAULT_CURTAINS_LIST));
            }
            CURTAINS_LIST = JSON.parse(JSON.stringify(BASE_SHARED_CURTAINS));
            window.CURTAINS_LIST = CURTAINS_LIST;
            if (!Array.isArray(BASE_SHARED_LIGHT_LINES) || BASE_SHARED_LIGHT_LINES.length === 0) {
                BASE_SHARED_LIGHT_LINES = JSON.parse(JSON.stringify(DEFAULT_LIGHT_LINES_LIST));
            }
            LIGHT_LINES_LIST = JSON.parse(JSON.stringify(BASE_SHARED_LIGHT_LINES));
            window.LIGHT_LINES_LIST = LIGHT_LINES_LIST;

            const masterId = getCurrentMasterKeyId();
            const pending=masterId?readPendingMasterPrices(masterId):null;
            if(pending)window.MASTER_PRICES_MAP[masterId]=applyMasterPriceChanges(window.MASTER_PRICES_MAP[masterId],pending.changes);
            const custom = masterId && window.MASTER_PRICES_MAP ? window.MASTER_PRICES_MAP[masterId] : null;

            if (custom && custom.shadowDiffuserUnitVersion !== 2) {
                const before=JSON.parse(JSON.stringify(custom));
                if (custom.extras && Object.prototype.hasOwnProperty.call(custom.extras, 'shadow_diffuser')) {
                    custom.legacyShadowDiffuserPricePerMeter = custom.extras.shadow_diffuser;
                    delete custom.extras.shadow_diffuser;
                }
                custom.shadowDiffuserUnitVersion = 2;
                saveMasterPricesMapToCache();
                queueMasterPriceChanges(masterId,before,custom);
                syncPendingMasterPrices(masterId);
            }
            if (custom) {
                if(Array.isArray(custom.extraServicesCatalog)){
                    custom.extraServicesCatalog.forEach(service=>{
                        if(service && service.id && !EXTRA_SERVICES_LIST.some(s=>s.id===service.id))EXTRA_SERVICES_LIST.push({...service});
                    });
                }
                if (custom.fabrics && typeof custom.fabrics === 'object') {
                    FABRICS_LIST.forEach(f => {
                        if (Object.prototype.hasOwnProperty.call(custom.fabrics, f.id) && typeof custom.fabrics[f.id] === 'number') {
                            f.price = custom.fabrics[f.id];
                        }
                        if (window.PRICES.fabrics[f.id]) {
                            window.PRICES.fabrics[f.id].price = f.price;
                        }
                    });
                }

                if (custom.profiles && typeof custom.profiles === 'object') {
                    const {ringTotal,ringOuter,ringInner}=custom.profiles;
                    const legacyPrice=equalLegacyRingPrice(ringOuter,ringInner);
                    if(ringTotal==null&&legacyPrice!==null)window.PRICES.profiles.ringTotal.price=legacyPrice;
                    Object.keys(window.PRICES.profiles).forEach(pKey => {
                        if (window.PRICES.profiles[pKey] && typeof custom.profiles[pKey] === 'number') {
                            window.PRICES.profiles[pKey].price = custom.profiles[pKey];
                        }
                    });
                }

                if (custom.led && typeof custom.led === 'object') {
                    ['single', 'rgb', 'cct'].forEach(lKey => {
                        if (window.PRICES.led[lKey] && typeof custom.led[lKey] === 'number') {
                            window.PRICES.led[lKey].price = custom.led[lKey];
                        }
                    });
                }

                if (custom.lamps && typeof custom.lamps === 'object') {
                    ['gx53', 'tube', 'track'].forEach(catKey => {
                        const items = LAMP_VARIANTS_CATALOG[catKey]?.items || [];
                        items.forEach(item => {
                            if (Object.prototype.hasOwnProperty.call(custom.lamps, item.id) && typeof custom.lamps[item.id] === 'number') {
                                item.price = custom.lamps[item.id];
                            }
                        });
                    });
                }

                if (custom.extras && typeof custom.extras === 'object') {
                    EXTRA_SERVICES_LIST.forEach(svc => {
                        if (Object.prototype.hasOwnProperty.call(custom.extras, svc.id) && typeof custom.extras[svc.id] === 'number') {
                            svc.price = custom.extras[svc.id];
                        }
                        if (window.PRICES.extras && Object.prototype.hasOwnProperty.call(window.PRICES.extras, svc.id)) {
                            window.PRICES.extras[svc.id] = svc.price;
                        }
                    });
                }

                if (custom.curtains && typeof custom.curtains === 'object') {
                    CURTAINS_LIST.forEach(c => {
                        if (Object.prototype.hasOwnProperty.call(custom.curtains, c.id) && typeof custom.curtains[c.id] === 'number') {
                            c.price = custom.curtains[c.id];
                        }
                    });
                }

                if (custom.lightLines && typeof custom.lightLines === 'object') {
                    LIGHT_LINES_LIST.forEach(l => {
                        if (Object.prototype.hasOwnProperty.call(custom.lightLines, l.id) && typeof custom.lightLines[l.id] === 'number') {
                            l.price = custom.lightLines[l.id];
                        }
                    });
                }
            }

            saveFabricsCatalogToCache();
            saveLampCatalogToCache();
            saveExtraServicesToCache();
            saveCurtainsCatalogToCache();
            saveLightLinesCatalogToCache();
        }

        let priceConfirmationSequence=0;
        function persistCurrentPriceChangeToDb(changeFn, confirmPrice=false, replaceFields=[]) {
            const masterId = getCurrentMasterKeyId();
            const wasAdmin=window.isAdminLoggedIn;
            let storedLocally=false;
            let writeCloud;
            if (masterId) {
                const before=window.MASTER_PRICES_MAP[masterId]||{};
                const targetBucket={fabrics:{},profiles:{},led:{},lamps:{},extras:{},curtains:{},lightLines:{},
                    shadowDiffuserUnitVersion:2,...JSON.parse(JSON.stringify(before))};
                changeFn(targetBucket, true);
                const queued=queueMasterPriceChanges(masterId,before,targetBucket,replaceFields);
                window.MASTER_PRICES_MAP[masterId]=targetBucket;
                storedLocally=saveMasterPricesMapToCache()||queued;
                applyEffectivePricesForCurrentSession();
                writeCloud=()=>syncPendingMasterPrices(masterId);
            } else {
                changeFn(null, false);
                captureCurrentPricesAsSharedBase();
                saveFabricsCatalogToCache();
                saveLampCatalogToCache();
                saveExtraServicesToCache();
                saveCurtainsCatalogToCache();
                saveLightLinesCatalogToCache();
                if(window.cloudSync?.saveAll){
                    writeCloud=()=>window.cloudSync.saveAll({silent:confirmPrice});
                }
            }
            if(!confirmPrice){
                if(writeCloud)writeCloud();
                return;
            }
            const sequence=++priceConfirmationSequence;
            const notify=saved=>{
                if(sequence!==priceConfirmationSequence||getCurrentMasterKeyId()!==masterId||window.isAdminLoggedIn!==wasAdmin)return;
                showToast(saved?'Цена сохранена в БД.':storedLocally
                    ?'Цена сохранена на устройстве. Сохранение в БД не подтверждено.'
                    :'Цена изменена в текущем сеансе. Сохранение в БД не подтверждено.');
            };
            if(navigator.onLine===false||!window.cloudSync?.enabled||!writeCloud){
                notify(false);
                return;
            }
            let timer;
            const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(false),8000);});
            const request=Promise.resolve().then(writeCloud).catch(()=>false);
            Promise.race([request,deadline]).then(result=>{
                clearTimeout(timer);
                notify(result===true);
            });
        }

        const calcState = {
            area: 0,
            perimeter: 0,
            ledPowerCount: 0,
            shadowDiffuserCount: 0,
            powerGrilleCount: 0,
            rubberInsertLength: 0,
            rubberInsertColor: 'white',
            shadowProfileLength: 0,
            floatingContourLength: 0,
            recessedTrackLength: 0,
            magneticTrackLength: 0,
            curtainType: CURTAINS_LIST[0] ? CURTAINS_LIST[0].id : 'curtain_pk5',
            curtainLength: 0,
            lightLinesShade: LIGHT_LINES_LIST[0] ? LIGHT_LINES_LIST[0].id : 'll_warm',
            lightLinesLengthCm: 0,
            ceilingMeasurements: null,
            // Дополнительные углы свыше четырёх. Явно инициализируем,
            // чтобы кнопка «+» никогда не превращала значение в NaN.
            corners: 0,
            pipes: 0,
            fabricKey: FABRICS_LIST[0] ? FABRICS_LIST[0].id : 'matte',
            profileKey: 'classic',
            lampVariants: {},
            chandelier: false,
            ledEnabled: true,
            ledLength: 0,
            ledType: 'single',
            ledTemp: 'neutral',
            selectedExtraServices: {},
            serviceQuantities: {},
            optCornice: false,
            optMask: false,
            optVent: false,
            optFire: false,
            paymentMethod: 'cash',
            baseTotalPrice: 0,
            discountAmount: 0,
            totalPrice: 0,
            breakdown: []
        };

        let isPerimeterManuallyEdited = false;
        window.activeLampCategory = null;

        // По умолчанию сайт закрыт и требует PIN-код мастера или админа (без гостевого режима)
        window.isAccessRestricted = true;
        try {
            const rawLocked = localStorage.getItem('decarat_access_locked_v1');
            if (rawLocked !== null) {
                window.isAccessRestricted = rawLocked === 'true';
            }
        } catch (e) {}

        function syncVariantBasePricesWithAdmin() {
            ['gx53', 'tube', 'track'].forEach(catKey => {
                const cat = LAMP_VARIANTS_CATALOG[catKey];
                if (!cat || !Array.isArray(cat.items)) return;
                const linked = cat.items.find(v => v.isBasePriceLinked);
                if (linked && window.PRICES.lamps[catKey]) {
                    window.PRICES.lamps[catKey].price = linked.price;
                }
            });
        }

        function getCategoryMinPrice(catKey) {
            const items = LAMP_VARIANTS_CATALOG[catKey]?.items || [];
            if (items.length === 0) return window.PRICES.lamps[catKey]?.price || 0;
            return Math.min(...items.map(i => Number(i.price) || 0));
        }

        function syncCategoryCountersUI() {
            ['gx53', 'tube', 'track'].forEach(catKey => {
                const items = LAMP_VARIANTS_CATALOG[catKey]?.items || [];
                const totalQty = items.reduce((sum, item) => sum + (calcState.lampVariants[item.id] || 0), 0);
                const el = document.getElementById(`count-lamp-${catKey}`);
                if (el) el.textContent = totalQty;
            });
        }

        function renderFabricsGrid() {
            const container = document.getElementById('fabrics-grid-container');

            if (!FABRICS_LIST.some(f => f.id === calcState.fabricKey) && FABRICS_LIST[0]) {
                calcState.fabricKey = FABRICS_LIST[0].id;
            }

            const select=document.getElementById('fabric-select');
            if(select){
                select.replaceChildren();
                FABRICS_LIST.forEach(item=>{
                    const option=document.createElement('option');
                    option.value=item.id;
                    option.textContent=`${item.name} — ${Number(item.price).toLocaleString('ru-RU')} ₽/м²`;
                    option.selected=item.id===calcState.fabricKey;
                    select.appendChild(option);
                });
            }
            if (!container) return;

            container.innerHTML = FABRICS_LIST.map(item => {
                const isChecked = calcState.fabricKey === item.id;
                const visualBlock = item.img
                    ? `<div class="w-full h-20 rounded-xl overflow-hidden mb-3 bg-stone-100 border border-stone-200/70">
                           <img src="${item.img}" alt="${item.name}" onerror="this.onerror=null;this.src=LAMP_FALLBACK_SVG" class="w-full h-full object-cover">
                       </div>`
                    : `<div class="w-full h-20 rounded-xl mb-3 ${item.placeholderStyle || 'bg-stone-100 text-stone-600'} flex items-center justify-center text-xs font-bold px-2 text-center">
                           ${item.placeholderTitle || item.name}
                       </div>`;

                return `
                    <label class="fabric-card border ${isChecked ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-stone-200 hover:border-emerald-300'} p-4 rounded-2xl cursor-pointer transition flex flex-col justify-between">
                        <input type="radio" name="fabric_type" value="${item.id}" ${isChecked ? 'checked' : ''} onchange="selectFabricCard('${item.id}')" class="hidden">
                        <div>
                            ${visualBlock}
                            <h4 class="font-bold text-sm text-stone-900 leading-snug">${item.name}</h4>
                            <p class="text-[11px] text-stone-500 mt-1 leading-relaxed">${item.desc || ''}</p>
                        </div>
                        <div class="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between">
                            <span class="text-sm font-black text-emerald-700">${Number(item.price).toLocaleString('ru-RU')} ₽/м²</span>
                            <span class="text-[11px] font-bold ${isChecked ? 'text-emerald-700' : 'text-stone-400'}">${isChecked ? 'Выбрано' : 'Выбрать'}</span>
                        </div>
                    </label>
                `;
            }).join('');
        }

        function selectFabricCard(fabricId) {
            calcState.fabricKey = fabricId;
            renderFabricsGrid();
            calculateTotal();
        }

        function updateLampModalSummary() {
            const summaryEl = document.getElementById('lamp-modal-selection-summary');
            if (!summaryEl) return;

            let totalCount = 0;
            let totalSum = 0;
            ['gx53', 'tube', 'track'].forEach(catKey => {
                (LAMP_VARIANTS_CATALOG[catKey]?.items || []).forEach(v => {
                    const q = calcState.lampVariants[v.id] || 0;
                    if (q > 0) {
                        totalCount += q;
                        totalSum += q * (Number(v.price) || 0);
                    }
                });
            });

            if (totalCount > 0) {
                summaryEl.textContent = `Выбрано: ${totalCount} шт./м на ${totalSum.toLocaleString('ru-RU')} ₽`;
            } else {
                summaryEl.textContent = 'Выберите нужное количество светильников';
            }
        }

        function openLampCategoryVariants(catKey) {
            const cat = LAMP_VARIANTS_CATALOG[catKey];
            if (!cat) return;

            window.activeLampCategory = catKey;
            const modal = document.getElementById('lamp-variants-modal');
            const titleEl = document.getElementById('lamp-variants-title');
            if (modal) {
                modal.classList.remove('hidden');
                modal.style.display = 'flex';
            }
            if (titleEl) titleEl.textContent = cat.title;

            ['gx53', 'tube', 'track'].forEach(key => {
                const tabBtn = document.getElementById(`variant-tab-${key}`);
                if (!tabBtn) return;
                tabBtn.classList.toggle('is-active', key === catKey);
                tabBtn.setAttribute('aria-pressed', key === catKey ? 'true' : 'false');
            });

            renderLampVariantsGrid(catKey);
            updateLampModalSummary();
        }

        function closeLampVariantsModal() {
            window.activeLampCategory = null;
            const modal = document.getElementById('lamp-variants-modal');
            if (modal) {
                modal.classList.add('hidden');
                modal.style.display = 'none';
            }
        }

        function renderLampVariantsGrid(catKey) {
            const grid = document.getElementById('lamp-variants-grid');
            const cat = LAMP_VARIANTS_CATALOG[catKey];
            if (!grid || !cat) return;

            grid.innerHTML = cat.items.map(variant => {
                const qty = calcState.lampVariants[variant.id] || 0;
                const escAttr = (str) => String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `
                    <article class="siha-lamp-card ${qty > 0 ? 'is-selected' : ''}">
                        <button type="button" onclick="openLampPhotoModalFromEl(this)" data-img="${escAttr(variant.img)}" data-name="${escAttr(variant.name)}" data-desc="${escAttr(variant.desc)}" data-cat="${escAttr(cat.title)}" data-price="${Number(variant.price).toLocaleString('ru-RU')} ₽/${escAttr(variant.unit)}" class="siha-lamp-image" aria-label="Увеличить фото: ${escAttr(variant.name)}">
                            <img src="${escAttr(variant.img)}" alt="" onerror="this.onerror=null;this.src=LAMP_FALLBACK_SVG">
                            <span class="siha-lamp-zoom">Посмотреть</span>
                        </button>
                        <div class="siha-lamp-card-copy"><h5>${escAttr(variant.name)}</h5><p>${escAttr(variant.desc)}</p></div>
                        <div class="siha-lamp-card-bottom"><div class="siha-lamp-price"><small>СТОИМОСТЬ</small><strong>${Number(variant.price).toLocaleString('ru-RU')} ₽<span>/${escAttr(variant.unit)}</span></strong></div>
                            <div class="siha-lamp-counter" aria-label="Количество: ${escAttr(variant.name)}">
                                <button type="button" onclick="changeLampVariantQty('${catKey}', '${variant.id}', -1)" aria-label="Уменьшить количество: ${escAttr(variant.name)}">−</button><span aria-live="polite">${qty}</span><button type="button" onclick="changeLampVariantQty('${catKey}', '${variant.id}', 1)" aria-label="Увеличить количество: ${escAttr(variant.name)}">+</button>
                            </div>
                        </div>
                    </article>
                `;
            }).join('');
        }

        function openLampPhotoModalFromEl(el) {
            if (!el) return;
            openLampPhotoModal(
                el.getAttribute('data-img') || '',
                el.getAttribute('data-name') || '',
                el.getAttribute('data-desc') || '',
                el.getAttribute('data-cat') || '',
                el.getAttribute('data-price') || ''
            );
        }

        function changeLampVariantQty(catKey, variantId, delta) {
            const current = calcState.lampVariants[variantId] || 0;
            calcState.lampVariants[variantId] = Math.max(0, current + delta);
            syncCategoryCountersUI();

            if (window.activeLampCategory === catKey) {
                renderLampVariantsGrid(catKey);
            }
            updateLampModalSummary();
            calculateTotal();
        }

        function openLampPhotoModal(imgUrl, title, desc, catTitle, priceText) {
            const modal = document.getElementById('lamp-photo-modal');
            if (!modal) return;
            document.getElementById('lamp-photo-modal-img').src = imgUrl || LAMP_FALLBACK_SVG;
            document.getElementById('lamp-photo-modal-cat').textContent = catTitle || '';
            document.getElementById('lamp-photo-modal-title').textContent = title || '';
            document.getElementById('lamp-photo-modal-desc').textContent = desc || '';
            document.getElementById('lamp-photo-modal-price').textContent = priceText || '';
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
        }

        function closeLampPhotoModal() {
            const modal = document.getElementById('lamp-photo-modal');
            if (!modal) return;
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }

        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            const photoModal = document.getElementById('lamp-photo-modal');
            if (photoModal && !photoModal.classList.contains('hidden')) {
                closeLampPhotoModal();
                return;
            }
            const variantsModal = document.getElementById('lamp-variants-modal');
            if (variantsModal && !variantsModal.classList.contains('hidden')) {
                closeLampVariantsModal();
            }
        });

        // ================= УПРАВЛЕНИЕ ДОСТУПОМ И РОЛЯМИ (МАСТЕР / АДМИН) =================
        window.isSessionUnlocked = false;
        window.isAdminLoggedIn = false;
        window.isMasterEditorMode = false;
        window.activeMasterSession = null;

        const DEFAULT_ACCESS_KEYS = [
            { code: 'MASTER15', owner: 'Партнёр-монтажник', role: 'master', discount: 0 },
            { code: 'DECARAT2026', owner: 'Мастер базовый', role: 'master', discount: 0 }
        ];

        function loadKeysListFromCache() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_ALLOWED_KEYS);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
                }
            } catch (e) {}
            return JSON.parse(JSON.stringify(DEFAULT_ACCESS_KEYS));
        }

        window.ALLOWED_ACCESS_KEYS = loadKeysListFromCache();

        function saveKeysListToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_ALLOWED_KEYS, JSON.stringify(window.ALLOWED_ACCESS_KEYS));
            } catch (e) {}
        }

        function getSavedCachedAccessCode() {
            try {
                return (localStorage.getItem(STORAGE_KEY_AUTH_CODE) || '').trim().toUpperCase();
            } catch (e) {
                return '';
            }
        }

        function saveAuthCodeToCache(code) {
            try {
                localStorage.setItem(STORAGE_KEY_AUTH_CODE, (code || '').trim().toUpperCase());
            } catch (e) {}
        }

        function clearSavedAuthCache(preserveBlueprints = true) {
            try {
                for(let index=localStorage.length-1;index>=0;index--){
                    const key=localStorage.key(index);
                    if(!key||key==='siha_device_id_v1')continue;
                    if(preserveBlueprints&&(key===STORAGE_KEY_BLUEPRINTS_MAP||key==='siha_blueprint_outbox_v1'||key.startsWith('siha_blueprint_draft_')||
                        key===STORAGE_KEY_MASTER_PRICES_MAP||key.startsWith(MASTER_PRICE_OUTBOX_PREFIX)))continue;
                    localStorage.removeItem(key);
                }
            } catch (e) {}
            try {
                sessionStorage.clear();
            } catch (e) {}
        }

        function resetLocalAuthCache() {
            clearSavedAuthCache(false);
            window.MASTER_PRICES_MAP = {};
            window.BLUEPRINTS_MAP = {};
            const inputEl = document.getElementById('access-code-input');
            if (inputEl) inputEl.value = '';
            const errorEl = document.getElementById('access-code-error');
            if (errorEl) errorEl.classList.add('hidden');
            showToast('Весь локальный кэш полностью очищен');
        }

        function lockSiteUI() {
            const gate = document.getElementById('access-gate-overlay');
            if (gate) {
                gate.classList.remove('hidden');
                gate.style.display = 'flex';
            }
        }

        function unlockSiteUI() {
            const gate = document.getElementById('access-gate-overlay');
            if (gate) {
                gate.classList.add('hidden');
                gate.style.display = 'none';
            }
        }

        function updateHeaderRoleUI() {
            const subtitleEl = document.getElementById('header-role-subtitle');
            const btnLabelEl = document.getElementById('header-admin-btn-label');
            if (window.isAdminLoggedIn && !window.isMasterEditorMode) {
                if (subtitleEl) subtitleEl.textContent = 'Режим Администратора (Общий прайс)';
                if (btnLabelEl) btnLabelEl.textContent = 'Админ-панель';
            } else if (window.activeMasterSession && window.activeMasterSession.role === 'master') {
                if (subtitleEl) subtitleEl.textContent = `Мастер: ${window.activeMasterSession.owner}`;
                if (btnLabelEl) btnLabelEl.textContent = 'Мои цены';
            } else {
                if (subtitleEl) subtitleEl.textContent = 'Натяжные потолки & Свет';
                if (btnLabelEl) btnLabelEl.textContent = 'Настройка цен';
            }
        }

        function updateMasterPaymentButtonUI() {
            updateHeaderRoleUI();
            if (typeof updateBlueprintOwnerLabel === 'function') updateBlueprintOwnerLabel();
            if (typeof renderSavedBlueprintsList === 'function') renderSavedBlueprintsList();
        }

        function refreshPricesForSessionAndUi() {
            applyEffectivePricesForCurrentSession();
            updateUiPriceLabels();
            updateActiveCardStyles();
            calculateTotal();
            updateHeroQuickPrice();
            if (window.isAdminLoggedIn || window.isMasterEditorMode) {
                refreshAdminDashboardData();
            }
        }

        const SUBSCRIPTION_DURATIONS = { '1m': 60 * 1000, '7d': 7 * 86400000, '30d': 30 * 86400000, '90d': 90 * 86400000, '365d': 365 * 86400000 };
        let subscriptionTimer = null;

        function isSubscriptionExpired(profile, now = Date.now()) {
            if (!profile || profile.subscriptionExpiresAt == null) return false;
            const expires = Number(profile.subscriptionExpiresAt);
            return !Number.isFinite(expires) || expires <= now;
        }

        function updateSubscriptionGate() {
            if (typeof enforceMasterDeviceBlock === 'function' && enforceMasterDeviceBlock()) return false;
            if (subscriptionTimer) clearTimeout(subscriptionTimer);
            subscriptionTimer = null;
            const overlay = document.getElementById('subscription-expired-overlay');
            const profile = window.activeMasterSession;
            if (!profile || window.isAdminLoggedIn) {
                if (overlay) { overlay.classList.add('hidden'); overlay.style.display = 'none'; }
                return true;
            }
            if (isSubscriptionExpired(profile)) {
                window.isSessionUnlocked = false;
                window.isMasterEditorMode = false;
                window.subscriptionExpiredCode = String(profile.code || '').toUpperCase();
                // Экран блокировки показываем до закрытия открытых панелей.
                if (overlay) { overlay.classList.remove('hidden'); overlay.style.display = 'flex'; overlay.style.zIndex = '2147483647'; }
                try { if (typeof closeAdminModal === 'function') closeAdminModal(); } catch (e) { console.warn('Не удалось закрыть панель:', e); }
                try { if (typeof closeBlueprintPage === 'function') closeBlueprintPage(); } catch (e) { console.warn('Не удалось закрыть чертёжник:', e); }
                const dateEl = document.getElementById('subscription-expired-date');
                const expiry = Number(profile.subscriptionExpiresAt);
                if (dateEl) dateEl.textContent = Number.isFinite(expiry) ? 'Окончание: ' + new Date(expiry).toLocaleString('ru-RU') : '';
                updateLogoutButtonVisibility();
                return false;
            }
            if (overlay) { overlay.classList.add('hidden'); overlay.style.display = 'none'; }
            if (profile.subscriptionExpiresAt != null) {
                const delay = Math.min(2147483647, Math.max(1, Number(profile.subscriptionExpiresAt) - Date.now() + 20));
                subscriptionTimer = setTimeout(updateSubscriptionGate, delay);
            }
            return true;
        }
        document.addEventListener('visibilitychange', () => { if (!document.hidden) { updateSubscriptionGate(); refreshActiveSubscription(); } });
        window.addEventListener('focus', () => { updateSubscriptionGate(); refreshActiveSubscription(); });
        // Повторная проверка не зависит только от одного отложенного таймера браузера.
        setInterval(() => {
            if (!document.hidden && window.isSessionUnlocked && window.activeMasterSession && !window.isAdminLoggedIn && isSubscriptionExpired(window.activeMasterSession)) updateSubscriptionGate();
        }, 30000);
        setInterval(() => { if (!document.hidden && !window.cloudSync?.liveConnected && (window.activeMasterSession || window.subscriptionExpiredCode) && !window.isAdminLoggedIn) refreshActiveSubscription(); }, 30000);

        let subscriptionRefreshInProgress = false;
        async function refreshActiveSubscription() {
            const code=String(window.activeMasterSession?.code || window.subscriptionExpiredCode || '').toUpperCase();
            if (document.hidden || navigator.onLine === false || !code || window.isAdminLoggedIn || pendingDeviceLogin || subscriptionRefreshInProgress || typeof refreshPublicAccessKeys !== 'function') return 'unavailable';
            subscriptionRefreshInProgress=true;
            try {
                const ok=await refreshPublicAccessKeys();
                if (!ok) return 'unavailable';
                const currentCode=String(window.activeMasterSession?.code || window.subscriptionExpiredCode || '').toUpperCase();
                if (window.isAdminLoggedIn || currentCode !== code) return 'cancelled';
                const updated=window.ALLOWED_ACCESS_KEYS.find(item=>String(item.code || '').toUpperCase()===code);
                if (!updated) {
                    switchSubscriptionAccount();
                    const error = document.getElementById('access-code-error');
                    if (error) { error.textContent = 'Аккаунт удалён. Обратитесь к администратору.'; error.classList.remove('hidden'); }
                    return 'missing';
                }
                window.activeMasterSession={...window.activeMasterSession,...updated,role:'master'};
                if (enforceMasterDeviceBlock()) return 'blocked';
                if (!isSubscriptionExpired(window.activeMasterSession) && !window.isSessionUnlocked) {
                    await applyUserAccessProfile(updated);
                    return window.isSessionUnlocked?'active':'unavailable';
                }
                updateSubscriptionGate();
                return isSubscriptionExpired(updated) ? 'expired' : 'active';
            } finally { subscriptionRefreshInProgress=false; }
        }
        async function checkSubscriptionRenewal() {
            const status=document.getElementById('subscription-renewal-status');
            if(status){status.textContent='Проверяем продление…';status.classList.remove('hidden');}
            const result=await refreshActiveSubscription();
            if(status && result !== 'active') {
                status.textContent=result==='expired' ? 'Подписка ещё не продлена. Проверьте срок в админ-панели.' : result==='missing' ? 'Аккаунт не найден в базе. Обратитесь к администратору.' : 'Не удалось получить срок из базы. Проверьте интернет и повторите.';
            }
        }

        function switchSubscriptionAccount() {
            deviceLoginAttempt++;
            pendingDeviceLogin=null;
            closeBlueprintPage();
            try { localStorage.removeItem(STORAGE_KEY_AUTH_CODE); } catch(e) {}
            window.activeMasterSession = null;
            window.subscriptionExpiredCode = null;
            window.isSessionUnlocked = false;
            window.isMasterEditorMode = false;
            updateSubscriptionGate();
            const input=document.getElementById('access-code-input'); if(input) input.value='';
            lockSiteUI();
        }

        async function setMasterSubscription(index) {
            if (!window.isAdminLoggedIn || window.isMasterEditorMode) return;
            const profile = window.ALLOWED_ACCESS_KEYS[index];
            const select = document.getElementById('subscription-term-' + index);
            const duration = select && SUBSCRIPTION_DURATIONS[select.value];
            if (!profile || !duration) return;
            const code = String(profile.code || '').trim().toUpperCase();
            if (!window.cloudSync?.enabled || typeof window.cloudSync.saveAccessKeys !== 'function') {
                showToast('Не удалось продлить подписку: нет подключения к базе');
                return;
            }
            const expiresAt = Date.now() + duration;
            try {
                const updatedKeys = window.ALLOWED_ACCESS_KEYS.map(item => String(item.code || '').trim().toUpperCase() === code ? { ...item, subscriptionExpiresAt: expiresAt } : { ...item });
                const saved = await window.cloudSync.saveAccessKeys(updatedKeys);
                if (!saved) { showToast('Не удалось сохранить продление в базе'); return; }
                const current = window.ALLOWED_ACCESS_KEYS.find(item => String(item.code || '').trim().toUpperCase() === code);
                if (current) current.subscriptionExpiresAt = expiresAt;
                saveKeysListToCache();
                renderAccessKeysList();
                showToast('Подписка продлена и сохранена в базе');
            } catch (error) {
                console.error('Ошибка продления подписки:', error);
                showToast('Не удалось сохранить продление в базе');
            }
        }

        function getMasterDeviceId() {
            let id = localStorage.getItem('siha_device_id_v1');
            if (!id) { id = crypto.randomUUID(); localStorage.setItem('siha_device_id_v1', id); }
            return id;
        }
        function enforceMasterDeviceBlock() {
            if (window.isAdminLoggedIn) return false;
            const code = String(window.activeMasterSession?.code || '').trim().toUpperCase();
            const record = window.MASTER_DEVICE_SESSIONS?.[code];
            if (!record?.blocked) return false;
            try { localStorage.removeItem('siha_device_verified_' + code); } catch (e) {}
            try { localStorage.setItem('siha_device_reentry_' + code, '1'); } catch (e) {}
            window.isSessionUnlocked = false;
            window.isMasterEditorMode = false;
            closeBlueprintPage();
            closeAdminModal();
            closeReadyPhoto();
            lockSiteUI();
            const error = document.getElementById('access-code-error');
            if (error) { error.textContent = 'Аккаунт заблокирован: попытка входа с другого устройства. Обратитесь к администратору. Данные сохранены.'; error.classList.remove('hidden'); }
            return true;
        }
        async function unblockMasterDevice(index) {
            if (!window.isAdminLoggedIn || window.isMasterEditorMode) return;
            const code = window.ALLOWED_ACCESS_KEYS[index]?.code;
            if (!code) return;
            try {
                if (!window.cloudSync?.unblockMasterDevice) throw new Error('Нет подключения к БД');
                await window.cloudSync.unblockMasterDevice(code);
                showToast('Аккаунт разблокирован. Следующий вход привяжет устройство заново.');
            } catch (e) { showToast('Не удалось разблокировать аккаунт: ' + e.message); }
        }
        function accessWithDeadline(request,milliseconds){
            let timer;
            const deadline=new Promise((_,reject)=>{
                timer=setTimeout(()=>reject(Object.assign(new Error('База не ответила вовремя'),{name:'AccessTimeout'})),milliseconds);
            });
            return Promise.race([request,deadline]).finally(()=>clearTimeout(timer));
        }

        let deviceLoginAttempt = 0;
        let pendingDeviceLogin=null;
        async function applyUserAccessProfile(keyObj, manualDeviceLogin = false) {
            const code=String(keyObj?.code||'').trim().toUpperCase();
            if(!code)return;
            if(pendingDeviceLogin?.code===code){
                const current=pendingDeviceLogin;
                await current.promise;
                if(!manualDeviceLogin||current.manual||window.isSessionUnlocked||window.isAdminLoggedIn||
                    String(window.activeMasterSession?.code||'').trim().toUpperCase()!==code)return;
                if(pendingDeviceLogin===current)pendingDeviceLogin=null;
                return applyUserAccessProfile(keyObj,true);
            }
            if(pendingDeviceLogin&&!manualDeviceLogin)return;
            const current={code,manual:manualDeviceLogin,promise:completeMasterLogin(keyObj,code,manualDeviceLogin)};
            pendingDeviceLogin=current;
            try{return await current.promise;}
            finally{if(pendingDeviceLogin===current)pendingDeviceLogin=null;}
        }

        async function completeMasterLogin(keyObj,code,manualDeviceLogin) {
            if(blueprintDraftOwner&&blueprintDraftOwner!=='MASTER_'+code){
                closeBlueprintPage();
            }
            const attempt = ++deviceLoginAttempt;
            if (!window.isAdminLoggedIn) {
                window.activeMasterSession = { ...keyObj, role: 'master' };
                window.isSessionUnlocked = false;
                window.isMasterEditorMode = false;
                lockSiteUI();
                try {
                    if(isSubscriptionExpired(keyObj)){updateSubscriptionGate();return;}
                    if (!manualDeviceLogin && localStorage.getItem('siha_device_reentry_' + code)) {
                        const error = document.getElementById('access-code-error');
                        if (error) { error.textContent = window.MASTER_DEVICE_SESSIONS?.[code]?.blocked ? 'Аккаунт заблокирован. Обратитесь к администратору.' : 'После разблокировки войдите вручную на выбранном устройстве.'; error.classList.remove('hidden'); }
                        return;
                    }
                    if (!window.cloudSync?.claimMasterDevice) throw new Error('Для проверки устройства нужен интернет');
                    const storedDeviceId=localStorage.getItem('siha_device_id_v1');
                    const deviceId=storedDeviceId||(navigator.locks
                        ?await accessWithDeadline(navigator.locks.request('siha-device-id',getMasterDeviceId),1500)
                        :getMasterDeviceId());
                    if(attempt!==deviceLoginAttempt||window.isAdminLoggedIn)return;
                    const knownDevice=window.MASTER_DEVICE_SESSIONS?.[code];
                    let record;
                    if (navigator.onLine === false) {
                        record = JSON.parse(localStorage.getItem('siha_device_verified_' + code) || 'null');
                        if (!record || record.deviceId !== deviceId || record.blocked) throw new Error('Для первого входа нужен интернет');
                    } else {
                        record = await accessWithDeadline(
                            window.cloudSync.claimMasterDevice(code,deviceId,manualDeviceLogin),8000
                        );
                    }
                    if(attempt!==deviceLoginAttempt||window.isAdminLoggedIn||String(window.activeMasterSession?.code||'').trim().toUpperCase()!==code)return;
                    if(!record)throw new Error('Войдите вручную по PIN, чтобы подтвердить устройство.');
                    const latestDevice=window.MASTER_DEVICE_SESSIONS?.[code];
                    if(latestDevice?.blocked&&latestDevice.blockedAt!==knownDevice?.blockedAt&&!record.blocked){
                        enforceMasterDeviceBlock();return;
                    }
                    window.MASTER_DEVICE_SESSIONS = { ...window.MASTER_DEVICE_SESSIONS, [code]: record };
                    if (enforceMasterDeviceBlock()) return;
                    localStorage.setItem('siha_device_verified_' + code, JSON.stringify(record));
                    localStorage.removeItem('siha_device_reentry_' + code);
                } catch (e) {
                    if (attempt !== deviceLoginAttempt) return;
                    const error = document.getElementById('access-code-error');
                    if (error) {
                        error.textContent=e.name==='AccessTimeout'
                            ?'База не ответила вовремя. Повторите вход с этого устройства.'
                            :e.message==='Войдите вручную по PIN, чтобы подтвердить устройство.'
                                ?e.message:'Не удалось подтвердить устройство. Проверьте подключение и повторите вход.';
                        error.classList.remove('hidden');
                    }
                    return;
                }
            }
            window.activeMasterSession = { ...keyObj,...window.activeMasterSession,role:'master' };
            if (!updateSubscriptionGate()) return;
            saveAuthCodeToCache(code);
            document.getElementById('access-code-error')?.classList.add('hidden');
            // A renewed session may still have the PIN gate underneath the expired screen.
            unlockSiteUI();
            window.subscriptionExpiredCode = null;
            window.isSessionUnlocked = true;
            updateLogoutButtonVisibility();
            window.isMasterEditorMode = true;
            updateMasterPaymentButtonUI();
            refreshPricesForSessionAndUi();
            if (window.cloudSync && window.cloudSync.enabled && window.cloudSync.loadMasterPrices) {
                window.cloudSync.loadMasterPrices(keyObj.code);
            }
            if (window.cloudSync && window.cloudSync.enabled && window.cloudSync.loadMasterBlueprints) {
                window.cloudSync.loadMasterBlueprints(keyObj.code);
            }
            calculateTotal();
        }

        function initAccessControl() {
            const params = new URLSearchParams(window.location.search);
            const urlKey = (params.get('key') || params.get('code') || '').trim().toUpperCase();
            const savedCode = getSavedCachedAccessCode();
            const candidateCode = urlKey || savedCode;

            if (candidateCode) {
                // Проверяем, не PIN ли это администратора
                if (candidateCode === getStoredAdminPin().toUpperCase()) {
                    window.isAdminLoggedIn = true;
                    window.isMasterEditorMode = false;
                    window.isSessionUnlocked = true;
                    unlockSiteUI();
                    updateHeaderRoleUI();
                    updateLogoutButtonVisibility();
                    return;
                }

                // Ищем мастера по PIN-коду
                const found = window.ALLOWED_ACCESS_KEYS.find(k => k.code.toUpperCase() === candidateCode);
                if (found) {
                    applyUserAccessProfile(found);
                    return;
                }
            }

            if (window.isAccessRestricted && !window.isAdminLoggedIn) {
                window.isSessionUnlocked = false;
                lockSiteUI();
            } else {
                unlockSiteUI();
            }
        }

        let pinCheckInProgress=false;
        function resetLoginCache(){
            if(pinCheckInProgress||window.isSessionUnlocked)return;
            try{
                localStorage.removeItem(STORAGE_KEY_AUTH_CODE);
                localStorage.removeItem(STORAGE_KEY_ALLOWED_KEYS);
            }catch(error){
                showToast('Не удалось сбросить кэш входа.');
                return;
            }
            if(!window.cloudSync?.liveConnected)window.ALLOWED_ACCESS_KEYS=loadKeysListFromCache();
            deviceLoginAttempt++;
            pendingDeviceLogin=null;
            window.activeMasterSession=null;
            const input=document.getElementById('access-code-input');
            if(input)input.value='';
            document.getElementById('access-code-error')?.classList.add('hidden');
            showToast('Кэш входа сброшен.');
        }

        async function runPinCheck(e,check){
            e?.preventDefault();
            if(pinCheckInProgress)return;
            pinCheckInProgress=true;
            const form=e?.currentTarget;
            const button=form?.querySelector?.('button[type="submit"]');
            const cacheReset=form?.id==='access-gate-form'?document.getElementById('access-cache-reset'):null;
            const wasDisabled=button?.disabled??false;
            if(button)button.disabled=true;
            if(cacheReset)cacheReset.disabled=true;
            form?.setAttribute?.('aria-busy','true');
            try{await check();}
            catch(error){
                const message=form?.querySelector?.('[role="alert"]');
                if(message){
                    message.textContent='Не удалось выполнить вход. Попробуйте ещё раз.';
                    message.classList.remove('hidden');
                }
                console.warn('Не удалось выполнить вход:',error);
            }
            finally{
                pinCheckInProgress=false;
                if(button)button.disabled=wasDisabled;
                if(cacheReset)cacheReset.disabled=false;
                form?.removeAttribute?.('aria-busy');
            }
        }

        function verifyAccessCode(e){
            return runPinCheck(e,verifyAccessCodeEntry);
        }
        async function verifyAccessCodeEntry() {
            const input = document.getElementById('access-code-input');
            const errorEl = document.getElementById('access-code-error');
            errorEl?.classList.add('hidden');
            const code = (input ? input.value : '').trim().toUpperCase();
            if(!code){
                if(errorEl){errorEl.textContent='Введите PIN-код.';errorEl.classList.remove('hidden');}
                return;
            }

            // 1. Вход по PIN-коду администратора
            if (code === getStoredAdminPin().toUpperCase()) {
                if(window.activeMasterSession)closeBlueprintPage();
                if (errorEl) errorEl.classList.add('hidden');
                saveAuthCodeToCache(code);
                window.isAdminLoggedIn = true;
                window.isMasterEditorMode = false;
                window.isSessionUnlocked = true;
                window.activeMasterSession = null;
                updateSubscriptionGate();
                unlockSiteUI();
                updateMasterPaymentButtonUI();
                updateLogoutButtonVisibility();
                refreshPricesForSessionAndUi();
                showToast('Вы вошли как Администратор');
                return;
            }

            // Дождаться серверного списка: локальный кэш может ещё не содержать новый PIN.
            const connected = await waitForCloudAccessKeys(true);
            if (input && (input.value || '').trim().toUpperCase() !== code) return;
            const found = window.ALLOWED_ACCESS_KEYS.find(k => k.code.toUpperCase() === code);
            if (!connected && !found) {
                if (errorEl) { errorEl.textContent = 'Не удалось проверить PIN. Проверьте подключение к интернету и попробуйте снова.'; errorEl.classList.remove('hidden'); }
                return;
            }
            // 2. Вход по PIN-коду мастера
            if (found) {
                window.isAdminLoggedIn = false;
                await applyUserAccessProfile(found,true);
                updateLogoutButtonVisibility();
                if (!window.isSessionUnlocked) return;
                showToast(`Добро пожаловать, ${found.owner}! Загружены ваши личные цены.`);
            } else {
                if (errorEl) { errorEl.textContent = 'Неверный или заблокированный PIN-код доступа'; errorEl.classList.remove('hidden'); }
            }
        }

        function lockSiteSession() {
            closeBlueprintPage();
            deviceLoginAttempt++;
            pendingDeviceLogin=null;
            clearSavedAuthCache();
            window.activeMasterSession = null;
            window.isSessionUnlocked = false;
            window.isAdminLoggedIn = false;
            window.isMasterEditorMode = false;
            window.MASTER_PRICES_MAP = {};
            window.BLUEPRINTS_MAP = {};
            blueprintDraftOwner=null;
            resetBlueprintWorkspace();

            const accessInput = document.getElementById('access-code-input');
            if (accessInput) accessInput.value = '';
            const adminPinInput = document.getElementById('admin-pin-input');
            if (adminPinInput) adminPinInput.value = '';

            if (typeof closeAdminModal === 'function') closeAdminModal();
            updateMasterPaymentButtonUI();
            updateLogoutButtonVisibility();
            refreshPricesForSessionAndUi();
            lockSiteUI();
        }

        function updateLogoutButtonVisibility() {
            const logoutBtn = document.getElementById('header-logout-btn');
            if (!logoutBtn) return;
            if (window.isSessionUnlocked || window.isAdminLoggedIn) {
                logoutBtn.classList.remove('hidden');
            } else {
                logoutBtn.classList.add('hidden');
            }
        }

        function toggleAccessRestriction(enabled) {
            window.isAccessRestricted = Boolean(enabled);
            try {
                localStorage.setItem('decarat_access_locked_v1', String(window.isAccessRestricted));
            } catch (e) {}
            updateLogoutButtonVisibility();
            if (!window.isAccessRestricted) {
                unlockSiteUI();
            }
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast(window.isAccessRestricted ? 'Закрытый доступ по PIN-коду включён' : 'Свободный доступ к сайту открыт');
        }

        let creatingAccessKey = false;
        async function createNewAccessKey() {
            if (creatingAccessKey) return;
            creatingAccessKey = true;
            try {
                const connected = await waitForCloudAccessKeys();
                if (!connected) { showToast('База недоступна: новый доступ не создан. Проверьте подключение и повторите.'); return; }
            const ownerInp = document.getElementById('new-key-owner');
            const codeInp = document.getElementById('new-key-code');

            const owner = (ownerInp ? ownerInp.value : '').trim() || 'Новый мастер';
            const rawCode = (codeInp ? codeInp.value : '').trim().toUpperCase().replace(/\s+/g, '-');
            const code = rawCode || `M${Math.floor(1000 + Math.random() * 9000)}`;

            if (code === getStoredAdminPin().toUpperCase() || window.ALLOWED_ACCESS_KEYS.some(k => k.code.toUpperCase() === code)) {
                showToast('Этот PIN-код уже занят');
                return;
            }

            const term = document.getElementById('new-key-subscription')?.value || '30d';
            const duration = SUBSCRIPTION_DURATIONS[term] || SUBSCRIPTION_DURATIONS['30d'];
            window.ALLOWED_ACCESS_KEYS.push({ code, owner, role: 'master', discount: 0, subscriptionExpiresAt: Date.now() + duration });
            saveKeysListToCache();
            renderAccessKeysList();
            updateAdminSidebarCounts();
            // Дождаться подтверждения сервера; при задержке сохранить локальную запись и сообщить об этом.
            const saved = await Promise.race([window.cloudSync.saveAll(), new Promise(resolve => setTimeout(() => resolve(null), 12000))]);
            if (ownerInp) ownerInp.value = '';
            if (codeInp) codeInp.value = '';
            if (saved === true) showToast(`PIN-код «${code}» для мастера ${owner} сохранён в базе`);
            else showToast(`PIN-код «${code}» создан локально, но запись в базе не подтверждена`);
            } finally { creatingAccessKey = false; }
        }

        async function deleteAccessKey(code) {
            if (window.ALLOWED_ACCESS_KEYS.length <= 1) { showToast('Должен оставаться хотя бы один PIN-код доступа'); return; }
            if (!window.cloudSync?.enabled || typeof window.cloudSync.saveAccessKeys !== 'function') { showToast('Не удалось удалить доступ: нет подключения к базе'); return; }
            const keys = window.ALLOWED_ACCESS_KEYS.filter(k => k.code !== code).map(k => ({ ...k }));
            try {
                await window.cloudSync.saveAccessKeys(keys);
                window.ALLOWED_ACCESS_KEYS = keys;
                saveKeysListToCache(); renderAccessKeysList(); updateAdminSidebarCounts();
                showToast('Доступ удалён из базы');
            } catch (error) {
                console.error('Ошибка удаления доступа:', error);
                showToast('Не удалось удалить доступ из базы');
            }
        }

        function copyInviteLink(code) {
            const baseUrl = window.location.href.split('?')[0].split('#')[0];
            const inviteUrl = `${baseUrl}?key=${encodeURIComponent(code)}`;
            const temp = document.createElement('textarea');
            temp.value = inviteUrl;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            showToast(`Ссылка входа для ${code} скопирована!`);
        }

        function renderAccessKeysList() {
            const container = document.getElementById('admin-keys-list');
            if (!container) return;

            const filter = document.getElementById('admin-key-filter')?.value || 'all';
            const deviceBlocked = item => Boolean(window.MASTER_DEVICE_SESSIONS?.[String(item.code).trim().toUpperCase()]?.blocked);
            const entries = window.ALLOWED_ACCESS_KEYS.map((item, index) => ({ item, index })).filter(({item}) => filter === 'all' || (filter === 'blocked' ? isSubscriptionExpired(item) || deviceBlocked(item) : !isSubscriptionExpired(item) && !deviceBlocked(item)));
            if (!entries.length) { container.innerHTML = '<div class="siha-keys-empty">В этой категории пока нет мастеров.</div>'; return; }
            container.innerHTML = entries.map(({item, index}) => {
                const expires = item.subscriptionExpiresAt == null ? null : Number(item.subscriptionExpiresAt);
                const status = expires === null ? 'Срок не задан (действующий доступ)' : isSubscriptionExpired(item) ? 'Подписка закончилась' : 'Действует до: ' + new Date(expires).toLocaleString('ru-RU');
                return `
                    <div class="admin-item-card siha-key-card flex flex-wrap items-center justify-between gap-4">
                        <div class="min-w-0 flex-1 space-y-1">
                            ${deviceBlocked(item) ? `<div class="text-rose-600 text-xs font-bold">Заблокирован: попытка входа с другого устройства. ${new Date(window.MASTER_DEVICE_SESSIONS[String(item.code).trim().toUpperCase()].blockedAt).toLocaleString('ru-RU')}</div><button type="button" onclick="unblockMasterDevice(${index})" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Разблокировать</button>` : ''}
                            <span class="siha-key-name text-xs sm:text-sm font-bold text-stone-900 block truncate">${item.owner} <span class="siha-key-badge ${isSubscriptionExpired(item) || deviceBlocked(item) ? 'is-blocked' : 'is-active'}">${isSubscriptionExpired(item) || deviceBlocked(item) ? 'Заблокирован' : 'Активен'}</span></span>
                            <span class="text-xs font-mono font-bold text-emerald-800 block">PIN: ${item.code}</span>
                            <span class="text-xs font-bold ${isSubscriptionExpired(item) ? 'text-rose-600' : 'text-stone-600'} block">${status}</span>
                            <div class="flex flex-wrap items-center gap-2 pt-2">
                                <select id="subscription-term-${index}" aria-label="Срок подписки для ${item.owner}" class="admin-input-sm"><option value="30d">30 дней</option><option value="7d">7 дней</option><option value="90d">90 дней</option><option value="365d">365 дней</option><option value="1m">1 минута — тест</option></select>
                                <button type="button" onclick="setMasterSubscription(${index})" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Назначить срок</button>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 shrink-0">
                            <button type="button" onclick="copyInviteLink('${item.code}')" class="px-3 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700 transition whitespace-nowrap">
                                Ссылка
                            </button>
                            <button type="button" onclick="openAdminEditModal('key', '', '${item.code}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center transition" title="Редактировать доступ">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                            </button>
                            <button type="button" onclick="deleteAccessKey('${item.code}')" class="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center transition" title="Удалить доступ">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // ================= МОДАЛЬНОЕ ОКНО И ВКЛАДКИ РЕДАКТОРА ЦЕН (АДМИН + МАСТЕР) =================
        function configureDashboardRoleVisibility() {
            const isMasterOnly = !window.isAdminLoggedIn && window.isMasterEditorMode && window.activeMasterSession;
            
            document.querySelectorAll('.admin-only-el').forEach(el => {
                if (isMasterOnly) {
                    el.classList.add('hidden');
                } else {
                    el.classList.remove('hidden');
                }
            });

            const banner = document.getElementById('master-personal-prices-banner');
            const titleEl = document.getElementById('dashboard-header-title');
            const badgeEl = document.getElementById('dashboard-role-badge');
            const subEl = document.getElementById('dashboard-header-subtitle');

            if (isMasterOnly) {
                if (banner) banner.classList.remove('hidden');
                const bannerTitle = document.getElementById('master-banner-title');
                if (bannerTitle) bannerTitle.textContent = `Персональный прайс-лист: ${window.activeMasterSession.owner}`;
                if (titleEl) titleEl.textContent = `Настройка цен — ${window.activeMasterSession.owner}`;
                if (badgeEl) badgeEl.textContent = 'МАСТЕР';
                if (subEl) subEl.textContent = 'Ваши индивидуальные цены на полотна, светильники, профили и услуги';
            } else {
                if (banner) banner.classList.add('hidden');
                if (titleEl) titleEl.textContent = 'Панель управления SIHA';
                if (badgeEl) badgeEl.textContent = 'АДМИН';
                if (subEl) subEl.textContent = 'Общий базовый каталог полотен, светильники, прайс-лист и PIN-коды мастеров';
            }
        }

        function openAdminModal() {
            const modal = document.getElementById('admin-modal');
            const authView = document.getElementById('admin-auth-view');
            const dashView = document.getElementById('admin-dashboard-view');
            if (!modal) return;

            modal.classList.remove('hidden');
            modal.style.display = 'flex';

            // Если уже авторизован Админ или Мастер — открываем сразу их панель
            if (window.isAdminLoggedIn || (window.isMasterEditorMode && window.activeMasterSession)) {
                if (authView) authView.classList.add('hidden');
                if (dashView) dashView.classList.remove('hidden');
                configureDashboardRoleVisibility();
                switchAdminTab('fabrics');
                refreshAdminDashboardData();
            } else {
                if (authView) authView.classList.remove('hidden');
                if (dashView) dashView.classList.add('hidden');
                const pinInp = document.getElementById('admin-pin-input');
                if (pinInp) {
                    pinInp.value = '';
                    setTimeout(() => pinInp.focus(), 50);
                }
            }
        }

        function closeAdminModal() {
            const modal = document.getElementById('admin-modal');
            if (!modal) return;
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }

        function handleAdminLogin(e){
            return runPinCheck(e,handleAdminLoginEntry);
        }
        async function handleAdminLoginEntry() {
            const pinInp = document.getElementById('admin-pin-input');
            const errEl = document.getElementById('admin-pin-error');
            errEl?.classList.add('hidden');
            const entered = (pinInp ? pinInp.value : '').trim().toUpperCase();

            // 1. Проверка PIN-кода администратора
            if (entered === getStoredAdminPin().toUpperCase()) {
                if(window.activeMasterSession)closeBlueprintPage();
                window.isAdminLoggedIn = true;
                window.isMasterEditorMode = false;
                window.isSessionUnlocked = true;
                window.activeMasterSession = null;
                updateSubscriptionGate();
                saveAuthCodeToCache(entered);
                if (errEl) errEl.classList.add('hidden');
                unlockSiteUI();
                updateMasterPaymentButtonUI();
                updateLogoutButtonVisibility();
                refreshPricesForSessionAndUi();

                document.getElementById('admin-auth-view').classList.add('hidden');
                document.getElementById('admin-dashboard-view').classList.remove('hidden');
                configureDashboardRoleVisibility();
                switchAdminTab('fabrics');
                refreshAdminDashboardData();
                showToast('Вы вошли в панель управления администратора!');
                return;
            }

            // 2. Проверка PIN-кода мастера после загрузки актуального списка.
            const connected = await waitForCloudAccessKeys(true);
            if (pinInp && (pinInp.value || '').trim().toUpperCase() !== entered) return;
            const foundMaster = window.ALLOWED_ACCESS_KEYS.find(k => k.code.toUpperCase() === entered);
            if (!connected && !foundMaster) {
                if (errEl) { errEl.textContent = 'База недоступна. Проверьте подключение и повторите.'; errEl.classList.remove('hidden'); }
                return;
            }
            if (errEl) errEl.textContent = 'Неверный пин-код';
            if (foundMaster && isSubscriptionExpired(foundMaster)) {
                if (errEl) errEl.classList.add('hidden');
                window.isAdminLoggedIn = false;
                saveAuthCodeToCache(foundMaster.code);
                window.activeMasterSession = { ...foundMaster, role: 'master' };
                updateSubscriptionGate();
                return;
            }
            if (foundMaster) {
                window.isAdminLoggedIn = false;
                await applyUserAccessProfile(foundMaster,true);
                if (!window.isSessionUnlocked) {
                    const error=document.getElementById('access-code-error');
                    if(errEl){
                        errEl.textContent=error&&!error.classList.contains('hidden')&&error.textContent||'Не удалось подтвердить устройство.';
                        errEl.classList.remove('hidden');
                    }
                    return;
                }
                if(errEl)errEl.classList.add('hidden');
                updateLogoutButtonVisibility();

                document.getElementById('admin-auth-view').classList.add('hidden');
                document.getElementById('admin-dashboard-view').classList.remove('hidden');
                configureDashboardRoleVisibility();
                switchAdminTab('fabrics');
                refreshAdminDashboardData();
                showToast(`Открыт персональный редактор цен для мастера: ${foundMaster.owner}`);
                return;
            }

            if (errEl) errEl.classList.remove('hidden');
        }

        function updateAdminPinCode() {
            const newPinEl = document.getElementById('admin-new-pin-input');
            const confirmPinEl = document.getElementById('admin-confirm-pin-input');
            const newPin = (newPinEl ? newPinEl.value : '').trim();
            const confirmPin = (confirmPinEl ? confirmPinEl.value : '').trim();

            if (!newPin || newPin.length < 4) {
                showToast('PIN-код должен содержать минимум 4 символа');
                if (newPinEl) newPinEl.focus();
                return;
            }
            if (newPin !== confirmPin) {
                showToast('Введенные PIN-коды не совпадают');
                if (confirmPinEl) confirmPinEl.focus();
                return;
            }

            saveStoredAdminPin(newPin);
            if (newPinEl) newPinEl.value = '';
            if (confirmPinEl) confirmPinEl.value = '';
            showToast('PIN-код администратора успешно обновлён и сохранён в БД');
        }

        function refreshAdminDashboardData() {
            const lockCheckbox = document.getElementById('toggle-access-lock');
            if (lockCheckbox) lockCheckbox.checked = Boolean(window.isAccessRestricted);
            renderAdminFabricsList();
            renderAdminLampsList();
            renderAdminWorksList();
            populateAdminForm();
            renderAccessKeysList();
            updateAdminSidebarCounts();
        }

        function updateAdminSidebarCounts() {
            const fEl = document.getElementById('nav-count-fabrics');
            const lEl = document.getElementById('nav-count-lamps');
            const kEl = document.getElementById('nav-count-keys');

            if (fEl) fEl.textContent = `${FABRICS_LIST.length} поз.`;
            if (lEl) {
                const totalLamps = ['gx53', 'tube', 'track'].reduce((sum, k) => sum + (LAMP_VARIANTS_CATALOG[k]?.items?.length || 0), 0);
                lEl.textContent = `${totalLamps} мод.`;
            }
            if (kEl) kEl.textContent = `${window.ALLOWED_ACCESS_KEYS.length} шт.`;
            const wEl = document.getElementById('nav-count-works');
            if (wEl) wEl.textContent = `${READY_WORKS_LIST.length} фото`;
        }

        function switchAdminTab(tabKey) {
            const sectionCopy = {
                fabrics: ['Полотна', 'Управляйте ассортиментом и стоимостью материалов.'],
                lamps: ['Светильники', 'Добавляйте модели и настраивайте цены на освещение.'],
                works: ['Выполненные работы', 'Добавляйте фотографии готовых потолков для портфолио.'],
                prices: ['Профили и услуги', 'Изменяйте стоимость профилей, линий и дополнительных работ.'],
                access: ['Доступ и подписки', 'Создавайте доступ мастерам и управляйте сроками подписки.'],
                security: ['Безопасность', 'Изменяйте PIN-код администратора.']
            };
            const section = sectionCopy[tabKey];
            const title = document.getElementById('siha-admin-section-title');
            const description = document.getElementById('siha-admin-section-desc');
            if (section && title) title.textContent = section[0];
            if (section && description) description.textContent = section[1];
            ['fabrics', 'lamps', 'works', 'prices', 'access', 'security'].forEach(key => {
                const btn = document.getElementById(`tab-btn-${key}`);
                const panel = document.getElementById(`admin-tab-${key}`);
                if (btn) {
                    if (key === tabKey) btn.classList.add('is-active');
                    else btn.classList.remove('is-active');
                }
                if (panel) {
                    if (key === tabKey) panel.classList.remove('hidden');
                    else panel.classList.add('hidden');
                }
            });
        }

        function handleAdminImageFileUpload(inputEl, targetUrlInputId, onUploadedCallback) {
            const file = inputEl && inputEl.files && inputEl.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function (ev) {
                const imgObj = new Image();
                imgObj.onload = function () {
                    const maxSide = 640;
                    let w = imgObj.width;
                    let h = imgObj.height;
                    if (w > maxSide || h > maxSide) {
                        if (w > h) {
                            h = Math.round((h * maxSide) / w);
                            w = maxSide;
                        } else {
                            w = Math.round((w * maxSide) / h);
                            h = maxSide;
                        }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#f5f5f4';
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(imgObj, 0, 0, w, h);
                    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

                    if (targetUrlInputId) {
                        const targetInp = document.getElementById(targetUrlInputId);
                        if (targetInp) targetInp.value = compressedDataUrl;
                    }
                    if (typeof onUploadedCallback === 'function') {
                        onUploadedCallback(compressedDataUrl);
                    }
                    inputEl.value = '';
                    showToast('Фотография загружена');
                };
                imgObj.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        }

        function addNewFabricFromAdmin() {
            const nameInput = document.getElementById('new-fabric-name');
            const priceInput = document.getElementById('new-fabric-price');
            const descInput = document.getElementById('new-fabric-desc');
            const imgInput = document.getElementById('new-fabric-img');

            const name = (nameInput ? nameInput.value : '').trim();
            const badge = '';
            const price = parseInt(priceInput ? priceInput.value : '0', 10);
            const desc = (descInput ? descInput.value : '').trim() || 'Премиальное полотно для натяжного потолка';
            const img = (imgInput ? imgInput.value : '').trim();

            if (!name) {
                showToast('Введите название нового полотна');
                if (nameInput) nameInput.focus();
                return;
            }
            if (isNaN(price) || price <= 0) {
                showToast('Укажите корректную цену за м²');
                if (priceInput) priceInput.focus();
                return;
            }

            const newId = `fabric_custom_${Date.now()}`;
            const newItem = {
                id: newId,
                name,
                shortName: name,
                desc,
                price,
                badge,
                img,
                placeholderTitle: name,
                placeholderStyle: 'bg-stone-100 text-stone-600'
            };

            persistCurrentPriceChangeToDb((bucket, isMaster) => {
                if (isMaster) {
                    if (!BASE_SHARED_FABRICS.some(f => f.id === newId)) {
                        BASE_SHARED_FABRICS.push({ ...newItem });
                    }
                    if (!BASE_SHARED_PRICES.fabrics[newId]) {
                        BASE_SHARED_PRICES.fabrics[newId] = { name, price };
                    }
                    bucket.fabrics[newId] = price;
                } else {
                    FABRICS_LIST.push(newItem);
                    window.PRICES.fabrics[newId] = { name, price };
                }
            });

            renderFabricsGrid();
            renderAdminFabricsList();
            updateAdminSidebarCounts();
            calculateTotal();
            updateHeroQuickPrice();

            if (nameInput) nameInput.value = '';
            if (priceInput) priceInput.value = '';
            if (descInput) descInput.value = '';
            if (imgInput) imgInput.value = '';

            showToast(`Полотно «${name}» добавлено в каталог`);
        }

        function deleteFabricFromAdmin(fabricId) {
            if (FABRICS_LIST.length <= 1) {
                showToast('В каталоге должно оставаться хотя бы одно полотно');
                return;
            }

            const target = FABRICS_LIST.find(f => f.id === fabricId);
            FABRICS_LIST = FABRICS_LIST.filter(f => f.id !== fabricId);
            window.FABRICS_LIST = FABRICS_LIST;
            BASE_SHARED_FABRICS = BASE_SHARED_FABRICS.filter(f => f.id !== fabricId);
            delete window.PRICES.fabrics[fabricId];
            if (BASE_SHARED_PRICES.fabrics) delete BASE_SHARED_PRICES.fabrics[fabricId];

            if (calcState.fabricKey === fabricId && FABRICS_LIST[0]) {
                calcState.fabricKey = FABRICS_LIST[0].id;
            }

            saveFabricsCatalogToCache();
            renderFabricsGrid();
            renderAdminFabricsList();
            updateAdminSidebarCounts();
            calculateTotal();
            updateHeroQuickPrice();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast(`Полотно «${target ? target.name : ''}» удалено`);
        }

        function resetFabricsCatalogToDefault() {
            const masterId = getCurrentMasterKeyId();
            if (masterId) {
                persistCurrentPriceChangeToDb(bucket=>{bucket.fabrics={};},false,['fabrics']);
                renderFabricsGrid();
                renderAdminFabricsList();
                calculateTotal();
                updateHeroQuickPrice();
                showToast('Ваши цены на полотна сброшены к базовым');
                return;
            }

            FABRICS_LIST = JSON.parse(JSON.stringify(DEFAULT_FABRICS_LIST));
            window.FABRICS_LIST = FABRICS_LIST;
            BASE_SHARED_FABRICS = JSON.parse(JSON.stringify(DEFAULT_FABRICS_LIST));
            FABRICS_LIST.forEach(f => {
                window.PRICES.fabrics[f.id] = { name: f.shortName || f.name, price: f.price };
                BASE_SHARED_PRICES.fabrics[f.id] = { name: f.shortName || f.name, price: f.price };
            });
            if (!FABRICS_LIST.some(f => f.id === calcState.fabricKey) && FABRICS_LIST[0]) {
                calcState.fabricKey = FABRICS_LIST[0].id;
            }

            saveFabricsCatalogToCache();
            renderFabricsGrid();
            renderAdminFabricsList();
            updateAdminSidebarCounts();
            calculateTotal();
            updateHeroQuickPrice();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast('Полотна восстановлены к стандартным');
        }

        function renderAdminFabricsList() {
            const container = document.getElementById('admin-fabrics-list');
            if (!container) return;
            const isMasterMode = Boolean(getCurrentMasterKeyId());

            container.innerHTML = FABRICS_LIST.map(item => {
                const thumbHtml = item.img
                    ? `<img src="${item.img}" alt="${item.name}" onerror="this.onerror=null;this.src=LAMP_FALLBACK_SVG" class="w-12 h-12 rounded-xl object-cover bg-stone-100 border border-stone-200 shrink-0">`
                    : `<div class="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-[10px] font-bold text-stone-400 text-center px-1 shrink-0">Нет фото</div>`;

                const deleteBtn = !isMasterMode ? `
                    <button type="button" onclick="deleteFabricFromAdmin('${item.id}')" class="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center transition" title="Удалить полотно">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                ` : '';

                return `
                    <div class="admin-item-card flex flex-wrap items-center justify-between gap-4">
                        <div class="flex items-center gap-4 min-w-0 flex-1 pr-2">
                            ${thumbHtml}
                            <div class="min-w-0 space-y-1.5 py-0.5">
                                <span class="text-xs sm:text-sm font-bold text-stone-900 block truncate leading-snug">${item.name}</span>
                                <span class="text-[11px] text-stone-500 block truncate leading-relaxed">${item.desc || ''}</span>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-4 shrink-0">
                            <div class="flex items-center justify-center bg-stone-50 border border-stone-200 rounded-xl px-3.5 h-9">
                                <span class="text-xs font-extrabold text-stone-900 whitespace-nowrap">${Number(item.price).toLocaleString('ru-RU')} ₽/м²</span>
                            </div>
                            <div class="flex items-center gap-3">
                                <button type="button" onclick="openAdminEditModal('fabric', '', '${item.id}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center transition" title="Редактировать полотно" aria-label="Редактировать полотно">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                ${deleteBtn}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function renderAdminLampsList() {
            const container = document.getElementById('admin-lamps-list');
            if (!container) return;
            const isMasterMode = Boolean(getCurrentMasterKeyId());

            const categories = [
                { key: 'gx53', title: 'Встраиваемые споты GX53' },
                { key: 'tube', title: 'Цилиндрические тубусы' },
                { key: 'track', title: 'Магнитные трековые системы' }
            ];

            container.innerHTML = categories.map(catMeta => {
                const items = LAMP_VARIANTS_CATALOG[catMeta.key]?.items || [];
                const rowsHtml = items.map(item => {
                    const deleteBtn = !isMasterMode ? `
                        <button type="button" onclick="deleteLampVariantFromAdmin('${catMeta.key}', '${item.id}')" class="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center transition" title="Удалить светильник">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    ` : '';

                    return `
                        <div class="admin-item-card flex flex-wrap items-center justify-between gap-4">
                            <div class="flex items-center gap-4 min-w-0 flex-1 pr-2">
                                <img src="${item.img}" alt="${item.name}" onerror="this.onerror=null;this.src=LAMP_FALLBACK_SVG" class="w-12 h-12 rounded-xl object-cover bg-stone-100 border border-stone-200 shrink-0">
                                <div class="min-w-0 space-y-1.5 py-0.5">
                                    <span class="text-xs sm:text-sm font-bold text-stone-900 block truncate leading-snug">${item.name}</span>
                                    <span class="text-[11px] text-stone-500 block truncate leading-relaxed">${item.desc}</span>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-4 shrink-0">
                                <div class="flex items-center justify-center bg-stone-50 border border-stone-200 rounded-xl px-3.5 h-9">
                                    <span class="text-xs font-extrabold text-stone-900 whitespace-nowrap">${Number(item.price).toLocaleString('ru-RU')} ₽/${item.unit}</span>
                                </div>
                                <div class="flex items-center gap-3">
                                    <button type="button" onclick="openAdminEditModal('lamp', '${catMeta.key}', '${item.id}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center transition" title="Изменить цену" aria-label="Изменить цену">
                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                    </button>
                                    ${deleteBtn}
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');

                return `
                    <div class="space-y-3">
                        <div class="flex items-center justify-between px-1">
                            <span class="text-xs font-extrabold uppercase tracking-wider text-emerald-800">${catMeta.title}</span>
                            <span class="text-[11px] font-semibold text-stone-400">${items.length} шт.</span>
                        </div>
                        <div class="space-y-4">${rowsHtml}</div>
                    </div>
                `;
            }).join('');
        }

        let currentEditModalImg = '';

        function renderEditModalPhotoPreview() {
            const previewBox = document.getElementById('edit-item-photo-preview');
            const removeBtn = document.getElementById('edit-item-remove-photo-btn');
            if (!previewBox) return;

            if (currentEditModalImg) {
                previewBox.innerHTML = `<img src="${currentEditModalImg}" alt="Фото" onerror="this.onerror=null;this.src=LAMP_FALLBACK_SVG" class="w-full h-full object-cover">`;
                if (removeBtn) removeBtn.classList.remove('hidden');
            } else {
                previewBox.innerHTML = `<span class="text-[9px] font-bold text-stone-400 text-center px-1">Нет фото</span>`;
                if (removeBtn) removeBtn.classList.add('hidden');
            }
        }

        function handleEditModalFileUpload(inputEl) {
            handleAdminImageFileUpload(inputEl, null, (dataUrl) => {
                currentEditModalImg = dataUrl;
                renderEditModalPhotoPreview();
            });
        }

        function clearEditModalPhoto() {
            currentEditModalImg = '';
            renderEditModalPhotoPreview();
        }

        function openAdminEditModal(itemType, catKey, itemId) {
            const modal = document.getElementById('admin-edit-item-modal');
            if (!modal) return;

            const isMasterMode = Boolean(getCurrentMasterKeyId());

            document.getElementById('edit-item-type').value = itemType;
            document.getElementById('edit-item-cat').value = catKey || '';
            document.getElementById('edit-item-id').value = itemId;

            const nameLabel = document.getElementById('edit-item-name-label');
            const nameInput = document.getElementById('edit-item-name');
            const descLabel = document.getElementById('edit-item-desc-label');
            const descWrap = descLabel ? descLabel.parentElement : null;
            const unitWrap = document.getElementById('edit-item-unit-wrap');
            const serviceUnitWrap = document.getElementById('edit-item-service-unit-wrap');
            const photoBox = document.getElementById('edit-item-photo-box');
            const priceRow = document.getElementById('edit-item-price-row');
            const priceLabel = document.getElementById('edit-item-price-label');
            const priceInput = document.getElementById('edit-item-price');
            const codeInput = document.getElementById('edit-item-desc');

            priceInput.disabled = false;
            priceInput.step = '10';
            priceInput.max = '';
            nameInput.disabled = isMasterMode && itemType !== 'key';
            codeInput.disabled = isMasterMode && itemType !== 'key';
            codeInput.classList.remove('uppercase', 'font-mono');
            if (descWrap) descWrap.classList.remove('hidden');
            if (priceRow) priceRow.classList.remove('hidden');
            if (serviceUnitWrap) serviceUnitWrap.classList.add('hidden');

            if (itemType === 'fabric') {
                const item = FABRICS_LIST.find(f => f.id === itemId);
                if (!item) return;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на полотно' : 'Каталог полотен';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать полотно';
                if (nameLabel) nameLabel.textContent = 'Название полотна';
                if (descLabel) descLabel.textContent = 'Краткое описание';
                nameInput.value = item.name || '';
                codeInput.value = item.desc || '';
                priceInput.value = item.price || 0;
                if (priceLabel) priceLabel.textContent = isMasterMode ? 'Ваша цена (₽ / м²)' : 'Цена (₽ / м²)';
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) {
                    if (isMasterMode) photoBox.classList.add('hidden');
                    else photoBox.classList.remove('hidden');
                }

                currentEditModalImg = item.img || '';
                renderEditModalPhotoPreview();
            } else if (itemType === 'lamp') {
                const cat = LAMP_VARIANTS_CATALOG[catKey];
                const item = cat && cat.items.find(v => v.id === itemId);
                if (!item) return;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на светильник' : 'Каталог светильников';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать светильник';
                if (nameLabel) nameLabel.textContent = 'Название модели';
                if (descLabel) descLabel.textContent = 'Краткое описание';
                nameInput.value = item.name || '';
                codeInput.value = item.desc || '';
                priceInput.value = item.price || 0;
                document.getElementById('edit-item-unit').value = item.unit || 'шт';
                if (priceLabel) priceLabel.textContent = isMasterMode ? `Ваша цена (₽ / ${item.unit || 'шт'})` : 'Цена (₽)';
                if (unitWrap) {
                    if (isMasterMode) unitWrap.classList.add('hidden');
                    else unitWrap.classList.remove('hidden');
                }
                if (photoBox) {
                    if (isMasterMode) photoBox.classList.add('hidden');
                    else photoBox.classList.remove('hidden');
                }

                currentEditModalImg = (item.img && item.img !== LAMP_FALLBACK_SVG) ? item.img : '';
                renderEditModalPhotoPreview();
            } else if (itemType === 'profile') {
                const profObj = window.PRICES.profiles[itemId];
                if (!profObj) return;

                const currentPrice = profObj.price || 0;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на профиль' : 'Профильные системы';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать профиль';
                if (nameLabel) nameLabel.textContent = 'Название профиля';
                if (descWrap) descWrap.classList.add('hidden');
                nameInput.value = profObj.name || '';
                priceInput.value = currentPrice;
                if(Object.hasOwn(CEILING_PROFILE_NAMES,itemId))priceInput.step='1';
                if (priceLabel) priceLabel.textContent = isMasterMode ? 'Ваша цена (₽ / пог. м)' : 'Цена (₽ / пог. м)';
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) photoBox.classList.add('hidden');
            } else if (itemType === 'led') {
                const ledObj = window.PRICES.led[itemId];
                if (!ledObj) return;

                const currentPrice = ledObj.price || 0;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на LED-ленту' : 'Светодиодная подсветка';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать LED-ленту';
                if (nameLabel) nameLabel.textContent = 'Название LED-ленты';
                if (descWrap) descWrap.classList.add('hidden');
                nameInput.value = ledObj.name || '';
                priceInput.value = currentPrice;
                if (priceLabel) priceLabel.textContent = isMasterMode ? 'Ваша цена (₽ / пог. м)' : 'Цена (₽ / пог. м)';
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) photoBox.classList.add('hidden');
            } else if (itemType === 'service') {
                const svc = getExtraServiceById(itemId);
                if (!svc) return;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на услугу' : 'Дополнительные услуги';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать услугу';
                if (nameLabel) nameLabel.textContent = 'Название услуги';
                if (descLabel) descLabel.textContent = 'Краткое описание';
                nameInput.value = svc.name || '';
                codeInput.value = svc.desc || '';
                priceInput.value = svc.price || 0;
                if (priceLabel) priceLabel.textContent = isMasterMode ? 'Ваша цена (₽)' : 'Цена (₽)';
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) photoBox.classList.add('hidden');
                if (serviceUnitWrap) {
                    if (svc.inStep4 && !isMasterMode) {
                        serviceUnitWrap.classList.remove('hidden');
                        document.getElementById('edit-item-service-unit').value = svc.unit || 'fixed';
                    } else {
                        serviceUnitWrap.classList.add('hidden');
                    }
                }
            } else if (itemType === 'curtain') {
                const curtainItem = CURTAINS_LIST.find(c => c.id === itemId);
                if (!curtainItem) return;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на гардину' : 'Каталог гардин';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать гардину';
                if (nameLabel) nameLabel.textContent = 'Название гардины';
                if (descLabel) descLabel.textContent = 'Краткое описание';
                nameInput.value = curtainItem.name || '';
                codeInput.value = curtainItem.desc || '';
                priceInput.value = curtainItem.price || 0;
                if (priceLabel) priceLabel.textContent = isMasterMode ? 'Ваша цена (₽ / пог. м)' : 'Цена (₽ / пог. м)';
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) photoBox.classList.add('hidden');
            } else if (itemType === 'lightline') {
                const llItem = LIGHT_LINES_LIST.find(l => l.id === itemId);
                if (!llItem) return;

                document.getElementById('edit-modal-subtitle').textContent = isMasterMode ? 'Моя цена на световые линии' : 'Световые линии';
                document.getElementById('edit-modal-title').textContent = isMasterMode ? 'Указать свою цену' : 'Редактировать оттенок';
                if (nameLabel) nameLabel.textContent = 'Название оттенка';
                if (descWrap) descWrap.classList.add('hidden');
                nameInput.value = llItem.name || '';
                priceInput.value = llItem.price || 0;
                if (priceLabel) priceLabel.textContent = isMasterMode ? 'Ваша цена (₽ / пог. м)' : 'Цена (₽ / пог. м)';
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) photoBox.classList.add('hidden');
            } else if (itemType === 'key') {
                const keyItem = window.ALLOWED_ACCESS_KEYS.find(k => k.code === itemId);
                if (!keyItem) return;

                nameInput.disabled = false;
                codeInput.disabled = false;
                document.getElementById('edit-modal-subtitle').textContent = 'Доступ мастеров';
                document.getElementById('edit-modal-title').textContent = 'Редактировать доступ мастера';
                if (nameLabel) nameLabel.textContent = 'Имя мастера';
                if (descLabel) descLabel.textContent = 'PIN-код / Ключ входа';
                nameInput.value = keyItem.owner || '';
                codeInput.value = keyItem.code || '';
                codeInput.classList.add('uppercase', 'font-mono');
                if (priceRow) priceRow.classList.add('hidden');
                if (unitWrap) unitWrap.classList.add('hidden');
                if (photoBox) photoBox.classList.add('hidden');
            }

            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            setTimeout(() => {
                if (itemType === 'key') {
                    nameInput.focus();
                    nameInput.select();
                } else {
                    priceInput.focus();
                    priceInput.select();
                }
            }, 50);
        }

        function closeAdminEditModal() {
            const modal = document.getElementById('admin-edit-item-modal');
            if (!modal) return;
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }

        function saveAdminEditedItem(e) {
            if (e) e.preventDefault();
            const savePrice=change=>persistCurrentPriceChangeToDb(change,true);

            const itemType = document.getElementById('edit-item-type').value;
            const catKey = document.getElementById('edit-item-cat').value;
            const itemId = document.getElementById('edit-item-id').value;

            const name = document.getElementById('edit-item-name').value.trim();
            const desc = document.getElementById('edit-item-desc').value.trim();
            const price = Math.max(0, parseInt(document.getElementById('edit-item-price').value, 10) || 0);

            if (!name) {
                showToast('Заполните обязательное поле');
                return;
            }

            if (itemType === 'fabric') {
                const item = FABRICS_LIST.find(f => f.id === itemId);
                if (!item) return;

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.fabrics[itemId] = price;
                    } else {
                        item.name = name;
                        item.shortName = name;
                        item.placeholderTitle = name;
                        item.desc = desc;
                        item.price = price;
                        item.badge = '';
                        item.img = currentEditModalImg;

                        if (window.PRICES.fabrics[itemId]) {
                            window.PRICES.fabrics[itemId].name = name;
                            window.PRICES.fabrics[itemId].price = price;
                        } else {
                            window.PRICES.fabrics[itemId] = { name, price };
                        }
                    }
                });

                renderFabricsGrid();
                renderAdminFabricsList();
                calculateTotal();
                updateHeroQuickPrice();
            } else if (itemType === 'lamp') {
                const cat = LAMP_VARIANTS_CATALOG[catKey];
                const item = cat && cat.items.find(v => v.id === itemId);
                if (!item) return;

                const unit = document.getElementById('edit-item-unit').value || 'шт';

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.lamps[itemId] = price;
                    } else {
                        item.name = name;
                        item.desc = desc;
                        item.price = price;
                        item.unit = unit;
                        item.img = currentEditModalImg || LAMP_FALLBACK_SVG;

                        if (item.isBasePriceLinked && window.PRICES.lamps[catKey]) {
                            window.PRICES.lamps[catKey].price = price;
                        }
                    }
                });

                updateUiPriceLabels();
                renderAdminLampsList();
                if (window.activeLampCategory === catKey) {
                    renderLampVariantsGrid(catKey);
                }
                calculateTotal();
                updateHeroQuickPrice();
            } else if (itemType === 'profile') {
                const profObj = window.PRICES.profiles[itemId];
                if (!profObj) return;

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.profiles[itemId] = price;
                    } else {
                        profObj.name = name;
                        profObj.price = price;
                    }
                });

                populateAdminForm();
                updateUiPriceLabels();
                calculateTotal();
            } else if (itemType === 'led') {
                const ledObj = window.PRICES.led[itemId];
                if (!ledObj) return;

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.led[itemId] = price;
                    } else {
                        ledObj.name = name;
                        ledObj.price = price;
                    }
                });

                populateAdminForm();
                updateUiPriceLabels();
                calculateTotal();
            } else if (itemType === 'service') {
                const svc = getExtraServiceById(itemId);
                if (!svc) return;

                const nextUnit = svc.inStep4
                    ? ((document.getElementById('edit-item-service-unit')?.value) || svc.unit || 'fixed')
                    : (svc.unit || 'fixed');

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.extras[itemId] = price;
                    } else {
                        svc.name = name;
                        svc.desc = desc;
                        svc.price = price;
                        svc.unit = nextUnit;
                        if (window.PRICES.extras && Object.prototype.hasOwnProperty.call(window.PRICES.extras, itemId)) {
                            window.PRICES.extras[itemId] = price;
                        }
                    }
                });

                renderAdminExtraServicesList();
                updateUiPriceLabels();
                calculateTotal();
            } else if (itemType === 'curtain') {
                const curtainItem = CURTAINS_LIST.find(c => c.id === itemId);
                if (!curtainItem) return;

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.curtains[itemId] = price;
                    } else {
                        curtainItem.name = name;
                        curtainItem.desc = desc;
                        curtainItem.price = price;
                    }
                });

                renderAdminCurtainsList();
                updateUiPriceLabels();
                calculateTotal();
            } else if (itemType === 'lightline') {
                const llItem = LIGHT_LINES_LIST.find(l => l.id === itemId);
                if (!llItem) return;

                savePrice((bucket, isMaster) => {
                    if (isMaster) {
                        bucket.lightLines[itemId] = price;
                    } else {
                        llItem.name = name;
                        llItem.price = price;
                    }
                });

                renderAdminLightLinesList();
                updateUiPriceLabels();
                calculateTotal();
            } else if (itemType === 'key') {
                const keyItem = window.ALLOWED_ACCESS_KEYS.find(k => k.code === itemId);
                if (!keyItem) return;

                const newCode = desc.toUpperCase().replace(/\s+/g, '-') || keyItem.code;
                if (newCode !== keyItem.code && (newCode === getStoredAdminPin().toUpperCase() || window.ALLOWED_ACCESS_KEYS.some(k => k.code.toUpperCase() === newCode))) {
                    showToast('Такой PIN-код уже существует');
                    return;
                }

                if (newCode !== keyItem.code && window.MASTER_PRICES_MAP && window.MASTER_PRICES_MAP[keyItem.code.toUpperCase()]) {
                    window.MASTER_PRICES_MAP[newCode] = JSON.parse(JSON.stringify(window.MASTER_PRICES_MAP[keyItem.code.toUpperCase()]));
                    delete window.MASTER_PRICES_MAP[keyItem.code.toUpperCase()];
                    saveMasterPricesMapToCache();
                }

                keyItem.owner = name;
                keyItem.code = newCode;
                keyItem.role = 'master';
                keyItem.discount = 0;

                saveKeysListToCache();
                renderAccessKeysList();
                if (window.activeMasterSession && window.activeMasterSession.code === itemId) {
                    applyUserAccessProfile(keyItem, false);
                }
                if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
                showToast(`Доступ мастера «${name}» обновлён`);
            }

            closeAdminEditModal();
        }

        let newLampUploadedImg = '';

        let newWorkUploadedImg = '';
        function renderNewWorkPhotoPreview() {
            const box = document.getElementById('new-work-photo-preview'); if (!box) return;
            const url = normalizeImageUrl(document.getElementById('new-work-photo-url')?.value.trim() || '');
            box.innerHTML = (url || newWorkUploadedImg) ? `<img src="${escAttr(url || newWorkUploadedImg)}" alt="Предпросмотр" class="w-full h-full object-cover" onerror="this.style.display='none'">` : '<span class="text-[9px] font-bold text-stone-400 text-center px-1">Нет фото</span>';
        }
        function handleNewWorkFileUpload(inputEl) { handleAdminImageFileUpload(inputEl, null, dataUrl => { newWorkUploadedImg = dataUrl; renderNewWorkPhotoPreview(); }); }
        function handleNewWorkPhotoUrl() { const url = document.getElementById('new-work-photo-url'); if (url?.value.trim()) { newWorkUploadedImg = ''; const file = document.getElementById('new-work-photo-file'); if (file) file.value = ''; } renderNewWorkPhotoPreview(); }
        function clearNewWorkPhoto() { newWorkUploadedImg = ''; const file = document.getElementById('new-work-photo-file'); const url = document.getElementById('new-work-photo-url'); if (file) file.value = ''; if (url) url.value = ''; renderNewWorkPhotoPreview(); }
        async function addNewWorkFromAdmin() {
            const catEl = document.getElementById('new-work-category');
            const photoUrl = normalizeImageUrl(document.getElementById('new-work-photo-url')?.value.trim() || ''); const img = photoUrl || newWorkUploadedImg; const category = catEl?.value || 'led';
            if (!img) { showToast('Загрузите фотографию выполненной работы'); return; }
            if (photoUrl) { try { const parsed = new URL(photoUrl); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol'); } catch (e) { showToast('Ссылка должна начинаться с https:// или http://'); return; } }
            let newItems = [{ id: `work_${Date.now()}`, category, img, createdAt: Date.now() }];
            if (photoUrl && isMailPublicUrl(photoUrl) && SIHA_MAIL_PROXY_BASE) {
                try {
                    const endpoint = mailProxyUrl(photoUrl, 'folder');
                    let response;
                    let data;
                    for (let attempt = 0; attempt < 2; attempt += 1) {
                        const controller = new AbortController();
                        const timer = setTimeout(() => controller.abort(), 20000);
                        try {
                            response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' });
                            data = await response.json();
                            clearTimeout(timer);
                            if (response.ok) break;
                        } catch (requestError) {
                            clearTimeout(timer);
                            if (attempt === 1) throw requestError;
                        }
                    }
                    if (response?.ok && Array.isArray(data?.items) && data.items.length) {
                        const stamp = Date.now();
                        newItems = data.items.map((entry, index) => ({ id: `work_${stamp}_${index}`, category, img: entry.src || entry.publicUrl, createdAt: stamp + index }));
                    } else if (response?.ok && !data?.items?.length) { showToast('В папке Mail.ru нет файлов'); return; }
                    else { throw new Error(data?.error || `HTTP ${response?.status || 'error'}`); }
                } catch (e) { showToast(`Не удалось прочитать папку Mail.ru: ${e?.name === 'AbortError' ? 'сервер не ответил вовремя' : (e?.message || 'ошибка')}`); return; }
            }
            READY_WORKS_LIST = [...READY_WORKS_LIST, ...newItems]; window.READY_WORKS_LIST = READY_WORKS_LIST; BASE_SHARED_WORKS = JSON.parse(JSON.stringify(READY_WORKS_LIST)); saveReadyWorksToCache();
            renderReadyWorks(category); renderAdminWorksList(); updateAdminSidebarCounts();
            clearNewWorkPhoto();
            try { if (window.cloudSync?.enabled) await window.cloudSync.saveAll(); } catch (e) { console.warn('Gallery cloud sync failed', e); }
            showToast(newItems.length > 1 ? `Добавлено фотографий: ${newItems.length}` : 'Фото добавлено в галерею');
        }
        function renderAdminWorksList() {
            const box = document.getElementById('admin-works-list'); if (!box) return;
            if (!READY_WORKS_LIST.length) { box.innerHTML = '<div class="text-xs text-stone-500 p-4 rounded-xl bg-stone-50 border border-dashed border-stone-200 text-center">Фотографии ещё не добавлены.</div>'; return; }
            box.innerHTML = READY_WORKS_LIST.map(item => {
                const category = item.category || 'led';
                const sectionButtons = Object.entries(READY_WORK_CATEGORIES).map(([value, label]) => `<button type="button" onclick="updateReadyWorkCategory('${escAttr(item.id)}', '${value}')" style="padding:7px 10px;border:1px solid ${value === category ? '#4f46e5' : '#d6d3d1'};border-radius:8px;background:${value === category ? '#eef2ff' : '#fff'};color:${value === category ? '#3730a3' : '#78716c'};font-size:10px;font-weight:800;cursor:pointer">${label}</button>`).join('');
                return `<div class="flex items-center gap-3 p-3 rounded-2xl bg-white border border-stone-200"><img src="${escAttr(mailProxyUrl(item.img))}" class="w-24 h-16 rounded-xl object-cover bg-stone-100" alt=""><div class="flex flex-col gap-1"><span class="text-[10px] text-stone-500 font-bold uppercase">Изменить раздел</span><div class="flex flex-wrap gap-1.5">${sectionButtons}</div></div><button type="button" onclick="deleteReadyWork('${escAttr(item.id)}')" class="ml-auto w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 font-bold">×</button></div>`;
            }).join('');
        }
        function updateReadyWorkCategory(id, category) {
            if (!READY_WORK_CATEGORIES[category]) return;
            const item = READY_WORKS_LIST.find(work => work.id === id);
            if (!item) return;
            item.category = category;
            window.READY_WORKS_LIST = READY_WORKS_LIST;
            BASE_SHARED_WORKS = JSON.parse(JSON.stringify(READY_WORKS_LIST));
            saveReadyWorksToCache();
            renderAdminWorksList();
            renderReadyWorks(document.querySelector('.siha-ready-tab.is-active')?.dataset.readyCategory || 'led');
            updateAdminSidebarCounts();
            if (window.cloudSync?.enabled) window.cloudSync.saveAll();
            showToast('Раздел фотографии изменён');
        }
        function deleteReadyWork(id) { READY_WORKS_LIST = READY_WORKS_LIST.filter(item => item.id !== id); window.READY_WORKS_LIST = READY_WORKS_LIST; BASE_SHARED_WORKS = JSON.parse(JSON.stringify(READY_WORKS_LIST)); saveReadyWorksToCache(); renderAdminWorksList(); renderReadyWorks(document.querySelector('.siha-ready-tab.is-active')?.dataset.readyCategory || 'led'); updateAdminSidebarCounts(); if (window.cloudSync?.enabled) window.cloudSync.saveAll(); }
        function resetWorksCatalogToDefault() { READY_WORKS_LIST = []; window.READY_WORKS_LIST = READY_WORKS_LIST; BASE_SHARED_WORKS = []; saveReadyWorksToCache(); renderAdminWorksList(); renderReadyWorks('led'); updateAdminSidebarCounts(); if (window.cloudSync?.enabled) window.cloudSync.saveAll(); showToast('Портфолио очищено'); }

        function renderNewLampPhotoPreview() {
            const previewBox = document.getElementById('new-lamp-photo-preview');
            const removeBtn = document.getElementById('new-lamp-remove-photo-btn');
            const urlInput = document.getElementById('new-lamp-photo-url');
            if (!previewBox) return;
            const img = (urlInput && urlInput.value.trim()) || newLampUploadedImg;
            previewBox.textContent = '';
            if (img) {
                const photo = document.createElement('img');
                photo.alt = 'Фото'; photo.className = 'w-full h-full object-cover';
                photo.onerror = () => { photo.onerror = null; photo.src = LAMP_FALLBACK_SVG; };
                photo.src = img; previewBox.appendChild(photo);
                if (removeBtn) removeBtn.classList.remove('hidden');
            } else {
                previewBox.innerHTML = '<span class="text-[9px] font-bold text-stone-400 text-center px-1">Нет фото</span>';
                if (removeBtn) removeBtn.classList.add('hidden');
            }
        }
        function handleNewLampPhotoUrl() {
            const input = document.getElementById('new-lamp-photo-url');
            if (input && input.value.trim()) {
                newLampUploadedImg = '';
                const file = document.getElementById('new-lamp-photo-file');
                if (file) file.value = '';
            }
            renderNewLampPhotoPreview();
        }
        function handleNewLampFileUpload(inputEl) {
            handleAdminImageFileUpload(inputEl, null, (dataUrl) => {
                newLampUploadedImg = dataUrl;
                const url = document.getElementById('new-lamp-photo-url');
                if (url) url.value = '';
                renderNewLampPhotoPreview();
            });
        }
        function clearNewLampPhoto() {
            newLampUploadedImg = '';
            const url = document.getElementById('new-lamp-photo-url');
            const file = document.getElementById('new-lamp-photo-file');
            if (url) url.value = ''; if (file) file.value = '';
            renderNewLampPhotoPreview();
        }

        function addNewLampVariantFromAdmin() {
            const catSelect = document.getElementById('new-lamp-category');
            const nameInput = document.getElementById('new-lamp-name');
            const priceInput = document.getElementById('new-lamp-price');
            const unitSelect = document.getElementById('new-lamp-unit');
            const descInput = document.getElementById('new-lamp-desc');

            const catKey = catSelect ? catSelect.value : 'gx53';
            const name = (nameInput ? nameInput.value : '').trim();
            const price = parseInt(priceInput ? priceInput.value : '0', 10);
            const unit = unitSelect ? unitSelect.value : 'шт';
            const desc = (descInput ? descInput.value : '').trim() || 'Светильник для натяжного потолка';
            const urlInput = document.getElementById('new-lamp-photo-url');
            const photoUrl = urlInput ? urlInput.value.trim() : '';
            if (photoUrl) {
                try { const parsed = new URL(photoUrl); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol'); }
                catch (e) { showToast('Укажите ссылку на фото, начинающуюся с http:// или https://'); if (urlInput) urlInput.focus(); return; }
            }
            const img = photoUrl || newLampUploadedImg || LAMP_FALLBACK_SVG;

            if (!name) {
                showToast('Введите название светильника');
                if (nameInput) nameInput.focus();
                return;
            }
            if (isNaN(price) || price <= 0) {
                showToast('Укажите корректную цену светильника');
                if (priceInput) priceInput.focus();
                return;
            }

            const newId = `${catKey}_custom_${Date.now()}`;
            const newItem = {
                id: newId,
                name,
                desc,
                unit,
                price,
                img
            };

            persistCurrentPriceChangeToDb((bucket, isMaster) => {
                if (isMaster) {
                    if (BASE_SHARED_LAMPS[catKey] && !BASE_SHARED_LAMPS[catKey].items.some(v => v.id === newId)) {
                        BASE_SHARED_LAMPS[catKey].items.push({ ...newItem });
                    }
                    bucket.lamps[newId] = price;
                } else {
                    LAMP_VARIANTS_CATALOG[catKey].items.push(newItem);
                }
            });
            calcState.lampVariants[newId] = 0;

            updateUiPriceLabels();
            renderAdminLampsList();
            updateAdminSidebarCounts();
            if (window.activeLampCategory === catKey) {
                renderLampVariantsGrid(catKey);
            }

            if (nameInput) nameInput.value = '';
            if (priceInput) priceInput.value = '';
            if (descInput) descInput.value = '';
            clearNewLampPhoto();

            showToast(`Светильник «${name}» добавлен`);
        }

        function deleteLampVariantFromAdmin(catKey, variantId) {
            const cat = LAMP_VARIANTS_CATALOG[catKey];
            if (!cat) return;
            if (cat.items.length <= 1) {
                showToast('В разделе должен оставаться хотя бы один светильник');
                return;
            }

            const target = cat.items.find(v => v.id === variantId);
            cat.items = cat.items.filter(v => v.id !== variantId);
            if (BASE_SHARED_LAMPS[catKey]) {
                BASE_SHARED_LAMPS[catKey].items = BASE_SHARED_LAMPS[catKey].items.filter(v => v.id !== variantId);
            }
            delete calcState.lampVariants[variantId];
            if (cat.defaultVariantId === variantId && cat.items[0]) {
                cat.defaultVariantId = cat.items[0].id;
            }

            saveLampCatalogToCache();
            syncCategoryCountersUI();
            updateUiPriceLabels();
            renderAdminLampsList();
            updateAdminSidebarCounts();
            calculateTotal();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast(`Светильник «${target ? target.name : ''}» удалён`);
        }

        function resetLampCatalogToDefault() {
            const masterId = getCurrentMasterKeyId();
            if (masterId) {
                persistCurrentPriceChangeToDb(bucket=>{bucket.lamps={};},false,['lamps']);
                syncCategoryCountersUI();
                updateUiPriceLabels();
                renderAdminLampsList();
                calculateTotal();
                showToast('Ваши цены на светильники сброшены к базовым');
                return;
            }

            LAMP_VARIANTS_CATALOG = JSON.parse(JSON.stringify(DEFAULT_LAMP_VARIANTS_CATALOG));
            window.LAMP_VARIANTS_CATALOG = LAMP_VARIANTS_CATALOG;
            BASE_SHARED_LAMPS = JSON.parse(JSON.stringify(DEFAULT_LAMP_VARIANTS_CATALOG));
            saveLampCatalogToCache();
            syncCategoryCountersUI();
            updateUiPriceLabels();
            renderAdminLampsList();
            updateAdminSidebarCounts();
            calculateTotal();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast('Каталог светильников сброшен к стандартному');
        }

        function updateActiveCardStyles() {
            document.querySelectorAll('.fabric-card').forEach(card => {
                const radio = card.querySelector('input[type="radio"]');
                if (radio && radio.checked) {
                    card.classList.remove('border-stone-200', 'hover:border-emerald-300');
                    card.classList.add('border-emerald-600', 'bg-emerald-50/40', 'shadow-sm');
                } else {
                    card.classList.remove('border-emerald-600', 'bg-emerald-50/40', 'shadow-sm');
                    card.classList.add('border-stone-200', 'hover:border-emerald-300');
                }
            });

            document.querySelectorAll('.led-temp-card').forEach(card => {
                const radio = card.querySelector('input[type="radio"]');
                if (radio && radio.checked) {
                    card.classList.remove('border-stone-700', 'bg-stone-850');
                    card.classList.add('border-emerald-400', 'bg-stone-800');
                } else {
                    card.classList.remove('border-emerald-400', 'bg-stone-800');
                    card.classList.add('border-stone-700', 'bg-stone-850');
                }
            });
        }

        const TRACK_SLIDER_META = [
            {
                profileKey: 'recessedTrack',
                stateKey: 'recessedTrackLength',
                titleId: 'lbl-recessed-track-slider-title',
                priceId: 'lbl-recessed-track-price',
                adminLabelId: 'lbl-admin-profile-recessedTrack',
                adminValueId: 'val-admin-profile-recessedTrack'
            },
            {
                profileKey: 'magneticTrack',
                stateKey: 'magneticTrackLength',
                titleId: 'lbl-magnetic-track-slider-title',
                priceId: 'lbl-magnetic-track-price',
                adminLabelId: 'lbl-admin-profile-magneticTrack',
                adminValueId: 'val-admin-profile-magneticTrack'
            }
        ];

        function getProfileConfig(profileKey) {
            return window.PRICES.profiles[profileKey] || DEFAULT_PRICES.profiles[profileKey];
        }

        function renderCurtainsSelect() {
            const selectEl = document.getElementById('curtain-type-select');
            const priceEl = document.getElementById('lbl-curtain-price');
            if (!CURTAINS_LIST.some(c => c.id === calcState.curtainType) && CURTAINS_LIST[0]) {
                calcState.curtainType = CURTAINS_LIST[0].id;
            }
            if (selectEl) {
                selectEl.innerHTML = CURTAINS_LIST.map(c =>
                    `<option value="${c.id}">${c.name} — ${Number(c.price).toLocaleString('ru-RU')} ₽/м.п.</option>`
                ).join('');
                selectEl.value = calcState.curtainType;
            }
            const activeCurtain = getCurtainById(calcState.curtainType);
            if (priceEl && activeCurtain) {
                priceEl.textContent = Number(activeCurtain.price).toLocaleString('ru-RU');
            }
        }

        function renderLightLinesShades() {
            const box = document.getElementById('light-lines-shades-box');
            const priceEl = document.getElementById('lbl-light-lines-price');
            if (!LIGHT_LINES_LIST.some(l => l.id === calcState.lightLinesShade) && LIGHT_LINES_LIST[0]) {
                calcState.lightLinesShade = LIGHT_LINES_LIST[0].id;
            }
            if (box) {
                box.innerHTML = LIGHT_LINES_LIST.map(item => {
                    const isActive = item.id === calcState.lightLinesShade;
                    const cls = isActive
                        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-900 border border-emerald-500 shadow-sm flex items-center gap-1.5 transition'
                        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-stone-50 text-stone-600 hover:text-stone-900 border border-stone-200 hover:border-stone-300 flex items-center gap-1.5 transition';
                    return `
                        <button type="button" onclick="selectLightLinesShade('${item.id}')" aria-pressed="${isActive}" class="${cls}">
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background: ${item.color || '#fcd34d'}; border: 1px solid rgba(0,0,0,0.18);"></span>
                            <span>${item.name}</span>
                        </button>
                    `;
                }).join('');
            }
            const activeShade = getLightLineById(calcState.lightLinesShade);
            if (priceEl && activeShade) {
                priceEl.textContent = Number(activeShade.price).toLocaleString('ru-RU');
            }
        }

        function updateUiPriceLabels() {
            syncVariantBasePricesWithAdmin();

            const setTxt = (id, text) => {
                const el = document.getElementById(id);
                if (el) el.textContent = text;
            };

            renderFabricsGrid();
            renderCurtainsSelect();
            renderLightLinesShades();

            // Синхронизация названий и цен новых ползунков 1-го шага с профилями из админки
            setTxt('lbl-shadow-profile-slider-title', `${window.PRICES.profiles.shadow.name}:`);
            setTxt('lbl-shadow-profile-price', window.PRICES.profiles.shadow.price);
            setTxt('lbl-floating-contour-slider-title', `${window.PRICES.profiles.floating.name}:`);
            setTxt('lbl-floating-contour-price', window.PRICES.profiles.floating.price);
            TRACK_SLIDER_META.forEach(item => {
                const prof = getProfileConfig(item.profileKey);
                setTxt(item.titleId, `${prof.name}:`);
                setTxt(item.priceId, Number(prof.price).toLocaleString('ru-RU'));
            });

            const ledSelect = document.getElementById('led-type');
            if (ledSelect) {
                const optSingle = ledSelect.querySelector('option[value="single"]');
                const optRgb = ledSelect.querySelector('option[value="rgb"]');
                const optCct = ledSelect.querySelector('option[value="cct"]');
                if (optSingle) optSingle.textContent = `${window.PRICES.led.single.name} — ${window.PRICES.led.single.price.toLocaleString('ru-RU')} ₽/м`;
                if (optRgb) optRgb.textContent = `${window.PRICES.led.rgb.name} — ${window.PRICES.led.rgb.price.toLocaleString('ru-RU')} ₽/м`;
                if (optCct) optCct.textContent = `${window.PRICES.led.cct.name} — ${window.PRICES.led.cct.price.toLocaleString('ru-RU')} ₽/м`;
            }

            const chandelierSvc = getExtraServiceById('chandelier');
            const chandelierPrice = chandelierSvc ? chandelierSvc.price : window.PRICES.extras.chandelier;
            const chandelierName = chandelierSvc ? chandelierSvc.name : 'Монтаж центральной люстры';
            const chandelierDesc = chandelierSvc && chandelierSvc.desc ? chandelierSvc.desc : 'Усиленная закладная платформа + подключение';

            const chandelierCb = document.getElementById('has-chandelier');
            if (chandelierCb && chandelierCb.parentElement) {
                const chTitle = chandelierCb.parentElement.querySelector('span.text-sm');
                if (chTitle) chTitle.textContent = chandelierName;
            }

            setTxt('price-display-chandelier', `${chandelierDesc} (+${chandelierPrice.toLocaleString('ru-RU')} ₽)`);

            const cornerSvc = getExtraServiceById('corner');
            const pipeSvc = getExtraServiceById('pipe');
            const maskSvc = getExtraServiceById('mask');
            setTxt('lbl-extra-corner', cornerSvc ? cornerSvc.price : window.PRICES.extras.corner);
            setTxt('lbl-extra-pipe', pipeSvc ? pipeSvc.price : window.PRICES.extras.pipe);
            const ledPowerPrice = Number(getExtraServiceById('led_power_supply')?.price) || 0;
            const diffuserPrice = Number(getExtraServiceById('shadow_diffuser')?.price) || 0;
            const grillePrice = Number(getExtraServiceById('power_supply_grille')?.price) || 0;
            setTxt('lbl-led-power-price', ledPowerPrice ? `${ledPowerPrice.toLocaleString('ru-RU')} ₽/шт.` : 'Цена не указана');
            setTxt('lbl-shadow-diffuser-price', diffuserPrice ? `${diffuserPrice.toLocaleString('ru-RU')} ₽/шт.` : 'Цена не указана');
            setTxt('lbl-power-grille-price', grillePrice ? `${grillePrice.toLocaleString('ru-RU')} ₽/шт.` : 'Цена не указана');
            setTxt('lbl-rubber-insert-price', maskSvc ? maskSvc.price : window.PRICES.extras.mask);
            setTxt('lbl-admin-rubber-insert', maskSvc ? maskSvc.name : 'Маскировочная лента по периметру');
            setTxt('val-admin-rubber-insert', `${Number(maskSvc ? maskSvc.price : window.PRICES.extras.mask).toLocaleString('ru-RU')} ₽/м`);

            renderExtraServicesGrid();

            if (window.activeLampCategory) {
                renderLampVariantsGrid(window.activeLampCategory);
            }
        }

        function serviceControlType(service){return service.controlType || (service.unit==='per_m'?'slider':'counter');}
        function setServiceQuantity(id,value){
            const service=getExtraServiceById(id);if(!service||service.isBuiltin)return;
            let quantity=Math.max(0,Math.min(50000,Number(value)||0));
            quantity=serviceControlType(service)==='counter'?Math.round(quantity):Math.round(quantity*100)/100;
            if(!calcState.serviceQuantities)calcState.serviceQuantities={};
            calcState.serviceQuantities[id]=quantity;
            for(const prefix of ['service-range-','service-input-']){const el=document.getElementById(prefix+id);if(el){if(prefix==='service-range-')el.max=Math.max(120,quantity);el.value=quantity;}}
            const label=document.getElementById('service-value-'+id);if(label)label.textContent=quantity;
            calculateTotal();
        }
        function changeServiceQuantity(id,delta){setServiceQuantity(id,(Number(calcState.serviceQuantities?.[id])||0)+delta);}
        function renderExtraServicesGrid() {
            const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
            const services=EXTRA_SERVICES_LIST.filter(s=>s.inStep4&&!s.isBuiltin);
            for(const type of ['slider','counter']){
                const container=document.getElementById('custom-service-'+(type==='slider'?'sliders':'counters'));
                if(!container)continue;
                container.innerHTML=services.filter(s=>serviceControlType(s)===type).map(s=>{
                    const id=escape(s.id),name=escape(s.name),quantity=Number(calcState.serviceQuantities?.[s.id])||0;
                    const unit=s.unit==='per_m'?'м':'шт.',price=Number(s.price).toLocaleString('ru-RU');
                    if(type==='slider')return `<div class="space-y-2"><div class="flex justify-between items-center text-xs"><label for="service-input-${id}" class="font-bold text-stone-700">${name} <span class="text-stone-400">(${price} ₽/${unit})</span></label><span class="font-extrabold"><span id="service-value-${id}">${quantity}</span> ${unit}</span></div><div class="flex items-center gap-4"><input id="service-range-${id}" aria-label="${name}" type="range" min="0" max="${Math.max(120,quantity)}" step="0.5" value="${quantity}" oninput="setServiceQuantity('${id}',this.value)" class="w-full h-3 bg-stone-200 rounded-lg cursor-pointer"><input id="service-input-${id}" aria-label="${name}" type="number" min="0" max="50000" step="0.5" value="${quantity}" oninput="setServiceQuantity('${id}',this.value)"><span class="text-xs text-stone-500">${unit}</span></div></div>`;
                    return `<div class="flex items-center justify-between p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80"><div><span class="text-xs font-bold text-stone-800 block">${name}</span><span class="text-xs text-stone-500">${price} ₽/${unit}</span></div><div class="flex items-center gap-2"><button type="button" aria-label="Уменьшить: ${name}" onclick="changeServiceQuantity('${id}',-1)" class="w-8 h-8 rounded-xl bg-white border border-stone-300 font-bold">−</button><span id="service-value-${id}" class="w-6 text-center font-bold text-sm">${quantity}</span><button type="button" aria-label="Увеличить: ${name}" onclick="changeServiceQuantity('${id}',1)" class="w-8 h-8 rounded-xl bg-white border border-stone-300 font-bold">+</button></div></div>`;
                }).join('');
            }
        }

        function toggleExtraServiceSelection(serviceId, checked) {
            calcState.selectedExtraServices[serviceId] = Boolean(checked);
            if (serviceId === 'cornice') calcState.optCornice = Boolean(checked);
            if (serviceId === 'mask') calcState.optMask = Boolean(checked);
            if (serviceId === 'vent') calcState.optVent = Boolean(checked);
            if (serviceId === 'fire') calcState.optFire = Boolean(checked);
            calculateTotal();
        }

        function renderAdminExtraServicesList() {
            const container = document.getElementById('admin-extra-services-list');
            if (!container) return;
            const isMasterMode = Boolean(getCurrentMasterKeyId());

            container.innerHTML = EXTRA_SERVICES_LIST.map(svc => {
                const unitLabel = svc.unit === 'per_m' ? '₽/м' : '₽';
                const deleteBtnHtml = (!svc.isBuiltin && !isMasterMode)
                    ? `<button type="button" onclick="deleteExtraServiceFromAdmin('${svc.id}')" class="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center shrink-0 transition" title="Удалить услугу">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                       </button>`
                    : '';

                return `
                    <div class="admin-item-card flex flex-wrap items-center justify-between gap-4">
                        <div class="min-w-0 flex-1 pr-2 space-y-1">
                            <span class="text-xs sm:text-sm font-bold text-stone-900 block truncate">${svc.name}</span>
                            ${svc.desc ? `<span class="text-[11px] text-stone-500 block truncate">${svc.desc}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-4 shrink-0">
                            <div class="flex items-center justify-center bg-stone-50 border border-stone-200 rounded-xl px-3.5 h-9 shrink-0">
                                <span class="text-xs font-extrabold text-stone-900 whitespace-nowrap">${Number(svc.price).toLocaleString('ru-RU')} ${unitLabel}</span>
                            </div>
                            <div class="flex items-center gap-3.5">
                                <button type="button" onclick="openAdminEditModal('service', '', '${svc.id}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 transition" title="Изменить цену">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                ${deleteBtnHtml}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function addNewExtraServiceFromAdmin() {
            const nameInput = document.getElementById('new-service-name');
            const priceInput = document.getElementById('new-service-price');
            const unitSelect = document.getElementById('new-service-unit');
            const descInput = document.getElementById('new-service-desc');

            const name = (nameInput ? nameInput.value : '').trim();
            const price = parseInt(priceInput ? priceInput.value : '0', 10);
            const unit = unitSelect ? unitSelect.value : 'fixed';
            const desc = (descInput ? descInput.value : '').trim();

            if (!name) {
                showToast('Введите название новой услуги');
                if (nameInput) nameInput.focus();
                return;
            }
            if (isNaN(price) || price < 0) {
                showToast('Укажите корректную цену услуги');
                if (priceInput) priceInput.focus();
                return;
            }

            const newId = `service_custom_${Date.now()}`;
            const newSvc = {
                id: newId,
                name,
                desc,
                price,
                unit,
                controlType: document.getElementById('new-service-control')?.value==='counter'?'counter':'slider',
                inStep4: true,
                isBuiltin: false
            };

            persistCurrentPriceChangeToDb((bucket, isMaster) => {
                if (isMaster) {
                    if(!Array.isArray(bucket.extraServicesCatalog))bucket.extraServicesCatalog=[];
                    bucket.extraServicesCatalog.push({...newSvc});
                    if(!bucket.extras)bucket.extras={};
                    bucket.extras[newId] = price;
                } else {
                    EXTRA_SERVICES_LIST.push(newSvc);
                }
            });

            renderAdminExtraServicesList();
            renderExtraServicesGrid();
            calculateTotal();

            if (nameInput) nameInput.value = '';
            if (priceInput) priceInput.value = '';
            if (descInput) descInput.value = '';

            showToast(`Услуга «${name}» добавлена`);
        }

        function deleteExtraServiceFromAdmin(serviceId) {
            const target = getExtraServiceById(serviceId);
            if (!target || target.isBuiltin) return;

            EXTRA_SERVICES_LIST = EXTRA_SERVICES_LIST.filter(s => s.id !== serviceId);
            window.EXTRA_SERVICES_LIST = EXTRA_SERVICES_LIST;
            BASE_SHARED_EXTRAS = BASE_SHARED_EXTRAS.filter(s => s.id !== serviceId);
            delete calcState.selectedExtraServices[serviceId];

            saveExtraServicesToCache();
            renderAdminExtraServicesList();
            renderExtraServicesGrid();
            calculateTotal();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast(`Услуга «${target.name}» удалена`);
        }

        function renderAdminCurtainsList() {
            const container = document.getElementById('admin-curtains-list');
            if (!container) return;
            const isMasterMode = Boolean(getCurrentMasterKeyId());

            container.innerHTML = CURTAINS_LIST.map(item => {
                const deleteBtnHtml = (!isMasterMode && CURTAINS_LIST.length > 1)
                    ? `<button type="button" onclick="deleteCurtainFromAdmin('${item.id}')" class="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center shrink-0 transition" title="Удалить гардину">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                       </button>`
                    : '';

                return `
                    <div class="admin-item-card flex flex-wrap items-center justify-between gap-4">
                        <div class="min-w-0 flex-1 pr-2 space-y-1">
                            <span class="text-xs sm:text-sm font-bold text-stone-900 block truncate">${item.name}</span>
                            ${item.desc ? `<span class="text-[11px] text-stone-500 block truncate">${item.desc}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-4 shrink-0">
                            <div class="flex items-center justify-center bg-stone-50 border border-stone-200 rounded-xl px-3.5 h-9 shrink-0">
                                <span class="text-xs font-extrabold text-stone-900 whitespace-nowrap">${Number(item.price).toLocaleString('ru-RU')} ₽/м</span>
                            </div>
                            <div class="flex items-center gap-3.5">
                                <button type="button" onclick="openAdminEditModal('curtain', '', '${item.id}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 transition" title="Редактировать гардину">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                ${deleteBtnHtml}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function addNewCurtainFromAdmin() {
            const nameInput = document.getElementById('new-curtain-name');
            const priceInput = document.getElementById('new-curtain-price');
            const descInput = document.getElementById('new-curtain-desc');

            const name = (nameInput ? nameInput.value : '').trim();
            const price = parseInt(priceInput ? priceInput.value : '0', 10);
            const desc = (descInput ? descInput.value : '').trim();

            if (!name) {
                showToast('Введите название гардины');
                if (nameInput) nameInput.focus();
                return;
            }
            if (isNaN(price) || price < 0) {
                showToast('Укажите корректную цену за пог. метр');
                if (priceInput) priceInput.focus();
                return;
            }

            const newId = `curtain_custom_${Date.now()}`;
            const newCurtain = {
                id: newId,
                name,
                desc,
                price,
                isBuiltin: false
            };

            persistCurrentPriceChangeToDb((bucket, isMaster) => {
                if (isMaster) {
                    if (!BASE_SHARED_CURTAINS.some(c => c.id === newId)) {
                        BASE_SHARED_CURTAINS.push({ ...newCurtain });
                    }
                    bucket.curtains[newId] = price;
                } else {
                    CURTAINS_LIST.push(newCurtain);
                }
            });

            renderAdminCurtainsList();
            updateUiPriceLabels();
            calculateTotal();

            if (nameInput) nameInput.value = '';
            if (priceInput) priceInput.value = '';
            if (descInput) descInput.value = '';

            showToast(`Гардина «${name}» добавлена и сохранена в БД`);
        }

        function deleteCurtainFromAdmin(curtainId) {
            if (CURTAINS_LIST.length <= 1) {
                showToast('В списке должна оставаться хотя бы одна гардина');
                return;
            }
            const target = CURTAINS_LIST.find(c => c.id === curtainId);
            CURTAINS_LIST = CURTAINS_LIST.filter(c => c.id !== curtainId);
            window.CURTAINS_LIST = CURTAINS_LIST;
            BASE_SHARED_CURTAINS = BASE_SHARED_CURTAINS.filter(c => c.id !== curtainId);

            if (calcState.curtainType === curtainId && CURTAINS_LIST[0]) {
                calcState.curtainType = CURTAINS_LIST[0].id;
            }

            saveCurtainsCatalogToCache();
            renderAdminCurtainsList();
            updateUiPriceLabels();
            calculateTotal();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast(`Гардина «${target ? target.name : ''}» удалена`);
        }

        function renderAdminLightLinesList() {
            const container = document.getElementById('admin-light-lines-list');
            if (!container) return;
            const isMasterMode = Boolean(getCurrentMasterKeyId());

            container.innerHTML = LIGHT_LINES_LIST.map(item => {
                const deleteBtnHtml = (!isMasterMode && LIGHT_LINES_LIST.length > 1)
                    ? `<button type="button" onclick="deleteLightLineFromAdmin('${item.id}')" class="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50 text-stone-400 hover:text-rose-600 flex items-center justify-center shrink-0 transition" title="Удалить оттенок">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                       </button>`
                    : '';

                return `
                    <div class="admin-item-card flex flex-wrap items-center justify-between gap-4">
                        <div class="min-w-0 flex-1 pr-2 flex items-center gap-3">
                            <span class="w-4 h-4 rounded-full shrink-0" style="background: ${item.color || '#fcd34d'}; border: 1px solid rgba(0,0,0,0.2);"></span>
                            <span class="text-xs sm:text-sm font-bold text-stone-900 block truncate">${item.name}</span>
                        </div>
                        <div class="flex items-center gap-4 shrink-0">
                            <div class="flex items-center justify-center bg-stone-50 border border-stone-200 rounded-xl px-3.5 h-9 shrink-0">
                                <span class="text-xs font-extrabold text-stone-900 whitespace-nowrap">${Number(item.price).toLocaleString('ru-RU')} ₽/м</span>
                            </div>
                            <div class="flex items-center gap-3.5">
                                <button type="button" onclick="openAdminEditModal('lightline', '', '${item.id}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 transition" title="Редактировать оттенок">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                ${deleteBtnHtml}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function addNewLightLineFromAdmin() {
            const nameInput = document.getElementById('new-light-line-name');
            const priceInput = document.getElementById('new-light-line-price');
            const colorSelect = document.getElementById('new-light-line-color');

            const name = (nameInput ? nameInput.value : '').trim();
            const price = parseInt(priceInput ? priceInput.value : '0', 10);
            const color = colorSelect ? colorSelect.value : '#fcd34d';

            if (!name) {
                showToast('Введите название оттенка');
                if (nameInput) nameInput.focus();
                return;
            }
            if (isNaN(price) || price < 0) {
                showToast('Укажите корректную цену за пог. метр');
                if (priceInput) priceInput.focus();
                return;
            }

            const newId = `ll_custom_${Date.now()}`;
            const newItem = {
                id: newId,
                name,
                color,
                price,
                isBuiltin: false
            };

            persistCurrentPriceChangeToDb((bucket, isMaster) => {
                if (isMaster) {
                    if (!BASE_SHARED_LIGHT_LINES.some(l => l.id === newId)) {
                        BASE_SHARED_LIGHT_LINES.push({ ...newItem });
                    }
                    bucket.lightLines[newId] = price;
                } else {
                    LIGHT_LINES_LIST.push(newItem);
                }
            });

            renderAdminLightLinesList();
            updateUiPriceLabels();
            calculateTotal();

            if (nameInput) nameInput.value = '';
            if (priceInput) priceInput.value = '';

            showToast(`Оттенок «${name}» добавлен и сохранён в БД`);
        }

        function deleteLightLineFromAdmin(shadeId) {
            if (LIGHT_LINES_LIST.length <= 1) {
                showToast('В списке должен оставаться хотя бы один оттенок');
                return;
            }
            const target = LIGHT_LINES_LIST.find(l => l.id === shadeId);
            LIGHT_LINES_LIST = LIGHT_LINES_LIST.filter(l => l.id !== shadeId);
            window.LIGHT_LINES_LIST = LIGHT_LINES_LIST;
            BASE_SHARED_LIGHT_LINES = BASE_SHARED_LIGHT_LINES.filter(l => l.id !== shadeId);

            if (calcState.lightLinesShade === shadeId && LIGHT_LINES_LIST[0]) {
                calcState.lightLinesShade = LIGHT_LINES_LIST[0].id;
            }

            saveLightLinesCatalogToCache();
            renderAdminLightLinesList();
            updateUiPriceLabels();
            calculateTotal();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast(`Оттенок «${target ? target.name : ''}» удалён`);
        }

        function populateAdminForm() {
            const lblShadow = document.getElementById('lbl-admin-profile-shadow');
            const lblFloating = document.getElementById('lbl-admin-profile-floating');
            if (lblShadow) lblShadow.textContent = window.PRICES.profiles.shadow.name;
            if (lblFloating) lblFloating.textContent = window.PRICES.profiles.floating.name;

            const valShadow = document.getElementById('val-admin-profile-shadow');
            const valFloating = document.getElementById('val-admin-profile-floating');
            if (valShadow) valShadow.textContent = `${Number(window.PRICES.profiles.shadow.price).toLocaleString('ru-RU')} ₽/м`;
            if (valFloating) valFloating.textContent = `${Number(window.PRICES.profiles.floating.price).toLocaleString('ru-RU')} ₽/м`;

            TRACK_SLIDER_META.forEach(item => {
                const prof = getProfileConfig(item.profileKey);
                const lblEl = document.getElementById(item.adminLabelId);
                const valEl = document.getElementById(item.adminValueId);
                if (lblEl) lblEl.textContent = prof.name;
                if (valEl) valEl.textContent = `${Number(prof.price).toLocaleString('ru-RU')} ₽/м`;
            });

            const ceilingPrices=document.getElementById('admin-ceiling-prices');
            if(ceilingPrices)ceilingPrices.innerHTML=Object.keys(CEILING_PROFILE_NAMES).map(key=>{
                const {name,price}=getProfileConfig(key);
                const value=Number.isFinite(price)?price.toLocaleString('ru-RU')+' ₽/м':'Цена не задана';
                return `<div class="admin-price-row">
                    <span class="admin-price-label">${escAttr(name)}</span>
                    <div class="flex items-center gap-2 shrink-0">
                        <span class="px-3 h-9 rounded-xl bg-white border border-stone-200 inline-flex items-center text-xs font-extrabold text-stone-900 whitespace-nowrap">${value}</span>
                        <button type="button" onclick="openAdminEditModal('profile', '${key}', '${key}')" class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 transition" aria-label="Изменить цену. ${escAttr(name)}">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828l-8.586 8.586z"></path></svg>
                        </button>
                    </div>
                </div>`;
            }).join('');

            const lblLedSingle = document.getElementById('lbl-admin-led-single');
            const lblLedRgb = document.getElementById('lbl-admin-led-rgb');
            const lblLedCct = document.getElementById('lbl-admin-led-cct');
            if (lblLedSingle) lblLedSingle.textContent = window.PRICES.led.single.name;
            if (lblLedRgb) lblLedRgb.textContent = window.PRICES.led.rgb.name;
            if (lblLedCct) lblLedCct.textContent = window.PRICES.led.cct.name;

            const valLedSingle = document.getElementById('val-admin-led-single');
            const valLedRgb = document.getElementById('val-admin-led-rgb');
            const valLedCct = document.getElementById('val-admin-led-cct');
            if (valLedSingle) valLedSingle.textContent = `${Number(window.PRICES.led.single.price).toLocaleString('ru-RU')} ₽/м`;
            if (valLedRgb) valLedRgb.textContent = `${Number(window.PRICES.led.rgb.price).toLocaleString('ru-RU')} ₽/м`;
            if (valLedCct) valLedCct.textContent = `${Number(window.PRICES.led.cct.price).toLocaleString('ru-RU')} ₽/м`;

            const maskSvc = getExtraServiceById('mask');
            const lblRubber = document.getElementById('lbl-admin-rubber-insert');
            const valRubber = document.getElementById('val-admin-rubber-insert');
            if (lblRubber) lblRubber.textContent = maskSvc ? maskSvc.name : 'Маскировочная лента по периметру';
            if (valRubber) valRubber.textContent = `${Number(maskSvc ? maskSvc.price : window.PRICES.extras.mask).toLocaleString('ru-RU')} ₽/м`;

            renderAdminExtraServicesList();
            renderAdminCurtainsList();
            renderAdminLightLinesList();
        }

        function resetPricesToDefault() {
            const masterId = getCurrentMasterKeyId();
            if (masterId) {
                persistCurrentPriceChangeToDb(bucket=>{
                    for(const field of masterPriceMaps)bucket[field]={};
                    bucket.extraServicesCatalog=[];
                    bucket.shadowDiffuserUnitVersion=2;
                    bucket.legacyShadowDiffuserPricePerMeter=null;
                },false,masterPriceFields);
                populateAdminForm();
                updateUiPriceLabels();
                calculateTotal();
                updateHeroQuickPrice();
                showToast('Персональные цены мастера сброшены к базовым');
                return;
            }

            window.PRICES = JSON.parse(JSON.stringify(DEFAULT_PRICES));
            EXTRA_SERVICES_LIST = JSON.parse(JSON.stringify(DEFAULT_EXTRA_SERVICES_LIST));
            window.EXTRA_SERVICES_LIST = EXTRA_SERVICES_LIST;
            CURTAINS_LIST = JSON.parse(JSON.stringify(DEFAULT_CURTAINS_LIST));
            window.CURTAINS_LIST = CURTAINS_LIST;
            LIGHT_LINES_LIST = JSON.parse(JSON.stringify(DEFAULT_LIGHT_LINES_LIST));
            window.LIGHT_LINES_LIST = LIGHT_LINES_LIST;
            captureCurrentPricesAsSharedBase();
            saveExtraServicesToCache();
            saveCurtainsCatalogToCache();
            saveLightLinesCatalogToCache();
            populateAdminForm();
            updateUiPriceLabels();
            calculateTotal();
            updateHeroQuickPrice();
            if (window.cloudSync && window.cloudSync.enabled) window.cloudSync.saveAll();
            showToast('Цены и услуги сброшены к стандартным значениям');
        }

        // ================= СИНХРОНИЗАЦИЯ ПОЛЗУНКОВ И ПОЛЕЙ ПЛОЩАДИ / ПЕРИМЕТРА =================
        function syncAreaFromSlider(val) {
            const area = Math.max(0, parseFloat(val) || 0);
            document.getElementById('input-area').value = area;
            document.getElementById('area-val-label').textContent = area;
            calcState.area = area;

            if (!isPerimeterManuallyEdited) {
                const autoPerimeter = area > 0 ? Math.round(4 * Math.sqrt(area) * 1.05) : 0;
                document.getElementById('slider-perimeter').value = Math.min(autoPerimeter, 120);
                document.getElementById('input-perimeter').value = autoPerimeter;
                document.getElementById('perimeter-val-label').textContent = autoPerimeter;
                calcState.perimeter = autoPerimeter;
            }
            calculateTotal();
        }

        function syncAreaFromInput(val) {
            if (val === '') {
                document.getElementById('slider-area').value = 0;
                document.getElementById('area-val-label').textContent = 0;
                calcState.area = 0;
                calculateTotal();
                return;
            }
            const area = Math.max(0, parseFloat(val) || 0);
            document.getElementById('slider-area').value = Math.min(area, 100);
            document.getElementById('area-val-label').textContent = area;
            calcState.area = area;

            if (!isPerimeterManuallyEdited) {
                const autoPerimeter = area > 0 ? Math.round(4 * Math.sqrt(area) * 1.05) : 0;
                document.getElementById('slider-perimeter').value = Math.min(autoPerimeter, 120);
                document.getElementById('input-perimeter').value = autoPerimeter;
                document.getElementById('perimeter-val-label').textContent = autoPerimeter;
                calcState.perimeter = autoPerimeter;
            }
            calculateTotal();
        }

        function syncPerimeterFromSlider(val) {
            isPerimeterManuallyEdited = true;
            const perim = Math.max(0, parseFloat(val) || 0);
            document.getElementById('input-perimeter').value = perim;
            document.getElementById('perimeter-val-label').textContent = perim;
            calcState.perimeter = perim;
            calculateTotal();
        }

        function syncPerimeterFromInput(val) {
            isPerimeterManuallyEdited = true;
            if (val === '') {
                document.getElementById('slider-perimeter').value = 0;
                document.getElementById('perimeter-val-label').textContent = 0;
                calcState.perimeter = 0;
                calculateTotal();
                return;
            }
            const perim = Math.max(0, parseFloat(val) || 0);
            document.getElementById('slider-perimeter').value = Math.min(perim, 120);
            document.getElementById('perimeter-val-label').textContent = perim;
            calcState.perimeter = perim;
            calculateTotal();
        }

        function syncRubberInsertFromSlider(val) {
            const len = Math.max(0, parseFloat(val) || 0);
            const inp = document.getElementById('input-rubber-insert');
            const lbl = document.getElementById('rubber-insert-val-label');
            if (inp) inp.value = len;
            if (lbl) lbl.textContent = len;
            calcState.rubberInsertLength = len;
            calculateTotal();
        }

        function syncRubberInsertFromInput(val) {
            const slider = document.getElementById('slider-rubber-insert');
            const lbl = document.getElementById('rubber-insert-val-label');
            if (val === '') {
                if (slider) slider.value = 0;
                if (lbl) lbl.textContent = 0;
                calcState.rubberInsertLength = 0;
                calculateTotal();
                return;
            }
            const len = Math.max(0, parseFloat(val) || 0);
            if (slider) slider.value = Math.min(len, 120);
            if (lbl) lbl.textContent = len;
            calcState.rubberInsertLength = len;
            calculateTotal();
        }

        function syncShadowProfileFromSlider(val) {
            const len = Math.max(0, parseFloat(val) || 0);
            const inp = document.getElementById('input-shadow-profile');
            const lbl = document.getElementById('shadow-profile-val-label');
            if (inp) inp.value = len;
            if (lbl) lbl.textContent = len;
            calcState.shadowProfileLength = len;
            calculateTotal();
        }

        function syncShadowProfileFromInput(val) {
            const slider = document.getElementById('slider-shadow-profile');
            const lbl = document.getElementById('shadow-profile-val-label');
            if (val === '') {
                if (slider) slider.value = 0;
                if (lbl) lbl.textContent = 0;
                calcState.shadowProfileLength = 0;
                calculateTotal();
                return;
            }
            const len = Math.max(0, parseFloat(val) || 0);
            if (slider) slider.value = Math.min(len, 120);
            if (lbl) lbl.textContent = len;
            calcState.shadowProfileLength = len;
            calculateTotal();
        }

        function syncFloatingContourFromSlider(val) {
            const len = Math.max(0, parseFloat(val) || 0);
            const inp = document.getElementById('input-floating-contour');
            const lbl = document.getElementById('floating-contour-val-label');
            if (inp) inp.value = len;
            if (lbl) lbl.textContent = len;
            calcState.floatingContourLength = len;
            calculateTotal();
        }

        function syncFloatingContourFromInput(val) {
            const slider = document.getElementById('slider-floating-contour');
            const lbl = document.getElementById('floating-contour-val-label');
            if (val === '') {
                if (slider) slider.value = 0;
                if (lbl) lbl.textContent = 0;
                calcState.floatingContourLength = 0;
                calculateTotal();
                return;
            }
            const len = Math.max(0, parseFloat(val) || 0);
            if (slider) slider.value = Math.min(len, 120);
            if (lbl) lbl.textContent = len;
            calcState.floatingContourLength = len;
            calculateTotal();
        }

        function syncProfileSliderControl(stateKey, sliderId, inputId, labelId, rawVal, fromSlider) {
            const slider = document.getElementById(sliderId);
            const inp = document.getElementById(inputId);
            const lbl = document.getElementById(labelId);

            if (!fromSlider && rawVal === '') {
                if (slider) slider.value = 0;
                if (lbl) lbl.textContent = 0;
                calcState[stateKey] = 0;
                calculateTotal();
                return;
            }

            const len = Math.max(0, parseFloat(rawVal) || 0);
            if (fromSlider) {
                if (inp) inp.value = len;
            } else {
                if (slider) slider.value = Math.min(len, 120);
            }
            if (lbl) lbl.textContent = len;
            calcState[stateKey] = len;
            calculateTotal();
        }

        function applyRecessedTrackLength(rawVal, fromSlider) {
            syncProfileSliderControl('recessedTrackLength', 'slider-recessed-track', 'input-recessed-track', 'recessed-track-val-label', rawVal, fromSlider);
        }

        function applyMagneticTrackLength(rawVal, fromSlider) {
            syncProfileSliderControl('magneticTrackLength', 'slider-magnetic-track', 'input-magnetic-track', 'magnetic-track-val-label', rawVal, fromSlider);
        }

        function applyCurtainLength(rawVal, fromSlider) {
            syncProfileSliderControl('curtainLength', 'slider-curtain', 'input-curtain', 'curtain-val-label', rawVal, fromSlider);
        }

        function applyLightLinesLength(rawVal, fromSlider) {
            const maxLength=Math.max(50000,Number(document.getElementById('input-light-lines')?.max)||0);
            const length = Math.min(maxLength, Math.max(0, Math.round(Number(rawVal) || 0)));
            const slider = document.getElementById('slider-light-lines');
            const input = document.getElementById('input-light-lines');
            const label = document.getElementById('light-lines-val-label');
            if (slider) slider.value = Math.min(length, Number(slider.max));
            if (input && (fromSlider || rawVal !== '')) input.value = length;
            if (label) label.textContent = length;
            calcState.lightLinesLengthCm = length;
            calculateTotal();
        }

        function selectLightLinesShade(shadeId) {
            if (!LIGHT_LINES_LIST.some(item => item.id === shadeId)) return;
            calcState.lightLinesShade = shadeId;
            renderLightLinesShades();
            calculateTotal();
        }

        function selectCurtainType(curtainId) {
            calcState.curtainType = curtainId;
            const activeCurtain = getCurtainById(curtainId);
            const priceEl = document.getElementById('lbl-curtain-price');
            if (priceEl && activeCurtain) {
                priceEl.textContent = Number(activeCurtain.price).toLocaleString('ru-RU');
            }
            calculateTotal();
        }

        function setRubberInsertColor(color) {
            calcState.rubberInsertColor = color === 'black' ? 'black' : 'white';
            const whiteBtn = document.getElementById('btn-insert-white');
            const blackBtn = document.getElementById('btn-insert-black');

            const activeClass = 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-stone-900 shadow-sm border border-stone-200 flex items-center gap-1.5 transition';
            const inactiveClass = 'px-2.5 py-1 rounded-lg text-[11px] font-bold text-stone-600 hover:text-stone-900 flex items-center gap-1.5 transition';

            if (whiteBtn) whiteBtn.className = calcState.rubberInsertColor === 'white' ? activeClass : inactiveClass;
            if (blackBtn) blackBtn.className = calcState.rubberInsertColor === 'black' ? activeClass : inactiveClass;

            calculateTotal();
        }

        function changeLedPowerCount(delta) {
            calcState.ledPowerCount = Math.max(0, Math.min(999, calcState.ledPowerCount + delta));
            const el = document.getElementById('led-power-count'); if (el) el.textContent = calcState.ledPowerCount;
            calculateTotal();
        }

        function changeItemCount(key, delta) {
            const ids = { shadowDiffuserCount: 'shadow-diffuser-count', powerGrilleCount: 'power-grille-count' };
            if (!Object.prototype.hasOwnProperty.call(ids, key)) return;
            calcState[key] = Math.max(0, Math.min(999, (Number(calcState[key]) || 0) + delta));
            const el=document.getElementById(ids[key]); if(el) el.textContent=calcState[key];
            calculateTotal();
        }

        function syncLedLength(val) {
            const len = Math.max(0, parseInt(val, 10) || 0);
            calcState.ledLength = len;
            const disp = document.getElementById('led-len-display');
            if (disp) disp.textContent = len;
            calculateTotal();
        }

        function changeExtraCorners(delta) {
            let newVal = (Number.isFinite(Number(calcState.corners)) ? Number(calcState.corners) : 0) + (Number(delta) || 0);
            if (newVal < 0) newVal = 0;
            calcState.corners = newVal;
            const el = document.getElementById('corners-count');
            if (el) el.textContent = newVal;
            calculateTotal();
        }

        function changePipes(delta) {
            let newVal = (Number.isFinite(Number(calcState.pipes)) ? Number(calcState.pipes) : 0) + (Number(delta) || 0);
            if (newVal < 0) newVal = 0;
            calcState.pipes = newVal;
            const el = document.getElementById('pipes-count');
            if (el) el.textContent = newVal;
            calculateTotal();
        }

        function changeLampCount(type, delta) {
            const cat = LAMP_VARIANTS_CATALOG[type];
            if (!cat) return;

            if (delta > 0) {
                const defaultId = cat.defaultVariantId;
                calcState.lampVariants[defaultId] = (calcState.lampVariants[defaultId] || 0) + delta;
            } else if (delta < 0) {
                const defaultId = cat.defaultVariantId;
                if ((calcState.lampVariants[defaultId] || 0) > 0) {
                    calcState.lampVariants[defaultId] = Math.max(0, calcState.lampVariants[defaultId] + delta);
                } else {
                    for (let i = cat.items.length - 1; i >= 0; i--) {
                        const vId = cat.items[i].id;
                        if ((calcState.lampVariants[vId] || 0) > 0) {
                            calcState.lampVariants[vId] = Math.max(0, calcState.lampVariants[vId] + delta);
                            break;
                        }
                    }
                }
            }

            syncCategoryCountersUI();

            if (window.activeLampCategory === type) {
                renderLampVariantsGrid(type);
            }
            updateLampModalSummary();

            calculateTotal();
        }

        function scrollToTextures(event) {
            if (event) event.preventDefault();
            const el = document.getElementById('catalog');
            if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
            }
        }

        function clearEstimate() {
            ['area','perimeter','ledPowerCount','shadowDiffuserCount','powerGrilleCount','rubberInsertLength','shadowProfileLength','floatingContourLength','recessedTrackLength','magneticTrackLength','curtainLength','lightLinesLengthCm','corners','pipes','ledLength','baseTotalPrice','discountAmount','totalPrice'].forEach(key=>calcState[key]=0);
            calcState.lampVariants={};calcState.selectedExtraServices={};calcState.serviceQuantities={};calcState.breakdown=[];
            calcState.ceilingMeasurements=null;
            ['chandelier','optCornice','optMask','optVent','optFire'].forEach(key=>calcState[key]=false);
            isPerimeterManuallyEdited=false;
            for(const name of ['area','perimeter','rubber-insert','shadow-profile','floating-contour','recessed-track','magnetic-track','curtain','light-lines']){
                for(const prefix of ['slider-','input-']){const el=document.getElementById(prefix+name);if(el)el.value=0;}
                const label=document.getElementById(name+'-val-label');if(label)label.textContent='0';
            }
            for(const id of ['corners-count','pipes-count','led-power-count','shadow-diffuser-count','power-grille-count','led-len-display']){const el=document.getElementById(id);if(el)el.textContent='0';}
            const chandelier=document.getElementById('has-chandelier');if(chandelier)chandelier.checked=false;
            renderExtraServicesGrid();syncCategoryCountersUI();
            if(window.activeLampCategory)renderLampVariantsGrid(window.activeLampCategory);
            updateLampModalSummary();calculateTotal();showToast('Смета очищена');
        }

        function ceilingEstimateRows(){
            const lengths=calcState.ceilingMeasurements;
            if(!lengths)return [];
            const format=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
            return Object.keys(CEILING_PROFILE_NAMES).filter(key=>lengths[key]>0).map(key=>{
                const {name,price}=getProfileConfig(key);
                return {name:name+' ('+format.format(lengths[key])+' м.п.)',
                    cost:Number.isFinite(price)?Math.round(lengths[key]*price):null};
            });
        }

        function calculateTotal() {
            updateSihaRangePaint();
            updateActiveCardStyles();
            syncVariantBasePricesWithAdmin();
            syncCategoryCountersUI();

            const fabricEl = document.getElementById('fabric-select') || document.querySelector('input[name="fabric_type"]:checked');
            calcState.fabricKey = fabricEl ? fabricEl.value : 'matte';

            calcState.profileKey = 'classic';

            const chandelierInput = document.getElementById('has-chandelier');
            if (chandelierInput) calcState.chandelier = chandelierInput.checked;

            calcState.ledType = document.getElementById('led-type')?.value || 'single';
            const ledTempEl = document.querySelector('input[name="led_temp"]:checked');
            calcState.ledTemp = ledTempEl ? ledTempEl.value : 'neutral';

            calcState.optCornice = Boolean(calcState.selectedExtraServices.cornice);
            calcState.optMask = Boolean(calcState.selectedExtraServices.mask);
            calcState.optVent = Boolean(calcState.selectedExtraServices.vent);
            calcState.optFire = Boolean(calcState.selectedExtraServices.fire);

            let total = 0;
            let breakdown = [];

            const fabricObj = getFabricById(calcState.fabricKey) || window.PRICES.fabrics[calcState.fabricKey] || window.PRICES.fabrics.matte;
            const fabricTitle = fabricObj.shortName || fabricObj.name;
            const fabricCost = Math.round(calcState.area * fabricObj.price);
            if (calcState.area > 0) {
                total += fabricCost;
                breakdown.push({
                    name: `Полотно: ${fabricTitle} (${calcState.area} м²)`,
                    cost: fabricCost
                });
            }

            if (calcState.rubberInsertLength > 0) {
                const maskSvc = getExtraServiceById('mask');
                const maskPrice = maskSvc ? maskSvc.price : window.PRICES.extras.mask;
                const colorText = calcState.rubberInsertColor === 'black' ? 'чёрная' : 'белая';
                const insertCost = Math.round(calcState.rubberInsertLength * maskPrice);
                total += insertCost;
                breakdown.push({
                    name: `Резиновая вставка (${colorText}, ${calcState.rubberInsertLength} м.п.)`,
                    cost: insertCost
                });
            }

            if (calcState.shadowProfileLength > 0) {
                const shadowObj = window.PRICES.profiles.shadow;
                const shadowCost = Math.round(calcState.shadowProfileLength * shadowObj.price);
                total += shadowCost;
                breakdown.push({
                    name: `${shadowObj.name} (${calcState.shadowProfileLength} м.п.)`,
                    cost: shadowCost
                });
            }

            if (calcState.floatingContourLength > 0) {
                const floatingObj = window.PRICES.profiles.floating;
                const floatingCost = Math.round(calcState.floatingContourLength * floatingObj.price);
                total += floatingCost;
                breakdown.push({
                    name: `${floatingObj.name} (${calcState.floatingContourLength} м.п.)`,
                    cost: floatingCost
                });
            }

            TRACK_SLIDER_META.forEach(item => {
                const len = calcState[item.stateKey] || 0;
                if (len > 0) {
                    const trackObj = getProfileConfig(item.profileKey);
                    const trackCost = Math.round(len * trackObj.price);
                    total += trackCost;
                    breakdown.push({
                        name: `${trackObj.name} (${len} м.п.)`,
                        cost: trackCost
                    });
                }
            });

            [['led_power_supply', calcState.ledPowerCount, 'шт.'], ['shadow_diffuser', calcState.shadowDiffuserCount, 'шт.'], ['power_supply_grille', calcState.powerGrilleCount, 'шт.']].forEach(([id, quantity, unit]) => {
                const item=getExtraServiceById(id);
                if (!item || quantity <= 0) return;
                const price=Number(item.price) || 0, cost=Math.round(quantity*price);
                total+=cost;
                breakdown.push({name:`${item.name} (${quantity} ${unit})${price ? '' : ' — цена не указана'}`,cost});
            });

            if (calcState.curtainLength > 0) {
                const curtainObj = getCurtainById(calcState.curtainType);
                if (curtainObj) {
                    const curtainCost = Math.round(calcState.curtainLength * curtainObj.price);
                    total += curtainCost;
                    breakdown.push({
                        name: `Гардина: ${curtainObj.name} (${calcState.curtainLength} м.п.)`,
                        cost: curtainCost
                    });
                }
            }

            if (calcState.corners > 0) {
                const cornerSvc = getExtraServiceById('corner');
                const cornerPrice = cornerSvc ? cornerSvc.price : window.PRICES.extras.corner;
                const cornerTitle = cornerSvc ? cornerSvc.name : 'Дополнительные углы';
                const cornerCost = calcState.corners * cornerPrice;
                total += cornerCost;
                breakdown.push({
                    name: `${cornerTitle} (${calcState.corners} шт.)`,
                    cost: cornerCost
                });
            }

            if (calcState.pipes > 0) {
                const pipeSvc = getExtraServiceById('pipe');
                const pipePrice = pipeSvc ? pipeSvc.price : window.PRICES.extras.pipe;
                const pipeTitle = pipeSvc ? pipeSvc.name : 'Обвод труб отопления';
                const pipeCost = calcState.pipes * pipePrice;
                total += pipeCost;
                breakdown.push({
                    name: `${pipeTitle} (${calcState.pipes} шт.)`,
                    cost: pipeCost
                });
            }

            ['gx53', 'tube', 'track'].forEach(catKey => {
                const cat = LAMP_VARIANTS_CATALOG[catKey];
                cat.items.forEach(variant => {
                    const qty = calcState.lampVariants[variant.id] || 0;
                    if (qty > 0) {
                        const cost = qty * variant.price;
                        total += cost;
                        breakdown.push({
                            name: `${variant.name} (${qty} ${variant.unit}.)`,
                            cost: cost
                        });
                    }
                });
            });

            if (calcState.chandelier) {
                const chandelierSvc = getExtraServiceById('chandelier');
                const chandelierPrice = chandelierSvc ? chandelierSvc.price : window.PRICES.extras.chandelier;
                const chandelierTitle = chandelierSvc ? chandelierSvc.name : 'Закладная платформа + монтаж люстры';
                total += chandelierPrice;
                breakdown.push({
                    name: chandelierTitle,
                    cost: chandelierPrice
                });
            }

            if (calcState.lightLinesLengthCm > 0) {
                const shade = getLightLineById(calcState.lightLinesShade);
                if (shade) {
                    const cost = Math.round(calcState.lightLinesLengthCm / 100 * Number(shade.price));
                    total += cost;
                    breakdown.push({ name: `Световая линия: ${shade.name} (${calcState.lightLinesLengthCm} см)`, cost });
                }
            }

            if (calcState.ledEnabled && calcState.ledLength > 0) {
                const ledObj = window.PRICES.led[calcState.ledType] || window.PRICES.led.single;
                const ledCost = calcState.ledLength * ledObj.price;
                total += ledCost;
                breakdown.push({
                    name: `${ledObj.name} (${calcState.ledLength} м) + БП`,
                    cost: ledCost
                });
            }

            EXTRA_SERVICES_LIST.filter(s => s.inStep4).forEach(svc => {
                if(!svc.isBuiltin){
                    const quantity=Number(calcState.serviceQuantities?.[svc.id])||0;
                    if(quantity>0){const cost=Math.round(quantity*svc.price);total+=cost;breakdown.push({name:`${svc.name} (${quantity} ${svc.unit==='per_m'?'м':'шт.'})`,cost});}
                    return;
                }
                if (!calcState.selectedExtraServices[svc.id]) return;
                if (svc.unit === 'per_m') {
                    if (calcState.perimeter > 0) {
                        const cost = Math.round(calcState.perimeter * svc.price);
                        total += cost;
                        breakdown.push({
                            name: `${svc.name} (${calcState.perimeter} м)`,
                            cost: cost
                        });
                    }
                } else {
                    total += svc.price;
                    breakdown.push({
                        name: svc.name,
                        cost: svc.price
                    });
                }
            });

            for(const item of ceilingEstimateRows()){
                total+=item.cost??0;
                breakdown.push(item);
            }
            calcState.baseTotalPrice = total;
            calcState.totalPrice = total;
            calcState.discountAmount = 0;
            calcState.breakdown = breakdown;

            const totalEl = document.getElementById('total-price');
            const perM2El = document.getElementById('price-per-m2');
            const breakdownEl = document.getElementById('breakdown-list');

            if (total === 0 && !breakdown.length) {
                totalEl.textContent = '0 ₽';
                perM2El.textContent = '0 ₽ / м²';
                breakdownEl.innerHTML = `
                    <div class="py-4 text-center text-stone-400 italic">
                        Укажите площадь или выберите светильники для начала расчёта
                    </div>
                `;
            } else {
                totalEl.textContent = `${total.toLocaleString('ru-RU')} ₽`;

                const perM2 = calcState.area > 0 ? Math.round(total / calcState.area) : 0;
                perM2El.textContent = perM2 > 0 ? `≈ ${perM2.toLocaleString('ru-RU')} ₽ / м²` : '—';

                breakdownEl.innerHTML = breakdown.map(item => `
                    <div class="flex justify-between items-center text-xs py-1.5 border-b border-emerald-200/60 last:border-0">
                        <span class="text-stone-700 pr-2">${escAttr(item.name)}</span>
                        <span class="font-extrabold text-emerald-800 whitespace-nowrap">${item.cost==null?'Цена не задана':item.cost.toLocaleString('ru-RU')+' ₽'}</span>
                    </div>
                `).join('');
            }
        }

        function updateHeroQuickPrice() {
            const area = 18;
            const baseFabricPrice = (getFabricById('matte') || FABRICS_LIST[0])?.price || window.PRICES.fabrics.matte.price;
            const cost = (area * baseFabricPrice) + (6 * window.PRICES.lamps.gx53.price);
            const el = document.getElementById('hero-quick-price');
            if (el) el.textContent = `${cost.toLocaleString('ru-RU')} ₽`;
        }

        // ================= WHATSAPP ОТПРАВКА =================
        const WHATSAPP_PHONE = '79389049668';

        function openWhatsAppUrl(msg) {
            const encodedMsg = encodeURIComponent(msg);
            const waUrl = `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodedMsg}`;

            try {
                const tempLink = document.createElement('a');
                tempLink.href = waUrl;
                tempLink.target = '_blank';
                tempLink.rel = 'noopener noreferrer';
                document.body.appendChild(tempLink);
                tempLink.click();
                document.body.removeChild(tempLink);
            } catch (err) {
                window.location.href = waUrl;
            }
        }

        function requestMeasurementInWhatsApp() {
            let msg = 'Здравствуйте! Хочу вызвать замерщика от компании SIHA на бесплатный замер потолков.';
            if (calcState.totalPrice > 0) {
                msg += ` Предварительный расчет на сайте: ${calcState.totalPrice.toLocaleString('ru-RU')} ₽ (Площадь: ${calcState.area} м²). Когда мастер сможет приехать?`;
            } else {
                msg += ' Подскажите, когда мастер сможет приехать с образцами полотен и светильников?';
            }
            openWhatsAppUrl(msg);
        }

        function sendCalculationToWhatsApp() {
            if (calcState.totalPrice === 0 && !ceilingEstimateRows().length) {
                requestMeasurementInWhatsApp();
                return;
            }

            let msg = `Здравствуйте! Рассчитал(а) смету натяжного потолка на сайте компании SIHA:\n\n`;
            if (window.activeMasterSession && window.activeMasterSession.role === 'master') {
                msg += `🛠 Мастер: ${window.activeMasterSession.owner}\n`;
            }
            msg += ` Площадь: ${calcState.area} м²\n`;
            msg += ` Периметр: ${calcState.perimeter} м.п.\n`;
            for(const item of ceilingEstimateRows()){
                const cost=item.cost==null?'цена не задана':item.cost.toLocaleString('ru-RU')+' ₽';
                msg += ' '+item.name+' · '+cost+'\n';
            }
            msg += ` Полотно: ${getFabricById(calcState.fabricKey)?.shortName || getFabricById(calcState.fabricKey)?.name || 'Матовое'}\n`;

            ['gx53', 'tube', 'track'].forEach(catKey => {
                LAMP_VARIANTS_CATALOG[catKey].items.forEach(variant => {
                    const qty = calcState.lampVariants[variant.id] || 0;
                    if (qty > 0) {
                        msg += ` ${variant.name}: ${qty} ${variant.unit}.\n`;
                    }
                });
            });

            if (calcState.ledPowerCount > 0) msg += ` Блок питания светодиодной ленты: ${calcState.ledPowerCount} шт.\n`;
            if (calcState.shadowDiffuserCount > 0) msg += ` Теневой диффузор: ${calcState.shadowDiffuserCount} шт.\n`;
            if (calcState.powerGrilleCount > 0) msg += ` Решётка под блок питания: ${calcState.powerGrilleCount} шт.\n`;
            if (calcState.chandelier) msg += `🌟 Центральная люстра: да\n`;
            if (calcState.lightLinesLengthCm > 0) {
                const shade = getLightLineById(calcState.lightLinesShade);
                if (shade) msg += ` Световая линия: ${calcState.lightLinesLengthCm} см (${shade.name})\n`;
            }

            if (calcState.ledEnabled && calcState.ledLength > 0) {
                msg += ` LED-лента: ${calcState.ledLength} м (${window.PRICES.led[calcState.ledType]?.name || 'Одноцветная'})\n`;
            }

            if (calcState.pipes > 0) msg += ` Обвод труб: ${calcState.pipes} шт.\n`;
            if (calcState.corners > 0) msg += ` Доп. углы: ${calcState.corners} шт.\n`;
            if (calcState.rubberInsertLength > 0) {
                const colorLabel = calcState.rubberInsertColor === 'black' ? 'чёрная' : 'белая';
                msg += ` Резиновая вставка (${colorLabel}): ${calcState.rubberInsertLength} м.п.\n`;
            }
            if (calcState.shadowProfileLength > 0) {
                msg += ` ${window.PRICES.profiles.shadow.name}: ${calcState.shadowProfileLength} м.п.\n`;
            }
            if (calcState.floatingContourLength > 0) {
                msg += ` ${window.PRICES.profiles.floating.name}: ${calcState.floatingContourLength} м.п.\n`;
            }
            TRACK_SLIDER_META.forEach(item => {
                const len = calcState[item.stateKey] || 0;
                if (len > 0) {
                    msg += ` ${getProfileConfig(item.profileKey).name}: ${len} м.п.\n`;
                }
            });
            if (calcState.curtainLength > 0) {
                const curtainObj = getCurtainById(calcState.curtainType);
                msg += ` Гардина (${curtainObj ? curtainObj.name : ''}): ${calcState.curtainLength} м.п.\n`;
            }
            if (calcState.optCornice) msg += ` Скрытый карниз ПК-5: да\n`;
            if (calcState.optMask) msg += ` Маскировочная лента: да\n`;

            msg += `\n ИТОГОВАЯ СТОИМОСТЬ: ${calcState.totalPrice.toLocaleString('ru-RU')} ₽\n\n`;
            msg += `Хочу подтвердить замер и проконсультироваться с мастером.`;

            openWhatsAppUrl(msg);
        }

        function copyEstimateToClipboard() {
            if (calcState.totalPrice === 0 && !ceilingEstimateRows().length) {
                showToast('Сначала заполните параметры калькулятора');
                return;
            }

            let text = `Смета натяжного потолка от компании SIHA:\n`;
            if (window.activeMasterSession && window.activeMasterSession.role === 'master') {
                text += `Мастер: ${window.activeMasterSession.owner}\n`;
            }
            text += `Площадь: ${calcState.area} м² | Периметр: ${calcState.perimeter} м.п.\n`;
            text += `Полотно: ${getFabricById(calcState.fabricKey)?.shortName || getFabricById(calcState.fabricKey)?.name}\n`;
            text += `------------------------------------\n`;
            calcState.breakdown.forEach(item => {
                const cost=item.cost==null?'цена не задана':item.cost.toLocaleString('ru-RU')+' ₽';
                text += `• ${item.name}: ${cost}\n`;
            });
            text += `------------------------------------\n`;
            text += `ИТОГО К ОПЛАТЕ: ${calcState.totalPrice.toLocaleString('ru-RU')} ₽\n`;
            text += `Телефон для связи: +7 (929) 896-67-36`;

            const tempInput = document.createElement('textarea');
            tempInput.value = text;
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);

            showToast('Смета скопирована в буфер обмена!');
        }

        function showToast(msg) {
            const toast = document.getElementById('toast-message');
            const textEl = document.getElementById('toast-text');
            if (!toast || !textEl) return;
            textEl.textContent = msg;
            toast.classList.remove('translate-y-20', 'opacity-0');
            clearTimeout(window._toastTimer);
            window._toastTimer = setTimeout(() => {
                toast.classList.add('translate-y-20', 'opacity-0');
            }, 3000);
        }

        // ================= ИНТЕРАКТИВНЫЙ ЧЕРТЁЖНИК ПОМЕЩЕНИЯ =================
        function createInitialBlueprintRoom(){
            return {id:'room_1',name:'Комната 1',
                vertices:[{x:100,y:100},{x:420,y:100},{x:420,y:340},{x:100,y:340}],
                items:[],diagonals:[]};
        }
        const blueprintState = {
            rooms:[createInitialBlueprintRoom()],
            activeRoomId:'room_1',
            tool: 'move',
            draggingVertexIdx: -1,
            draggingItemIdx: -1,
            draggingPolygon: null,
            selectedDiagonalStartIdx: -1,
            hoverSegmentIdx: -1,
            wallLabelBounds: [],
            zoom: 1,
            pxPerMeter: 80,
            activeBlueprintId: null,
            roomHeightCm: 270,
            ceilingFinish: 'matte', lightPattern: 'none', lightTone: 'warm', lightLengthCm: 0, lightHeightCm: 0, lightOffsetCm: 30
        };

        // Старые функции редактируют активную комнату через те же свойства состояния.
        function activeBlueprintRoom() { return blueprintState.rooms.find(room=>room.id===blueprintState.activeRoomId) || blueprintState.rooms[0]; }
        ['vertices','items','diagonals'].forEach(key=>Object.defineProperty(blueprintState,key,{get(){return activeBlueprintRoom()[key];},set(value){activeBlueprintRoom()[key]=value;},enumerable:true,configurable:true}));
        function allBlueprintVertices() { return blueprintState.rooms.flatMap(room=>room.vertices); }
        function allBlueprintItems() { return blueprintState.rooms.flatMap(room=>room.items); }
        function blueprintRulerPoints(){
            const ruler=blueprintState.ruler;
            return ruler?[ruler.start,ruler.end,ruler.preview].filter(Boolean):[];
        }
        function renderBlueprintRoomControls() {
            const locksButton=document.getElementById('ss-locks');
            if(locksButton)locksButton.hidden=!activeBlueprintRoom().smart;
            const select=document.getElementById('bp-room-select'), input=document.getElementById('bp-room-name');
            if(select){
                select.innerHTML='';
                blueprintState.rooms.forEach(room=>{const option=document.createElement('option');option.value=room.id;option.textContent=room.name;select.appendChild(option);});
                select.value=blueprintState.activeRoomId;
            }
            if(input) input.value=activeBlueprintRoom().name;
            const room=activeBlueprintRoom(), ledPattern=document.getElementById('bp-led-pattern'), ledLength=document.getElementById('bp-led-length'), ledHeight=document.getElementById('bp-led-height'), ledOffset=document.getElementById('bp-led-offset');
            if(ledPattern) ledPattern.value=room.lightPattern||'none';
            if(ledLength) ledLength.value=normalizeLedLengthCm(room.lightLengthCm)||'';
            if(ledHeight) ledHeight.value=Number(room.lightHeightCm)||'';
            if(ledOffset) ledOffset.value=blueprintLedOffsetCm(room);
            if(typeof CeilingStep!=="undefined")CeilingStep.sync(room);
        }
        function updateBlueprintLedSettings() {
            const room=activeBlueprintRoom();
            const length=document.getElementById('bp-led-length'), height=document.getElementById('bp-led-height'), offset=document.getElementById('bp-led-offset');
            room.lightLengthCm=Math.max(0,Number(length?.value)||0);
            room.lightHeightCm=Math.max(0,Number(height?.value)||0);
            if(offset)room.lightOffsetCm=Math.max(0,Number(offset.value)||0);
            drawBlueprintCanvas();
        }
        function updateBlueprintLedPreset(pattern) {
            const room=activeBlueprintRoom();
            if(room.lightPattern!==pattern){room.lightShiftXCm=0;room.lightShiftYCm=0;}
            room.lightPattern=pattern;
            drawBlueprintCanvas();
        }
        function normalizeLedLengthCm(value) {
            const n=Number(value)||0;
            // В ранней версии значение сохранялось в метрах (например, 2.3).
            // Переводим такие старые записи в сантиметры один раз при чтении.
            return n>0 && n<10 ? n*100 : n;
        }
        function blueprintLedOffsetCm(room) {
            const value=Number(room.lightOffsetCm);
            return Number.isFinite(value)?Math.max(0,value):30;
        }
        function roomLedSegments(room,clipToRoom=true){
            const pts=room.vertices,pattern=room.lightPattern||'none';if(pattern==='none'||pts.length<3)return [];
            const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
            const offsetPx=blueprintLedOffsetCm(room)/100*blueprintState.pxPerMeter;
            const maxH=Math.max(.05,1-2*offsetPx/Math.max(h,1));
            const requestedWidth=normalizeLedLengthCm(room.lightLengthCm);
            const requestedHeight=Number(room.lightHeightCm)||0;
            const lines=[];const add=(x1,y1,x2,y2)=>lines.push([{x:x1,y:y1},{x:x2,y:y2}]);
            const rect=(a,b,c,d)=>{add(a,b,c,b);add(c,b,c,d);add(c,d,a,d);add(a,d,a,b);};
            if(pattern==='line')add(.2,.5,.8,.5);
            if(pattern==='parallel'){add(.2,.38,.8,.38);add(.2,.62,.8,.62);}
            if(pattern==='frame')rect(.2,.22,.8,.78);
            if(pattern==='double'){rect(.15,.16,.58,.68);rect(.42,.32,.85,.84);}
            if(pattern==='cross'){add(.2,.5,.8,.5);add(.5,.2,.5,.8);}
            if(pattern==='triangle'){add(.5,.18,.15,.78);add(.15,.78,.85,.78);add(.85,.78,.5,.18);}
            if(pattern==='diamond'||pattern==='double_diamond'){
                const diamond=(x,y,radius)=>{
                    add(x,y-radius,x+radius,y);
                    add(x+radius,y,x,y+radius);
                    add(x,y+radius,x-radius,y);
                    add(x-radius,y,x,y-radius);
                };
                if(pattern==='diamond')diamond(.5,.5,.35);
                else {
                    diamond(.43,.36,.25);
                    diamond(.57,.64,.25);
                }
            }
            if(pattern==='zigzag'){add(.12,.7,.32,.3);add(.32,.3,.5,.7);add(.5,.7,.68,.3);add(.68,.3,.88,.7);}
            if(pattern==='triple'){add(.16,.3,.84,.3);add(.16,.5,.84,.5);add(.16,.7,.84,.7);}
            if(pattern==='broken_frame'){
                add(.15,.35,.15,.15);add(.15,.15,.4,.15);add(.6,.15,.85,.15);add(.85,.15,.85,.35);
                add(.85,.65,.85,.85);add(.85,.85,.6,.85);add(.4,.85,.15,.85);add(.15,.85,.15,.65);
            }
            if(pattern==='corners'){add(.15,.6,.15,.15);add(.15,.15,.6,.15);add(.4,.85,.85,.85);add(.85,.85,.85,.4);}
            if(pattern==='nested_corners'){
                add(.15,.15,.15,.85);add(.15,.85,.85,.85);
                add(.35,.15,.35,.65);add(.35,.65,.85,.65);
                add(.55,.15,.55,.45);add(.55,.45,.85,.45);
            }
            if(pattern==='staggered'){add(.15,.25,.65,.25);add(.3,.5,.8,.5);add(.45,.75,.85,.75);}
            if(pattern==='hexagon'){add(.3,.18,.7,.18);add(.7,.18,.86,.5);add(.86,.5,.7,.82);add(.7,.82,.3,.82);add(.3,.82,.14,.5);add(.14,.5,.3,.18);}
            if(!lines.length)return [];
            const points=lines.flat(),minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x));
            const minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
            const spanX=Math.max(maxX-minX,.001),spanY=maxY-minY;
            // Размеры задают фактический габарит рисунка, включая рамки и фигуры.
            // Пустое поле оставляет прежний автоматический размер.
            const scaleX=requestedWidth>0?Math.min(1/spanX,requestedWidth/100*blueprintState.pxPerMeter/(spanX*w)):1;
            const scaleY=requestedHeight>0&&spanY>0
                ?Math.min(maxH/spanY,requestedHeight/100*blueprintState.pxPerMeter/(spanY*h))
                :requestedWidth>0?Math.min(maxH,requestedWidth/100*blueprintState.pxPerMeter/(.6*h)):maxH;
            const shiftX=(Number(room.lightShiftXCm)||0)/100*blueprintState.pxPerMeter,shiftY=(Number(room.lightShiftYCm)||0)/100*blueprintState.pxPerMeter;
            const point=p=>({x:left+(0.5+(p.x-(minX+maxX)/2)*scaleX)*w+shiftX,y:top+(0.5+(p.y-(minY+maxY)/2)*scaleY)*h+shiftY});
            const scaledLines=lines.map(([a,b])=>[point(a),point(b)]);
            if(!clipToRoom)return scaledLines;
            // Разбиваем линии по пересечениям с контуром: для Г- и П-образных комнат лента остаётся внутри.
            return scaledLines.flatMap(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,ts=[0,1];for(let i=0;i<pts.length;i++){const c=pts[i],d=pts[(i+1)%pts.length],ex=d.x-c.x,ey=d.y-c.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-8)continue;const t=((c.x-a.x)*ey-(c.y-a.y)*ex)/den,u=((c.x-a.x)*dy-(c.y-a.y)*dx)/den;if(t>0&&t<1&&u>=0&&u<=1)ts.push(t);}ts.sort((x,y)=>x-y);const out=[];for(let i=0;i<ts.length-1;i++){const t=ts[i],v=ts[i+1],m=(t+v)/2;if(v-t>1e-7&&blueprintContainsPoint(pts,a.x+dx*m,a.y+dy*m))out.push([{x:a.x+dx*t,y:a.y+dy*t},{x:a.x+dx*v,y:a.y+dy*v}]);}return out;});
        }
        function setBlueprintPresetPosition(room,xCm,yCm) {
            const oldX=room.lightShiftXCm,oldY=room.lightShiftYCm;
            room.lightShiftXCm=xCm;room.lightShiftYCm=yCm;
            const segments=roomLedSegments(room,false);
            if(segments.length&&segments.every(([a,b])=>setBlueprintStripEnds(room,{},a,b)))return true;
            room.lightShiftXCm=oldX;room.lightShiftYCm=oldY;return false;
        }
        function blueprintLedResizeHandles(room, segments=roomLedSegments(room)) {
            if(!segments.length)return [];
            const points=segments.flat(),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
            const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
            const handles=[{axis:'width',x:maxX,y:(minY+maxY)/2,sizeCm:(maxX-minX)/blueprintState.pxPerMeter*100}];
            if(maxY-minY>1)handles.push({axis:'height',x:(minX+maxX)/2,y:maxY,sizeCm:(maxY-minY)/blueprintState.pxPerMeter*100});
            return handles;
        }
        function blueprintLedWallDimensions(room, segments=roomLedSegments(room)) {
            if(!segments.length)return [];
            const points=segments.flat(),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
            const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
            const midpoint=(matches,axis)=>matches.reduce((sum,p)=>sum+p[axis],0)/matches.length;
            const anchors=[
                {side:'top',from:{x:midpoint(points.filter(p=>Math.abs(p.y-minY)<.5),'x'),y:minY},dx:0,dy:-1},
                {side:'right',from:{x:maxX,y:midpoint(points.filter(p=>Math.abs(p.x-maxX)<.5),'y')},dx:1,dy:0},
                {side:'bottom',from:{x:midpoint(points.filter(p=>Math.abs(p.y-maxY)<.5),'x'),y:maxY},dx:0,dy:1},
                {side:'left',from:{x:minX,y:midpoint(points.filter(p=>Math.abs(p.x-minX)<.5),'y')},dx:-1,dy:0}
            ];
            return anchors.flatMap(({side,from,dx,dy})=>{
                let nearest=Infinity;
                const vertices=room.vertices;
                for(let i=0;i<vertices.length;i++){
                    const a=vertices[i],b=vertices[(i+1)%vertices.length];
                    const ex=b.x-a.x,ey=b.y-a.y,den=dx*ey-dy*ex;
                    if(Math.abs(den)<1e-8)continue;
                    const rx=a.x-from.x,ry=a.y-from.y;
                    const distance=(rx*ey-ry*ex)/den;
                    const alongWall=(rx*dy-ry*dx)/den;
                    if(distance>=-1e-6&&alongWall>=-1e-6&&alongWall<=1+1e-6)nearest=Math.min(nearest,Math.max(0,distance));
                }
                return Number.isFinite(nearest)?[{side,from,to:{x:from.x+dx*nearest,y:from.y+dy*nearest},distanceCm:Math.round(nearest/blueprintState.pxPerMeter*1000)/10}]:[];
            });
        }
        function isBlueprintLamp(item){
            return ['gx53','tube','chandelier'].includes(item.type);
        }
        function blueprintLampDimensions(room){
            const lamps=room.items.filter(isBlueprintLamp),pairs=new Set(),dimensions=[];
            const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
            const cm=(a,b)=>Math.round(distance(a,b)/blueprintState.pxPerMeter*1000)/10;
            const vertices=room.smart||room.vertices.some(p=>p.arcSweep)?WallCurve.contour(room).points:room.vertices;
            const span=axis=>Math.max(...lamps.map(p=>p[axis]))-Math.min(...lamps.map(p=>p[axis]));
            const horizontal=span('x')>=span('y');
            const across=horizontal?'y':'x',along=horizontal?'x':'y';
            const [first,last]=horizontal?['left','right']:['top','bottom'];
            const rows=[];
            for(const lamp of [...lamps].sort((a,b)=>a[across]-b[across])){
                const row=rows.find(group=>Math.abs(group[0][across]-lamp[across])<=12);
                if(row)row.push(lamp);else rows.push([lamp]);
            }
            const ends=new Map();
            for(const row of rows){
                row.sort((a,b)=>a[along]-b[along]);
                ends.set(row[0],[first]);
                if(row.length===1)ends.get(row[0]).push(last);else ends.set(row.at(-1),[last]);
            }
            for(const [index,lamp] of lamps.entries()){
                const id=blueprintDimensionItemId(lamp);
                const rays=blueprintLedWallDimensions({vertices},[[lamp,lamp]]);
                const nearest=rays.filter(d=>d.side!==first&&d.side!==last).sort((a,b)=>a.distanceCm-b.distanceCm)[0];
                for(const d of rays.filter(d=>d===nearest||ends.get(lamp)?.includes(d.side))){
                    dimensions.push({...d,items:[lamp],wallLetter:'Стена',key:'lamp:'+id+':'+d.side,title:'Светильник '+(index+1)+' · до стены'});
                }
                let closest=null;
                for(const other of lamps){
                    if(other!==lamp&&(!closest||distance(lamp,other)<distance(lamp,closest)))closest=other;
                }
                if(!closest)continue;
                const pair=[id,blueprintDimensionItemId(closest)].sort().join(':');
                if(pairs.has(pair))continue;
                pairs.add(pair);
                dimensions.push({from:lamp,to:closest,items:[lamp,closest],distanceCm:cm(lamp,closest),wallLetter:'Между',key:'lamp-pair:'+pair,title:'Между светильниками'});
            }
            return dimensions;
        }
        function blueprintItemAlignmentBounds(item){
            let rx=0,ry=0;const ppm=blueprintState.pxPerMeter;
            if(item.type==='ceiling_ring')rx=ry=item.outerRadiusM*ppm;
            else if(item.type==='led_strip'||item.type==='track'||item.type==='curtain'){
                const half=(item.type!=='led_strip'?blueprintTrackLengthM(item)/2:(Number(item.lengthM)||1)/2)*ppm,angle=Number(item.angle)||0;
                rx=Math.abs(Math.cos(angle)*half);ry=Math.abs(Math.sin(angle)*half);
            }
            return {x:item.x,y:item.y,left:item.x-rx,right:item.x+rx,top:item.y-ry,bottom:item.y+ry};
        }
        function snapBlueprintObjectToGuides(room,item,position){
            const a=blueprintItemAlignmentBounds({...item,...position}),result={...position};
            const lamp=isBlueprintLamp(item);
            for(const [axis,keys] of [['x',['x','left','right']],['y',['y','top','bottom']]]){
                let best=null;
                for(const other of room.items){
                    if(other===item||(lamp&&!isBlueprintLamp(other)))continue;
                    const b=blueprintItemAlignmentBounds(other);
                    for(const key of lamp?[axis]:keys){
                        const delta=b[key]-a[key];
                        if(Math.abs(delta)<=(lamp?12:8)&&(!best||Math.abs(delta)<Math.abs(best.delta)))best={delta};
                    }
                }
                if(best)result[axis]+=best.delta;
            }
            return result;
        }
        function blueprintAlignmentGuides(room,index){
            const item=room.items[index];if(!item)return [];
            const a=blueprintItemAlignmentBounds(item),guides=[];
            room.items.forEach(other=>{
                if(other===item||(isBlueprintLamp(item)&&!isBlueprintLamp(other)))return;
                const b=blueprintItemAlignmentBounds(other);
                for(const [axis,keys] of [['x',['x','left','right']],['y',['y','top','bottom']]]){
                    const match=keys.map(key=>({key,diff:Math.abs(a[key]-b[key])})).sort((p,q)=>p.diff-q.diff)[0];
                    if(match.diff>.75)continue;
                    const coordinate=b[match.key];
                    if(axis==='x')guides.push({from:{x:coordinate,y:Math.min(a.top,b.top)-20},to:{x:coordinate,y:Math.max(a.bottom,b.bottom)+20}});
                    else guides.push({from:{x:Math.min(a.left,b.left)-20,y:coordinate},to:{x:Math.max(a.right,b.right)+20,y:coordinate}});
                }
            });
            return guides;
        }
        function blueprintRingDimensions(room,tier=null){
            const rings=(room.items||[]).filter(item=>item.type==='ceiling_ring');
            const ppm=blueprintState.pxPerMeter,result=[];
            rings.forEach((ring,index)=>{
                const ringId=blueprintDimensionItemId(ring);
                const r=ring.outerRadiusM*ppm;
                const frameAxes=tier?.rings.some(candidate=>candidate.center===ring)?tier.box.axes:null;
                const center=frameAxes?frameAxes.toLocal(ring):ring;
                const {x,y}=center;
                const segments=[[{x:x-r,y},{x:x+r,y}],[{x,y:y-r},{x,y:y+r}]];
                const boundary=frameAxes?{vertices:tier.frame.map(frameAxes.toLocal)}:room;
                const offsets=blueprintLedWallDimensions(boundary,segments);
                offsets.forEach(offset=>{
                    const dimension=frameAxes?{...offset,from:frameAxes.toWorld(offset.from),to:frameAxes.toWorld(offset.to)}:offset;
                    const {from,to}=dimension,dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
                    const ux=len?dx/len:0,uy=len?dy/len:0;
                    const blocked=rings.some(other=>{
                        if(other===ring)return false;
                        const vx=other.x-from.x,vy=other.y-from.y,t=vx*ux+vy*uy,side=Math.abs(vx*uy-vy*ux),radius=other.outerRadiusM*ppm;
                        if(side>radius)return false;
                        const reach=Math.sqrt(Math.max(0,radius*radius-side*side));
                        return t+reach>0&&t-reach<len;
                    });
                    if(!blocked){
                        const wall=frameAxes?-1:room.vertices.findIndex((a,i)=>{const b=room.vertices[(i+1)%room.vertices.length];return distToSegment(to.x,to.y,a.x,a.y,b.x,b.y)<1e-4;});
                        const wallLetter=frameAxes?'До уровня':wall>=0?getWallLetterLabel(wall):'До стены';
                        result.push({...dimension,items:[ring],ring:frameAxes?ring:null,wallLetter,dimensionKey:'ring-wall:'+ringId+':'+dimension.side,dimensionTitle:'Круг '+(index+1)+' · отступ'});
                    }
                });
            });
            return result;
        }
        function blueprintLedEndCut(room,point,other,offset,segments,index){
            const ppm=blueprintState.pxPerMeter,p={x:point.x/ppm,z:point.y/ppm};
            const ends=[{x:p.x+offset.x,z:p.z+offset.z},{x:p.x-offset.x,z:p.z-offset.z}];
            const joined=segments.some(([a,b],i)=>i!==index&&(Math.hypot(a.x-point.x,a.y-point.y)<1e-5||Math.hypot(b.x-point.x,b.y-point.y)<1e-5));
            if(joined)return ends;
            const length=Math.hypot(other.x-point.x,other.y-point.y);if(length<1e-8)return ends;
            const dx=(point.x-other.x)/length,dz=(point.y-other.y)/length;
            // Continue a free terminal towards the first wall in its own direction.
            // Include the usual 30 cm edge inset; do not extend internal joins.
            let wall=null,best=.35;
            room.vertices.forEach((v,i)=>{
                const next=room.vertices[(i+1)%room.vertices.length],a={x:v.x/ppm,z:v.y/ppm},ex=(next.x-v.x)/ppm,ez=(next.y-v.y)/ppm;
                const length2=ex*ex+ez*ez;if(length2<1e-10)return;
                const den=dx*ez-dz*ex;if(Math.abs(den)<1e-8)return;
                const rx=a.x-p.x,rz=a.z-p.z;
                const distance=(rx*ez-rz*ex)/den,along=(rx*dz-rz*dx)/den;
                if(distance>=-1e-6&&distance<=best&&along>=-1e-6&&along<=1+1e-6){best=Math.max(0,distance);wall={a,ex,ez,den};}
            });
            if(!wall)return ends;
            return ends.map(end=>{
                const t=((wall.a.x-end.x)*wall.ez-(wall.a.z-end.z)*wall.ex)/wall.den;
                return {x:end.x+dx*t,z:end.z+dz*t};
            });
        }
        function roomLedRenderSegments(room){
            const segments=[...roomLedSegments(room),...(room.items||[]).filter(item=>item.type==='led_strip').map(blueprintStripEnds)];
            const result=[];
            const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-5;
            for(const [a,b] of segments){
                if(near(a,b))continue;
                if(!result.some(([p,q])=>(near(a,p)&&near(b,q))||(near(a,q)&&near(b,p))))result.push([a,b]);
            }
            return result;
        }
        function roomContourTone(room){
            if(['warm','neutral','cool'].includes(room.contourTone))return room.contourTone;
            if(/^#[0-9a-f]{6}$/i.test(room.contourColor||'')){
                const red=parseInt(room.contourColor.slice(1,3),16),blue=parseInt(room.contourColor.slice(5,7),16);
                if(red-blue>20)return 'warm';if(blue-red>20)return 'cool';
            }
            return 'neutral';
        }
        function room3dLedColor(tone){return {warm:'#ffb76e',neutral:'#fff4e5',cool:'#d9eaff'}[tone]||'#fff4e5';}
        function roomLedColor(room){return {warm:'#ff9b42',neutral:'#fff0d4',cool:'#9bcaff'}[room.lightTone]||'#ff9e45';}
        function selectBlueprintRoom(id, redraw=true) {
            if(!blueprintState.rooms.some(room=>room.id===id))return;
            blueprintState.activeRoomId=id;blueprintState.selectedDiagonalStartIdx=-1;blueprintState.ledStart=null;
            blueprintState.draggingVertexIdx=-1;blueprintState.draggingItemIdx=-1;blueprintState.draggingPolygon=null;
            renderBlueprintRoomControls();if(redraw)drawBlueprintCanvas();
        }
        function renameBlueprintRoom(value) {
            activeBlueprintRoom().name=String(value||'').trim().slice(0,80)||'Комната';
            renderBlueprintRoomControls();drawBlueprintCanvas();
        }
        function addBlueprintRoom() {
            const points=allBlueprintVertices(),ppm=blueprintState.pxPerMeter;
            const left=Math.max(...points.map(p=>p.x))+ppm*0.75,top=Math.min(...points.map(p=>p.y));
            const room={id:'room_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),name:'Комната '+(blueprintState.rooms.length+1),lightPattern:'none',lightTone:'warm',lightLengthCm:0,lightHeightCm:0,lightOffsetCm:30,vertices:[{x:left,y:top},{x:left+4*ppm,y:top},{x:left+4*ppm,y:top+3*ppm},{x:left,y:top+3*ppm}],items:[],diagonals:[]};
            blueprintState.rooms.push(room);blueprintState.activeRoomId=room.id;
            blueprintState.selectedDiagonalStartIdx=-1;renderBlueprintRoomControls();fitBlueprintRooms();
        }
        function removeBlueprintRoom() {
            if (blueprintState.rooms.length <= 1) { showToast('В плане должна оставаться хотя бы одна комната'); return; }
            const roomId = blueprintState.activeRoomId;
            const overlay = document.createElement('div');
            overlay.className = 'cad-dimension-overlay';
            overlay.innerHTML = `<div class="cad-dimension-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-room-title"><div class="cad-dimension-header"><span class="cad-dimension-kicker">УДАЛЕНИЕ КОМНАТЫ</span></div><p id="remove-room-title" class="cad-dimension-label"></p><div class="cad-dimension-actions"><button type="button" data-cancel>Отмена</button><button type="button" data-delete>Удалить</button></div></div>`;
            overlay.querySelector('#remove-room-title').textContent = 'Удалить комнату «' + activeBlueprintRoom().name + '» со всеми элементами?';
            document.body.appendChild(overlay);
            overlay.querySelector('[data-cancel]').onclick = () => overlay.remove();
            overlay.querySelector('[data-delete]').onclick = () => {
                if (blueprintState.rooms.length > 1 && blueprintState.rooms.some(room => room.id === roomId)) {
                    if(activeBlueprintRoom().smart)SketchProject.detach(activeBlueprintRoom());
                    blueprintState.rooms = blueprintState.rooms.filter(room => room.id !== roomId);
                    selectBlueprintRoom(blueprintState.rooms[0].id, false);
                    fitBlueprintRooms();
                    showToast('Комната удалена');
                }
                overlay.remove();
            };
            overlay.onclick = ev => { if (ev.target === overlay) overlay.remove(); };
            overlay.querySelector('[data-cancel]').focus();
        }
        function fitBlueprintRooms() {
            const canvas=document.getElementById('blueprint-canvas');if(!canvas)return;
            const rect=canvas.getBoundingClientRect(),points=allBlueprintVertices();
            if(!rect.width||!rect.height||!points.length)return;
            const xs=points.map(p=>p.x),ys=points.map(p=>p.y),minX=Math.min(...xs),minY=Math.min(...ys),width=Math.max(...xs)-minX,height=Math.max(...ys)-minY;
            const ratio=Math.min(Math.max(60,rect.width-100)/Math.max(width,1),Math.max(60,rect.height-110)/Math.max(height,1));
            [...points,...allBlueprintItems(),...blueprintRulerPoints()].forEach(p=>{p.x=(p.x-minX)*ratio+50;p.y=(p.y-minY)*ratio+55;});
            blueprintState.pxPerMeter*=ratio;blueprintState.zoom=blueprintState.pxPerMeter/80;
            centerBlueprintView();updateBlueprintZoomUI();drawBlueprintCanvas();
        }
        function blueprintContainsPoint(points,x,y) {
            let inside=false;
            for(let i=0,j=points.length-1;i<points.length;j=i++){
                const a=points[i],b=points[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
            }
            return inside;
        }
        function nearestBlueprintWall(room,pos) {
            let best=null;
            room.vertices.forEach((a,index)=>{
                if((room.smart||a.arcSweep)&&WallCurve.sweep(room,index))return;
                const b=room.vertices[(index+1)%room.vertices.length];
                const dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
                if(length2<1)return;
                const t=Math.max(0,Math.min(1,((pos.x-a.x)*dx+(pos.y-a.y)*dy)/length2));
                const x=a.x+t*dx,y=a.y+t*dy,distance=Math.hypot(pos.x-x,pos.y-y);
                if(!best||distance<best.distance)best={room,index,t,x,y,distance,lengthPx:Math.sqrt(length2)};
            });
            return best;
        }
        function blueprintOpeningGeometry(room,item,flip=item.flip) {
            const a=room.vertices[item.wallIdx],b=room.vertices[(item.wallIdx+1)%room.vertices.length];
            if(!a||!b)return null;
            const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
            if(length<1)return null;
            const ux=dx/length,uy=dy/length;
            const widthPx=Math.min(length,Math.max(10,Number(item.widthCm)||90)/100*blueprintState.pxPerMeter);
            const half=widthPx/2,t=Math.max(half/length,Math.min(1-half/length,Number(item.t)||0));
            const center={x:a.x+dx*t,y:a.y+dy*t};
            const p1={x:center.x-ux*half,y:center.y-uy*half},p2={x:center.x+ux*half,y:center.y+uy*half};
            const area=room.vertices.reduce((sum,p,i)=>{const q=room.vertices[(i+1)%room.vertices.length];return sum+p.x*q.y-q.x*p.y;},0);
            const sign=(area>=0?1:-1)*(flip?-1:1);
            return {center,p1,p2,ux,uy,nx:-uy*sign,ny:ux*sign,widthPx,widthCm:Math.round(widthPx/blueprintState.pxPerMeter*100)};
        }
        let blueprintOpeningPreview=null;
        function editBlueprintOpening(room,item) {
            const opening=blueprintOpeningGeometry(room,item);
            if(!opening)return;
            const overlay=document.createElement('div');
            overlay.className='cad-dimension-overlay';
            overlay.innerHTML=`<div class="cad-dimension-dialog" role="dialog" aria-modal="true" aria-labelledby="opening-title"><div class="cad-dimension-header"><span class="cad-dimension-kicker">ПРОЁМ НА СТЕНЕ</span></div><label id="opening-title" class="cad-dimension-label" for="opening-width">${item.type==='window'?'Ширина окна':'Ширина двери'}, см</label><div class="cad-dimension-field"><input id="opening-width" type="number" min="10" step="1"></div><div class="cad-dimension-actions"><button type="button" data-flip>Сменить сторону</button><button type="button" data-cancel>Отмена</button><button type="button" data-save>Сохранить</button></div></div>`;
            const input=overlay.querySelector('#opening-width');
            input.max=Math.max(10,Math.floor(Math.hypot(room.vertices[(item.wallIdx+1)%room.vertices.length].x-room.vertices[item.wallIdx].x,room.vertices[(item.wallIdx+1)%room.vertices.length].y-room.vertices[item.wallIdx].y)/blueprintState.pxPerMeter*100));
            input.value=opening.widthCm;
            let flip=item.flip;
            overlay.querySelector('[data-flip]').hidden=item.type!=='door';
            overlay.querySelector('[data-flip]').onclick=()=>{
                flip=!flip;
                blueprintOpeningPreview={item,flip};
                drawBlueprintCanvas({transient:true});
            };
            const close=()=>{blueprintOpeningPreview=null;overlay.remove();drawBlueprintCanvas({transient:true});};
            overlay.querySelector('[data-cancel]').onclick=close;
            overlay.querySelector('[data-save]').onclick=()=>{
                const width=Number(input.value);
                if(!Number.isFinite(width)||width<10||width>Number(input.max)){input.reportValidity();return;}
                if(Boolean(flip)!==Boolean(item.flip))item.flip=flip;
                item.widthCm=width;
                blueprintOpeningPreview=null;
                overlay.remove();
                drawBlueprintCanvas();
            };
            overlay.onclick=e=>{if(e.target===overlay)close();};
            input.onkeydown=e=>{if(e.key==='Enter')overlay.querySelector('[data-save]').click();if(e.key==='Escape')close();};
            document.body.appendChild(overlay);input.focus();input.select();
        }

        let room3dEngine = null;
        function load3dLibrary(url, name) {
            if (window[name]) return Promise.resolve();
            return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=url;script.onload=resolve;script.onerror=()=>reject(new Error('Не удалось загрузить встроенную 3D-библиотеку. Переустановите приложение.'));document.head.appendChild(script);});
        }
        function load3dPlugin(url) {
            return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=url;script.onload=resolve;script.onerror=()=>reject(new Error('Не удалось загрузить встроенный загрузчик GLB.'));document.head.appendChild(script);});
        }
        async function openRoom3D() {
            const room=activeBlueprintRoom();
            const overlay=document.createElement('div');
            overlay.className = 'room3d-overlay';
            overlay.style.cssText='position:fixed;inset:0;z-index:200;background:#10151d;display:flex;flex-direction:column;color:white';
            overlay.innerHTML = '<header class="room3d-header"><strong>3D</strong><span data-name></span><div class="room3d-header-actions"><a class="room3d-credits" href="models/credits.html" target="_blank" rel="noopener">Ресурсы</a><button type="button" class="cad-secondary" data-settings aria-expanded="true">Настройки</button><button type="button" class="cad-secondary" data-close>Закрыть</button></div></header><div class="room3d-viewport"><canvas data-canvas></canvas><div data-status class="room3d-status">Загрузка 3D…</div></div>';
            overlay.querySelector('[data-name]').textContent=room.name;
            const panel=document.createElement('div');
            panel.className = 'room3d-interior-panel';
            panel.innerHTML = `
                <label class="room3d-field">Световые линии
                    <select id="room3d-pattern" class="room3d-control">
                        <option value="none">Без ленты</option><option value="line">Линия</option>
                        <option value="parallel">Две линии</option><option value="triple">Три линии</option>
                        <option value="frame">Прямоугольник</option><option value="double">Два прямоугольника</option>
                        <option value="cross">Пересечение</option><option value="triangle">Треугольник</option>
                        <option value="diamond">Ромб</option><option value="double_diamond">Двойной ромб</option><option value="hexagon">Шестиугольник</option>
                        <option value="zigzag">Зигзаг</option><option value="broken_frame">Разорванная рамка</option><option value="corners">Встречные уголки</option><option value="nested_corners">Вложенные уголки</option><option value="staggered">Смещённые линии</option>
                    </select>
                </label>
                <label class="room3d-field">Температура
                    <select id="room3d-tone" class="room3d-control">
                        <option value="warm">2700 K · Тёплый</option><option value="neutral">4000 K · Нейтральный</option>
                        <option value="cool">6500 K · Холодный</option>
                    </select>
                </label>
                <label class="room3d-field">Ширина, см <span class="room3d-range"><input id="room3d-width-slider" type="range" min="10" max="2000" step="1" aria-label="Изменить ширину рисунка"><input id="room3d-length" class="room3d-number" type="number" min="10" max="2000" placeholder="авто"></span></label>
                <label class="room3d-field">Длина, см <span class="room3d-range"><input id="room3d-height-slider" type="range" min="10" max="2000" step="1" aria-label="Изменить длину рисунка"><input id="room3d-height" class="room3d-number" type="number" min="10" max="2000" placeholder="авто"></span></label>
                <label class="room3d-field">Температура контура <select id="room3d-contour-tone" class="room3d-control" aria-label="Температура подсветки контура"><option value="warm">2700 K · Тёплая</option><option value="neutral">4000 K · Нейтральная</option><option value="cool">6500 K · Холодная</option></select></label>
                <label class="room3d-field">Стены <select id="room3d-wall-finish" class="room3d-control"><option value="plaster">Штукатурка</option><option value="smooth">Гладкая краска</option></select></label>
                <label class="room3d-field">Цвет стен <input id="room3d-wall-color" type="color" value="#ffffff"></label>
                <label class="room3d-field" id="room3d-step-tone-option" hidden>Температура ступени <select id="room3d-step-tone" class="room3d-control"><option value="warm">2700 K · Тёплая</option><option value="neutral">4000 K · Нейтральная</option><option value="cool">6500 K · Холодная</option></select></label>
                <div class="room3d-options">
                    <label class="room3d-toggle" id="room3d-step-option" hidden><input id="room3d-step-light" type="checkbox"> Подсветка ступени</label>
                    <label class="room3d-toggle" id="room3d-step-outer-option" hidden><input id="room3d-step-outer-light" type="checkbox"> Внешний контур уровня</label>
                    <label class="room3d-toggle"><input id="room3d-led-toggle" type="checkbox" checked> Линии</label>
                    <label class="room3d-toggle"><input id="room3d-fixture-toggle" type="checkbox" checked> Светильники</label>
                    <label class="room3d-toggle"><input id="room3d-contour-toggle" type="checkbox"> Контур</label>
                    <button type="button" id="room3d-save" class="room3d-save">Сохранить PNG</button>
                </div>`;
            overlay.insertBefore(panel,overlay.children[1]);
            const settingsButton = overlay.querySelector('[data-settings]');
            const setSettingsOpen = open => {
                panel.hidden = !open;
                settingsButton.setAttribute('aria-expanded', String(open));
                room3dEngine?.resize();
            };
            setSettingsOpen(!window.matchMedia('(max-width: 680px), (max-height: 490px)').matches);
            settingsButton.onclick = () => setSettingsOpen(panel.hidden);
            const patternSelect=panel.querySelector('#room3d-pattern'),toneSelect=panel.querySelector('#room3d-tone'),lengthInput=panel.querySelector('#room3d-length'),heightInput=panel.querySelector('#room3d-height');
            const widthSlider=panel.querySelector('#room3d-width-slider'),heightSlider=panel.querySelector('#room3d-height-slider');
            const contourToneInput=panel.querySelector('#room3d-contour-tone');
            contourToneInput.value=roomContourTone(room);
            const wallFinishInput=panel.querySelector('#room3d-wall-finish'),wallColorInput=panel.querySelector('#room3d-wall-color');
            const stepLightInput=panel.querySelector('#room3d-step-light');
            wallFinishInput.value=room.wallFinish==='smooth'?'smooth':'plaster';
            wallColorInput.value=/^#[0-9a-f]{6}$/i.test(room.wallColor||'')?room.wallColor:'#ffffff';
            panel.querySelector('#room3d-step-option').hidden=!room.ceilingStep?.enabled;
            stepLightInput.checked=room.ceilingStep?.light!==false;
            const outerLightInput=panel.querySelector('#room3d-step-outer-light');
            outerLightInput.closest('label').hidden=!room.ceilingStep?.enabled;
            outerLightInput.checked=room.ceilingStep?.outerLight!==false;
            const hasFixtures=room.items.some(item=>isBlueprintLamp(item)||item.type==='track');
            panel.querySelector('#room3d-fixture-toggle').closest('label').hidden=!hasFixtures;
            const stepToneInput=panel.querySelector('#room3d-step-tone');
            panel.querySelector('#room3d-step-tone-option').hidden=!room.ceilingStep?.enabled;
            stepToneInput.value=room.ceilingStep?.tone||'warm';
            patternSelect.value=room.lightPattern||'none';toneSelect.value=['warm','neutral','cool'].includes(room.lightTone)?room.lightTone:'warm';
            lengthInput.value=normalizeLedLengthCm(room.lightLengthCm)||'';heightInput.value=Number(room.lightHeightCm)||'';
            const syncLedSliders=()=>{
                const hasPreset=roomLedSegments(room).length>0;
                const hasLines=hasPreset||room.items.some(item=>item.type==='led_strip');
                for(const slider of [widthSlider,heightSlider])slider.closest('label').hidden=!hasPreset;
                panel.querySelector('#room3d-led-toggle').closest('label').hidden=!hasLines;
                toneSelect.closest('label').hidden=!hasLines&&!hasFixtures;
                const handles=blueprintLedResizeHandles(room),width=handles.find(h=>h.axis==='width'),height=handles.find(h=>h.axis==='height');
                const xs=room.vertices.map(p=>p.x),ys=room.vertices.map(p=>p.y),ppm=blueprintState.pxPerMeter;
                widthSlider.max=Math.max(10,Math.ceil((Math.max(...xs)-Math.min(...xs))/ppm*100));
                heightSlider.max=Math.max(10,Math.ceil((Math.max(...ys)-Math.min(...ys))/ppm*100-2*blueprintLedOffsetCm(room)));
                widthSlider.disabled=!width;heightSlider.disabled=!height;
                widthSlider.value=Math.max(10,Math.min(Number(widthSlider.max),Math.round(width?.sizeCm||10)));
                heightSlider.value=Math.max(10,Math.min(Number(heightSlider.max),Math.round(height?.sizeCm||10)));
            };
            syncLedSliders();
            let refreshLed=null, refreshLighting=null;
            const updateLed=()=>{if(room.lightPattern!==patternSelect.value){room.lightShiftXCm=0;room.lightShiftYCm=0;}room.lightPattern=patternSelect.value;room.lightTone=toneSelect.value;room.lightLengthCm=Math.max(0,Number(lengthInput.value)||0);room.lightHeightCm=Math.max(0,Number(heightInput.value)||0);syncLedSliders();renderBlueprintRoomControls();drawBlueprintCanvas();if(refreshLed)refreshLed();if(refreshLighting)refreshLighting();};
            patternSelect.addEventListener('change',updateLed);toneSelect.addEventListener('change',updateLed);
            lengthInput.addEventListener('input',updateLed);heightInput.addEventListener('input',updateLed);
            widthSlider.addEventListener('input',()=>{lengthInput.value=widthSlider.value;updateLed();});
            heightSlider.addEventListener('input',()=>{heightInput.value=heightSlider.value;updateLed();});

            document.body.appendChild(overlay);
            let closed=false,engine=null,disposeControls=null,disposeRender=null,setQuality=null,setSceneMode=null,setFinish=null,setBrightness=null,saveSnapshot=null;const close=()=>{closed=true;if(disposeRender)disposeRender();if(disposeControls)disposeControls();if(engine){engine.dispose();if(room3dEngine===engine)room3dEngine=null;}overlay.remove();};
            overlay.querySelector('[data-close]').onclick=close;
            try {
                // Библиотеки лежат внутри приложения: 3D работает без интернета.
                await Promise.all([load3dLibrary('vendor/babylon.js','BABYLON'),load3dLibrary('vendor/earcut.min.js','earcut')]);
                // GLB/GLTF-загрузчик также хранится в APK и не требует сети.
                if (!window.BABYLON.SceneLoader.IsPluginForExtensionAvailable('.glb')) {
                    await load3dPlugin('vendor/babylonjs.loaders.min.js');
                }
                // earcut 3.x публикует UMD-объект с функцией в поле default.
                // Нормализуем экспорт, чтобы старая геометрия могла вызывать window.earcut(...).
                if (window.earcut && typeof window.earcut !== 'function' && typeof window.earcut.default === 'function') {
                    window.earcut = window.earcut.default;
                }
                if(closed)return;
                const B=window.BABYLON, canvas=overlay.querySelector('[data-canvas]');
                engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true});room3dEngine=engine;
                // Небольшие экраны получают облегчённый рендер, а презентационный
                // режим использует больше сэмплов и сохраняет буфер для PNG-снимка.
                if(engine.setHardwareScalingLevel)engine.setHardwareScalingLevel(1);
                const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.77,.78,.79,1);
                const ppm=blueprintState.pxPerMeter;
                // The plan's downward Y points towards negative Z in Babylon's left-handed scene.
                const toWorld=({x,y})=>({x:x/ppm,z:-y/ppm});
                const pts=room.vertices.map(toWorld);
                const boundary=WallCurve.contour(room),surface=boundary.points.map(toWorld);
                if(pts.length<3)throw new Error('Для 3D необходимо не менее трёх углов.');
                const cx=pts.reduce((a,p)=>a+p.x,0)/pts.length,cz=pts.reduce((a,p)=>a+p.z,0)/pts.length;
                const height=Math.max(2,Math.min(6,(blueprintState.roomHeightCm||270)/100));
                // Камера располагается у вершины напротив самой длинной стены с окном.
                const cameraEdges=pts.map((p,i)=>{const q=pts[(i+1)%pts.length];return {p,q,len:Math.hypot(q.x-p.x,q.z-p.z)};});
                const roomOpenings=(room.items||[]).filter(item=>(item.type==='window'||item.type==='door')&&Number.isInteger(item.wallIdx)&&item.wallIdx>=0&&item.wallIdx<cameraEdges.length).map(item=>({type:item.type,wallIdx:item.wallIdx,t:item.t,widthCm:item.widthCm,flip:item.flip}));
                const viewOpening=roomOpenings.find(item=>item.type==='window')||roomOpenings[0];
                const windowWall=viewOpening ? cameraEdges[viewOpening.wallIdx] : cameraEdges.reduce((best,e)=>e.len>best.len?e:best,cameraEdges[0]);
                const wx=(windowWall.p.x+windowWall.q.x)/2,wz=(windowWall.p.z+windowWall.q.z)/2;
                const farthest=pts.reduce((best,p)=>Math.hypot(p.x-wx,p.z-wz)>Math.hypot(best.x-wx,best.z-wz)?p:best,pts[0]);
                const cornerIndex=pts.indexOf(farthest), next=pts[(cornerIndex+1)%pts.length], prev=pts[(cornerIndex+pts.length-1)%pts.length];
                let viewX=cx,viewZ=cz;
                for(const distance of [.5,.35,.2,.1]){
                    const dl=Math.hypot(next.x-farthest.x,next.z-farthest.z),dr=Math.hypot(prev.x-farthest.x,prev.z-farthest.z);
                    if(!dl||!dr)break;
                    const x=farthest.x+(next.x-farthest.x)/dl*distance+(prev.x-farthest.x)/dr*distance;
                    const z=farthest.z+(next.z-farthest.z)/dl*distance+(prev.z-farthest.z)/dr*distance;
                    if(blueprintContainsPoint(pts.map(p=>({x:p.x,y:p.z})),x,z)){viewX=x;viewZ=z;break;}
                }
                if (!roomOpenings.length && windowWall.len > .2) {
                    const area = pts.reduce((sum, p, i) => {
                        const q = pts[(i + 1) % pts.length];
                        return sum + p.x * q.z - q.x * p.z;
                    }, 0);
                    const inwardX = Math.sign(area) * (windowWall.p.z - windowWall.q.z) / windowWall.len;
                    const inwardZ = Math.sign(area) * (windowWall.q.x - windowWall.p.x) / windowWall.len;
                    const outline = surface.map(p => ({ x: p.x, y: p.z }));
                    for (let distance = .48; distance <= 30; distance += .12) {
                        const within = distance + .3;
                        if (!blueprintContainsPoint(outline, wx + inwardX * within, wz + inwardZ * within)) break;
                        viewX = wx + inwardX * distance;
                        viewZ = wz + inwardZ * distance;
                    }
                }
                if(surface.length!==pts.length){
                    const poly=surface.map(p=>({x:p.x,y:p.z}));
                    if(!blueprintContainsPoint(poly,viewX,viewZ)){
                        const triangles=window.earcut(poly.flatMap(p=>[p.x,p.y]));
                        let largest=0;
                        for(let i=0;i<triangles.length;i+=3){
                            const [a,b,c]=triangles.slice(i,i+3).map(j=>poly[j]);
                            const size=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
                            if(size>largest){largest=size;viewX=(a.x+b.x+c.x)/3;viewZ=(a.y+b.y+c.y)/3;}
                        }
                    }
                }
                const camera=new B.UniversalCamera('camera',new B.Vector3(viewX,Math.min(.95,height*.35),viewZ),scene);
                disposeControls=window.createRoom3DControls({B,camera,canvas,scene,overlay,points:surface,height,lookAt:{x:wx,z:wz}});
                scene.imageProcessingConfiguration.toneMappingEnabled=true;
                scene.imageProcessingConfiguration.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;
                scene.imageProcessingConfiguration.exposure=1.16;
                scene.imageProcessingConfiguration.contrast=1.02;
                camera.maxZ = 65;
                const hemi = new B.HemisphericLight('reflected-daylight', new B.Vector3(-.18, 1, .28), scene);
                hemi.groundColor.set(.78, .76, .73);
                const baseSceneColor = new B.Color4(.58, .72, .88, 1);
                const nightSceneColor = new B.Color4(.021, .03, .055, 1);
                function material(name, color, roughness) {
                    const surface = new B.PBRMaterial(name, scene);
                    surface.albedoColor = B.Color3.FromHexString(color);
                    surface.roughness = roughness;
                    surface.metallic = 0;
                    return surface;
                }
                function box(name, width, height, depth, x, y, z, angle, surface) {
                    const mesh = B.MeshBuilder.CreateBox(name, { width, height, depth }, scene);
                    mesh.position.set(x, y, z);
                    mesh.rotation.y = angle || 0;
                    mesh.material = surface;
                    return mesh;
                }
                const layout=CeilingStep.geometry(room);
                const tier3d=CeilingStep.to3d(layout,toWorld);
                const interior = await window.buildWhiteRoom({
                    B, scene, points: surface, tier: tier3d, curvedRuns:boundary.indices.map((start,i)=>[start,boundary.indices[i+1]??surface.length]).filter(([a,b])=>b-a>1), height, openings: roomOpenings.map(item=>({...item,wallIdx:boundary.indices[item.wallIdx]})),
                    triangulate: window.earcut, material, box, isClosed: () => closed
                });
                if (closed) return;
                const ceiling = interior.ceiling;
                const applyWallFinish=(event)=>{
                    const color=wallColorInput.value,finish=wallFinishInput.value;
                    interior.setWallFinish(finish,B.Color3.FromHexString(color));
                    if(event){
                        room.wallColor=color;
                        room.wallFinish=finish;
                        recordBlueprintHistory();
                        persistBlueprintDraft();
                    }
                };
                applyWallFinish();
                wallColorInput.addEventListener('input',applyWallFinish);
                wallFinishInput.addEventListener('change',applyWallFinish);
                stepLightInput.addEventListener('change',()=>{
                    if(!room.ceilingStep)return;
                    room.ceilingStep.light=stepLightInput.checked;
                    interior.setStepLight(stepLightInput.checked,outerLightInput.checked);
                    drawBlueprintCanvas();
                });
                outerLightInput.addEventListener('change',()=>{
                    if(!room.ceilingStep)return;
                    room.ceilingStep.outerLight=outerLightInput.checked;
                    interior.setStepLight(stepLightInput.checked,outerLightInput.checked);
                    drawBlueprintCanvas();
                });
                const applyStepTone=()=>interior.setStepTone(B.Color3.FromHexString(room3dLedColor(stepToneInput.value)));
                applyStepTone();
                stepToneInput.addEventListener('change',()=>{
                    if(!room.ceilingStep)return;
                    room.ceilingStep.tone=stepToneInput.value;
                    applyStepTone();drawBlueprintCanvas();
                });
                const whiteFixture = material('fixture-white', '#ecebe9', .43);
                const blackFixture = material('fixture-black', '#252627', .44);
                const lit = material('light-face', '#d6d1c8', .39);
                const glow=new B.GlowLayer('fixtureGlow',scene,{blurKernelSize:20});glow.intensity=.22;
                [...interior.contourLightMeshes,...interior.stepLightMeshes].forEach(mesh=>glow.addIncludedOnlyMesh(mesh));
                let ledMeshes = [], ledLights = [], ledMaterialCurrent = null;
                const ledImageProcessing=new B.ImageProcessingConfiguration();
                ledImageProcessing.toneMappingEnabled=false;
                ledImageProcessing.exposure=1;
                const fixtureLights = [], manualLedMaterials = [], manualLedMeshes = [], manualLedLights = [];
                let ledEnabled = true, fixtureEnabled = true, contourEnabled = false;
                refreshLed=()=>{
                ledMeshes.forEach(mesh=>{glow.removeIncludedOnlyMesh(mesh);mesh.dispose();});ledLights.forEach(light=>light.dispose());if(ledMaterialCurrent)ledMaterialCurrent.dispose();ledMeshes=[];ledLights=[];ledMaterialCurrent=null;
                // Build presets and individually drawn strips together so their shared
                // endpoints use the same mitred edge instead of overlapping boxes.
                const ledSegments=CeilingStep.splitLines(layout,roomLedRenderSegments(room));
                if(ledSegments.length){
                    const ledMaterial=material('ledStrip',roomLedColor(room),.45);ledMaterialCurrent=ledMaterial;
                    // Срезы под углом дают общий ровный стык без торчащих концов.
                    const halfWidth=.0175;
                    // Cut all branches at common points around each junction.
                    const junctions=[];
                    const joins=ledSegments.map(()=>[null,null]);
                    ledSegments.forEach(([a,b],index)=>{
                        const len=Math.hypot(b.x-a.x,b.y-a.y);
                        if(len/ppm<.001)return;
                        for(const [end,p,q] of [[0,a,b],[1,b,a]]){
                            const lower=!!ledSegments[index].lower;
                            let node=junctions.find(other=>other.lower===lower&&Math.hypot(other.p.x-p.x,other.p.y-p.y)<1e-5);
                            if(!node){node={p,lower,rays:[]};junctions.push(node);}
                            node.rays.push({index,end,angle:Math.atan2(q.y-p.y,q.x-p.x),length:len/ppm});
                        }
                    });
                    function makeLedMesh(name,positions,indices){
                        const mesh=new B.Mesh(name,scene),data=new B.VertexData();
                        // The joins are solved on the plan. Reflect Z and keep the original face winding.
                        for(let i=2;i<positions.length;i+=3)positions[i]=-positions[i];
                        for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
                        data.positions=positions;data.indices=indices;data.normals=[];
                        B.VertexData.ComputeNormals(positions,indices,data.normals);
                        data.applyToMesh(mesh);mesh.material=ledMaterial;ledMeshes.push(mesh);glow.addIncludedOnlyMesh(mesh);
                    }
                    for(const {p,rays,lower} of junctions){
                        if(rays.length<2)continue;
                        rays.sort((a,b)=>a.angle-b.angle);
                        const limit=Math.min(halfWidth*3,...rays.map(ray=>ray.length*.46));
                        const corners=rays.map((ray,i)=>{
                            let gap=rays[(i+1)%rays.length].angle-ray.angle;
                            if(i===rays.length-1)gap+=2*Math.PI;
                            const bisector=ray.angle+gap/2;
                            const radius=Math.min(limit,halfWidth/Math.max(.001,Math.sin(gap/2)));
                            return {x:p.x/ppm+Math.cos(bisector)*radius,z:p.y/ppm+Math.sin(bisector)*radius};
                        });
                        rays.forEach((ray,i)=>{joins[ray.index][ray.end]=[corners[i],corners[(i+rays.length-1)%rays.length]];});
                        if(rays.length<3)continue;
                        const y=height-(lower?layout.drop:0)-.004;
                        const positions=[p.x/ppm,y,p.y/ppm,...corners.flatMap(c=>[c.x,y,c.z])];
                        const indices=rays.flatMap((_,i)=>[0,i+1,(i+1)%rays.length+1]);
                        makeLedMesh('ledJunction',positions,indices);
                    }
                    function ledJoin(point,other,segmentIndex){
                        const dx=other.x-point.x,dy=other.y-point.y,length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;
                        return blueprintLedEndCut(room,point,other,{x:nx*halfWidth,z:ny*halfWidth},ledSegments,segmentIndex);
                    }
                    ledMaterial.unlit = true;
                    ledMaterial.imageProcessingConfiguration=ledImageProcessing;
                    ledMaterial.backFaceCulling = false;
                    ledSegments.forEach(([a,b],index)=>{
                        const start=toWorld(a),end=toWorld(b);
                        if(Math.hypot(end.x-start.x,end.z-start.z)<.001)return;
                        const ledHeight=height-(ledSegments[index].lower?layout.drop:0);
                        const y=ledHeight-.004;
                        const [aPlus,aMinus]=joins[index][0]||ledJoin(a,b,index);
                        const [bPlus,bMinus]=joins[index][1]||ledJoin(b,a,index);
                        makeLedMesh('ledStrip'+index,[aPlus.x,y,aPlus.z,aMinus.x,y,aMinus.z,bMinus.x,y,bMinus.z,bPlus.x,y,bPlus.z],[0,2,1,1,2,3]);
                        const ledLight = new B.SpotLight('ledLight'+index,
                            new B.Vector3((start.x+end.x)/2,ledHeight-.04,(start.z+end.z)/2), new B.Vector3(0,-1,0), Math.PI * .94, 1, scene);
                        ledLight.range = 5;
                        ledLights.push(ledLight);
                    });
                }
                };
                refreshLed();
                let ssaoPipeline=null,sceneMode='night';
                const brightness=1.6;
                const applyBrightness = () => {
                    const ledColor = B.Color3.FromHexString(room3dLedColor(room.lightTone));
                    const day = sceneMode === 'day';
                    hemi.intensity = day ? .89 : .21;
                    interior.setDaylight(day);
                    interior.setContour(contourEnabled, brightness, B.Color3.FromHexString(room3dLedColor(contourToneInput.value)));
                    const ledPower = ledEnabled ? brightness*1.22 : 0;
                    for (const source of [...ledLights, ...manualLedLights]) {
                        source.setEnabled(ledPower > 0);
                        source.diffuse.copyFrom(ledColor);
                        source.intensity = 2.2 * ledPower;
                    }
                    for (const surface of [ledMaterialCurrent, ...manualLedMaterials]) {
                        if (!surface) continue;
                        surface.albedoColor.copyFrom(ledColor.scale(ledPower/1.6));
                        surface.emissiveColor.copyFrom(ledColor.scale(ledPower/1.6));
                        surface.emissiveIntensity = 1;
                    }
                    for (const source of fixtureLights) {
                        source.setEnabled(fixtureEnabled && brightness > 0);
                        source.diffuse.copyFrom(ledColor);
                        source.intensity = 2.5 * brightness;
                    }
                    const fixturePower = fixtureEnabled ? brightness : 0;
                    lit.albedoColor.copyFrom(ledColor.scale(.12 * fixturePower));
                    lit.emissiveColor.copyFrom(ledColor.scale(.68 * fixturePower));
                    lit.emissiveIntensity = 1;
                    for (const mesh of [...ledMeshes, ...manualLedMeshes]) mesh.isVisible = ledEnabled;
                };
                refreshLighting = applyBrightness;
                setSceneMode = value => {
                    sceneMode = value === 'night' ? 'night' : 'day';
                    scene.clearColor = sceneMode === 'night' ? nightSceneColor : baseSceneColor;
                    applyBrightness();
                };
                setFinish=()=>{ceiling.albedoColor.set(1,1,1);ceiling.roughness=1;ceiling.metallic=0;ceiling.clearCoat.isEnabled=false;};
                setQuality=value=>{
                    const mode=['low','high','photo'].includes(value)?value:'high';
                    if(engine.setHardwareScalingLevel)engine.setHardwareScalingLevel({low:1,high:1,photo:.78}[mode]);
                    glow.intensity=mode==='low'?.45:mode==='photo'?.65:.55;
                    if (mode === 'low' && ssaoPipeline) {
                        ssaoPipeline.dispose();
                        ssaoPipeline = null;
                    }
                    if (mode !== 'low' && !ssaoPipeline && B.SSAO2RenderingPipeline?.IsSupported) {
                        try {
                            ssaoPipeline = new B.SSAO2RenderingPipeline('siha-ssao', scene, { ssaoRatio: .65, blurRatio: .65 }, [camera]);
                            ssaoPipeline.radius = .16;
                            ssaoPipeline.maxZ = 12;
                        } catch (error) {
                            console.warn('SSAO недоступен', error);
                        }
                    }
                    if (ssaoPipeline) ssaoPipeline.totalStrength = mode === 'photo' ? .34 : .18;
                };
                saveSnapshot=()=>{try{engine.resize();engine.beginFrame();scene.render();engine.endFrame();const url=engine.getRenderingCanvas().toDataURL('image/png');const a=document.createElement('a');a.href=url;a.download='siha-3d-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png';a.click();showToast('PNG-визуализация сохранена');}catch(e){showToast('Не удалось сохранить изображение');}};
                const curtainMaterial=material('black-curtain-rail','#0b0d10',.72);
                room.items.forEach((item,index)=>{const {x,z}=toWorld(item);
                    const mountHeight=height-(CeilingStep.isLower(layout,item)?layout.drop:0);
                    const cylinder=(name,diameter,h,y,mat)=>{const mesh=B.MeshBuilder.CreateCylinder(name,{diameter,height:h,tessellation:32},scene);mesh.position=new B.Vector3(x,y,z);mesh.material=mat;return mesh;};
                    if(item.type==='gx53'){cylinder('gx53',.18,.025,mountHeight-.015,whiteFixture);cylinder('gx53Light',.135,.012,mountHeight-.035,lit);}
                    else if(item.type==='tube'){cylinder('tube',.09,.18,mountHeight-.09,blackFixture);cylinder('tubeLight',.065,.01,mountHeight-.185,lit);}
                    else if(item.type==='curtain'){box('curtain-rail',blueprintTrackLengthM(item),.045,.09,x,mountHeight-.03,z,Number(item.angle)||0,curtainMaterial);}
                    else if(item.type==='track'){const angle=Number(item.angle)||0;box('track',blueprintTrackLengthM(item),.045,.045,x,mountHeight-.03,z,angle,blackFixture);[-.3*blueprintTrackLengthM(item),0,.3*blueprintTrackLengthM(item)].forEach(offset=>{const sx=x+offset*Math.cos(angle),sz=z-offset*Math.sin(angle);const spot=B.MeshBuilder.CreateCylinder('trackSpot',{diameter:.075,height:.13,tessellation:24},scene);spot.position=new B.Vector3(sx,mountHeight-.115,sz);spot.material=blackFixture;const lens=B.MeshBuilder.CreateCylinder('trackLens',{diameter:.055,height:.01,tessellation:24},scene);lens.position=new B.Vector3(sx,mountHeight-.185,sz);lens.material=lit;});}
                    else if(item.type==='chandelier'){cylinder('chandelierMount',.09,.035,mountHeight-.02,whiteFixture);cylinder('chandelierCord',.012,.35,mountHeight-.2,blackFixture);cylinder('chandelier',.36,.1,mountHeight-.4,lit);}
                    else if(item.type==='pipe'){cylinder('pipe',.08,height,height/2,whiteFixture);}
                    if(['gx53','tube','track','chandelier'].includes(item.type)&&index<12){const spot=new B.SpotLight('fixtureLight'+index,new B.Vector3(x,mountHeight-.21,z),new B.Vector3(0,-1,0),Math.PI*.74,2,scene);spot.diffuse=new B.Color3(1,.9,.73);spot.range=5;fixtureLights.push(spot);}
                });
                contourToneInput.addEventListener('change',()=>{room.contourTone=contourToneInput.value;applyBrightness();});
                panel.querySelector('#room3d-led-toggle').addEventListener('change',event=>{ledEnabled=event.target.checked;applyBrightness();});
                panel.querySelector('#room3d-fixture-toggle').addEventListener('change',event=>{fixtureEnabled=event.target.checked;applyBrightness();});
                panel.querySelector('#room3d-contour-toggle').addEventListener('change',event=>{contourEnabled=event.target.checked;applyBrightness();});
                panel.querySelector('#room3d-save').addEventListener('click',()=>saveSnapshot&&saveSnapshot());
                setSceneMode('night');setFinish();setQuality('low');
                scene.meshes.forEach(mesh=>{if(mesh.material===lit)glow.addIncludedOnlyMesh(mesh);});
                overlay.querySelector('[data-status]').remove();
                disposeRender=window.createRoom3DPowerScheduler({engine,scene,overlay});
            } catch(error) {if(disposeRender){disposeRender();disposeRender=null;}if(disposeControls){disposeControls();disposeControls=null;}if(engine){if(room3dEngine===engine)room3dEngine=null;engine.dispose();engine=null;}if(!closed)overlay.querySelector('[data-status]').textContent=error.message||'Не удалось открыть 3D.';}
        }

        function loadBlueprintsMapFromCache() {
            let result={};
            try {
                const raw = localStorage.getItem(STORAGE_KEY_BLUEPRINTS_MAP);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') result=parsed;
                }
            } catch (e) {}
            for(const owner of Object.keys(readBlueprintOutbox()))result[owner]=mergePendingBlueprints(owner,result[owner]||[]);
            return result;
        }

        function readBlueprintOutbox() {
            try { return JSON.parse(localStorage.getItem('siha_blueprint_outbox_v1')||'{}')||{}; } catch(e) { return {}; }
        }
        function queueBlueprintChange(owner,record,deletedId=null) {
            const outbox=readBlueprintOutbox(),old=outbox[owner]||{records:{},deleted:[],revision:0};
            const job={records:{...old.records},deleted:[...old.deleted],revision:old.revision+1};
            if(deletedId){delete job.records[deletedId];if(!job.deleted.includes(deletedId))job.deleted.push(deletedId);}
            else{job.records[record.id]=JSON.parse(JSON.stringify(record));job.deleted=job.deleted.filter(id=>id!==record.id);}
            outbox[owner]=job;localStorage.setItem('siha_blueprint_outbox_v1',JSON.stringify(outbox));
        }
        function mergePendingBlueprints(owner,remote) {
            const pending=readBlueprintOutbox()[owner],deleted=new Set(pending?.deleted||[]);
            const records=new Map((remote||[]).filter(bp=>!deleted.has(bp.id)).map(bp=>[bp.id,bp]));
            for(const bp of Object.values(pending?.records||{}))records.set(bp.id,bp);
            return [...records.values()];
        }
        const blueprintSyncRequests=new Map();
        async function syncPendingBlueprints(owner=getCurrentBlueprintOwnerId()) {
            if(blueprintSyncRequests.has(owner))return blueprintSyncRequests.get(owner);
            if(navigator.onLine===false||!window.cloudSync?.enabled||!window.cloudSync.syncOwnerBlueprintChanges||owner!==getCurrentBlueprintOwnerId()||!window.isSessionUnlocked||owner==='GUEST_LOCAL')return false;
            const job=readBlueprintOutbox()[owner];if(!job)return true;
            const task=(async()=>{
                try{
                    const records=await window.cloudSync.syncOwnerBlueprintChanges(owner,job);
                    const latest=readBlueprintOutbox();
                    if(latest[owner]?.revision===job.revision){delete latest[owner];localStorage.setItem('siha_blueprint_outbox_v1',JSON.stringify(latest));}
                    window.BLUEPRINTS_MAP[owner]=mergePendingBlueprints(owner,records);
                    saveBlueprintsMapToCache();
                    if(owner===getCurrentBlueprintOwnerId()){
                        renderSavedBlueprintsList();
                        if(!readBlueprintOutbox()[owner])setBlueprintSaveStatus('Локальные изменения чертежей сохранены в БД');
                    }
                    return !readBlueprintOutbox()[owner];
                }catch(e){console.warn('Blueprint queued for later sync',e);return false;}
                finally{blueprintSyncRequests.delete(owner);}
            })();
            blueprintSyncRequests.set(owner,task);return task;
        }
        window.addEventListener('online',()=>syncPendingBlueprints());
        window.addEventListener('focus',()=>syncPendingBlueprints());

        window.BLUEPRINTS_MAP = loadBlueprintsMapFromCache();

        function saveBlueprintsMapToCache() {
            try {
                localStorage.setItem(STORAGE_KEY_BLUEPRINTS_MAP, JSON.stringify(window.BLUEPRINTS_MAP || {}));
                return true;
            } catch (e) { return false; }
        }

        let blueprintDraftOwner = null;
        let blueprintDraftTimer;
        function persistBlueprintDraft() {
            if (blueprintDraftOwner !== getCurrentBlueprintOwnerId()) return;
            try {
                localStorage.setItem('siha_blueprint_draft_' + blueprintDraftOwner, JSON.stringify({
                    owner: blueprintDraftOwner,
                    rooms: blueprintState.rooms, activeRoomId: blueprintState.activeRoomId,
                    pxPerMeter: blueprintState.pxPerMeter, activeBlueprintId: blueprintState.activeBlueprintId,
                    roomHeightCm: blueprintState.roomHeightCm, ceilingFinish: blueprintState.ceilingFinish,
                    name: document.getElementById('blueprint-project-name')?.value || ''
                }));
            } catch (e) { console.warn('Blueprint draft could not be saved', e); }
        }
        function restoreBlueprintDraft() {
            const owner = getCurrentBlueprintOwnerId();
            if (blueprintDraftOwner === owner) return false;
            resetBlueprintWorkspace();
            blueprintDraftOwner = owner;
            try {
                const draft = JSON.parse(localStorage.getItem('siha_blueprint_draft_' + owner) || 'null');
                if (!draft || (draft.owner&&draft.owner!==owner) || !Array.isArray(draft.rooms) || !draft.rooms.length || !draft.rooms.every(r => Array.isArray(r.vertices) && r.vertices.length >= 3 && r.vertices.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)))) return true;
                blueprintState.rooms = draft.rooms.map(room=>({...room,items:room.items||[],diagonals:room.diagonals||[]}));
                blueprintState.activeRoomId = draft.rooms.some(r => r.id === draft.activeRoomId) ? draft.activeRoomId : draft.rooms[0].id;
                blueprintState.pxPerMeter = Number(draft.pxPerMeter) > 0 ? Number(draft.pxPerMeter) : 80;
                blueprintState.zoom = blueprintState.pxPerMeter / 80;
                blueprintState.activeBlueprintId = draft.activeBlueprintId || null;
                blueprintState.roomHeightCm = Number(draft.roomHeightCm) || 270;
                blueprintState.ceilingFinish = draft.ceilingFinish || 'matte';
                const input = document.getElementById('blueprint-project-name');
                if (input) input.value = draft.name || '';
                const heightInput=document.getElementById('bp-room-height');
                if(heightInput)heightInput.value=blueprintState.roomHeightCm;
            } catch (e) { console.warn('Blueprint draft could not be restored', e); }
            return true;
        }
        document.addEventListener('visibilitychange', () => { if (document.hidden) persistBlueprintDraft(); });
        window.addEventListener('pagehide', persistBlueprintDraft);

        function getCurrentBlueprintOwnerId() {
            if (window.activeMasterSession && window.activeMasterSession.role === 'master' && window.activeMasterSession.code) {
                return 'MASTER_' + String(window.activeMasterSession.code).trim().toUpperCase();
            }
            if (window.isAdminLoggedIn) {
                return 'ADMIN_MAIN';
            }
            return 'GUEST_LOCAL';
        }

        function getOwnerBlueprintsList() {
            const ownerId = getCurrentBlueprintOwnerId();
            if (!Array.isArray(window.BLUEPRINTS_MAP[ownerId])) {
                window.BLUEPRINTS_MAP[ownerId] = [];
            }
            return window.BLUEPRINTS_MAP[ownerId];
        }

        function updateBlueprintOwnerLabel() {
            const labelEl = document.getElementById('bp-profile-owner-label');
            if (!labelEl) return;
            if (window.activeMasterSession && window.activeMasterSession.owner) {
                labelEl.textContent = `Сохранённые чертежи мастера (${window.activeMasterSession.owner})`;
            } else if (window.isAdminLoggedIn) {
                labelEl.textContent = 'Сохранённые чертежи администратора';
            } else {
                labelEl.textContent = 'Мои сохранённые чертежи';
            }
        }

        function getBlueprintOwnerKey() { return getCurrentBlueprintOwnerId(); }

        function renderSavedBlueprintsList() {
            const container = document.getElementById('saved-blueprints-list');
            if (!container) return;

            const ownerKey = getBlueprintOwnerKey();
            const list = (window.BLUEPRINTS_MAP && Array.isArray(window.BLUEPRINTS_MAP[ownerKey]))
                ? window.BLUEPRINTS_MAP[ownerKey]
                : [];

            if (list.length === 0) {
                container.innerHTML = `<div class="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 text-center text-xs text-stone-500">В вашем профиле пока нет сохранённых чертежей. Начертите план и нажмите «Сохранить чертёж».</div>`;
                return;
            }

            const pendingRecords=readBlueprintOutbox()[ownerKey]?.records||{};
            container.innerHTML = list.map(bp => {
                const isActive = blueprintState.activeBlueprintId === bp.id;
                const escName = String(bp.name || bp.title || 'Без названия').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `
                    <div class="p-3.5 rounded-2xl border ${isActive ? 'border-emerald-500 bg-emerald-50/50' : 'border-stone-200 bg-stone-50/60'} flex flex-wrap items-center justify-between gap-3">
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-2">
                                <span class="text-xs sm:text-sm font-extrabold text-stone-900 truncate">${escName}</span>
                                ${isActive ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">Открыт</span>' : ''}
                            </div>
                            <span class="text-[11px] text-stone-500 block mt-0.5">
                                S = <b>${Number(bp.area || 0).toFixed(1)} м²</b> • P = <b>${Number(bp.perimeter || 0).toFixed(1)} м.п.</b> • Комнат: ${bp.rooms?.length || 1} • Углов: ${bp.corners || 4} • ${bp.updatedAt || ''}
                                ${ownerKey!=='GUEST_LOCAL'&&pendingRecords[bp.id] ? '<br>Сохранён на устройстве · ожидает отправки в БД' : ''}
                            </span>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            <button type="button" onclick="loadSavedBlueprintFromProfile('${bp.id}')" class="px-3.5 h-8 rounded-xl bg-white hover:bg-emerald-50 border border-stone-300 hover:border-emerald-400 text-xs font-bold text-stone-800 transition">
                                Открыть
                            </button>
                            <button type="button" onclick="deleteSavedBlueprintFromProfile('${bp.id}')" title="Удалить чертёж" class="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 border border-stone-200 hover:border-rose-300 text-stone-400 hover:text-rose-600 flex items-center justify-center transition">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }

        let blueprintSaveInProgress = false;
        let blueprintSaveAttempt = 0;
        function setBlueprintSaveStatus(message) {
            const status = document.getElementById('bp-save-status');
            if (status) status.textContent = message;
        }
        async function saveCurrentBlueprintToProfile() {
            if (blueprintSaveInProgress) return;
            const ownerKey = getBlueprintOwnerKey();
            if(blueprintDraftOwner!==ownerKey){
                closeBlueprintPage();
                showToast('Аккаунт сменился. Откройте чертёжник заново.');
                return;
            }
            const nameInp = document.getElementById('blueprint-project-name');
            const metrics = getBlueprintMetrics();
            const rawName = (nameInp ? nameInp.value : '').trim();
            const projectName = rawName || `Объект ${metrics.area.toFixed(1)} м²`;

            if (!window.BLUEPRINTS_MAP[ownerKey]) {
                window.BLUEPRINTS_MAP[ownerKey] = [];
            }

            const nowStr = new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
            // Each save creates a separate project, even when a saved project is open.
            const id = 'bp_' + (globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + '_' + Math.random().toString(36).slice(2)));

            const record = {
                id,
                name: projectName,
                area: metrics.area,
                perimeter: metrics.perimeter,
                corners: metrics.corners,
                roomHeightCm: blueprintState.roomHeightCm,
                ceilingFinish: blueprintState.ceilingFinish,
                lightPattern: blueprintState.lightPattern,
                lightTone: blueprintState.lightTone,
                pxPerMeter: blueprintState.pxPerMeter,
                rooms: JSON.parse(JSON.stringify(blueprintState.rooms)),
                activeRoomId: blueprintState.activeRoomId,
                vertices: JSON.parse(JSON.stringify(blueprintState.vertices)),
                items: JSON.parse(JSON.stringify(blueprintState.items)),
                diagonals: JSON.parse(JSON.stringify(blueprintState.diagonals || [])),
                updatedAt: nowStr
            };

            window.BLUEPRINTS_MAP[ownerKey].unshift(record);
            blueprintState.activeBlueprintId = record.id;

            const savedLocally = saveBlueprintsMapToCache();
            let queued=false;
            try{queueBlueprintChange(ownerKey,record);queued=true;}catch(e){console.warn('Could not queue blueprint',e);}
            persistBlueprintDraft();
            renderSavedBlueprintsList();
            renderReadyWorks('led');
            updateAdminSidebarCounts();
            if(ownerKey==='GUEST_LOCAL'||navigator.onLine===false||!window.cloudSync?.enabled){
                const message=savedLocally||queued ? `Чертёж «${projectName}» сохранён на устройстве.${ownerKey!=='GUEST_LOCAL'&&queued?' Будет отправлен в БД при подключении.':''}` : 'Не удалось сохранить чертёж. Проверьте свободное место на устройстве.';
                setBlueprintSaveStatus(message);showToast(message);return;
            }
            blueprintSaveInProgress = true;
            const attempt = ++blueprintSaveAttempt;
            const buttons = document.querySelectorAll('[onclick="saveCurrentBlueprintToProfile()"]');
            buttons.forEach(button => { button.disabled = true; });
            setBlueprintSaveStatus('Сохранение в БД…');
            const localNote = savedLocally ? 'Локальная копия сохранена.' : 'Локальная копия не сохранена.';
            const report = result => {
                if (attempt !== blueprintSaveAttempt || ownerKey !== getBlueprintOwnerKey() || blueprintState.activeBlueprintId !== record.id) return;
                const message = result === true ? `Чертёж «${projectName}» сохранён в БД` : `Запись в БД пока не подтверждена. ${localNote} Изменения ожидают отправки при подключении.`;
                setBlueprintSaveStatus(message);
                showToast(message);
            };
            let timeout;
            try {
                const request = Promise.resolve().then(() => {
                    if(!queued)return false;
                    return syncPendingBlueprints(ownerKey);
                }).catch(error => { console.warn('Blueprint save failed', error); return false; });
                const result = await Promise.race([request, new Promise(resolve => { timeout = setTimeout(() => resolve(null), 15000); })]);
                if (result === null && blueprintState.activeBlueprintId === record.id) {
                    setBlueprintSaveStatus(`Подтверждение БД пока не получено. ${localNote} Проверьте интернет.`);
                    showToast(`Подтверждение БД пока не получено. ${localNote}`);
                    request.then(report);
                } else if(result!==null)report(result);
            } finally {
                clearTimeout(timeout);
                blueprintSaveInProgress = false;
                buttons.forEach(button => { button.disabled = false; });
            }
        }

        function loadSavedBlueprintFromProfile(bpId) {
            const ownerKey = getBlueprintOwnerKey();
            const list = (window.BLUEPRINTS_MAP && window.BLUEPRINTS_MAP[ownerKey]) || [];
            const found = list.find(b => b.id === bpId);
            if (!found) return;
            resetBlueprintHistory();
            resetBlueprintRuler();

            const oldFormat = !Array.isArray(found.vertices) && Array.isArray(found.points);
            const ratio = oldFormat ? blueprintState.pxPerMeter : blueprintState.pxPerMeter / (Number(found.pxPerMeter) || 80);
            blueprintState.vertices = (oldFormat ? found.points : found.vertices || []).map(p => ({ ...p, x: p.x * ratio, y: p.y * ratio }));
            blueprintState.items = (found.items || []).map(p => ({ ...p, x: p.x * ratio, y: p.y * ratio }));
            blueprintState.diagonals = (found.diagonals || []).map(d => Array.isArray(d) ? { fromIdx: d[0], toIdx: d[1] } : d);
            if (Array.isArray(found.rooms) && found.rooms.length && found.rooms.every(room=>Array.isArray(room.vertices)&&room.vertices.length>=3)) {
                blueprintState.rooms=found.rooms.map((room,index)=>({id:String(room.id||'room_'+index),name:String(room.name||'Комната '+(index+1)),lightPattern:room.lightPattern||'none',lightTone:room.lightTone||'warm',contourTone:roomContourTone(room),contourColor:/^#[0-9a-f]{6}$/i.test(room.contourColor||'')?room.contourColor:'#ffffff',lightLengthCm:normalizeLedLengthCm(room.lightLengthCm),lightHeightCm:Math.max(0,Number(room.lightHeightCm)||0),lightOffsetCm:blueprintLedOffsetCm(room),lightShiftXCm:Number(room.lightShiftXCm)||0,lightShiftYCm:Number(room.lightShiftYCm)||0,ceilingStep:room.ceilingStep?{...room.ceilingStep}:undefined,wallColor:room.wallColor,wallFinish:room.wallFinish,smart:room.smart?JSON.parse(JSON.stringify(room.smart)):undefined,vertices:room.vertices.map(p=>({...p,x:p.x*ratio,y:p.y*ratio})),items:(room.items||[]).map(p=>({...p,x:p.x*ratio,y:p.y*ratio})),diagonals:(room.diagonals||[]).map(d=>Array.isArray(d)?{fromIdx:d[0],toIdx:d[1]}:{...d})}));
                blueprintState.rooms.forEach((room,index)=>{room.hiddenDimensionIds=Array.isArray(found.rooms[index].hiddenDimensionIds)?[...found.rooms[index].hiddenDimensionIds]:[];});
                blueprintState.activeRoomId=blueprintState.rooms.some(room=>room.id===found.activeRoomId)?found.activeRoomId:blueprintState.rooms[0].id;
            } else {
                blueprintState.rooms=[{id:'room_1',name:'Комната 1',vertices:blueprintState.vertices,items:blueprintState.items,diagonals:blueprintState.diagonals}];
                blueprintState.activeRoomId='room_1';
            }
            renderBlueprintRoomControls();
            blueprintState.selectedDiagonalStartIdx = -1;
            blueprintState.roomHeightCm = Number(found.roomHeightCm) || 270;
            blueprintState.ceilingFinish = ['matte','glossy'].includes(found.ceilingFinish) ? found.ceilingFinish : 'matte';
            blueprintState.lightPattern = blueprintState.rooms.find(room=>room.id===blueprintState.activeRoomId)?.lightPattern || 'none';
            blueprintState.lightTone = ['warm','neutral','cool','blue','pink'].includes(found.lightTone) ? found.lightTone : 'warm';
            const heightInput = document.getElementById('bp-room-height');
            if (heightInput) heightInput.value = blueprintState.roomHeightCm;
            blueprintState.activeBlueprintId = found.id;

            const nameInp = document.getElementById('blueprint-project-name');
            if (nameInp) nameInp.value = found.name || found.title || '';

            renderSavedBlueprintsList();
            alignBlueprintView();
            fitBlueprintRooms();
            drawBlueprintCanvas();
            showToast(`Чертёж «${found.name || found.title || 'Без названия'}» загружен`);
        }

        function deleteSavedBlueprintFromProfile(bpId) {
            const ownerKey = getBlueprintOwnerKey();
            if (!window.BLUEPRINTS_MAP || !Array.isArray(window.BLUEPRINTS_MAP[ownerKey])) return;

            window.BLUEPRINTS_MAP[ownerKey] = window.BLUEPRINTS_MAP[ownerKey].filter(b => b.id !== bpId);
            if (blueprintState.activeBlueprintId === bpId) {
                blueprintState.activeBlueprintId = null;
            }
            saveBlueprintsMapToCache();
            try{queueBlueprintChange(ownerKey,null,bpId);}catch(e){console.warn('Could not queue deletion',e);}
            renderSavedBlueprintsList();
            syncPendingBlueprints(ownerKey);
            showToast('Чертёж удалён из профиля');
        }

        // Auto-fit can already exceed 250% on a small room. Leave room to zoom in further.
        function blueprintZoomTarget(factor) {
            const z=blueprintState.zoom;
            const rect=document.getElementById('blueprint-canvas').getBoundingClientRect();
            const pts=activeBlueprintRoom().vertices;
            const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
            const fit=z*Math.min(rect.width/(Math.max(...xs)-Math.min(...xs)),rect.height/(Math.max(...ys)-Math.min(...ys)));
            const limit=Number.isFinite(fit)?Math.max(16,fit*2):16;
            return factor>1?Math.max(z,Math.min(limit,z*factor)):Math.min(z,Math.max(.05,z*factor));
        }

        function changeBlueprintZoom(deltaPercent) {
            const nextZoom = blueprintZoomTarget(Math.pow(1.2,deltaPercent/20));
            if (nextZoom === blueprintState.zoom) return;
            const canvas = document.getElementById('blueprint-canvas');
            const rect = canvas ? canvas.getBoundingClientRect() : { width: 520, height: 480 };
            const visibleCenter=(values,size)=>{
                const lo=Math.max(0,Math.min(...values)),hi=Math.min(size,Math.max(...values));
                return lo<=hi?(lo+hi)/2:size/2;
            };
            const pts=activeBlueprintRoom().vertices;
            const cx=visibleCenter(pts.map(p=>p.x),rect.width);
            const cy=visibleCenter(pts.map(p=>p.y),rect.height);
            const ratio = nextZoom / blueprintState.zoom;

            [...allBlueprintVertices(),...blueprintRulerPoints()].forEach(v => {
                v.x = cx + (v.x - cx) * ratio;
                v.y = cy + (v.y - cy) * ratio;
            });
            allBlueprintItems().forEach(it => {
                it.x = cx + (it.x - cx) * ratio;
                it.y = cy + (it.y - cy) * ratio;
            });

            blueprintState.zoom = nextZoom;
            blueprintState.pxPerMeter = 80 * nextZoom;
            updateBlueprintZoomUI();
            drawBlueprintCanvas({viewOnly:true});
        }

        function resetBlueprintZoom() {
            const canvas = document.getElementById('blueprint-canvas');
            const rect = canvas ? canvas.getBoundingClientRect() : { width: 520, height: 480 };
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const ratio = 1 / blueprintState.zoom;

            [...allBlueprintVertices(),...blueprintRulerPoints()].forEach(v => {
                v.x = cx + (v.x - cx) * ratio;
                v.y = cy + (v.y - cy) * ratio;
            });
            allBlueprintItems().forEach(it => {
                it.x = cx + (it.x - cx) * ratio;
                it.y = cy + (it.y - cy) * ratio;
            });

            blueprintState.zoom = 1;
            blueprintState.pxPerMeter = 80;
            updateBlueprintZoomUI();
            drawBlueprintCanvas({viewOnly:true});
        }

        function updateBlueprintZoomUI() {
            const lbl = document.getElementById('bp-zoom-label');
            if (lbl) lbl.textContent = `${Math.round(blueprintState.zoom * 100)}%`;
        }

        function getWallLetterLabel(index) {
            const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            if (index < alphabet.length) return alphabet[index];
            return alphabet[index % alphabet.length] + Math.floor(index / alphabet.length);
        }

        let blueprintInitialViewCentered = false;
        function applyBlueprintDesign() {
            const page=document.getElementById('blueprint-page-view');
            if(!page)return;
            let design='dark';
            try{design=localStorage.getItem('siha_blueprint_design')||'dark';}catch(error){}
            page.classList.toggle('cad-paper',design==='paper');
            const button=document.getElementById('bp-design-toggle');
            if(button)button.textContent=design==='paper'?'Тёмный вид':'Светлый вид';
        }
        function toggleBlueprintDesign() {
            const page=document.getElementById('blueprint-page-view');
            if(!page)return;
            const design=page.classList.contains('cad-paper')?'dark':'paper';
            try{localStorage.setItem('siha_blueprint_design',design);}catch(error){}
            applyBlueprintDesign();
        }
        function alignBlueprintView(explicit=false){
            const room=activeBlueprintRoom();
            let best=null;
            for(let i=0;i<room.vertices.length;i++){
                const p=room.vertices[i],q=room.vertices[(i+1)%room.vertices.length];
                if(typeof WallCurve!=='undefined'&&WallCurve.sweep(room,i))continue;
                const length=Math.hypot(q.x-p.x,q.y-p.y);
                if(!best||length>best.length)best={p,q,length};
            }
            if(!best||best.length<1)return;
            const direction=Math.atan2(best.q.y-best.p.y,best.q.x-best.p.x);
            const turn=Math.round(direction/(Math.PI/2))*Math.PI/2-direction;
            if(Math.abs(turn)<1e-7||(!explicit&&Math.abs(turn)>5*Math.PI/180))return;
            const cos=Math.cos(turn),sin=Math.sin(turn),{x,y}=best.p;
            const items=allBlueprintItems();
            for(const p of [...allBlueprintVertices(),...items,...blueprintRulerPoints()]){
                const dx=p.x-x,dy=p.y-y;
                p.x=x+dx*cos-dy*sin;p.y=y+dx*sin+dy*cos;
            }
            for(const item of items)if(['led_strip','track','curtain'].includes(item.type))item.angle=(Number(item.angle)||0)+turn;
            if(blueprintState.rooms.some(r=>r.smart))SketchProject.rotateCoordinates(cos,sin);
            for(const r of blueprintState.rooms){
                const dx=Number(r.lightShiftXCm)||0,dy=Number(r.lightShiftYCm)||0;
                r.lightShiftXCm=dx*cos-dy*sin;r.lightShiftYCm=dx*sin+dy*cos;
            }
            if(explicit){centerBlueprintView();drawBlueprintCanvas({viewOnly:true});}
        }
        function centerBlueprintView() {
            const canvas = document.getElementById('blueprint-canvas');
            const points = allBlueprintVertices();
            if (!canvas || !points.length) return false;
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return false;
            const xs = points.map(p => p.x), ys = points.map(p => p.y);
            const dx = rect.width / 2 - (Math.min(...xs) + Math.max(...xs)) / 2;
            const dy = rect.height / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
            points.forEach(p => { p.x += dx; p.y += dy; });
            [...allBlueprintItems(),...blueprintRulerPoints()].forEach(item => { item.x += dx; item.y += dy; });
            return true;
        }

        function openBlueprintPage() {
            const page = document.getElementById('blueprint-page-view');
            if (!page) return;
            window.BLUEPRINTS_MAP = { ...loadBlueprintsMapFromCache(), ...window.BLUEPRINTS_MAP };
            const ownerChanged=restoreBlueprintDraft();
            const owner=blueprintDraftOwner;
            page.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            applyBlueprintDesign();
            updateBlueprintOwnerLabel();
            renderSavedBlueprintsList();
            setTimeout(() => {
                if(owner!==getCurrentBlueprintOwnerId()||page.classList.contains('hidden'))return;
                initBlueprintCanvas();
                renderBlueprintRoomControls();
                if (!blueprintInitialViewCentered) {
                    alignBlueprintView();resetBlueprintZoom();centerBlueprintView();
                    drawBlueprintCanvas({viewOnly:true});blueprintInitialViewCentered=true;
                }
                if(ownerChanged)setBlueprintTool('move');
                else drawBlueprintCanvas();
            }, 30);
        }

        function resetBlueprintWorkspace(){
            resetBlueprintHistory();
            resetBlueprintRuler();
            clearTimeout(blueprintDraftTimer);
            const room=createInitialBlueprintRoom();
            blueprintState.rooms=[room];
            blueprintState.activeRoomId=room.id;
            blueprintState.tool='move';
            blueprintState.draggingVertexIdx=-1;
            blueprintState.draggingItemIdx=-1;
            blueprintState.draggingPolygon=null;
            blueprintState.selectedDiagonalStartIdx=-1;
            blueprintState.ledStart=null;
            blueprintState.ledPreview=null;
            blueprintInitialViewCentered=false;
            blueprintState.activeBlueprintId=null;
            blueprintState.roomHeightCm=270;
            blueprintState.ceilingFinish='matte';
            blueprintState.lightPattern='none';
            blueprintState.lightTone='warm';
            const heightInput=document.getElementById('bp-room-height');
            if(heightInput)heightInput.value=blueprintState.roomHeightCm;
            blueprintState.zoom=1;
            blueprintState.pxPerMeter=80;
            blueprintState.selectedOffsetOwner=null;
            blueprintState.hoveredOffsetOwner=null;
            const projectName=document.getElementById('blueprint-project-name');
            if(projectName)projectName.value='';
            setBlueprintSaveStatus('');
        }

        function startNewBlueprint(){
            if(!confirm('Создать новый чертёж? Несохранённые изменения текущего чертежа будут сброшены.'))return;
            resetBlueprintWorkspace();
            renderSavedBlueprintsList();
            renderBlueprintRoomControls();
            setBlueprintTool('move');
            fitBlueprintRooms();
            resetBlueprintHistory();
            recordBlueprintHistory();
            blueprintInitialViewCentered=true;
            persistBlueprintDraft();
            document.getElementById('blueprint-page-view')?.scrollTo(0,0);
        }

        function toggleBlueprintProperties(open,moveFocus=true) {
            const toggle=document.getElementById('bp-properties-toggle');
            const panel=document.getElementById('bp-properties-panel');
            if(!toggle||!panel)return;
            const expanded=open??(toggle.getAttribute('aria-expanded')!=='true');
            toggle.setAttribute('aria-expanded',String(expanded));
            panel.classList.toggle('is-open',expanded);
            if(moveFocus)(expanded?document.getElementById('bp-properties-close'):toggle).focus({preventScroll:true});
        }

        function closeBlueprintPage() {
            resetBlueprintRuler();
            persistBlueprintDraft();
            const page = document.getElementById('blueprint-page-view');
            if (!page) return;
            toggleBlueprintProperties(false,false);
            page.classList.add('hidden');
            document.body.style.overflow = '';
        }

        function setBlueprintTool(tool) {
            if (['tube', 'pipe', 'rotate_track'].includes(tool)) tool = 'move';
            blueprintState.ledPreview = null;
            resetBlueprintRuler();
            if(blueprintState.tool!==tool){
                blueprintState.selectedOffsetOwner=null;
                blueprintState.hoveredOffsetOwner=null;
            }
            blueprintState.tool = tool;
            if(tool==='ruler')showToast('Линейка: укажите две точки на плане');
            if(tool==='curve')showToast('Потяните жёлтую точку или нажмите для ввода прогиба');
            blueprintState.ledStart = null;
            blueprintState.selectedDiagonalStartIdx = -1;
            ['move', 'curve', 'add_corner', 'diagonal', 'ruler', 'gx53', 'tube', 'track', 'curtain', 'rotate_track', 'led_strip', 'ceiling_ring', 'window', 'door', 'chandelier', 'pipe', 'erase'].forEach(t => {
                const btn = document.getElementById(`bp-tool-${t}`);
                if (!btn) return;
                btn.classList.toggle('is-active', t === tool);
                btn.setAttribute('aria-pressed', t === tool ? 'true' : 'false');
            });
            drawBlueprintCanvas();
        }

        function applyBlueprintPreset(preset) {
            if(activeBlueprintRoom().smart){
                if(!confirm('Заменить форму комнаты и снять её ограничения?'))return;
                SketchProject.detach(activeBlueprintRoom());renderBlueprintRoomControls();
            }
            const canvas = document.getElementById('blueprint-canvas');
            const w = canvas ? canvas.clientWidth : 600;
            const h = canvas ? canvas.clientHeight : 480;
            resetBlueprintRuler();
            const previous=blueprintState.vertices;
            const cx = blueprintState.rooms.length>1 ? (Math.min(...previous.map(p=>p.x))+Math.max(...previous.map(p=>p.x)))/2 : w/2;
            const cy = blueprintState.rooms.length>1 ? (Math.min(...previous.map(p=>p.y))+Math.max(...previous.map(p=>p.y)))/2 : h/2;
            const s = blueprintState.pxPerMeter;

            if (preset === 'rect') {
                blueprintState.vertices = [
                    { x: cx - 2 * s, y: cy - 1.5 * s },
                    { x: cx + 2.5 * s, y: cy - 1.5 * s },
                    { x: cx + 2.5 * s, y: cy + 1.5 * s },
                    { x: cx - 2 * s, y: cy + 1.5 * s }
                ];
            } else if (preset === 'lshape') {
                blueprintState.vertices = [
                    { x: cx - 2.5 * s, y: cy - 2 * s },
                    { x: cx + 2.5 * s, y: cy - 2 * s },
                    { x: cx + 2.5 * s, y: cy + 0.5 * s },
                    { x: cx, y: cy + 0.5 * s },
                    { x: cx, y: cy + 2 * s },
                    { x: cx - 2.5 * s, y: cy + 2 * s }
                ];
            } else if (preset === 'ushape') {
                blueprintState.vertices = [
                    { x: cx - 3 * s, y: cy - 2 * s },
                    { x: cx + 3 * s, y: cy - 2 * s },
                    { x: cx + 3 * s, y: cy + 2 * s },
                    { x: cx + 1.2 * s, y: cy + 2 * s },
                    { x: cx + 1.2 * s, y: cy },
                    { x: cx - 1.2 * s, y: cy },
                    { x: cx - 1.2 * s, y: cy + 2 * s },
                    { x: cx - 3 * s, y: cy + 2 * s }
                ];
            } else if (preset === 'bevel') {
                blueprintState.vertices = [
                    { x: cx - 2 * s, y: cy - 1.5 * s },
                    { x: cx + 1.5 * s, y: cy - 1.5 * s },
                    { x: cx + 2.5 * s, y: cy - 0.5 * s },
                    { x: cx + 2.5 * s, y: cy + 1.5 * s },
                    { x: cx - 2 * s, y: cy + 1.5 * s }
                ];
            }
            blueprintState.diagonals = [];
            blueprintState.selectedDiagonalStartIdx = -1;
            centerBlueprintView();
            drawBlueprintCanvas();
        }

        function clearBlueprintCanvas() {
            const room=activeBlueprintRoom();
            if(room.smart){
                if(!confirm('Удалить элементы и диагонали комнаты? Стены и их размеры сохранятся.'))return;
                const g=SketchProject.graph(),face=g.faces[room.smart.index];
                const removed=new Set(g.diags.filter(ids=>ids.every(i=>face.includes(i))).map(ids=>SketchGeometry.key(...ids)));
                g.diags=g.diags.filter(ids=>!removed.has(SketchGeometry.key(...ids)));
                const count=g.locks.length;
                g.locks=g.locks.filter(c=>c.kind!=='diag'||!removed.has(SketchGeometry.key(...c.ids)));
                if(g.locks.length<count)g.approximate=true;
            }
            resetBlueprintRuler();
            room.hiddenDimensionIds=[];
            delete room.ceilingStep;
            blueprintState.selectedOffsetOwner=null;
            blueprintState.hoveredOffsetOwner=null;
            room.lightPattern='none';
            room.lightLengthCm=0;
            room.lightHeightCm=0;
            room.lightShiftXCm=0;
            room.lightShiftYCm=0;
            blueprintState.ledStart=null;
            blueprintState.ledPreview=null;
            blueprintState.items = [];
            blueprintState.diagonals = [];
            blueprintState.selectedDiagonalStartIdx = -1;
            blueprintState.draggingVertexIdx=-1;
            blueprintState.draggingItemIdx=-1;
            blueprintState.draggingPolygon=null;
            renderBlueprintRoomControls();
            drawBlueprintCanvas();
        }

        function blueprintLightLinesLengthCm() {
            const ppm=blueprintState.pxPerMeter;
            const lengthPx=blueprintState.rooms.reduce((total,room)=>total+roomLedRenderSegments(room).reduce((sum,[a,b])=>sum+Math.hypot(b.x-a.x,b.y-a.y),0),0);
            return Math.round(lengthPx/ppm*100);
        }
        function blueprintRailLengthM(rooms,type){
            return rooms.reduce((sum,room)=>sum+room.items.reduce(
                (length,item)=>length+(item.type===type?blueprintTrackLengthM(item):0),0),0);
        }

        function getBlueprintMetrics() {
            const ppm=blueprintState.pxPerMeter;let area=0,perimeter=0,corners=0,extraCorners=0;
            blueprintState.rooms.forEach(room=>{
                const pts=room.vertices;let areaPx=0,perimPx=0;
                if(room.smart){
                    const m=SketchProject.metrics(room);
                    area+=m.area;perimeter+=m.perimeter;corners+=pts.length;extraCorners+=Math.max(0,pts.length-4);return;
                }
                for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;
                    const t=pts[i].arcSweep;
                    if(t){
                        const {r}=SketchGeometry.circle(pts[i],pts[j],t);
                        areaPx+=r*r*(t-Math.sin(t));
                        perimPx+=Math.abs(t)*r-Math.hypot(pts[j].x-pts[i].x,pts[j].y-pts[i].y);
                    }
                    areaPx+=pts[i].x*pts[j].y-pts[j].x*pts[i].y;perimPx+=Math.hypot(pts[j].x-pts[i].x,pts[j].y-pts[i].y);}
                area+=Math.abs(areaPx)/2/(ppm*ppm);perimeter+=perimPx/ppm;corners+=pts.length;extraCorners+=Math.max(0,pts.length-4);
            });
            const lengthM=type=>Math.round(blueprintRailLengthM(blueprintState.rooms,type)*1000)/1000;
            return {area:Math.round(area*10000)/10000,perimeter:Math.round(perimeter*1000)/1000,
                corners,extraCorners,lightLinesLengthCm:blueprintLightLinesLengthCm(),
                trackLengthM:lengthM('track'),curtainLengthM:lengthM('curtain')};
        }

        function blueprintDimensionsAreVisible() { return !blueprintState.hideDimensions; }
        function blueprintOffsetOwner(room,item){
            return room.id+':'+(typeof item==='string'?item:'item:'+blueprintDimensionItemId(item));
        }
        function blueprintOffsetOpacity(room,owners){
            const selected=blueprintState.selectedOffsetOwner;
            if(selected?.startsWith(room.id+':'))return owners.includes(selected)?1:0;
            const hovered=blueprintState.hoveredOffsetOwner;
            return hovered&&!owners.includes(hovered) ? .3 : 1;
        }
        function blueprintDimensionItemId(item) {
            if(!item.dimensionId)item.dimensionId='d_'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2));
            return item.dimensionId;
        }
        function updateBlueprintDimensionsButton() {
            const button=document.getElementById('bp-dimensions-toggle');
            if(button){button.textContent=blueprintDimensionsAreVisible()?'Размеры: вкл':'Размеры: выкл';button.setAttribute('aria-pressed',String(blueprintDimensionsAreVisible()));}
        }
        function toggleBlueprintDimensions() {
            blueprintState.hideDimensions=!blueprintState.hideDimensions;
            blueprintState.wallLabelBounds=[];blueprintState.diagonalLabelBounds=[];blueprintState.linearLabelBounds=[];
            try{localStorage.setItem('siha_bp_hide_dimensions',JSON.stringify(blueprintState.hideDimensions));}catch(e){}
            updateBlueprintDimensionsButton();drawBlueprintCanvas();
        }
        try{blueprintState.hideDimensions=JSON.parse(localStorage.getItem('siha_bp_hide_dimensions')||'false')===true;}catch(e){}
        updateBlueprintDimensionsButton();
        // Place dimension labels in screen coordinates after the drawing is rendered.
        function blueprintWallWinding(points){
            const area=points.reduce((sum,a,i)=>{
                const b=points[(i+1)%points.length];
                return sum+a.x*b.y-a.y*b.x;
            },0);
            return area<0?-1:1;
        }
        function layoutBlueprintLabels(labels, obstacles, width, height) {
            const placed = [];
            const overlap = (a,b) => Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
                Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
            const hits = (box,segment) => {
                const pad=segment.pad||3, left=box.x-pad, right=box.x+box.w+pad;
                const top=box.y-pad, bottom=box.y+box.h+pad;
                let lo=0,hi=1;
                const dx=segment.b.x-segment.a.x,dy=segment.b.y-segment.a.y;
                for(const [p,q] of [[-dx,segment.a.x-left],[dx,right-segment.a.x],[-dy,segment.a.y-top],[dy,bottom-segment.a.y]]){
                    if(Math.abs(p)<1e-8){if(q<0)return false;continue;}
                    const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
                    if(lo>hi)return false;
                }
                return true;
            };
            const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
            const cells=new Map(),cellSize=64;
            const visitCells=(x,y,w,h,visit)=>{
                for(let iy=Math.floor(y/cellSize);iy<=Math.floor((y+h)/cellSize);iy++)
                    for(let ix=Math.floor(x/cellSize);ix<=Math.floor((x+w)/cellSize);ix++)visit(ix+','+iy);
            };
            for(const segment of obstacles){
                const pad=(segment.pad||3)+4,x=Math.min(segment.a.x,segment.b.x)-pad,y=Math.min(segment.a.y,segment.b.y)-pad;
                visitCells(x,y,Math.abs(segment.a.x-segment.b.x)+pad*2,Math.abs(segment.a.y-segment.b.y)+pad*2,key=>{
                    if(!cells.has(key))cells.set(key,[]);cells.get(key).push(segment);
                });
            }
            return [...labels].sort((a,b)=>(a.priority||0)-(b.priority||0)).map(label=>{
                const {x,y,w,h,outward}=label;
                let best=null,score=Infinity;
                const candidates=[[0,0]];
                for(let radius=1;radius<=12;radius++){
                    const sx=12*radius,sy=20*radius;
                    candidates.push([0,-sy],[0,sy],[-sx,0],[sx,0],[-sx,-sy],[sx,-sy],[-sx,sy],[sx,sy]);
                }
                for(const [dx,dy] of candidates){
                    const box={x:clamp(x+dx-w/2,3,Math.max(3,width-w-3)),y:clamp(y+dy-h/2,3,Math.max(3,height-h-3)),w,h};
                    let distance=Math.hypot(box.x+w/2-x,box.y+h/2-y);
                    if(distance>=score)continue;
                    if(outward){
                        const {nx,ny,wall,contour}=outward;
                        const support=(Math.abs(nx)*w+Math.abs(ny)*h)/2;
                        const projection=(box.x+w/2-wall.x)*nx+(box.y+h/2-wall.y)*ny;
                        const inside=[[box.x,box.y],[box.x+w,box.y],[box.x,box.y+h],[box.x+w,box.y+h]]
                            .some(([cx,cy])=>blueprintContainsPoint(contour,cx,cy));
                        if(inside)distance+=2000000;
                        if(projection<support+3)distance+=1000000+100*(support+3-projection);
                    }
                    if(distance>=score)continue;
                    const expanded={x:box.x-3,y:box.y-3,w:w+6,h:h+6};
                    const collisions=placed.reduce((sum,p)=>sum+overlap(expanded,p),0);
                    if(collisions*1000+distance>=score)continue;
                    const nearby=new Set();
                    visitCells(expanded.x,expanded.y,expanded.w,expanded.h,key=>{for(const s of cells.get(key)||[])nearby.add(s);});
                    const geometry=[...nearby].reduce((sum,s)=>sum+(hits(expanded,s)?1:0),0);
                    const value=collisions*1000+geometry*180+distance;
                    if(value<score){score=value;best=box;if(score===0)break;}
                }
                placed.push({x:best.x-3,y:best.y-3,w:w+6,h:h+6});
                return {...label,box:best};
            });
        }
        function drawBlueprintCanvas({transient=false,viewOnly=false}={}) {
            const canvas = document.getElementById('blueprint-canvas');
            if (!canvas) return;
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const rect = canvas.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;
            // Collect the available dimensions even when the global display is off.
            const showDimensions=true;
            if(!transient){
                clearTimeout(blueprintDraftTimer);
                blueprintDraftTimer = setTimeout(persistBlueprintDraft, 400);
            }

            if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
                canvas.width = Math.round(rect.width * dpr);
                canvas.height = Math.round(rect.height * dpr);
            }

            const ctx = canvas.getContext('2d');
            ctx.save();
            ctx.scale(dpr, dpr);

            const w = rect.width;
            const h = rect.height;
            const gridStep = blueprintState.pxPerMeter / 10;
            const majorStep = blueprintState.pxPerMeter;

            ctx.fillStyle = '#161b22';
            ctx.fillRect(0, 0, w, h);

            ctx.strokeStyle = '#222a34';
            ctx.lineWidth = 1;
            for (let x = 0; x <= w; x += gridStep) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
                ctx.stroke();
            }
            for (let y = 0; y <= h; y += gridStep) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }

            ctx.strokeStyle = '#35404e';
            ctx.lineWidth = 1;
            for (let x = 0; x <= w; x += majorStep) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
                ctx.stroke();
            }
            for (let y = 0; y <= h; y += majorStep) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }

            const selectedRoomId=blueprintState.activeRoomId;
            blueprintState.smartBounds = [];
            blueprintState.ceilingOffsetBounds = [];
            blueprintState.offsetLabelBounds = [];
            blueprintState.wallLabelBounds = [];
            blueprintState.diagonalLabelBounds = [];
            blueprintState.linearLabelBounds = [];
            const labels=[], obstacles=[];
            const obstacle=(a,b=a,pad=3)=>obstacles.push({a,b,pad});
            const labelAt=(text,x,y,options={})=>{
                const font=options.font||'bold 10px sans-serif';
                ctx.save();ctx.font=font;const width=ctx.measureText(text).width+12;ctx.restore();
                const height=options.h||18,outward=options.outward;
                if(outward){
                    const {nx,ny,wall}=outward;
                    const support=(Math.abs(nx)*width+Math.abs(ny)*height)/2;
                    const available=(x-wall.x)*nx+(y-wall.y)*ny;
                    const shift=Math.max(0,support+12-available);
                    x+=nx*shift;
                    y+=ny*shift;
                }
                labels.push({text,x,y,w:width,h:height,font,outward,anchor:options.anchor||{x,y},
                    color:options.color||'#ffdda1',fill:options.fill||'#182a35',border:options.border,
                    priority:options.priority||0,onPlace:options.onPlace,opacity:options.opacity??1,leader:options.leader!==false});
            };
            const ringObstacle=(p,r)=>{
                for(let i=0;i<24;i++){
                    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
                    obstacle({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r},{x:p.x+Math.cos(b)*r,y:p.y+Math.sin(b)*r});
                }
            };
            for(const room of blueprintState.rooms){
                room.vertices.forEach((p,i)=>{obstacle(p,undefined,10);obstacle(p,room.vertices[(i+1)%room.vertices.length]);});
                for(const item of room.items){
                    if(item.type==='track'||item.type==='curtain')obstacle(...blueprintTrackEnds(item),6);
                    else if(item.type==='led_strip')obstacle(...blueprintStripEnds(item),7);
                    else if(item.type==='ceiling_ring'){
                        ringObstacle(item,item.outerRadiusM*blueprintState.pxPerMeter);
                        ringObstacle(item,item.innerRadiusM*blueprintState.pxPerMeter);
                    }else obstacle(item,undefined,12);
                }
                for(const [a,b] of roomLedSegments(room))obstacle(a,b);
            }
            blueprintState.rooms.forEach(room=>{
            blueprintState.activeRoomId=room.id;
            const isSelectedRoom=room.id===selectedRoomId;
            const dimensionVisible=()=>blueprintDimensionsAreVisible();
            const pts = blueprintState.vertices;
            if (pts.length >= 3) {
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                if(room.smart||pts.some(p=>p.arcSweep))WallCurve.outline(ctx,room);
                else for (let i = 1; i < pts.length; i++) {
                    ctx.lineTo(pts[i].x, pts[i].y);
                }
                ctx.closePath();
                ctx.fillStyle = 'rgba(75, 171, 224, 0.055)';
                ctx.fill();

                ctx.strokeStyle = isSelectedRoom ? '#d9e8ef' : '#688594';
                ctx.lineWidth = 3;
                ctx.stroke();

                room.items.filter(item=>item.type==='window'||item.type==='door').forEach(item=>{
                    const flip=blueprintOpeningPreview?.item===item?blueprintOpeningPreview.flip:item.flip;
                    const opening=blueprintOpeningGeometry(room,item,flip);
                    if(!opening)return;
                    const {center,p1,p2,ux,uy,nx,ny,widthPx,widthCm}=opening;
                    item.x=center.x;item.y=center.y;
                    ctx.save();ctx.lineCap='butt';
                    ctx.strokeStyle='#161b22';ctx.lineWidth=8;
                    ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();
                    const color=item.type==='window'?'#7fdbf5':'#f7bd83';
                    ctx.strokeStyle=color;ctx.lineWidth=2;
                    if(item.type==='window'){
                        const windowCorners=[p1,p2].flatMap(p=>[-1,1].map(side=>({x:p.x+nx*side*7,y:p.y+ny*side*7})));
                        ctx.beginPath();ctx.moveTo(windowCorners[0].x,windowCorners[0].y);
                        ctx.lineTo(windowCorners[2].x,windowCorners[2].y);
                        ctx.lineTo(windowCorners[3].x,windowCorners[3].y);
                        ctx.lineTo(windowCorners[1].x,windowCorners[1].y);ctx.closePath();
                        ctx.fillStyle='rgba(127,219,245,.3)';ctx.fill();ctx.stroke();
                        for(const along of [-1,0,1]){
                            const p=along<0?p1:along>0?p2:center;
                            ctx.beginPath();ctx.moveTo(p.x-nx*7,p.y-ny*7);
                            ctx.lineTo(p.x+nx*7,p.y+ny*7);ctx.stroke();
                        }
                        ctx.strokeStyle='#def7ff';ctx.lineWidth=1;
                        ctx.beginPath();ctx.moveTo(p1.x+nx*2,p1.y+ny*2);
                        ctx.lineTo(p2.x+nx*2,p2.y+ny*2);ctx.stroke();
                    }else{
                        ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p1.x+nx*widthPx,p1.y+ny*widthPx);ctx.stroke();
                        ctx.setLineDash([4,4]);ctx.lineWidth=1;
                        ctx.beginPath();ctx.arc(p1.x,p1.y,widthPx,Math.atan2(uy,ux),Math.atan2(ny,nx),ux*ny-uy*nx<0);ctx.stroke();
                    }
                    ctx.setLineDash([]);
                    if(showDimensions){
                    const text=(item.type==='window'?'Окно ':'Дверь ')+widthCm+' см';
                    if(dimensionVisible('opening:'+blueprintDimensionItemId(item),text))
                        labelAt(text,center.x+nx*22,center.y+ny*22,{anchor:center,color});
                    }
                    ctx.restore();
                });

                const validDiagonals = [];
                (blueprintState.diagonals || []).forEach(diag => {
                    if (
                        diag.fromIdx >= 0 && diag.fromIdx < pts.length &&
                        diag.toIdx >= 0 && diag.toIdx < pts.length &&
                        diag.fromIdx !== diag.toIdx
                    ) {
                        validDiagonals.push(diag);
                        const pFrom = pts[diag.fromIdx];
                        const pTo = pts[diag.toIdx];
                        const dLenM = Math.hypot(pTo.x - pFrom.x, pTo.y - pFrom.y) / blueprintState.pxPerMeter;
                        const dLenCm = Math.round(dLenM * 1000) / 10;
                        const lFrom = getWallLetterLabel(diag.fromIdx);
                        const lTo = getWallLetterLabel(diag.toIdx);

                        ctx.save();
                        ctx.beginPath();
                        ctx.setLineDash([6, 5]);
                        ctx.strokeStyle = '#59c7ee';
                        ctx.lineWidth = 2;
                        ctx.moveTo(pFrom.x, pFrom.y);
                        ctx.lineTo(pTo.x, pTo.y);
                        ctx.stroke();
                        ctx.restore();

                        if(!showDimensions||room.smart)return;
                        const dMidX = (pFrom.x + pTo.x) / 2;
                        const dMidY = (pFrom.y + pTo.y) / 2;
                        const dLabel = `D ${lFrom}-${lTo}: ${dLenCm} см`;
                        if(!dimensionVisible('diagonal:'+Math.min(diag.fromIdx,diag.toIdx)+':'+Math.max(diag.fromIdx,diag.toIdx),'Диагональ '+lFrom+'–'+lTo+' · '+dLenCm+' см'))return;
                        labelAt(dLabel,dMidX,dMidY-14,{anchor:{x:dMidX,y:dMidY},color:'#8edfff',border:'#59c7ee',priority:1,
                            onPlace:box=>blueprintState.diagonalLabelBounds.push({roomId:room.id,diagonal:diag,...box})});
                    }
                });
                const ledSegmentsForPlan = roomLedSegments(room);
                const drawLedCadDimension=(a,b,label,side,item=null,key='',title=label)=>{
                    if(!showDimensions)return;
                    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1e-8||(!item&&len<2))return;
                    if(!dimensionVisible(key,title))return;
                    const nx=-dy/len*(18+side*0),ny=dx/len*(18+side*0);
                    const p1={x:a.x+nx,y:a.y+ny},p2={x:b.x+nx,y:b.y+ny};
                    const ux=dx/len,uy=dy/len;
                    ctx.save();ctx.strokeStyle='#e240e8';ctx.fillStyle='#f06cf3';ctx.lineWidth=1;
                    ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(p1.x,p1.y);ctx.moveTo(b.x,b.y);ctx.lineTo(p2.x,p2.y);ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();
                    const arrow=(p,dir)=>{const bx=p.x+dir*ux*8,by=p.y+dir*uy*8;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(bx-uy*4,by+ux*4);ctx.lineTo(bx+uy*4,by-ux*4);ctx.closePath();ctx.fill();};
                    arrow(p1,1);arrow(p2,-1);
                    const mx=(p1.x+p2.x)/2,my=(p1.y+p2.y)/2;
                    labelAt(label,mx,my,{anchor:{x:mx,y:my},color:'#ffd6ff',fill:'#121c28',priority:1,
                        onPlace:item?box=>blueprintState.linearLabelBounds.push({roomId:room.id,item,...box}):null});
                    ctx.restore();
                };
                const drawLedWallDimension=(dimension,key,title)=>{
                    const {from,to,distanceCm,offsetEditor,items}=dimension;
                    if(!showDimensions)return;
                    const isSize=offsetEditor?.kind==='length'||offsetEditor?.kind==='width';
                    const owners=items.map(item=>blueprintOffsetOwner(room,item));
                    const opacity=isSize?1:blueprintOffsetOpacity(room,owners);
                    const label=isSize?distanceCm+' см':String(distanceCm);
                    if(!dimensionVisible(key,title+' · '+distanceCm+' см'))return;
                    if(!opacity)return;
                    const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
                    const nx=len>0?-dy/len:0,ny=len>0?dx/len:1;
                    const shift=isSize?25:14,p1={x:from.x+nx*shift,y:from.y+ny*shift},p2={x:to.x+nx*shift,y:to.y+ny*shift};
                    const highlighted=owners.includes(blueprintState.hoveredOffsetOwner);
                    const color=isSize?'#74ebca':highlighted?'#ffe6a6':'#f2c975';
                    ctx.save();ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.lineWidth=highlighted?1.5:1;ctx.setLineDash([]);
                    ctx.beginPath();
                    ctx.moveTo(from.x,from.y);ctx.lineTo(p1.x+nx*5,p1.y+ny*5);
                    ctx.moveTo(to.x,to.y);ctx.lineTo(p2.x+nx*5,p2.y+ny*5);
                    ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);
                    for(const p of [p1,p2]){ctx.moveTo(p.x-nx*5,p.y-ny*5);ctx.lineTo(p.x+nx*5,p.y+ny*5);}
                    ctx.stroke();
                    const mx=(p1.x+p2.x)/2,my=(p1.y+p2.y)/2;
                    labelAt(label,mx,my,{anchor:{x:mx,y:my},priority:isSize?4:3,opacity,color,
                        onPlace:box=>{
                            blueprintState.offsetLabelBounds.push({...box,owners});
                            const editor=offsetEditor||{
                                ...dimension,apply:value=>changeBlueprintObjectOffset(room,dimension,value)
                            };
                            blueprintState.ceilingOffsetBounds.push({...box,room,editor});
                        }});
                    ctx.restore();
                };
                const tier=room.ceilingStep?.enabled?CeilingStep.geometry(room):null;
                if(tier){
                    ctx.save();ctx.beginPath();
                    tier.frame.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
                    ctx.closePath();ctx.fillStyle='#17976f29';ctx.fill();ctx.strokeStyle=tier.light&&tier.outerLight?'#70ebc4':'#589e87';ctx.lineWidth=2;ctx.stroke();
                    ctx.restore();
                    if(isSelectedRoom){
                        if(blueprintState.tool==='move'){
                            ctx.save();ctx.fillStyle='#74ebca';ctx.strokeStyle='#14262a';ctx.lineWidth=2;
                            for(const p of CeilingStep.handles(tier.box)){
                                ctx.fillRect(p.x-6,p.y-6,12,12);ctx.strokeRect(p.x-6,p.y-6,12,12);
                            }
                            ctx.restore();
                        }
                        CeilingStep.offsets(room,tier).forEach(d=>drawLedWallDimension({...d,items:['tier'],offsetEditor:d},'ceiling-step:'+d.side,'Отступ уровня'));
                        const {x,y,width,length,axes}=tier.box;
                        const corner={x:x+width,y};
                        for(const [kind,start,size,title] of [
                            ['length',{x:x+width,y:y+length},length,'Длина уровня'],
                            ['width',corner,width,'Ширина уровня']
                        ]){
                            const end=kind==='width'?{x,y}:corner;
                            const dimension={kind,from:axes.toWorld(start),to:axes.toWorld(end),
                                distanceCm:Math.round(size/blueprintState.pxPerMeter*1000)/10};
                            drawLedWallDimension({...dimension,items:['tier'],offsetEditor:dimension},'ceiling-step:'+kind,title);
                        }
                    }
                }
                if(isSelectedRoom)for(const dimension of blueprintLampDimensions(room)){
                    drawLedWallDimension(dimension,dimension.key,dimension.title);
                }
                ctx.save();
                ctx.strokeStyle=roomLedColor(room);ctx.lineWidth=3;
                ledSegmentsForPlan.forEach(([a,b], ledIndex)=>{
                    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
                    const actualCm=Math.round(Math.hypot(b.x-a.x,b.y-a.y)/blueprintState.pxPerMeter*1000)/10;
                    ctx.strokeStyle=roomLedColor(room);ctx.lineWidth=3;
                    drawLedCadDimension(a,b,`${actualCm} см`,ledIndex%2===0?1:-1,null,'preset:'+room.lightPattern+':'+ledIndex,'LED '+(ledIndex+1)+' · '+actualCm+' см');
                });
                ctx.restore();
                if(isSelectedRoom)blueprintLedWallDimensions(room,ledSegmentsForPlan).forEach(d=>drawLedWallDimension({...d,items:['preset']},'preset-wall:'+room.lightPattern+':'+d.side,'Отступ LED '+d.wallLetter));
                room.items.filter(item=>item.type==='led_strip').forEach(item=>{
                    const [a,b]=blueprintStripEnds(item);
                    const id=blueprintDimensionItemId(item),length=Math.round(item.lengthM*1000)/10+' см';
                    drawLedCadDimension(a,b,length,1,item,'length:'+id,'LED · '+length);
                    if(isSelectedRoom){
                        blueprintStripWallDimensions(room,item).forEach(d=>drawLedWallDimension({...d,items:[item]},'offset:'+id,'Отступ LED '+d.wallLetter));
                        const vertices=room.smart||room.vertices.some(p=>p.arcSweep)?WallCurve.contour(room).points:room.vertices;
                        blueprintLedWallDimensions({vertices},[[a,b]]).filter(d=>d.side==='left'||d.side==='right')
                            .forEach(d=>drawLedWallDimension({...d,items:[item]},'led-side:'+id+':'+d.side,'Боковой отступ LED'));
                    }
                });
                room.items.filter(item=>item.type==='track'||item.type==='curtain').forEach(item=>{
                    const [a,b]=blueprintTrackEnds(item),length=Math.round(blueprintTrackLengthM(item)*1000)/10+' см';
                    const title=item.type==='curtain'?'Гардина':'Трек';
                    drawLedCadDimension(a,b,length,1,item,'length:'+blueprintDimensionItemId(item),title+' · '+length);
                });
                if(isSelectedRoom&&showDimensions){
                    blueprintRingDimensions(room,tier).forEach(d=>drawLedWallDimension({...d,offsetEditor:d.ring?d:null},d.dimensionKey,d.dimensionTitle));
                    const gap=tier&&CeilingStep.ringGap(tier);
                    if(gap)drawLedWallDimension({...gap,items:gap.pair,offsetEditor:gap},'ceiling-ring-gap','Между кольцами');
                }
                if (isSelectedRoom && blueprintState.tool === 'move') {
                    ctx.save();
                    for (const handle of blueprintLedResizeHandles(room, ledSegmentsForPlan)) {
                        const color=handle.axis==='width'?'#58c7ef':'#f2cf72';
                        ctx.fillStyle='#172532';ctx.strokeStyle=color;ctx.lineWidth=2;
                        ctx.fillRect(handle.x-8,handle.y-8,16,16);
                        ctx.strokeRect(handle.x-8,handle.y-8,16,16);
                        ctx.font='bold 10px sans-serif';ctx.fillStyle=color;
                        ctx.textAlign='center';ctx.textBaseline='middle';
                        ctx.fillText(handle.axis==='width'?'Ш':'В',handle.x,handle.y);
                    }
                    ctx.restore();
                }
                blueprintState.diagonals = validDiagonals;

                if(room.smart)SketchCAD.draw(ctx,room,labelAt,obstacle);
                else if(showDimensions){
                    const contour=pts.some(p=>p.arcSweep)?WallCurve.contour(room).points:pts;
                    const winding=blueprintWallWinding(contour);
                    for (let i = 0; i < pts.length; i++) {
                        const j = (i + 1) % pts.length;
                        const lenM = (pts[i].arcSweep?WallCurve.length(room,i):Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y)) / blueprintState.pxPerMeter;
                        const lenCm = Math.round(lenM * 1000) / 10;
                        const wallLetter = getWallLetterLabel(i);
                        const label = `${wallLetter}: ${lenCm} см`;
                        if(!dimensionVisible('wall:'+i,'Стена '+wallLetter+' · '+lenCm+' см'))continue;

                        ctx.font = 'bold 11px sans-serif';
                        const tw = ctx.measureText(label).width + 14;
                        const wallPx=lenM*blueprintState.pxPerMeter;
                        const openings=room.items.filter(item=>(item.type==='window'||item.type==='door')&&item.wallIdx===i);
                        const labelT=[.5,.18,.82].find(t=>openings.every(item=>{
                            const opening=blueprintOpeningGeometry(room,item);
                            return !opening||Math.abs(t*wallPx-Math.hypot(opening.center.x-pts[i].x,opening.center.y-pts[i].y))>(opening.widthPx+tw)/2+8;
                        }))??.5;
                        const midX=pts[i].arcSweep?WallCurve.data(room,i).handle.x:pts[i].x+(pts[j].x-pts[i].x)*labelT;
                        const midY=pts[i].arcSweep?WallCurve.data(room,i).handle.y:pts[i].y+(pts[j].y-pts[i].y)*labelT;
                        const dx=pts[j].x-pts[i].x,dy=pts[j].y-pts[i].y,len=Math.hypot(dx,dy)||1;
                        const anchor={x:midX,y:midY};
                        labelAt(label,midX,midY,{anchor,
                            outward:{nx:winding*dy/len,ny:-winding*dx/len,wall:anchor,contour},
                            font:'bold 11px sans-serif',h:20,color:'#b7e5f2',fill:'#1c2730',border:'#456473',priority:0,
                            onPlace:box=>blueprintState.wallLabelBounds.push({wallIdx:i,roomId:room.id,...box,lenCm,letter:wallLetter})});
                    }
                }

                pts.forEach((p, idx) => {
                    const isDiagStart = isSelectedRoom && blueprintState.selectedDiagonalStartIdx === idx;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, isDiagStart ? 9 : 7, 0, Math.PI * 2);
                    ctx.fillStyle = isDiagStart ? '#58c7ef' : '#161b22';
                    ctx.fill();
                    ctx.strokeStyle = isDiagStart ? '#bceeff' : '#69cce9';
                    ctx.lineWidth = 3;
                    ctx.stroke();

                    const cornerLetter = room.smart?SketchSolver.name(SketchProject.graph().faces[room.smart.index][idx]):getWallLetterLabel(idx);
                    labelAt(cornerLetter,p.x,p.y-17,{anchor:p,font:'bold 11px sans-serif',h:16,
                        color:isDiagStart?'#bceeff':'#94d3e6',priority:2,leader:false});
                });
            }

            blueprintState.items.forEach(item => {
                ctx.save();
                ctx.translate(item.x, item.y);
                if (item.type === 'gx53') {
                    ctx.beginPath();
                    ctx.arc(0, 0, 8, 0, Math.PI * 2);
                    ctx.fillStyle = '#fef3c7';
                    ctx.fill();
                    ctx.strokeStyle = '#d97706';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                } else if (item.type === 'tube') {
                    ctx.fillStyle = '#1c1917';
                    ctx.fillRect(-7, -7, 14, 14);
                    ctx.strokeStyle = '#10b981';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(-7, -7, 14, 14);
                } else if (item.type === 'track'||item.type==='curtain') {
                    const curtain=item.type==='curtain',edge=4;
                    const lengthM=blueprintTrackLengthM(item),half=lengthM*40;
                    ctx.rotate(Number(item.angle)||0);ctx.scale(blueprintState.pxPerMeter/80,blueprintState.pxPerMeter/80);
                    ctx.fillStyle=curtain?'#07090b':'#b9c9d4';ctx.fillRect(-half,-edge,half*2,edge*2);
                    if(curtain){ctx.strokeStyle='#566c7f';ctx.lineWidth=1;ctx.strokeRect(-half,-edge,half*2,edge*2);}
                    else{
                        ctx.fillStyle='#58c7ee';const lampWidth=Math.min(12,half*.6);
                        for(const offset of [-.3,.3])ctx.fillRect(offset*half*2-lampWidth/2,-2,lampWidth,4);
                    }
                    if (isSelectedRoom && blueprintState.tool === 'move') {
                        for (const x of [-half,half]) for (const y of [-edge,edge]) {
                            ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fillStyle='#fbbf24';ctx.fill();ctx.strokeStyle='#182a35';ctx.lineWidth=1;ctx.stroke();
                        }
                    }
                } else if (item.type === 'led_strip') {
                    ctx.rotate(Number(item.angle)||0);const half=(Number(item.lengthM)||1)*blueprintState.pxPerMeter/2;ctx.strokeStyle=roomLedColor(room);ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-half,0);ctx.lineTo(half,0);ctx.stroke();
                    if(isSelectedRoom&&blueprintState.tool==='move')for(const x of [-half,half]){ctx.beginPath();ctx.arc(x,0,8,0,Math.PI*2);ctx.fillStyle='#fbbf24';ctx.fill();ctx.strokeStyle='#172532';ctx.lineWidth=2;ctx.stroke();}
                } else if (item.type === 'ceiling_ring') {
                    const outer = item.outerRadiusM * blueprintState.pxPerMeter;
                    const inner = item.innerRadiusM * blueprintState.pxPerMeter;
                    ctx.strokeStyle = '#69cce9';
                    ctx.lineWidth = 2;
                    for (const radius of [outer, inner]) {
                        ctx.beginPath();
                        ctx.arc(0, 0, radius, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                    if (isSelectedRoom) {
                        if(showDimensions){
                        const id=blueprintDimensionItemId(item);
                        const outerText='R '+Math.round(item.outerRadiusM*100)+' см',innerText='R '+Math.round(item.innerRadiusM*100)+' см';
                        if(dimensionVisible('outer-radius:'+id,'Внешний радиус · '+outerText))
                            labelAt(outerText,item.x,item.y-outer-16,{anchor:{x:item.x,y:item.y-outer},color:'#d6f3ff',priority:2});
                        if(dimensionVisible('inner-radius:'+id,'Внутренний радиус · '+innerText))
                            labelAt(innerText,item.x,item.y+16,{anchor:{x:item.x,y:item.y},color:'#d6f3ff',priority:2,leader:false});
                        const gap = outer - inner;
                        const gapX = Math.cos(Math.PI / 4);
                        const gapY = Math.sin(Math.PI / 4);
                        const mark = (radius) => {
                            const x = gapX * radius, y = gapY * radius;
                            ctx.moveTo(x - gapY * 5, y + gapX * 5);
                            ctx.lineTo(x + gapY * 5, y - gapX * 5);
                        };
                        const gapText=String(Math.round(gap/blueprintState.pxPerMeter*100));
                        const owner=blueprintOffsetOwner(room,item),opacity=blueprintOffsetOpacity(room,[owner]);
                        if(dimensionVisible('ring-gap:'+id,'Отступ · '+gapText+' см')&&opacity){
                        ctx.save();
                        ctx.globalAlpha=opacity;
                        ctx.strokeStyle = '#f2cf72';
                        ctx.lineWidth = 1.5;
                        ctx.beginPath();
                        ctx.moveTo(gapX * inner, gapY * inner);
                        ctx.lineTo(gapX * outer, gapY * outer);
                        mark(inner);
                        mark(outer);
                        ctx.stroke();
                        const gx=item.x+gapX*(inner+outer)/2,gy=item.y+gapY*(inner+outer)/2;
                        labelAt(gapText,gx+40,gy+10,
                            {anchor:{x:gx,y:gy},color:'#f2cf72',priority:3,opacity,
                                onPlace:box=>blueprintState.offsetLabelBounds.push({...box,owners:[owner]})});
                        ctx.restore();
                        }
                        }
                        for (const [x, color] of [[outer, '#69cce9'], [-inner, '#f2cf72']]) {
                            ctx.beginPath();
                            ctx.arc(x, 0, 7, 0, Math.PI * 2);
                            ctx.fillStyle = color;
                            ctx.fill();
                            ctx.strokeStyle = '#161b22';
                            ctx.stroke();
                        }
                    }
                } else if (item.type === 'chandelier') {
                    ctx.beginPath();
                    ctx.arc(0, 0, 12, 0, Math.PI * 2);
                    ctx.fillStyle = '#fef08a';
                    ctx.fill();
                    ctx.strokeStyle = '#ca8a04';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#854d0e';
                    ctx.font = 'bold 10px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('Л', 0, 0);
                } else if (item.type === 'pipe') {
                    ctx.beginPath();
                    ctx.arc(0, 0, 7, 0, Math.PI * 2);
                    ctx.fillStyle = '#fee2e2';
                    ctx.fill();
                    ctx.strokeStyle = '#dc2626';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                ctx.restore();
            });

            if(pts.length){
                const left=Math.min(...pts.map(p=>p.x)),top=Math.min(...pts.map(p=>p.y));
                ctx.save();ctx.font='600 12px sans-serif';const half=ctx.measureText(room.name).width/2;ctx.restore();
                labelAt(room.name,left+half,top-36,{font:'600 12px sans-serif',color:isSelectedRoom?'#d6f3ff':'#8ba4b1',priority:4,leader:false});
            }
            });
            blueprintState.activeRoomId=selectedRoomId;
            const placedLabels=layoutBlueprintLabels(labels,obstacles,w,h);
            ctx.save();
            for(const label of placedLabels){
                if(!label.leader)continue;
                const box=label.box,a=label.anchor;
                const x=Math.max(box.x,Math.min(box.x+box.w,a.x)),y=Math.max(box.y,Math.min(box.y+box.h,a.y));
                if(Math.hypot(x-a.x,y-a.y)<5)continue;
                ctx.strokeStyle=label.color;ctx.globalAlpha=.55*label.opacity;ctx.lineWidth=1;
                ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(x,y);ctx.stroke();
            }
            for(const label of placedLabels){
                ctx.globalAlpha=label.opacity;
                const {x,y,w:lw,h:lh}=label.box;
                ctx.fillStyle=label.fill;ctx.fillRect(x,y,lw,lh);
                if(label.border){ctx.strokeStyle=label.border;ctx.lineWidth=1;ctx.strokeRect(x,y,lw,lh);}
                ctx.font=label.font;ctx.fillStyle=label.color;ctx.textAlign='center';ctx.textBaseline='middle';
                ctx.fillText(label.text,x+lw/2,y+lh/2);
                if(label.onPlace)label.onPlace(label.box);
            }
            ctx.globalAlpha=1;
            if(blueprintState.tool==='curve')WallCurve.draw(ctx,activeBlueprintRoom());
            ctx.restore();
            if(blueprintState.tool==='move'&&(blueprintState.draggingVertexIdx>=0||blueprintState.draggingItemIdx>=0)){
                const room=activeBlueprintRoom();
                const guides=blueprintState.draggingVertexIdx>=0
                    ?blueprintVertexGuides(room,blueprintState.draggingVertexIdx)
                    :blueprintAlignmentGuides(room,blueprintState.draggingItemIdx);
                if(guides.length){
                    ctx.save();ctx.strokeStyle='#ff50db';ctx.lineWidth=1.5;ctx.setLineDash([6,3]);
                    for(const {from,to} of guides){
                        ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
                    }
                    ctx.restore();
                }
            }
            if (blueprintState.tool === 'led_strip' && blueprintState.ledStart) {
                const a=blueprintState.ledStart;
                ctx.save();ctx.beginPath();ctx.arc(a.x,a.y,7,0,Math.PI*2);ctx.fillStyle='#fbbf24';ctx.fill();ctx.strokeStyle='#172532';ctx.lineWidth=2;ctx.stroke();
                ctx.font='bold 13px sans-serif';ctx.textAlign='left';ctx.fillStyle='#fbbf24';ctx.fillText('А — укажите точку Б',a.x+12,a.y-12);ctx.restore();
                if(blueprintState.ledPreview){
                    const b=blueprintState.ledPreview;ctx.save();ctx.strokeStyle='#fbbf24';ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(b.x,b.y,8,0,Math.PI*2);ctx.fillStyle='#fbbf24';ctx.fill();ctx.font='bold 13px sans-serif';ctx.fillText('Б · '+Math.round(Math.hypot(b.x-a.x,b.y-a.y)/blueprintState.pxPerMeter*100)+' см',b.x+12,b.y-12);ctx.restore();
                }
            }
            drawBlueprintRuler(ctx,w,h);
            ctx.restore();

            if(transient)return;
            const metrics = getBlueprintMetrics();
            const areaEl = document.getElementById('bp-stat-area');
            const perimEl = document.getElementById('bp-stat-perim');
            const cornersEl = document.getElementById('bp-stat-corners');
            const itemsEl = document.getElementById('bp-stat-items');
            const tracksEl = document.getElementById('bp-stat-tracks');
            const lightLinesEl = document.getElementById('bp-stat-light-lines');

            const approximate=blueprintState.rooms.some(r=>r.smart?.graph?.approximate);
            const status=document.getElementById('bp-accuracy');
            if(status)status.textContent=approximate?'ПРЕДВАРИТЕЛЬНЫЙ ПЛАН · ≈ БЕЗ ПОДТВЕРЖДЕНИЯ':'ЧЕРТЁЖ ГОТОВ';
            if (areaEl) areaEl.textContent = (approximate?'≈ ':'')+`${metrics.area.toFixed(1)} м²`;
            if (perimEl) perimEl.textContent = (approximate?'≈ ':'')+`${metrics.perimeter.toFixed(1)} м.п.`;
            if (cornersEl) cornersEl.textContent = `${metrics.corners} шт.`;
            const items=allBlueprintItems();
            for(const [element,value,unit] of [
                [itemsEl,items.length,'шт.'],
                [tracksEl,metrics.trackLengthM,'м'],
                [lightLinesEl,metrics.lightLinesLengthCm,'см']
            ]){
                if(!element)continue;
                element.textContent=value+' '+unit;
                element.parentElement.hidden=!value;
            }
            if(typeof CeilingStep!=='undefined')CeilingStep.showMeasurements(blueprintState.rooms);
            recordBlueprintHistory(viewOnly);
        }

        function distToSegment(px, py, x1, y1, x2, y2) {
            const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
            if (l2 === 0) return Math.hypot(px - x1, py - y1);
            let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
            t = Math.max(0, Math.min(1, t));
            return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
        }

        // Сохраняет противоположную стену и выравнивает выбранную по её перпендикуляру.
        function straightenBlueprintRectangle(wallIdx, desiredPx) {
            const pts = blueprintState.vertices;
            if (pts.length !== 4) return false;
            const a = pts[wallIdx], b = pts[(wallIdx + 1) % 4];
            const c = pts[(wallIdx + 2) % 4], d = pts[(wallIdx + 3) % 4];
            const dx = c.x - d.x, dy = c.y - d.y;
            const opposite = Math.hypot(dx, dy);
            if (opposite < 1e-8 || Math.abs(opposite - desiredPx) > blueprintState.pxPerMeter * 0.0005) return false;
            const nx = -dy / opposite, ny = dx / opposite;
            const projection = ((a.x - d.x) * nx + (a.y - d.y) * ny + (b.x - c.x) * nx + (b.y - c.y) * ny) / 2;
            const height = Math.sign(projection) * (Math.hypot(a.x - d.x, a.y - d.y) + Math.hypot(b.x - c.x, b.y - c.y)) / 2;
            if (Math.abs(height) < 1e-8) return false;
            a.x = d.x + nx * height; a.y = d.y + ny * height;
            b.x = c.x + nx * height; b.y = c.y + ny * height;
            return true;
        }

        function rectifyBlueprint() {
            if(activeBlueprintRoom().smart)return showToast('Для выравнивания укажите углы на чертеже');
            const pts = blueprintState.vertices;
            if (pts.length !== 4) { showToast('Выравнивание доступно для четырёхугольника'); return; }
            let reference = 0, bestAlignment = Infinity;
            for (let i = 0; i < 4; i++) {
                const p = pts[i], q = pts[(i + 1) % 4], dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y);
                const length = Math.hypot(dx, dy);
                const alignment = length ? Math.min(dx, dy) / length : Infinity;
                if (alignment < bestAlignment) { bestAlignment = alignment; reference = i; }
            }
            const wallIdx = (reference + 2) % 4;
            const opposite = Math.hypot(pts[reference].x - pts[(reference + 1) % 4].x, pts[reference].y - pts[(reference + 1) % 4].y);
            if (!straightenBlueprintRectangle(wallIdx, opposite)) { showToast('Не удалось выровнять контур'); return; }
            drawBlueprintCanvas();
            showToast('Контур выровнен в прямоугольник');
        }

        function editWallLengthManually(wallIdx) {
            if(!blueprintDimensionsAreVisible())return;
            const pts = blueprintState.vertices;
            if (wallIdx < 0 || wallIdx >= pts.length) return;
            const nextIdx = (wallIdx + 1) % pts.length;
            const p1 = pts[wallIdx];
            const p2 = pts[nextIdx];
            const curDx = p2.x - p1.x;
            const curDy = p2.y - p1.y;
            const curPx = Math.hypot(curDx, curDy);
            if (curPx < 1) return;

            const arcFactor=p1.arcSweep?WallCurve.length(activeBlueprintRoom(),wallIdx)/curPx:1;
            const curCm = Math.round((curPx*arcFactor / blueprintState.pxPerMeter) * 1000) / 10;
            const letter = getWallLetterLabel(wallIdx);

            const overlay = document.createElement('div');
            overlay.className = 'cad-dimension-overlay';
            overlay.innerHTML = `
                <div class="cad-dimension-dialog" role="dialog" aria-modal="true" aria-labelledby="cad-dimension-title">
                    <div class="cad-dimension-header"><span class="cad-dimension-kicker">РАЗМЕР СТОРОНЫ</span><span class="cad-dimension-letter">${letter}</span></div>
                    <label id="cad-dimension-title" for="wall-len-cm-input" class="cad-dimension-label">Длина стены</label>
                    <div class="cad-dimension-field"><input type="number" id="wall-len-cm-input" min="0.1" max="100000" step="0.1" value="${curCm}"><span>см</span></div>
                    <div class="cad-dimension-actions"><button type="button" id="wall-len-cancel">Отмена</button><button type="button" id="wall-len-apply">Применить</button></div>
                </div>
            `;
            document.body.appendChild(overlay);

            const inp = overlay.querySelector('#wall-len-cm-input');
            inp.focus();
            inp.select();

            const closeDialog = () => overlay.remove();
            const applyDialog = () => {
                const newCm = Number(inp.value);
                if (!Number.isFinite(newCm) || newCm < 0.1 || newCm > 100000) { inp.reportValidity(); return; }
                const newPx = (newCm / 100) * blueprintState.pxPerMeter/arcFactor;
                const ux = curDx / curPx;
                const uy = curDy / curPx;
                const shiftX = ux * (newPx - curPx);
                const shiftY = uy * (newPx - curPx);

                if (!straightenBlueprintRectangle(wallIdx, newPx)) {
                    pts[nextIdx].x += shiftX;
                    pts[nextIdx].y += shiftY;
                }
                closeDialog();
                drawBlueprintCanvas();
            };

            overlay.querySelector('#wall-len-cancel').onclick = closeDialog;
            overlay.querySelector('#wall-len-apply').onclick = applyDialog;
            overlay.onclick = (ev) => { if (ev.target === overlay) closeDialog(); };
            inp.onkeydown = (ev) => {
                if (ev.key === 'Enter') applyDialog();
                if (ev.key === 'Escape') closeDialog();
            };
        }

        function blueprintStripEnds(item) {
            const half=(Number(item.lengthM)||1)*blueprintState.pxPerMeter/2,angle=Number(item.angle)||0;
            const dx=Math.cos(angle)*half,dy=Math.sin(angle)*half;
            return [{x:item.x-dx,y:item.y-dy},{x:item.x+dx,y:item.y+dy}];
        }
        function blueprintLedJointPoints(room, ignored){
            return room.items.filter(item=>item!==ignored&&item.type==='led_strip').flatMap(blueprintStripEnds)
                .concat(roomLedSegments(room).flat());
        }
        function snapBlueprintLedPoint(point, anchor=null, axis=null, room=null, ignored=null) {
            // Moving an existing end allows rotation, with a guide near either principal axis.
            if(anchor&&!axis){
                const dx=Math.abs(point.x-anchor.x),dy=Math.abs(point.y-anchor.y);
                const tolerance=Math.min(12,Math.max(dx,dy)*.35);
                if(!ignored||Math.min(dx,dy)<=tolerance)axis=dx>=dy?'x':'y';
            }
            const fixedAxis=axis==='x'?'y':axis==='y'?'x':null;
            if(room){
                const targets=blueprintLedJointPoints(room,ignored).concat(room.vertices);
                let nearest=null,limit=14;
                for(const target of targets){
                    if(anchor&&Math.hypot(target.x-anchor.x,target.y-anchor.y)<.01)continue;
                    if(fixedAxis&&Math.abs(target[fixedAxis]-anchor[fixedAxis])>1e-6)continue;
                    const distance=Math.hypot(target.x-point.x,target.y-point.y);
                    if(distance<=limit){nearest=target;limit=distance;}
                }
                if(nearest){
                    const snapped={...nearest};
                    if(fixedAxis)snapped[fixedAxis]=anchor[fixedAxis];
                    return snapped;
                }
            }
            const step=blueprintState.pxPerMeter/10;
            const snapped={x:Math.round(point.x/step)*step,y:Math.round(point.y/step)*step};
            if(fixedAxis)snapped[fixedAxis]=anchor[fixedAxis];
            return snapped;
        }
        function setBlueprintStripEnds(room,item,a,b) {
            const length=Math.hypot(b.x-a.x,b.y-a.y);
            if(length<blueprintState.pxPerMeter*.01)return false;
            const boundary=room.smart||room.vertices.some(p=>p.arcSweep)?WallCurve.contour(room).points:room.vertices;
            const inside=p=>blueprintContainsPoint(boundary,p.x,p.y)||boundary.some((v,i)=>distToSegment(p.x,p.y,v.x,v.y,boundary[(i+1)%boundary.length].x,boundary[(i+1)%boundary.length].y)<1e-6);
            if(!inside(a)||!inside(b))return false;
            // Check every contour crossing, including narrow recesses of concave rooms.
            const dx=b.x-a.x,dy=b.y-a.y,ts=[0,1];
            for(let i=0;i<boundary.length;i++){
                const c=boundary[i],d=boundary[(i+1)%boundary.length],ex=d.x-c.x,ey=d.y-c.y,den=dx*ey-dy*ex;
                if(Math.abs(den)<1e-8)continue;
                const t=((c.x-a.x)*ey-(c.y-a.y)*ex)/den,u=((c.x-a.x)*dy-(c.y-a.y)*dx)/den;
                if(t>0&&t<1&&u>=0&&u<=1)ts.push(t);
            }
            ts.sort((x,y)=>x-y);
            for(let i=1;i<ts.length;i++){const t=(ts[i]+ts[i-1])/2;if(!inside({x:a.x+dx*t,y:a.y+dy*t}))return false;}
            Object.assign(item,{type:'led_strip',x:(a.x+b.x)/2,y:(a.y+b.y)/2,lengthM:length/blueprintState.pxPerMeter,angle:Math.atan2(dy,dx)});
            return true;
        }
        function blueprintStripWallDimensions(room,item) {
            const [a,b]=blueprintStripEnds(item);
            const project=(p,c,d)=>{const dx=d.x-c.x,dy=d.y-c.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-c.x)*dx+(p.y-c.y)*dy)/l)):0;return{x:c.x+t*dx,y:c.y+t*dy};};
            const dimensions=room.vertices.map((c,i)=>{
                const d=room.vertices[(i+1)%room.vertices.length];
                const candidates=[{from:a,to:project(a,c,d)},{from:b,to:project(b,c,d)},{from:project(c,a,b),to:c},{from:project(d,a,b),to:d}];
                const nearest=candidates.sort((u,v)=>Math.hypot(u.from.x-u.to.x,u.from.y-u.to.y)-Math.hypot(v.from.x-v.to.x,v.from.y-v.to.y))[0];
                const alignment=Math.abs((b.x-a.x)*(d.x-c.x)+(b.y-a.y)*(d.y-c.y))/(Math.hypot(b.x-a.x,b.y-a.y)*Math.hypot(d.x-c.x,d.y-c.y)||1);
                return {...nearest,alignment,wallLetter:getWallLetterLabel(i),distanceCm:Math.round(Math.hypot(nearest.from.x-nearest.to.x,nearest.from.y-nearest.to.y)/blueprintState.pxPerMeter*1000)/10};
            });
            const bestAlignment=Math.max(...dimensions.map(d=>d.alignment));
            return dimensions.filter(d=>d.alignment>=bestAlignment-.15).sort((a,b)=>a.distanceCm-b.distanceCm).slice(0,1);
        }
        function blueprintTrackLengthM(item) {
            const length=Number(item.lengthM);
            return Number.isFinite(length)&&length>=.1?length:.8;
        }
        function blueprintTrackEnds(item) {
            return blueprintStripEnds({...item,lengthM:blueprintTrackLengthM(item)});
        }
        function setBlueprintTrackEnds(room,item,a,b) {
            if(Math.hypot(b.x-a.x,b.y-a.y)<blueprintState.pxPerMeter*.1-1e-6)return false;
            const candidate={...item};
            if(!setBlueprintStripEnds(room,candidate,a,b))return false;
            Object.assign(item,candidate,{type:item.type==='curtain'?'curtain':'track'});return true;
        }
        function blueprintTrackHandles(room) {
            const scale = blueprintState.pxPerMeter / 80;
            return room.items.filter(item=>item.type==='track'||item.type==='curtain').flatMap(item=>{
                const angle=Number(item.angle)||0,c=Math.cos(angle),s=Math.sin(angle);
                const half=blueprintTrackLengthM(item)*40;
                const edge=4;
                return [-half,half].flatMap(x=>[-edge,edge].map(y=>({item,x:item.x+(x*c-y*s)*scale,y:item.y+(x*s+y*c)*scale,offset:Math.atan2(y,x)})));
            });
        }
        function resizeBlueprintDiagonal(room, diagonal, lengthCm) {
            const a=room.vertices[diagonal.fromIdx],b=room.vertices[diagonal.toIdx];
            if (!a || !b || !Number.isFinite(lengthCm) || lengthCm<0.1 || lengthCm>100000) return false;
            const dx=b.x-a.x,dy=b.y-a.y,current=Math.hypot(dx,dy);
            if(current<0.001)return false;
            const desired=lengthCm/100*blueprintState.pxPerMeter;
            b.x=a.x+dx/current*desired;b.y=a.y+dy/current*desired;
            return true;
        }
        function editBlueprintDiagonal(diagonal) {
            if(!blueprintDimensionsAreVisible())return;
            const room=activeBlueprintRoom(),a=room.vertices[diagonal.fromIdx],b=room.vertices[diagonal.toIdx];
            if(!a||!b)return;
            const length=Math.round(Math.hypot(b.x-a.x,b.y-a.y)/blueprintState.pxPerMeter*1000)/10;
            const overlay=document.createElement('div');overlay.className='cad-dimension-overlay';
            overlay.innerHTML=`<div class="cad-dimension-dialog" role="dialog" aria-modal="true" aria-label="Размер диагонали"><div class="cad-dimension-header"><span class="cad-dimension-kicker">РАЗМЕР ДИАГОНАЛИ</span></div><label class="cad-dimension-label" for="bp-diagonal-length">Длина диагонали</label><div class="cad-dimension-field"><input id="bp-diagonal-length" type="number" min="0.1" max="100000" step="0.1" value="${length}"><span>см</span></div><p style="font-size:12px;margin:10px 0">Начальная вершина остаётся на месте. Конечная перемещается вдоль диагонали; длины смежных стен изменятся.</p><div class="cad-dimension-actions"><button type="button" data-cancel>Отмена</button><button type="button" data-apply>Применить</button></div></div>`;
            document.body.appendChild(overlay);
            const input=overlay.querySelector('input'),close=()=>overlay.remove();
            const apply=()=>{if(!input.checkValidity()||!resizeBlueprintDiagonal(room,diagonal,Number(input.value))){input.reportValidity();return;}close();drawBlueprintCanvas();};
            overlay.querySelector('[data-cancel]').onclick=close;overlay.querySelector('[data-apply]').onclick=apply;
            overlay.onclick=e=>{if(e.target===overlay)close();};
            input.onkeydown=e=>{if(e.key==='Enter')apply();if(e.key==='Escape')close();};
            input.focus();input.select();
        }
        function resizeBlueprintLinearItem(room,item,lengthCm) {
            if(!room||!['track','curtain','led_strip'].includes(item?.type)||!Number.isFinite(lengthCm)||lengthCm<(item.type!=='led_strip'?10:1)||lengthCm>100000)return false;
            const [a,b]=item.type!=='led_strip'?blueprintTrackEnds(item):blueprintStripEnds(item);
            const current=Math.hypot(b.x-a.x,b.y-a.y);if(current<1e-8)return false;
            const length=lengthCm/100*blueprintState.pxPerMeter;
            const end={x:a.x+(b.x-a.x)/current*length,y:a.y+(b.y-a.y)/current*length};
            // Numeric input is exact: do not round the requested length to the drag grid.
            return (item.type!=='led_strip'?setBlueprintTrackEnds:setBlueprintStripEnds)(room,item,a,end);
        }
        function alignBlueprintLinearItem(room,item,axis){
            const isStrip=item.type==='led_strip';
            const [a,b]=isStrip?blueprintStripEnds(item):blueprintTrackEnds(item);
            const targets=isStrip?blueprintLedJointPoints(room,item):[];
            const joined=point=>targets.some(target=>Math.hypot(point.x-target.x,point.y-target.y)<1e-5);
            const startJoined=joined(a),endJoined=joined(b);
            const fixedAxis=axis==='x'?'y':'x';
            if(Math.abs(a[fixedAxis]-b[fixedAxis])<1e-6)return true;
            if(startJoined&&endJoined){
                showToast('Освободите один конец ленты, чтобы выровнять её.');
                return false;
            }
            const [anchor,other]=endJoined?[b,a]:[a,b];
            const length=Math.hypot(b.x-a.x,b.y-a.y);
            const end={...anchor,[axis]:anchor[axis]+(other[axis]<anchor[axis]?-length:length)};
            if((isStrip?setBlueprintStripEnds:setBlueprintTrackEnds)(room,item,anchor,end))return true;
            showToast('После выравнивания отрезок выйдет за границу комнаты.');
            return false;
        }
        function editBlueprintLinearItem(room,item) {
            if(!blueprintDimensionsAreVisible()||!room||!room.items.includes(item))return;
            const track=item.type!=='led_strip',length=Math.round((track?blueprintTrackLengthM(item):item.lengthM)*1000)/10;
            const title=item.type==='curtain'?'Длина гардины':track?'Длина трека':'Длина LED-ленты';
            const overlay=document.createElement('div');overlay.className='cad-dimension-overlay';
            const axes='<div class="cad-dimension-actions"><button type="button" data-axis="y">Вертикально</button><button type="button" data-axis="x">Горизонтально</button></div>';
            overlay.innerHTML=`<div class="cad-dimension-dialog" role="dialog" aria-modal="true" aria-label="${title}"><div class="cad-dimension-header"><span class="cad-dimension-kicker">${title}</span></div><label class="cad-dimension-label" for="bp-linear-length">Точная длина</label><div class="cad-dimension-field"><input id="bp-linear-length" type="number" inputmode="decimal" min="${track?10:1}" max="100000" step="0.1" value="${length}"><span>см</span></div><p style="font-size:12px;margin:10px 0">Начало и угол сохраняются. Второй конец перемещается вдоль отрезка.</p>${axes}<div class="cad-dimension-actions"><button type="button" data-cancel>Отмена</button><button type="button" data-apply>Применить</button></div></div>`;
            document.body.appendChild(overlay);
            const input=overlay.querySelector('input'),close=()=>overlay.remove();
            const apply=()=>{input.setCustomValidity('');if(!input.checkValidity()){input.reportValidity();return;}if(!resizeBlueprintLinearItem(room,item,Number(input.value))){input.setCustomValidity('Отрезок такой длины выходит за пределы комнаты.');input.reportValidity();return;}close();drawBlueprintCanvas();};
            input.oninput=()=>input.setCustomValidity('');
            overlay.querySelector('[data-cancel]').onclick=close;overlay.querySelector('[data-apply]').onclick=apply;
            for(const axis of ['x','y']){
                const button=overlay.querySelector('[data-axis="'+axis+'"]');
                if(button)button.onclick=()=>{
                    if(alignBlueprintLinearItem(room,item,axis)){close();drawBlueprintCanvas();}
                };
            }
            overlay.onclick=e=>{if(e.target===overlay)close();};
            input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply();}if(e.key==='Escape')close();};
            input.focus();input.select();
        }
        function changeBlueprintObjectOffset(room,dimension,targetCm){
            const {from,to,items}=dimension,owner=blueprintState.selectedOffsetOwner;
            const cmPerPx=100/blueprintState.pxPerMeter;
            const length=Math.hypot(to.x-from.x,to.y-from.y);
            const directions={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]};
            const [ux,uy]=length>1e-7?[(to.x-from.x)/length,(to.y-from.y)/length]:directions[dimension.side]||[0,0];
            if(!ux&&!uy)return false;
            const delta=length-targetCm/cmPerPx;
            const shift=p=>({x:p.x+ux*delta,y:p.y+uy*delta});
            if(items[0]==='preset'){
                return setBlueprintPresetPosition(room,(Number(room.lightShiftXCm)||0)+ux*delta*cmPerPx,
                    (Number(room.lightShiftYCm)||0)+uy*delta*cmPerPx);
            }
            const item=items.find(it=>blueprintOffsetOwner(room,it)===owner)||items[0];
            if(!room.items.includes(item))return false;
            if(item.type==='led_strip'){
                const [a,b]=blueprintStripEnds(item).map(shift);
                return setBlueprintStripEnds(room,item,a,b);
            }
            // For a lamp pair, keep the other lamp fixed.
            const position=items.length===2&&item===to
                ?{x:item.x-ux*delta,y:item.y-uy*delta}:shift(item);
            const boundary=WallCurve.contour(room).points;
            if(!blueprintContainsPoint(boundary,position.x,position.y))return false;
            if(item.type==='ceiling_ring'){
                const radius=item.outerRadiusM*blueprintState.pxPerMeter;
                if(boundary.some((a,i)=>{
                    const b=boundary[(i+1)%boundary.length];
                    return distToSegment(position.x,position.y,a.x,a.y,b.x,b.y)<radius-1e-6;
                }))return false;
            }
            Object.assign(item,position);
            return true;
        }
        function resetBlueprintRuler(){
            blueprintState.ruler=null;
            const status=document.getElementById('bp-ruler-status');
            if(status)status.textContent='';
        }

        function snapBlueprintRulerPoint(point){
            let target=null,limit=12;
            for(const room of blueprintState.rooms){
                const points=[...room.vertices];
                for(const item of room.items){
                    if(item.type==='led_strip')points.push(...blueprintStripEnds(item));
                    else if(item.type==='track'||item.type==='curtain')points.push(...blueprintTrackEnds(item));
                    else if(Number.isFinite(item.x)&&Number.isFinite(item.y))points.push(item);
                }
                for(const p of points){
                    const distance=Math.hypot(p.x-point.x,p.y-point.y);
                    if(distance<limit){target=p;limit=distance;}
                }
            }
            if(target)return {x:target.x,y:target.y};
            const step=blueprintState.pxPerMeter/100;
            return {x:Math.round(point.x/step)*step,y:Math.round(point.y/step)*step};
        }

        function blueprintRulerText(a,b){
            const cm=Math.hypot(b.x-a.x,b.y-a.y)*100/blueprintState.pxPerMeter;
            return String(Math.round(cm*10)/10).replace('.',',')+' см';
        }

        function drawBlueprintRuler(ctx,width,height){
            const ruler=blueprintState.ruler;
            if(blueprintState.tool!=='ruler'||!ruler)return;
            const a=ruler.start,b=ruler.end||ruler.preview;
            ctx.save();
            ctx.strokeStyle='#b9a2ff';ctx.fillStyle='#b9a2ff';ctx.lineWidth=1.5;
            if(b){
                ctx.setLineDash([6,4]);
                ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
                ctx.setLineDash([]);
            }
            for(const p of b?[a,b]:[a]){
                ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();
            }
            if(b){
                const text=blueprintRulerText(a,b);
                ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
                const w=ctx.measureText(text).width+14,h=20;
                const x=Math.max(2,Math.min(width-w-2,(a.x+b.x-w)/2));
                const y=Math.max(2,Math.min(height-h-2,(a.y+b.y)/2-h-8));
                ctx.fillStyle='#211c33';ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
                ctx.fillStyle='#eee6ff';ctx.fillText(text,x+w/2,y+h/2);
            }
            ctx.restore();
        }

        function snapBlueprintVertex(room,index,point,fallback=point){
            const result={...fallback};
            for(const axis of ['x','y']){
                let limit=9;
                room.vertices.forEach((other,i)=>{
                    const distance=Math.abs(point[axis]-other[axis]);
                    if(i===index||distance>=limit)return;
                    result[axis]=other[axis];
                    limit=distance;
                });
            }
            const overlaps=position=>room.vertices.some((other,i)=>i!==index&&Math.hypot(position.x-other.x,position.y-other.y)<1e-4);
            if(!overlaps(result))return result;
            return overlaps(fallback)?room.vertices[index]:fallback;
        }

        function blueprintVertexGuides(room,index){
            const point=room.vertices[index];
            if(!point)return [];
            const guides=[];
            for(const [axis,along] of [['x','y'],['y','x']]){
                const aligned=room.vertices.filter((other,i)=>i!==index&&Math.abs(point[axis]-other[axis])<1e-4);
                if(!aligned.length)continue;
                const coordinates=[point,...aligned].map(p=>p[along]);
                guides.push({
                    from:{...point,[along]:Math.min(...coordinates)-20},
                    to:{...point,[along]:Math.max(...coordinates)+20}
                });
            }
            return guides;
        }

        const blueprintHistory={past:[],future:[],current:null,dragging:false};

        function updateBlueprintHistoryButtons(){
            for(const [id,entries] of [['bp-undo-button',blueprintHistory.past],['bp-redo-button',blueprintHistory.future]]){
                const button=document.getElementById(id);
                if(button)button.disabled=blueprintHistory.dragging||!entries.length;
            }
        }

        function resetBlueprintHistory(){
            blueprintHistory.past=[];
            blueprintHistory.future=[];
            blueprintHistory.current=null;
            blueprintHistory.dragging=false;
            updateBlueprintHistoryButtons();
        }

        function recordBlueprintHistory(viewOnly=false){
            if(blueprintHistory.dragging)return;
            const {rooms,activeRoomId,pxPerMeter,roomHeightCm,ceilingFinish}=blueprintState;
            const current={rooms:JSON.stringify(rooms),activeRoomId,pxPerMeter,roomHeightCm,ceilingFinish};
            const before=blueprintHistory.current;
            if(!viewOnly&&before&&(before.rooms!==current.rooms||
                before.roomHeightCm!==roomHeightCm||before.ceilingFinish!==ceilingFinish)){
                blueprintHistory.past.push(before);
                if(blueprintHistory.past.length>50)blueprintHistory.past.shift();
                blueprintHistory.future=[];
            }
            blueprintHistory.current=current;
            updateBlueprintHistoryButtons();
        }

        function applyBlueprintHistory(redo=false){
            if(blueprintHistory.dragging)return;
            recordBlueprintHistory();
            const from=redo?blueprintHistory.future:blueprintHistory.past;
            const to=redo?blueprintHistory.past:blueprintHistory.future;
            const snapshot=from.pop();
            if(!snapshot)return;
            to.push(blueprintHistory.current);
            blueprintState.rooms=JSON.parse(snapshot.rooms);
            blueprintState.roomHeightCm=snapshot.roomHeightCm;
            blueprintState.ceilingFinish=snapshot.ceilingFinish;
            const canvas=document.getElementById('blueprint-canvas');
            const cx=canvas.clientWidth/2,cy=canvas.clientHeight/2;
            const ratio=blueprintState.pxPerMeter/snapshot.pxPerMeter;
            for(const point of [...allBlueprintVertices(),...allBlueprintItems()]){
                point.x=cx+(point.x-cx)*ratio;
                point.y=cy+(point.y-cy)*ratio;
            }
            selectBlueprintRoom(snapshot.activeRoomId,false);
            const heightInput=document.getElementById('bp-room-height');
            if(heightInput)heightInput.value=snapshot.roomHeightCm;
            blueprintState.selectedOffsetOwner=null;
            blueprintState.hoveredOffsetOwner=null;
            blueprintState.selectedDiagonalStartIdx=-1;
            blueprintState.ledStart=null;
            blueprintState.ledPreview=null;
            resetBlueprintRuler();
            drawBlueprintCanvas({viewOnly:true});
        }

        function initBlueprintCanvas() {
            const canvas = document.getElementById('blueprint-canvas');
            if (!canvas || canvas._bpInitialized) return;
            canvas._bpInitialized = true;
            canvas.style.touchAction = 'none';

            const getCoords = (e) => {
                const rect = canvas.getBoundingClientRect();
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                return {
                    x: clientX - rect.left,
                    y: clientY - rect.top
                };
            };

            const snap = (v) => {
                const step = blueprintState.pxPerMeter / 100;
                return Math.round(v / step) * step;
            };

            function itemHit(item,pos,room=activeBlueprintRoom()){
                if(item.type==='window'||item.type==='door'){
                    const opening=blueprintOpeningGeometry(room,item);
                    return !!opening&&distToSegment(pos.x,pos.y,opening.p1.x,opening.p1.y,opening.p2.x,opening.p2.y)<=14;
                }
                if (item.type === 'ceiling_ring') {
                    const distance = Math.hypot(item.x - pos.x, item.y - pos.y);
                    return distance <= 16 || Math.abs(distance - item.outerRadiusM * blueprintState.pxPerMeter) <= 12 || Math.abs(distance - item.innerRadiusM * blueprintState.pxPerMeter) <= 12;
                }
                if(item.type==='track'||item.type==='curtain'||item.type==='led_strip'){
                    const half=(item.type!=='led_strip'?blueprintTrackLengthM(item)/2:(Number(item.lengthM)||1)/2)*blueprintState.pxPerMeter,angle=Number(item.angle)||0,dx=Math.cos(angle)*half,dy=Math.sin(angle)*half;
                    return distToSegment(pos.x,pos.y,item.x-dx,item.y-dy,item.x+dx,item.y+dy)<=12;
                }
                return Math.hypot(item.x-pos.x,item.y-pos.y)<=16;
            }
            let pan = null, ringResize = null, ledResize = null, openingDrag = null, trackDrag = null, stripDrag = null, ledCreation = null, presetDrag = null;
            // На Android один тап по canvas может вызвать touchstart и
            // затем синтетический mousedown. Не обрабатываем его второй раз.
            let lastTouchAt = 0;
            let ceilingDrag=null;
            const offsetLabelAt=pos=>blueprintState.offsetLabelBounds?.find(b=>pos.x>=b.x&&pos.x<=b.x+b.w&&pos.y>=b.y&&pos.y<=b.y+b.h);
            const offsetOwnerAt=(pos,filter)=>{
                const label=offsetLabelAt(pos);
                if(label)return label.owners.includes(blueprintState.selectedOffsetOwner)?blueprintState.selectedOffsetOwner:label.owners[0];
                const rooms=[activeBlueprintRoom(),...blueprintState.rooms.filter(room=>room.id!==blueprintState.activeRoomId)];
                for(const room of rooms){
                    const item=room.items.find(it=>(filter==='all'||it.type===filter||
                        (filter==='other'&&!['track','led_strip'].includes(it.type)))&&itemHit(it,pos,room));
                    if(item)return blueprintOffsetOwner(room,item);
                    if(filter!=='all')continue;
                    if(room.lightPattern&&room.lightPattern!=='none'&&roomLedSegments(room).some(([a,b])=>distToSegment(pos.x,pos.y,a.x,a.y,b.x,b.y)<=14))
                        return blueprintOffsetOwner(room,'preset');
                    const tier=room.ceilingStep?.enabled?CeilingStep.geometry(room):null;
                    if(tier&&(blueprintContainsPoint(tier.frame,pos.x,pos.y)||tier.frame.some((a,i)=>{
                        const b=tier.frame[(i+1)%tier.frame.length];
                        return distToSegment(pos.x,pos.y,a.x,a.y,b.x,b.y)<=12;
                    })))return blueprintOffsetOwner(room,'tier');
                }
                return null;
            };
            const changeOffsetHover=owner=>{
                if(blueprintState.hoveredOffsetOwner===owner)return;
                blueprintState.hoveredOffsetOwner=owner;
                drawBlueprintCanvas({transient:true});
            };
            const onDown = (e) => {
                if (e.button !== undefined && e.button !== 0) return;
                if (e.type === 'touchstart') {
                    lastTouchAt = Date.now();
                    if (e.cancelable) e.preventDefault();
                } else if (Date.now() - lastTouchAt < 700) {
                    return;
                }
                const pos = getCoords(e);
                if(blueprintState.tool==='ruler'){
                    const point=snapBlueprintRulerPoint(pos),ruler=blueprintState.ruler;
                    const status=document.getElementById('bp-ruler-status');
                    if(!ruler||ruler.end){
                        blueprintState.ruler={start:point};
                        if(status)status.textContent='Первая точка установлена. Укажите вторую точку.';
                    }else if(point.x!==ruler.start.x||point.y!==ruler.start.y){
                        ruler.end=point;
                        ruler.preview=null;
                        if(status)status.textContent=blueprintRulerText(ruler.start,point);
                    }
                    drawBlueprintCanvas({transient:true});
                    return;
                }
                if(blueprintState.tool==='curve'){WallCurve.down(pos);return;}
                const selectionFilter=document.getElementById('bp-selection-filter')?.value||'all';
                const allowItem=item=>selectionFilter==='all'||item.type===selectionFilter||(selectionFilter==='other'&&!['track','led_strip'].includes(item.type));
                if(blueprintState.tool==='move'){
                    const offsetHit=blueprintState.ceilingOffsetBounds?.find(b=>pos.x>=b.x&&pos.x<=b.x+b.w&&pos.y>=b.y&&pos.y<=b.y+b.h);
                    const owner=offsetOwnerAt(pos,selectionFilter);
                    if(blueprintState.selectedOffsetOwner!==owner||blueprintState.hoveredOffsetOwner){
                        blueprintState.selectedOffsetOwner=owner;
                        blueprintState.hoveredOffsetOwner=null;
                        drawBlueprintCanvas({transient:true});
                    }
                    if(offsetHit&&blueprintDimensionsAreVisible()){CeilingStep.editOffset(offsetHit.room,offsetHit.editor);return;}
                    const currentRoom=activeBlueprintRoom();
                    const curtainHandle=blueprintTrackHandles(currentRoom)
                        .filter(h=>h.item.type==='curtain'&&allowItem(h.item))
                        .sort((a,b)=>Math.hypot(a.x-pos.x,a.y-pos.y)-Math.hypot(b.x-pos.x,b.y-pos.y))
                        .find(h=>Math.hypot(h.x-pos.x,h.y-pos.y)<=8);
                    if(curtainHandle){
                        const ends=blueprintTrackEnds(curtainHandle.item);
                        const index=Math.hypot(pos.x-ends[0].x,pos.y-ends[0].y)<Math.hypot(pos.x-ends[1].x,pos.y-ends[1].y)?0:1;
                        trackDrag={room:currentRoom,item:curtainHandle.item,anchor:ends[1-index],
                            grabOffset:{x:pos.x-ends[index].x,y:pos.y-ends[index].y}};
                        canvas.style.cursor='crosshair';if(e.cancelable)e.preventDefault();return;
                    }
                    const room=activeBlueprintRoom(),tier=room.ceilingStep?.enabled?CeilingStep.geometry(room):null;
                    const handle=tier&&CeilingStep.handles(tier.box).find(p=>Math.hypot(p.x-pos.x,p.y-pos.y)<=17);
                    if(handle&&selectionFilter==='all'){
                        ceilingDrag={room,side:handle.side,pos,box:tier.box,settings:{...room.ceilingStep}};
                        canvas.style.cursor=handle.side==='left'||handle.side==='right'?'ew-resize':'ns-resize';
                        return;
                    }
                }
                const allowWalls=selectionFilter==='all'||selectionFilter==='walls';
                if(allowWalls&&blueprintDimensionsAreVisible()&&blueprintState.tool==='move'){
                    const hit=blueprintState.smartBounds?.find(b=>pos.x>=b.x&&pos.x<=b.x+b.w&&pos.y>=b.y&&pos.y<=b.y+b.h);
                    if(hit){selectBlueprintRoom(hit.room.id,false);SketchProject.edit(hit.c);return;}
                }
                if(blueprintState.tool==='move'&&blueprintDimensionsAreVisible()){
                    const label=(blueprintState.linearLabelBounds||[]).find(b=>allowItem(b.item)&&pos.x>=b.x&&pos.x<=b.x+b.w&&pos.y>=b.y&&pos.y<=b.y+b.h);
                    if(label){const room=blueprintState.rooms.find(r=>r.id===label.roomId);if(room){selectBlueprintRoom(room.id,false);editBlueprintLinearItem(room,label.item);}if(e.cancelable)e.preventDefault();return;}
                }
                if (blueprintState.tool === 'move') {
                    let nearest=null,limit=22;
                    for(const room of blueprintState.rooms){
                        for(const item of room.items.filter(it=>it.type==='led_strip'&&allowItem(it))){
                            const ends=blueprintStripEnds(item);
                            for(const [index,end] of ends.entries()){
                                const distance=Math.hypot(end.x-pos.x,end.y-pos.y);
                                if(distance>limit||(nearest&&distance===limit))continue;
                                nearest={room,item,end,anchor:ends[1-index]};
                                limit=distance;
                            }
                        }
                    }
                    if(nearest){
                        const {room,item,end,anchor}=nearest;
                        selectBlueprintRoom(room.id,false);
                        stripDrag={room,item,anchor,grabOffset:{x:pos.x-end.x,y:pos.y-end.y}};
                        canvas.style.cursor='crosshair';
                        if(e.cancelable)e.preventDefault();
                        return;
                    }
                }
                if (blueprintState.tool === 'move') {
                    for (const room of blueprintState.rooms) {
                        const handle = blueprintTrackHandles(room).filter(h=>allowItem(h.item)).sort((a,b)=>Math.hypot(a.x-pos.x,a.y-pos.y)-Math.hypot(b.x-pos.x,b.y-pos.y)).find(h=>Math.hypot(h.x-pos.x,h.y-pos.y)<=12);
                        if (handle) { const ends=blueprintTrackEnds(handle.item),index=Math.hypot(pos.x-ends[0].x,pos.y-ends[0].y)<Math.hypot(pos.x-ends[1].x,pos.y-ends[1].y)?0:1;selectBlueprintRoom(room.id,false);trackDrag={room,item:handle.item,anchor:ends[1-index],grabOffset:{x:pos.x-ends[index].x,y:pos.y-ends[index].y}};canvas.style.cursor='crosshair';if(e.cancelable)e.preventDefault();return; }
                    }
                }
                const diagonalHit=(blueprintState.diagonalLabelBounds||[]).find(b=>pos.x>=b.x&&pos.x<=b.x+b.w&&pos.y>=b.y&&pos.y<=b.y+b.h);
                if (diagonalHit && allowWalls && ['move','diagonal'].includes(blueprintState.tool)) {
                    selectBlueprintRoom(diagonalHit.roomId,false);editBlueprintDiagonal(diagonalHit.diagonal);return;
                }
                if (blueprintState.tool === 'move') {
                    const handle=(selectionFilter==='all'?blueprintLedResizeHandles(activeBlueprintRoom()):[]).find(h=>Math.hypot(h.x-pos.x,h.y-pos.y)<=18);
                    if (handle) {
                        ledResize={room:activeBlueprintRoom(),axis:handle.axis,startPos:pos,startCm:handle.sizeCm};
                        canvas.style.cursor=handle.axis==='width'?'ew-resize':'ns-resize';
                        if(e.cancelable)e.preventDefault();
                        return;
                    }
                }
                const labelHit=(blueprintState.wallLabelBounds||[]).find(b=>pos.x>=b.x&&pos.x<=b.x+b.w&&pos.y>=b.y&&pos.y<=b.y+b.h);
                const ordered=[activeBlueprintRoom(),...blueprintState.rooms.filter(room=>room.id!==blueprintState.activeRoomId).reverse()];
                const hitRoom=blueprintState.tool==='led_strip'&&blueprintState.ledStart?activeBlueprintRoom():labelHit ? blueprintState.rooms.find(room=>room.id===labelHit.roomId) : ordered.find(room=>room.vertices.some(p=>Math.hypot(p.x-pos.x,p.y-pos.y)<=16)||room.items.some(p=>itemHit(p,pos,room))||blueprintContainsPoint(room.smart||room.vertices.some(p=>p.arcSweep)?WallCurve.contour(room).points:room.vertices,pos.x,pos.y));
                if (!hitRoom && blueprintState.tool === 'move') { pan = pos; canvas.style.cursor = 'grabbing'; if(e.cancelable)e.preventDefault(); return; }
                if(hitRoom && hitRoom.id!==blueprintState.activeRoomId) selectBlueprintRoom(hitRoom.id,true);
                const pts = blueprintState.vertices;

                if (blueprintState.tool === 'window'||blueprintState.tool === 'door') {
                    const wall=blueprintState.rooms.map(room=>nearestBlueprintWall(room,pos)).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
                    if(!wall||wall.distance>22){showToast('Нажмите на линию стены');return;}
                    if(wall.room.id!==blueprintState.activeRoomId)selectBlueprintRoom(wall.room.id,false);
                    const widthCm=Math.min(blueprintState.tool==='window'?120:90,Math.max(10,Math.floor(wall.lengthPx/blueprintState.pxPerMeter*100)-10));
                    blueprintState.items.push({type:blueprintState.tool,wallIdx:wall.index,t:wall.t,widthCm,x:wall.x,y:wall.y});
                    setBlueprintTool('move');
                    showToast('Перетащите проём вдоль стены; нажмите на него для изменения ширины');
                } else if (blueprintState.tool === 'led_strip') {
                    if(!hitRoom){showToast('Укажите точку внутри комнаты или на её границе');return;}
                    const p=snapBlueprintLedPoint(pos,blueprintState.ledStart,null,hitRoom);
                    const contour=hitRoom.smart||pts.some(v=>v.arcSweep)?WallCurve.contour(hitRoom).points:pts;
                    const onWall=contour.some((a,i)=>distToSegment(p.x,p.y,a.x,a.y,contour[(i+1)%contour.length].x,contour[(i+1)%contour.length].y)<1e-6);
                    if(!onWall&&!blueprintContainsPoint(contour,p.x,p.y)){showToast('Укажите точку внутри комнаты или на её границе');return;}
                    if(!blueprintState.ledStart){blueprintState.ledStart=p;ledCreation={room:activeBlueprintRoom(),startPos:pos,moved:false,axis:null};drawBlueprintCanvas();showToast('Точка А: тяните до Б или нажмите на точку Б');}
                    else {const item={};if(!setBlueprintStripEnds(activeBlueprintRoom(),item,blueprintState.ledStart,p)){showToast('Выберите точку Б внутри комнаты');return;}blueprintState.items.push(item);setBlueprintTool('move');drawBlueprintCanvas();}
                } else if (blueprintState.tool === 'move') {
                    const opening=blueprintState.items.slice().reverse().find(item=>(item.type==='window'||item.type==='door')&&allowItem(item)&&itemHit(item,pos));
                    if(opening){openingDrag={room:activeBlueprintRoom(),item:opening,startPos:pos,moved:false};canvas.style.cursor='move';if(e.cancelable)e.preventDefault();return;}
                    for (let i = blueprintState.items.length - 1; i >= 0; i--) {
                        const item = blueprintState.items[i];
                        if (item.type !== 'ceiling_ring'||!allowItem(item)) continue;
                        const ppm = blueprintState.pxPerMeter;
                        if (Math.hypot(pos.x - (item.x + item.outerRadiusM * ppm), pos.y - item.y) <= 15) {
                            ringResize = { item, radius: 'outerRadiusM' };
                            return;
                        }
                        if (Math.hypot(pos.x - (item.x - item.innerRadiusM * ppm), pos.y - item.y) <= 15) {
                            ringResize = { item, radius: 'innerRadiusM' };
                            return;
                        }
                    }
                    const hitLabel = (blueprintState.wallLabelBounds || []).find(
                        b => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h
                    );
                    if (hitLabel && allowWalls) {
                        editWallLengthManually(hitLabel.wallIdx);
                        return;
                    }

                    const vIdx = allowWalls ? pts.findIndex(p => Math.hypot(p.x - pos.x, p.y - pos.y) <= 16) : -1;
                    if (vIdx !== -1) {
                        blueprintState.draggingVertexIdx = vIdx;
                        drawBlueprintCanvas({transient:true});
                        return;
                    }
                    const iIdx = blueprintState.items.findIndex(it => allowItem(it)&&itemHit(it,pos));
                    if (iIdx !== -1) {
                        blueprintState.draggingItemIdx = iIdx;
                        return;
                    }
                    const presetRoom=activeBlueprintRoom();
                    if(selectionFilter==='all'&&roomLedSegments(presetRoom).some(([a,b])=>distToSegment(pos.x,pos.y,a.x,a.y,b.x,b.y)<=14)){
                        presetDrag={room:presetRoom,startPos:pos,x:Number(presetRoom.lightShiftXCm)||0,y:Number(presetRoom.lightShiftYCm)||0};
                        canvas.style.cursor='grabbing';if(e.cancelable)e.preventDefault();return;
                    }
                    const tier=selectionFilter==='all'&&presetRoom.ceilingStep?.enabled?CeilingStep.geometry(presetRoom):null;
                    if(tier&&blueprintState.selectedOffsetOwner===blueprintOffsetOwner(presetRoom,'tier')){
                        ceilingDrag={room:presetRoom,pos,box:tier.box,settings:{...presetRoom.ceilingStep},
                            rings:tier.rings.map(({center:item})=>({item,x:item.x,y:item.y}))};
                        canvas.style.cursor='grabbing';
                        if(e.cancelable)e.preventDefault();
                        return;
                    }
                    let inside = false;
                    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                        if ((pts[i].y > pos.y) !== (pts[j].y > pos.y) && pos.x < (pts[j].x - pts[i].x) * (pos.y - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x) inside = !inside;
                    }
                    if (inside && selectionFilter==='all') {
                        blueprintState.draggingPolygon = { x: pos.x, y: pos.y, vertices: pts.map(p => ({...p})), items: blueprintState.items.map(p => ({...p})) };
                        if (e.cancelable) e.preventDefault();
                    }
                } else if (blueprintState.tool === 'diagonal') {
                    const vIdx = pts.findIndex(p => Math.hypot(p.x - pos.x, p.y - pos.y) <= 18);
                    if (vIdx !== -1) {
                        if (blueprintState.selectedDiagonalStartIdx === -1) {
                            blueprintState.selectedDiagonalStartIdx = vIdx;
                            drawBlueprintCanvas();
                        } else if (blueprintState.selectedDiagonalStartIdx === vIdx) {
                            blueprintState.selectedDiagonalStartIdx = -1;
                            drawBlueprintCanvas();
                        } else {
                            const a = blueprintState.selectedDiagonalStartIdx;
                            const b = vIdx;
                            const existsIdx = (blueprintState.diagonals || []).findIndex(
                                d => (d.fromIdx === a && d.toIdx === b) || (d.fromIdx === b && d.toIdx === a)
                            );
                            if(activeBlueprintRoom().smart)SketchProject.diagonal(activeBlueprintRoom(),a,b);
                            else if (existsIdx !== -1) {
                                blueprintState.diagonals.splice(existsIdx, 1);
                            } else {
                                blueprintState.diagonals.push({ fromIdx: a, toIdx: b });
                            }
                            blueprintState.selectedDiagonalStartIdx = -1;
                            drawBlueprintCanvas();
                        }
                    }
                } else if (blueprintState.tool === 'add_corner') {
                    for (let i = 0; i < pts.length; i++) {
                        const j = (i + 1) % pts.length;
                        if (distToSegment(pos.x, pos.y, pts[i].x, pts[i].y, pts[j].x, pts[j].y) <= 14) {
                            if(activeBlueprintRoom().smart)return SketchProject.topology(activeBlueprintRoom(),i,pos);
                            pts.splice(j, 0, { x: snap(pos.x), y: snap(pos.y) });
                            blueprintState.diagonals = [];
                            drawBlueprintCanvas();
                            break;
                        }
                    }
                } else if (blueprintState.tool === 'erase') {
                    const iIdx = blueprintState.items.findIndex(it => itemHit(it,pos));
                    if (iIdx !== -1) {
                        blueprintState.items.splice(iIdx, 1);
                        drawBlueprintCanvas();
                        return;
                    }
                    for (let dIdx = (blueprintState.diagonals || []).length - 1; dIdx >= 0; dIdx--) {
                        const diag = blueprintState.diagonals[dIdx];
                        const p1 = pts[diag.fromIdx];
                        const p2 = pts[diag.toIdx];
                        if (p1 && p2 && distToSegment(pos.x, pos.y, p1.x, p1.y, p2.x, p2.y) <= 12) {
                            if(activeBlueprintRoom().smart)SketchProject.diagonal(activeBlueprintRoom(),diag.fromIdx,diag.toIdx);
                            else blueprintState.diagonals.splice(dIdx, 1);
                            drawBlueprintCanvas();
                            return;
                        }
                    }
                    if (pts.length > 3) {
                        const vIdx = pts.findIndex(p => Math.hypot(p.x - pos.x, p.y - pos.y) <= 16);
                        if (vIdx !== -1) {
                            if(activeBlueprintRoom().smart)return SketchProject.topology(activeBlueprintRoom(),vIdx);
                            pts.splice(vIdx, 1);
                            blueprintState.diagonals = [];
                            drawBlueprintCanvas();
                        }
                    }
                } else if (blueprintState.tool === 'ceiling_ring') {
                    if (!hitRoom || !blueprintContainsPoint(pts, pos.x, pos.y)) {
                        showToast('Укажите центр круга внутри комнаты');
                        return;
                    }
                    blueprintState.items.push({ type: 'ceiling_ring', x: snap(pos.x), y: snap(pos.y), innerRadiusM: .9, outerRadiusM: 1.5 });
                    setBlueprintTool('move');
                    showToast('Перетаскивайте цветные точки, чтобы изменить радиусы');
                } else {
                    const item={type:blueprintState.tool,x:snap(pos.x),y:snap(pos.y)};
                    if(isBlueprintLamp(item))Object.assign(item,snapBlueprintObjectToGuides(activeBlueprintRoom(),item,pos));
                    blueprintState.items.push(item);
                    if (blueprintState.tool === 'track'||blueprintState.tool==='curtain') { setBlueprintTool('move'); showToast('Потяните за жёлтый конец для поворота или изменения длины'); }
                    drawBlueprintCanvas();
                }
            };

            const onMove = (e) => {
                if(!blueprintHistory.dragging&&(ceilingDrag||presetDrag||stripDrag||trackDrag||openingDrag||ledResize||pan||
                    ringResize||(blueprintState.tool==='curve'&&WallCurve.dragging)||blueprintState.draggingVertexIdx>=0||
                    blueprintState.draggingItemIdx>=0||blueprintState.draggingPolygon)){
                    blueprintHistory.dragging=true;
                    updateBlueprintHistoryButtons();
                }
                if(ceilingDrag){
                    if(e.cancelable)e.preventDefault();
                    const p=getCoords(e),{room,side,pos}=ceilingDrag;
                    const dx=p.x-pos.x,dy=p.y-pos.y;
                    if(!ceilingDrag.moved&&Math.hypot(dx,dy)<=3)return;
                    ceilingDrag.moved=true;
                    if(side)CeilingStep.resize(room,ceilingDrag,side,dx,dy);
                    else CeilingStep.move(room,ceilingDrag,dx,dy);
                    return;
                }
                if(blueprintState.tool==='curve'&&WallCurve.dragging){if(e.cancelable)e.preventDefault();WallCurve.move(getCoords(e));return;}
                if(presetDrag){
                    if(e.cancelable)e.preventDefault();const pos=getCoords(e),ppm=blueprintState.pxPerMeter;
                    const x=presetDrag.x+Math.round((pos.x-presetDrag.startPos.x)/ppm*10)*10;
                    const y=presetDrag.y+Math.round((pos.y-presetDrag.startPos.y)/ppm*10)*10;
                    if(setBlueprintPresetPosition(presetDrag.room,x,y))drawBlueprintCanvas();return;
                }
                if(ledCreation){
                    const pos=getCoords(e);if(!ledCreation.moved&&Math.hypot(pos.x-ledCreation.startPos.x,pos.y-ledCreation.startPos.y)<8)return;
                    if(e.cancelable)e.preventDefault();ledCreation.moved=true;
                    if(!ledCreation.axis)ledCreation.axis=Math.abs(pos.x-blueprintState.ledStart.x)>=Math.abs(pos.y-blueprintState.ledStart.y)?'x':'y';
                    blueprintState.ledPreview=snapBlueprintLedPoint(pos,blueprintState.ledStart,ledCreation.axis,ledCreation.room);drawBlueprintCanvas();return;
                }
                if(stripDrag){
                    if(e.cancelable)e.preventDefault();
                    const {room,item,anchor,grabOffset}=stripDrag,raw=getCoords(e);
                    const end=snapBlueprintLedPoint({x:raw.x-grabOffset.x,y:raw.y-grabOffset.y},anchor,null,room,item);
                    if(setBlueprintStripEnds(room,item,anchor,end))drawBlueprintCanvas();
                    return;
                }
                if(trackDrag){
                    if(e.cancelable)e.preventDefault();
                    const {room,item,anchor,grabOffset}=trackDrag,raw=getCoords(e);
                    // Rails use the same axis and grid as LED strips without joining nearby LED ends.
                    const end=snapBlueprintLedPoint({x:raw.x-grabOffset.x,y:raw.y-grabOffset.y},anchor,null,null,item);
                    setBlueprintTrackEnds(room,item,anchor,end);
                    drawBlueprintCanvas();
                    return;
                }
                if(openingDrag){
                    if(e.cancelable)e.preventDefault();
                    const pos=getCoords(e);
                    if(Math.hypot(pos.x-openingDrag.startPos.x,pos.y-openingDrag.startPos.y)<4&&!openingDrag.moved)return;
                    openingDrag.moved=true;
                    const wall=nearestBlueprintWall(openingDrag.room,pos);
                    if(wall){openingDrag.item.wallIdx=wall.index;openingDrag.item.t=wall.t;openingDrag.item.x=wall.x;openingDrag.item.y=wall.y;drawBlueprintCanvas();}
                    return;
                }
                if (ledResize) {
                    if(e.cancelable)e.preventDefault();
                    const pos=getCoords(e),ppm=blueprintState.pxPerMeter;
                    const delta=ledResize.axis==='width'?pos.x-ledResize.startPos.x:pos.y-ledResize.startPos.y;
                    const points=ledResize.room.vertices;
                    const roomHeightPx=Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y));
                    const availablePx=ledResize.axis==='width'
                        ?Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x))
                        :Math.max(.05*roomHeightPx,roomHeightPx-2*blueprintLedOffsetCm(ledResize.room)/100*ppm);
                    const sizeCm=Math.max(10,Math.min(2000,Math.round(Math.min(availablePx/ppm*100,ledResize.startCm+2*delta/ppm*100))));
                    if(ledResize.axis==='width')ledResize.room.lightLengthCm=sizeCm;
                    else ledResize.room.lightHeightCm=sizeCm;
                    renderBlueprintRoomControls();
                    drawBlueprintCanvas();
                    return;
                }
                if (pan) { if(e.cancelable)e.preventDefault(); const pos=getCoords(e),dx=pos.x-pan.x,dy=pos.y-pan.y; [...allBlueprintVertices(),...allBlueprintItems()].forEach(p=>{p.x+=dx;p.y+=dy;});pan=pos;drawBlueprintCanvas();return; }
                if (ringResize) {
                    if (e.cancelable) e.preventDefault();
                    const pos = getCoords(e), item = ringResize.item;
                    const radius = Math.round(Math.hypot(pos.x - item.x, pos.y - item.y) / blueprintState.pxPerMeter * 100) / 100;
                    if (ringResize.radius === 'innerRadiusM') item.innerRadiusM = Math.max(.01, Math.min(radius, item.outerRadiusM - .01));
                    else item.outerRadiusM = Math.max(item.innerRadiusM + .01, radius);
                    drawBlueprintCanvas();
                    return;
                }
                if (blueprintState.draggingVertexIdx === -1 && blueprintState.draggingItemIdx === -1 && !blueprintState.draggingPolygon) return;
                if (e.cancelable) e.preventDefault();
                const pos = getCoords(e);
                if (blueprintState.draggingPolygon) {
                    const drag = blueprintState.draggingPolygon;
                    const dx = snap(pos.x - drag.x), dy = snap(pos.y - drag.y);
                    if(activeBlueprintRoom().smart)SketchProject.translate(activeBlueprintRoom(),drag.vertices[0].x+dx-blueprintState.vertices[0].x,drag.vertices[0].y+dy-blueprintState.vertices[0].y);
                    blueprintState.vertices.forEach((v, i) => { v.x = drag.vertices[i].x + dx; v.y = drag.vertices[i].y + dy; });
                    blueprintState.items.forEach((v, i) => { v.x = drag.items[i].x + dx; v.y = drag.items[i].y + dy; });
                } else if (blueprintState.draggingVertexIdx !== -1) {
                    const room=activeBlueprintRoom(),index=blueprintState.draggingVertexIdx;
                    const position=snapBlueprintVertex(room,index,pos,room.smart?pos:{x:snap(pos.x),y:snap(pos.y)});
                    if(room.smart)SketchProject.drag(room,index,position.x,position.y);
                    else Object.assign(room.vertices[index],position);
                } else if (blueprintState.draggingItemIdx !== -1) {
                    const item=blueprintState.items[blueprintState.draggingItemIdx];
                    if(item.type==='led_strip'||item.type==='track'||item.type==='curtain'){
                        const [a,b]=item.type!=='led_strip'?blueprintTrackEnds(item):blueprintStripEnds(item),step=blueprintState.pxPerMeter/10;
                        const target=snapBlueprintObjectToGuides(activeBlueprintRoom(),item,{x:item.x+Math.round((pos.x-item.x)/step)*step,y:item.y+Math.round((pos.y-item.y)/step)*step});
                        const dx=target.x-item.x,dy=target.y-item.y;
                        (item.type!=='led_strip'?setBlueprintTrackEnds:setBlueprintStripEnds)(activeBlueprintRoom(),item,{x:a.x+dx,y:a.y+dy},{x:b.x+dx,y:b.y+dy});
                    }else{const target=snapBlueprintObjectToGuides(activeBlueprintRoom(),item,isBlueprintLamp(item)?pos:{x:snap(pos.x),y:snap(pos.y)});item.x=target.x;item.y=target.y;}
                }
                drawBlueprintCanvas();
            };

            const onUp = () => {
                const wasDragging=blueprintHistory.dragging,viewOnly=Boolean(pan);
                blueprintHistory.dragging=false;
                if(ceilingDrag){
                    ceilingDrag=null;canvas.style.cursor='';drawBlueprintCanvas();return;
                }
                if(blueprintState.tool==='curve'&&WallCurve.up()){
                    recordBlueprintHistory();
                    return;
                }
                const hadGesture=presetDrag||ledCreation||stripDrag||trackDrag||pan||ringResize||ledResize||openingDrag||blueprintState.draggingVertexIdx!==-1||blueprintState.draggingItemIdx!==-1||blueprintState.draggingPolygon;
                if(!hadGesture){
                    if(wasDragging)recordBlueprintHistory(viewOnly);
                    return;
                }
                if(ledCreation?.moved&&blueprintState.ledPreview){const item={};if(setBlueprintStripEnds(ledCreation.room,item,blueprintState.ledStart,blueprintState.ledPreview)){ledCreation.room.items.push(item);setBlueprintTool('move');}else showToast('Выберите точку Б внутри комнаты');}
                ledCreation=null;stripDrag=null;presetDrag=null;blueprintState.ledPreview=null;
                const editOpening=openingDrag&&!openingDrag.moved?openingDrag:null;
                pan=null; ringResize=null; ledResize=null; openingDrag=null; trackDrag=null; canvas.style.cursor='';
                blueprintState.draggingVertexIdx = -1;
                blueprintState.draggingItemIdx = -1;
                blueprintState.draggingPolygon = null;
                drawBlueprintCanvas({viewOnly});
                if(editOpening)editBlueprintOpening(editOpening.room,editOpening.item);
            };

            canvas.addEventListener('wheel', (e) => {
                e.preventDefault();
                const pos=getCoords(e), oldZoom=blueprintState.zoom;
                const units=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
                const newZoom=blueprintZoomTarget(Math.exp(Math.max(-.7,Math.min(.7,-e.deltaY*units*.0015))));
                if(newZoom===oldZoom)return;
                const ratio=newZoom/oldZoom;
                [...allBlueprintVertices(),...allBlueprintItems(),...blueprintRulerPoints()].forEach(p=>{p.x=pos.x+(p.x-pos.x)*ratio;p.y=pos.y+(p.y-pos.y)*ratio;});
                blueprintState.zoom=newZoom;blueprintState.pxPerMeter*=ratio;updateBlueprintZoomUI();drawBlueprintCanvas({viewOnly:true});
            }, {passive:false});
            canvas.addEventListener('mousemove',e=>{
                if(blueprintState.tool==='ruler'){
                    const ruler=blueprintState.ruler;
                    if(!ruler||ruler.end)return;
                    const point=snapBlueprintRulerPoint(getCoords(e));
                    if(ruler.preview?.x===point.x&&ruler.preview?.y===point.y)return;
                    ruler.preview=point;
                    drawBlueprintCanvas({transient:true});
                    return;
                }
                if(e.buttons||blueprintState.tool!=='move'||!blueprintDimensionsAreVisible())return;
                changeOffsetHover(offsetOwnerAt(getCoords(e),document.getElementById('bp-selection-filter')?.value||'all'));
            });
            canvas.addEventListener('mouseleave',()=>{
                if(blueprintState.ruler?.preview){
                    blueprintState.ruler.preview=null;
                    drawBlueprintCanvas({transient:true});
                }
                changeOffsetHover(null);
            });
            window.addEventListener('keydown',e=>{
                const page=document.getElementById('blueprint-page-view');
                const key=e.key.toLowerCase();
                const shortcut=key==='z'||key==='y'?key:{KeyZ:'z',KeyY:'y'}[e.code];
                if(!page.classList.contains('hidden')&&(e.ctrlKey||e.metaKey)&&!e.altKey&&
                    !document.querySelector('.room3d-overlay')&&
                    !e.target?.closest?.('input,textarea,select,[contenteditable],dialog,.cad-dimension-dialog')&&
                    shortcut){
                    e.preventDefault();
                    applyBlueprintHistory(shortcut==='y'||e.shiftKey);
                }
                if(e.key==='Escape'&&blueprintState.ruler&&!document.getElementById('blueprint-page-view').classList.contains('hidden')){
                    resetBlueprintRuler();
                    drawBlueprintCanvas({transient:true});
                }
            });
            canvas.addEventListener('mousedown', onDown);
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);

            canvas.addEventListener('touchstart', onDown, { passive: false });
            window.addEventListener('touchmove', onMove, { passive: false });
            window.addEventListener('touchend', onUp);
            window.addEventListener('touchcancel', () => {if(blueprintState.tool==='curve')WallCurve.up(true);ledCreation=null;stripDrag=null;onUp();});
            window.addEventListener('blur', onUp);
            if(typeof ResizeObserver==='function'){
                new ResizeObserver(()=>drawBlueprintCanvas({transient:true})).observe(canvas);
            }else{
                window.addEventListener('resize', () => { if (!document.getElementById('blueprint-page-view').classList.contains('hidden')) drawBlueprintCanvas(); });
            }
        }

        function applyBlueprintToCalculator() {
            const metrics = getBlueprintMetrics();
            calcState.ceilingMeasurements=typeof CeilingStep==='undefined'?null:CeilingStep.measurements(blueprintState.rooms);

            // 1. Площадь
            calcState.area = metrics.area;
            const areaInput = document.getElementById('input-area');
            const areaSlider = document.getElementById('slider-area');
            const areaLbl = document.getElementById('area-val-label');
            if (areaInput) areaInput.value = metrics.area;
            if (areaSlider) areaSlider.value = Math.min(metrics.area, 100);
            if (areaLbl) areaLbl.textContent = metrics.area;

            // 2. Периметр
            isPerimeterManuallyEdited = true;
            calcState.perimeter = metrics.perimeter;
            const perimInput = document.getElementById('input-perimeter');
            const perimSlider = document.getElementById('slider-perimeter');
            const perimLbl = document.getElementById('perimeter-val-label');
            if (perimInput) perimInput.value = metrics.perimeter;
            if (perimSlider) perimSlider.value = Math.min(metrics.perimeter, 120);
            if (perimLbl) perimLbl.textContent = metrics.perimeter;

            // 3. Дополнительные углы (свыше 4)
            const extraCorners = metrics.extraCorners;
            calcState.corners = extraCorners;
            const cornersEl = document.getElementById('corners-count');
            if (cornersEl) cornersEl.textContent = extraCorners;

            // 4. Светильники, люстра и трубы с чертежа
            const pipeCount = allBlueprintItems().filter(it => it.type === 'pipe').length;
            calcState.pipes = pipeCount;
            const pipesEl = document.getElementById('pipes-count');
            if (pipesEl) pipesEl.textContent = pipeCount;

            const hasChandelier = allBlueprintItems().some(it => it.type === 'chandelier');
            calcState.chandelier = hasChandelier;
            const chandCb = document.getElementById('has-chandelier');
            if (chandCb) chandCb.checked = hasChandelier;

            const gx53Count = allBlueprintItems().filter(it => it.type === 'gx53').length;
            const tubeCount = allBlueprintItems().filter(it => it.type === 'tube').length;
            const trackCount = allBlueprintItems().filter(it => it.type === 'track').length;

            if (gx53Count > 0 || tubeCount > 0 || trackCount > 0) {
                ['gx53', 'tube'].forEach(catKey => {
                    const cat = LAMP_VARIANTS_CATALOG[catKey];
                    if (cat && Array.isArray(cat.items)) {
                        cat.items.forEach(v => {
                            calcState.lampVariants[v.id] = 0;
                        });
                    }
                });
                if (gx53Count > 0 && LAMP_VARIANTS_CATALOG.gx53?.defaultVariantId) {
                    calcState.lampVariants[LAMP_VARIANTS_CATALOG.gx53.defaultVariantId] = gx53Count;
                }
                if (tubeCount > 0 && LAMP_VARIANTS_CATALOG.tube?.defaultVariantId) {
                    calcState.lampVariants[LAMP_VARIANTS_CATALOG.tube.defaultVariantId] = tubeCount;
                }

            }

            // Track rails are priced by metres, not by the number of drawing items.
            if(LAMP_VARIANTS_CATALOG.track?.defaultVariantId)calcState.lampVariants[LAMP_VARIANTS_CATALOG.track.defaultVariantId]=0;
            const trackInput=document.getElementById('input-magnetic-track');
            if(trackInput)trackInput.value=metrics.trackLengthM;
            applyMagneticTrackLength(metrics.trackLengthM,false);
            const curtainInput=document.getElementById('input-curtain');
            if(curtainInput){
                curtainInput.max=Math.max(Number(curtainInput.max)||500,metrics.curtainLengthM);
                curtainInput.value=metrics.curtainLengthM;
            }
            applyCurtainLength(metrics.curtainLengthM,false);
            // Replace the estimate quantity, so repeated transfers never double it.
            const linesInput=document.getElementById('input-light-lines');
            if(linesInput)linesInput.max=Math.max(50000,metrics.lightLinesLengthCm);
            applyLightLinesLength(metrics.lightLinesLengthCm,false);
            syncCategoryCountersUI();
            calculateTotal();
            closeBlueprintPage();
            document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' });
            showToast(`Данные с чертежа (${metrics.area} м², ${metrics.perimeter} м.п., световые линии ${metrics.lightLinesLengthCm} см, трек ${metrics.trackLengthM} м${metrics.curtainLengthM?', гардина '+metrics.curtainLengthM+' м':''}) перенесены в смету!`);
        }

        function buildBlueprintSnapshotCanvas() {
            drawBlueprintCanvas();
            const srcCanvas = document.getElementById('blueprint-canvas');
            const metrics = getBlueprintMetrics();
            const pts = blueprintState.vertices || [];
            const nameInp = document.getElementById('blueprint-project-name');
            const projectName = (nameInp ? nameInp.value : '').trim() || `Объект ${metrics.area.toFixed(1)} м²`;

            const out = document.createElement('canvas');
            const w = srcCanvas ? srcCanvas.width : 900;
            const h = srcCanvas ? srcCanvas.height : 650;
            const footerH = 190 + blueprintState.rooms.length * 52;
            out.width = Math.max(900, w);
            out.height = h + footerH;

            const ctx = out.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, out.width, out.height);

            if (srcCanvas) {
                if(document.getElementById('blueprint-page-view')?.classList.contains('cad-paper'))ctx.filter='invert(1) hue-rotate(180deg)';
                ctx.drawImage(srcCanvas, 0, 0, out.width, h);
                ctx.filter='none';
            }

            ctx.fillStyle = '#f5f5f4';
            ctx.fillRect(0, h, out.width, footerH);
            ctx.strokeStyle = '#d6d3d1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, h);
            ctx.lineTo(out.width, h);
            ctx.stroke();

            ctx.fillStyle = '#065f46';
            ctx.font = 'bold 26px sans-serif';
            ctx.fillText(`SIHA — Чертёж: ${projectName}`, 32, h + 42);

            ctx.fillStyle = '#1c1917';
            ctx.font = 'bold 22px sans-serif';
            ctx.fillText(`Площадь (S): ${metrics.area.toFixed(1)} м²   |   Периметр (P): ${metrics.perimeter.toFixed(1)} м.п.   |   Углов: ${metrics.corners} шт.`, 32, h + 82);

            const wallParts = [];
            blueprintState.rooms.forEach(room=>{const points=room.vertices;const sides=points.map((p,i)=>{const q=points[(i+1)%points.length];return `${getWallLetterLabel(i)}=${Math.round(Math.hypot(q.x-p.x,q.y-p.y)/blueprintState.pxPerMeter*100)}см`;});wallParts.push(`${room.name}: ${sides.join(', ')}`);});
            ctx.fillStyle = '#44403c';
            ctx.font = '20px sans-serif';
            wallParts.forEach((text,index)=>{
                const words=text.split(' ');let line='', y=h+122+index*52;
                words.forEach(word=>{if(ctx.measureText(line+word).width>out.width-64&&line){ctx.fillText(line,32,y);y+=24;line='';}line+=word+' ';});ctx.fillText(line,32,y);
            });

            const gx53Count = allBlueprintItems().filter(i => i.type === 'gx53').length;
            const tubeCount = allBlueprintItems().filter(i => i.type === 'tube').length;
            const trackCount = allBlueprintItems().filter(i => i.type === 'track').length;
            const chandCount = allBlueprintItems().filter(i => i.type === 'chandelier').length;
            const pipeCount = allBlueprintItems().filter(i => i.type === 'pipe').length;
            const windowCount = allBlueprintItems().filter(i => i.type === 'window').length;
            const doorCount = allBlueprintItems().filter(i => i.type === 'door').length;
            ctx.font = '16px sans-serif';
            ctx.fillText(`Элементы: GX53=${gx53Count}, Тубусы=${tubeCount}, Треки=${trackCount}, Люстры=${chandCount}, Трубы=${pipeCount}, Окна=${windowCount}, Двери=${doorCount}`, 32, h + 160 + blueprintState.rooms.length * 52);

            return out;
        }

        async function sendBlueprintPhotoToWhatsApp() {
            const metrics = getBlueprintMetrics();
            const pts = blueprintState.vertices || [];
            const nameInp = document.getElementById('blueprint-project-name');
            const projectName = (nameInp ? nameInp.value : '').trim() || `Объект ${metrics.area.toFixed(1)} м²`;

            const wallLines = [];
            blueprintState.rooms.forEach(room=>{const points=room.vertices;const sides=points.map((p,i)=>{const q=points[(i+1)%points.length];return `${getWallLetterLabel(i)}: ${Math.round(Math.hypot(q.x-p.x,q.y-p.y)/blueprintState.pxPerMeter*100)} см`;});wallLines.push(`${room.name} — ${sides.join(', ')}`);});

            const msgText = [
                `*Чертёж помещения SIHA — ${projectName}*`,
                `• Площадь (S): ${metrics.area.toFixed(1)} м²`,
                `• Периметр (P): ${metrics.perimeter.toFixed(1)} м.п.`,
                `• Углов: ${metrics.corners} шт.`,
                `• Стороны: ${wallLines.join(', ')}`
            ].join('\n');

            const snapCanvas = buildBlueprintSnapshotCanvas();

            snapCanvas.toBlob(async (blob) => {
                if (!blob) return;
                const fileName = `siha-chertezh-${Date.now()}.png`;
                const file = new File([blob], fileName, { type: 'image/png' });

                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: `Чертёж ${projectName}`,
                            text: msgText.replace(/\*/g, ''),
                            files: [file]
                        });
                        return;
                    } catch (err) {
                        if (err && err.name === 'AbortError') return;
                    }
                }

                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 5000);

                showToast('Фото чертежа скачано! Прикрепите его в открывшемся WhatsApp.');
                const encoded = encodeURIComponent(msgText);
                window.open(`https://wa.me/79389049668?text=${encoded}`, '_blank');
            }, 'image/png');
        }

        function updateSihaRangePaint(target) {
            const ranges = target && target.matches && target.matches('input[type="range"]') ? [target] : document.querySelectorAll('input[type="range"]');
            ranges.forEach(input => {
                const min=Number(input.min || 0), max=Number(input.max || 100), value=Number(input.value);
                const percent=max>min ? Math.max(0,Math.min(100,(value-min)/(max-min)*100)) : 0;
                input.style.setProperty('--siha-range-progress',`${percent}%`);
            });
        }
        document.addEventListener('input', event => { if (event.target && event.target.matches('input[type="range"]')) updateSihaRangePaint(event.target); });
        document.addEventListener('change', event => { if (event.target && event.target.matches('input[type="range"]')) updateSihaRangePaint(event.target); });

        function initApp() {
            captureCurrentPricesAsSharedBase();
            initAccessControl();
            applyEffectivePricesForCurrentSession();
            updateUiPriceLabels();
            updateActiveCardStyles();
            calculateTotal();
            updateHeroQuickPrice();
            initBlueprintCanvas();
            updateBlueprintOwnerLabel();
            renderSavedBlueprintsList();
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initApp);
        } else {
            initApp();
        }

