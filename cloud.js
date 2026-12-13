let resolveCloudAccessKeys;
        const cloudAccessKeysReady = new Promise(resolve => { resolveCloudAccessKeys = resolve; });
        let cloudAccessKeysSettled = false;
        function settleCloudAccessKeys(ok) {
            if (!cloudAccessKeysSettled) { cloudAccessKeysSettled = true; resolveCloudAccessKeys(Boolean(ok)); }
        }
        let lastAccessConnectionError = '';
        async function diagnoseAccessConnection() {
            const status=document.getElementById('access-connection-status');
            if(status){status.textContent='Проверяем соединение…';status.classList.remove('hidden');}
            const ok=await refreshPublicAccessKeys();
            if(status) status.textContent=ok ? `Соединение с базой есть. Загружено пользователей: ${window.ALLOWED_ACCESS_KEYS.length}.` : `Нет соединения с базой: ${lastAccessConnectionError || 'ошибка сети'}.`;
        }
        async function refreshPublicAccessKeys() {
            // Некоторые подключения блокируют Firebase Authentication, хотя чтение публичного документа разрешено правилами проекта.
            const projectId = 'siha-df9af';
            const appId = typeof __app_id !== 'undefined' ? __app_id : 'decarat-prod-v1';
            const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/artifacts/${encodeURIComponent(appId)}/public/data/settings/main`;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 8000);
            try {
                const token = typeof window.cloudSync?.getIdToken === 'function' ? await window.cloudSync.getIdToken() : null;
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const response = await fetch(url, { cache: 'no-store', signal: controller.signal, headers });
                if (!response.ok) { lastAccessConnectionError = `сервер ответил HTTP ${response.status}`; return false; }
                const documentData = await response.json();
                const array = documentData?.fields?.allowedKeys?.arrayValue;
                if (!array || (array.values != null && !Array.isArray(array.values))) { lastAccessConnectionError = 'в ответе базы нет списка пользователей'; return false; }
                const keys = (array.values || []).map(value => {
                    const fields = value?.mapValue?.fields || {};
                    const profile = { code: fields.code?.stringValue, owner: fields.owner?.stringValue || '', role: fields.role?.stringValue || 'master', discount: Number(fields.discount?.integerValue ?? fields.discount?.doubleValue ?? 0) };
                    const expires = fields.subscriptionExpiresAt;
                    if (expires && expires.nullValue === undefined) {
                        const timestamp = Number(expires.integerValue ?? expires.doubleValue);
                        if (Number.isFinite(timestamp)) profile.subscriptionExpiresAt = timestamp;
                    }
                    return profile;
                }).filter(profile => typeof profile.code === 'string' && profile.code.trim());
                window.ALLOWED_ACCESS_KEYS = keys;
                saveKeysListToCache();
                if (typeof renderAccessKeysList === 'function') renderAccessKeysList();
                lastAccessConnectionError = '';
                return true;
            } catch (error) {
                lastAccessConnectionError = error?.name === 'AbortError' ? 'превышено время ожидания' : 'браузер не смог открыть Firebase (сеть или политика доступа)';
                console.warn('Не удалось получить список доступа из Firestore:', error);
                return false;
            } finally { clearTimeout(timer); }
        }
        async function waitForCloudAccessKeys(allowPublicRead = false) {
            const ready = await Promise.race([cloudAccessKeysReady, new Promise(resolve => setTimeout(() => resolve(false), 10000))]);
            if (ready || !allowPublicRead) return ready;
            return refreshPublicAccessKeys();
        }
        window.cloudSync = {
            enabled: false,
            claimMasterDevice: async (code, deviceId) => {
                await cloudAccessKeysReady;
                if (!window.cloudSync.enabled) throw new Error('Для проверки устройства нужен интернет');
                return window.cloudSync.claimMasterDevice(code, deviceId);
            },
            saveAll: async () => {},
            saveMasterPrices: async () => {},
            loadMasterPrices: async () => {},
            deleteMasterPrices: async () => {},
            saveOwnerBlueprints: async (ownerId, list) => {
                await cloudAccessKeysReady;
                if (!window.cloudSync.enabled) throw new Error('Нет соединения с облачной БД');
                return window.cloudSync.saveOwnerBlueprints(ownerId, list);
            },
            loadMasterBlueprints: async () => {}
        };

        let cloudInitializationInProgress = false;
        async function initCloudDatabase() {
            if (window.cloudSync.enabled || cloudInitializationInProgress) return;
            const manualFirebaseConfig = {
                apiKey: "AIzaSyC100VGtVa10Wk1Jx_-WjwLbYIdajUCfpk",
                authDomain: "siha-df9af.firebaseapp.com",
                projectId: "siha-df9af",
                storageBucket: "siha-df9af.firebasestorage.app",
                messagingSenderId: "491125140847",
                appId: "1:491125140847:web:87742bd5258e5cc295cc9a"
            };

            const firebaseConfig = typeof __firebase_config !== 'undefined'
                ? JSON.parse(__firebase_config)
                : manualFirebaseConfig;

            const appId = typeof __app_id !== 'undefined' ? __app_id : 'decarat-prod-v1';

            if (!firebaseConfig || !firebaseConfig.apiKey || firebaseConfig.apiKey.includes('ВСТАВЬТЕ_СЮДА')) {
                settleCloudAccessKeys(false);
                return;
            }

            cloudInitializationInProgress = true;
            try {
                const [{ initializeApp }, { getAuth, signInAnonymously, signInWithCustomToken }, { getFirestore, doc, setDoc, getDoc, deleteDoc, onSnapshot, runTransaction }] = await Promise.all([
                    import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
                    import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"),
                    import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js")
                ]);

                const app = initializeApp(firebaseConfig);
                const auth = getAuth(app);
                const db = getFirestore(app);

                if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                    await signInWithCustomToken(auth, __initial_auth_token);
                } else {
                    await signInAnonymously(auth);
                }

                const user = auth.currentUser;
                if (!user) { settleCloudAccessKeys(false); return; }

                const configDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main');
                window.cloudSync.claimMasterDevice = async (code, deviceId) => {
                    if (!auth.currentUser) throw new Error('Нет подключения к БД');
                    const key = String(code).trim().toUpperCase();
                    return runTransaction(db, async transaction => {
                        const snap = await transaction.get(configDocRef);
                        const data = snap.data() || {};
                        if (!(data.allowedKeys || []).some(item => String(item.code).trim().toUpperCase() === key)) throw new Error('Аккаунт не найден');
                        const sessions = { ...(data.deviceSessions || {}) };
                        const previous = sessions[key];
                        if (previous?.blocked) return previous;
                        if (previous?.deviceId === deviceId) return previous;
                        const next = previous?.deviceId
                            ? { ...previous, blocked: true, blockedAt: Date.now(), attemptedDeviceId: deviceId, reason: 'Попытка входа с другого устройства' }
                            : { deviceId, blocked: false, boundAt: Date.now() };
                        sessions[key] = next;
                        transaction.update(configDocRef, { deviceSessions: sessions });
                        return next;
                    });
                };
                window.cloudSync.unblockMasterDevice = async code => {
                    if (!auth.currentUser || !window.isAdminLoggedIn || window.isMasterEditorMode) throw new Error('Требуется вход администратора');
                    const key = String(code).trim().toUpperCase();
                    await runTransaction(db, async transaction => {
                        const snap = await transaction.get(configDocRef);
                        const sessions = { ...(snap.data()?.deviceSessions || {}) };
                        sessions[key] = { blocked: false, deviceId: '', unblockedAt: Date.now() };
                        transaction.update(configDocRef, { deviceSessions: sessions });
                    });
                    return true;
                };
                const getMasterDocRef = (masterCode) => doc(db, 'artifacts', appId, 'public', 'data', 'master_prices', String(masterCode).trim().toUpperCase());
                const getBlueprintDocRef = (ownerId) => doc(db, 'artifacts', appId, 'public', 'data', 'master_blueprints', String(ownerId).trim().toUpperCase());

                window.cloudSync.getIdToken = async () => auth.currentUser ? auth.currentUser.getIdToken() : null;
                window.cloudSync.saveAccessKeys = async (keys) => {
                    if (!auth.currentUser) throw new Error('Вход в Firebase не выполнен');
                    await setDoc(configDocRef, { allowedKeys: JSON.parse(JSON.stringify(keys)), updatedAt: Date.now() }, { merge: true });
                    return true;
                };
                window.cloudSync.enabled = true;
                window.cloudSync.readyPromise = Promise.resolve(true);
                window.cloudSync.saveMasterPrices = async (masterCode, bucketObj) => {
                    if (window.cloudSync.readyPromise) await window.cloudSync.readyPromise;
                    if (!auth.currentUser || !masterCode) return;
                    const normalizedCode = String(masterCode).trim().toUpperCase();
                    try {
                        await setDoc(getMasterDocRef(normalizedCode), {
                            masterCode: normalizedCode,
                            fabrics: JSON.parse(JSON.stringify(bucketObj?.fabrics || {})),
                            profiles: JSON.parse(JSON.stringify(bucketObj?.profiles || {})),
                            led: JSON.parse(JSON.stringify(bucketObj?.led || {})),
                            lamps: JSON.parse(JSON.stringify(bucketObj?.lamps || {})),
                            extras: JSON.parse(JSON.stringify(bucketObj?.extras || {})),
                            extraServicesCatalog: JSON.parse(JSON.stringify(bucketObj?.extraServicesCatalog || [])),
                            curtains: JSON.parse(JSON.stringify(bucketObj?.curtains || {})),
                            lightLines: JSON.parse(JSON.stringify(bucketObj?.lightLines || {})),
                            shadowDiffuserUnitVersion: bucketObj?.shadowDiffuserUnitVersion || 2,
                            legacyShadowDiffuserPricePerMeter: bucketObj?.legacyShadowDiffuserPricePerMeter ?? null,
                            updatedAt: Date.now()
                        }, { merge: true });
                        if (typeof showToast === 'function') {
                            showToast('Личные цены сохранены в облачную БД');
                        }
                    } catch (err) {
                        console.error('Ошибка сохранения цен мастера в облачную БД:', err);
                        if (typeof showToast === 'function') {
                            showToast('Ошибка записи цен мастера в облачную БД');
                        }
                    }
                };

                window.cloudSync.loadMasterPrices = async (masterCode) => {
                    if (!auth.currentUser || !masterCode) return;
                    const normalizedCode = String(masterCode).trim().toUpperCase();
                    try {
                        const snap = await getDoc(getMasterDocRef(normalizedCode));
                        if (snap.exists()) {
                            const mData = snap.data();
                            window.MASTER_PRICES_MAP[normalizedCode] = {
                                fabrics: mData.fabrics || {},
                                profiles: mData.profiles || {},
                                led: mData.led || {},
                                lamps: mData.lamps || {},
                                extras: mData.extras || {},
                                extraServicesCatalog: Array.isArray(mData.extraServicesCatalog) ? mData.extraServicesCatalog : [],
                                curtains: mData.curtains || {},
                                lightLines: mData.lightLines || {},
                                shadowDiffuserUnitVersion: mData.shadowDiffuserUnitVersion || 0,
                                legacyShadowDiffuserPricePerMeter: mData.legacyShadowDiffuserPricePerMeter ?? null
                            };
                            saveMasterPricesMapToCache();
                            if (getCurrentMasterKeyId() === normalizedCode) {
                                refreshPricesForSessionAndUi();
                            }
                        }
                    } catch (err) {
                        console.error('Ошибка загрузки цен мастера из облачной БД:', err);
                    }
                };

                window.cloudSync.deleteMasterPrices = async (masterCode) => {
                    if (!auth.currentUser || !masterCode) return;
                    const normalizedCode = String(masterCode).trim().toUpperCase();
                    try {
                        await deleteDoc(getMasterDocRef(normalizedCode));
                    } catch (err) {
                        console.error('Ошибка удаления цен мастера из облачной БД:', err);
                    }
                };

                window.cloudSync.syncOwnerBlueprintChanges = async (ownerId, changes) => {
                    if(!auth.currentUser||!ownerId)throw new Error('Нет подключения к БД');
                    const owner=String(ownerId).trim().toUpperCase(),ref=getBlueprintDocRef(owner);
                    return runTransaction(db,async transaction=>{
                        const snap=await transaction.get(ref),data=snap.data()||{};
                        const remote=data.blueprintsJson?JSON.parse(data.blueprintsJson):[];
                        const deleted=new Set(changes.deleted||[]);
                        const records=new Map(remote.filter(record=>!deleted.has(record.id)).map(record=>[record.id,record]));
                        for(const record of Object.values(changes.records||{}))records.set(record.id,record);
                        const merged=[...records.values()];
                        transaction.set(ref,{ownerId:owner,blueprintsJson:JSON.stringify(merged),updatedAt:Date.now()},{merge:true});
                        return merged;
                    });
                };
                window.cloudSync.saveOwnerBlueprints = async (ownerId, blueprintsList) => {
                    if (!auth.currentUser || !ownerId) return false;
                    const normalizedOwner = String(ownerId).trim().toUpperCase();
                    try {
                        await setDoc(getBlueprintDocRef(normalizedOwner), {
                            ownerId: normalizedOwner,
                            blueprintsJson: JSON.stringify(blueprintsList || []),
                            updatedAt: Date.now()
                        }, { merge: true });
                        return true;
                    } catch (err) {
                        console.error('Ошибка сохранения чертежей в облачную БД:', err);
                        if (typeof showToast === 'function') {
                            showToast('Ошибка записи чертежей в облачную БД');
                        }
                        return false;
                    }
                };

                window.cloudSync.loadMasterBlueprints = async (masterCodeOrOwner) => {
                    if (!auth.currentUser || !masterCodeOrOwner) return;
                    const rawKey = String(masterCodeOrOwner).trim().toUpperCase();
                    const normalizedOwner = rawKey.startsWith('MASTER_') || rawKey === 'ADMIN_MAIN'
                        ? rawKey
                        : 'MASTER_' + rawKey;
                    try {
                        const snap = await getDoc(getBlueprintDocRef(normalizedOwner));
                        if (snap.exists()) {
                            const data = snap.data();
                            if (data.blueprintsJson) {
                                const parsed = JSON.parse(data.blueprintsJson);
                                if (Array.isArray(parsed)) {
                                    window.BLUEPRINTS_MAP[normalizedOwner] = typeof mergePendingBlueprints==='function' ? mergePendingBlueprints(normalizedOwner,parsed) : parsed;
                                    saveBlueprintsMapToCache();
                                    if (getCurrentBlueprintOwnerId() === normalizedOwner) {
                                        renderSavedBlueprintsList();
                                    }
                                }
                            }
                        }
                        if(typeof syncPendingBlueprints==='function')await syncPendingBlueprints(normalizedOwner);
                    } catch (err) {
                        console.error('Ошибка загрузки чертежей из облачной БД:', err);
                    }
                };

                window.cloudSync.saveAll = async (options = {}) => {
                    if (window.cloudSync.readyPromise) await window.cloudSync.readyPromise;
                    if (!auth.currentUser) return false;
                    try {
                        const safeClone = (val, fallback) => val !== undefined ? JSON.parse(JSON.stringify(val)) : fallback;
                        await setDoc(configDocRef, {
                            prices: safeClone(BASE_SHARED_PRICES, window.DEFAULT_PRICES || {}),
                            fabricsCatalog: safeClone(BASE_SHARED_FABRICS, window.DEFAULT_FABRICS_LIST || []),
                            fabricsCatalogVersion: 2,
                            lampCatalog: safeClone(BASE_SHARED_LAMPS, window.DEFAULT_LAMP_VARIANTS_CATALOG || {}),
                            extraServicesCatalog: safeClone(BASE_SHARED_EXTRAS, window.DEFAULT_EXTRA_SERVICES_LIST || []),
                            curtainsCatalog: safeClone(BASE_SHARED_CURTAINS, window.DEFAULT_CURTAINS_LIST || []),
                            lightLinesCatalog: safeClone(BASE_SHARED_LIGHT_LINES, window.DEFAULT_LIGHT_LINES_LIST || []),
                            readyWorksCatalog: safeClone(BASE_SHARED_WORKS, []),
                            isAccessRestricted: Boolean(window.isAccessRestricted),
                            allowedKeys: safeClone(options.allowedKeys || window.ALLOWED_ACCESS_KEYS, []),
                            adminPin: getStoredAdminPin(),
                            updatedAt: Date.now()
                        }, { merge: true });
                        if (typeof showToast === 'function') {
                            showToast('Общий прайс сохранён в облачную БД');
                        }
                        return true;
                    } catch (err) {
                        console.error('Ошибка сохранения в облачную БД:', err);
                        if (typeof showToast === 'function') {
                            showToast('Ошибка записи в облачную БД');
                        }
                        return false;
                    }
                };

                onSnapshot(configDocRef, { includeMetadataChanges: true }, (snapshot) => {
                    window.cloudSync.liveConnected = !snapshot.metadata.fromCache;
                    if (snapshot.exists()) {
                        const data = snapshot.data();
                        window.MASTER_DEVICE_SESSIONS = data.deviceSessions || {};
                        if (typeof enforceMasterDeviceBlock === 'function') enforceMasterDeviceBlock();
                        if (data.adminPin && typeof data.adminPin === 'string') {
                            try {
                                localStorage.setItem(STORAGE_KEY_ADMIN_PIN, data.adminPin);
                            } catch (e) {}
                        }
                        if (data.prices) {
                            BASE_SHARED_PRICES = data.prices;
                        }
                        if (Array.isArray(data.extraServicesCatalog) && data.extraServicesCatalog.length > 0) {
                            BASE_SHARED_EXTRAS = data.extraServicesCatalog;
                        }
                        if (Array.isArray(data.fabricsCatalog) && data.fabricsCatalog.length > 0) {
                            BASE_SHARED_FABRICS = upgradeFabricCatalog(data.fabricsCatalog,data.fabricsCatalogVersion);
                        }
                        if (data.lampCatalog && data.lampCatalog.gx53 && data.lampCatalog.tube && data.lampCatalog.track) {
                            // Keep newly bundled catalog models available even when an older
                            // Firebase snapshot still contains the previous shorter catalog.
                            // Existing cloud entries win by id, so administrator edits remain intact.
                            const bundled = window.DEFAULT_LAMP_VARIANTS_CATALOG || {};
                            BASE_SHARED_LAMPS = ['gx53', 'tube', 'track'].reduce((catalog, key) => {
                                const remoteCategory = data.lampCatalog[key] || {};
                                const bundledCategory = bundled[key] || {};
                                const merged = new Map();
                                [...(bundledCategory.items || []), ...(remoteCategory.items || [])].forEach(item => {
                                    if (item && item.id) merged.set(item.id, item);
                                });
                                catalog[key] = {
                                    ...bundledCategory,
                                    ...remoteCategory,
                                    items: Array.from(merged.values())
                                };
                                return catalog;
                            }, {});
                        }
                        if (Array.isArray(data.curtainsCatalog) && data.curtainsCatalog.length > 0) {
                            BASE_SHARED_CURTAINS = data.curtainsCatalog;
                        }

                        if (Array.isArray(data.lightLinesCatalog) && data.lightLinesCatalog.length > 0) {
                            BASE_SHARED_LIGHT_LINES = data.lightLinesCatalog;
                        }
                        if (Array.isArray(data.readyWorksCatalog)) {
                            const offlineWorks = Array.isArray(window.SIHA_DEFAULT_READY_WORKS) && window.SIHA_DEFAULT_READY_WORKS.length
                                ? window.SIHA_DEFAULT_READY_WORKS
                                : [];
                            const worksByImage = new Map(offlineWorks.filter(item => item && item.img).map(item => [item.img, item]));
                            // Keep the bundled portfolio authoritative. Older cloud records can
                            // contain expired Mail.ru links, which otherwise replace valid images
                            // with broken cards after the page loads.
                            data.readyWorksCatalog.forEach(item => {
                                if (!item || !item.img) return;
                                const image = String(item.img);
                                if (worksByImage.has(image) || image.startsWith('data:image/')) {
                                    worksByImage.set(image, { ...item, ...worksByImage.get(image) });
                                }
                            });
                            const mergedWorks = Array.from(worksByImage.values());
                            BASE_SHARED_WORKS = mergedWorks;
                            READY_WORKS_LIST = JSON.parse(JSON.stringify(mergedWorks));
                            window.READY_WORKS_LIST = READY_WORKS_LIST;
                            if (typeof saveReadyWorksToCache === 'function') saveReadyWorksToCache();
                            if (typeof renderReadyWorks === 'function') renderReadyWorks(document.querySelector('.siha-ready-tab.is-active')?.dataset.readyCategory || 'led');
                        }

                        applyEffectivePricesForCurrentSession();
                        updateUiPriceLabels();
                        calculateTotal();
                        updateHeroQuickPrice();
                        if (window.isAdminLoggedIn || window.isMasterEditorMode) {
                            refreshAdminDashboardData();
                        }

                        if (typeof data.isAccessRestricted === 'boolean') {
                            window.isAccessRestricted = data.isAccessRestricted;
                            try {
                                localStorage.setItem('decarat_access_locked_v1', String(window.isAccessRestricted));
                            } catch (e) {}
                            const lockCheckbox = document.getElementById('toggle-access-lock');
                            if (lockCheckbox) lockCheckbox.checked = window.isAccessRestricted;
                            updateLogoutButtonVisibility();
                            
                            const savedCode = getSavedCachedAccessCode();
                            const hasValidSession = savedCode && (savedCode === getStoredAdminPin().toUpperCase() || window.ALLOWED_ACCESS_KEYS.some(k => k.code.toUpperCase() === savedCode));

                            if (window.isAccessRestricted && !hasValidSession && !window.isAdminLoggedIn) {
                                lockSiteUI();
                            } else if (!window.isAccessRestricted) {
                                unlockSiteUI();
                            }
                        }
                        if (Array.isArray(data.allowedKeys)) {
                            window.ALLOWED_ACCESS_KEYS = data.allowedKeys;
                            saveKeysListToCache();

                            const savedCode = getSavedCachedAccessCode();
                            if (window.activeMasterSession && window.activeMasterSession.code) {
                                const updatedUser = window.ALLOWED_ACCESS_KEYS.find(k => k.code.toUpperCase() === window.activeMasterSession.code.toUpperCase());
                                if (updatedUser) {
                                    applyUserAccessProfile(updatedUser, false);
                                } else {
                                    clearSavedAuthCache();
                                    window.activeMasterSession = null;
                                    window.isSessionUnlocked = false;
                                    window.isMasterEditorMode = false;
                                    updateMasterPaymentButtonUI();
                                    refreshPricesForSessionAndUi();
                                    if (window.isAccessRestricted && !window.isAdminLoggedIn) lockSiteUI();
                                }
                            } else if (savedCode && savedCode !== getStoredAdminPin().toUpperCase()) {
                                const cachedUser = window.ALLOWED_ACCESS_KEYS.find(k => k.code.toUpperCase() === savedCode);
                                if (cachedUser) {
                                    window.isSessionUnlocked = true;
                                    unlockSiteUI();
                                    applyUserAccessProfile(cachedUser, false);
                                }
                            }

                            renderAccessKeysList();
                        }
                        updateSubscriptionGate();
                    }
                    // Пустая база остаётся пустой до явного сохранения администратором.
                    if (!snapshot.metadata.fromCache) settleCloudAccessKeys(true);
                }, (error) => {
                    window.cloudSync.liveConnected = false;
                    settleCloudAccessKeys(false);
                    console.error('Ошибка чтения из Firestore:', error);
                });

                const currentMasterCode = getCurrentMasterKeyId();
                if (currentMasterCode) {
                    window.cloudSync.loadMasterPrices(currentMasterCode);
                    window.cloudSync.loadMasterBlueprints(currentMasterCode);
                } else if (window.isAdminLoggedIn) {
                    window.cloudSync.loadMasterBlueprints('ADMIN_MAIN');
                }
            } catch (e) {
                settleCloudAccessKeys(false);
                console.warn('Облачная БД недоступна в офлайн-режиме предпросмотра:', e);
            } finally {
                cloudInitializationInProgress = false;
            }
        }

        setTimeout(initCloudDatabase, 300);
        window.addEventListener('online', initCloudDatabase);
        window.addEventListener('focus', () => { if (navigator.onLine) initCloudDatabase(); });
