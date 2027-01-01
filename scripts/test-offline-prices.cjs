const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const app = fs.readFileSync('app.js', 'utf8');
const cloud = fs.readFileSync('cloud.js', 'utf8');
const section = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start) + start.length));

async function test() {
    let activeOwner = 'FIRST';
    const storage = new Map();
    const remote = new Map([
        ['FIRST', {profiles: {rail: 100, contour: 70}, marker: 'keep'}],
        ['SECOND', {profiles: {rail: 500}}],
    ]);
    let failWrites = false;
    let writes = 0;
    let resumeWrite;
    const events = {};
    const window = {
        isSessionUnlocked: true,
        cloudSync: {enabled: true, liveConnected: false},
        MASTER_PRICES_MAP: {FIRST: {profiles: {rail: 100}, shadowDiffuserUnitVersion: 2}},
        addEventListener: (name, fn) => {events[name] = fn;},
    };
    const snapshot = code => ({exists: () => remote.has(code), data: () => structuredClone(remote.get(code))});
    const context = vm.createContext({
        window, navigator: {onLine: false},
        localStorage: {
            getItem: key => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, value),
            removeItem: key => storage.delete(key),
        },
        MASTER_PRICE_OUTBOX_PREFIX: 'test_outbox_',
        getCurrentMasterKeyId: () => activeOwner,
        saveMasterPricesMapToCache: () => true,
        applyEffectivePricesForCurrentSession() {},
        refreshPricesForSessionAndUi() {},
        showToast() {},
        console: {warn() {}, error() {}},
        setTimeout, clearTimeout,
        auth: {currentUser: {}}, db: {},
        getMasterDocRef: code => code,
        getDoc: async code => snapshot(code),
        runTransaction: async (_, action) => {
            if(failWrites)throw new Error('test network error');
            const result = await action({
                get: async code => {
                    if(resumeWrite === null)await new Promise(resolve => {resumeWrite = resolve;});
                    return snapshot(code);
                },
                set: (code, value) => {remote.set(code, value);writes++;},
            });
            return result;
        },
        cloudAccessKeysReady: Promise.resolve(true),
        accessWithDeadline: promise => promise,
        refreshPublicAccessKeys: async () => {refreshes++;return true;},
    });
    let refreshes = 0;
    vm.runInContext(section(app, 'const masterPriceMaps=', 'function captureCurrentPricesAsSharedBase('), context);
    vm.runInContext(section(app, 'let priceConfirmationSequence=0;', 'const calcState ='), context);
    vm.runInContext(section(cloud, 'const masterPriceBucket=', 'window.cloudSync.syncOwnerBlueprintChanges ='), context);
    vm.runInContext(section(cloud, 'async function waitForCloudAccessKeys(', 'window.cloudSync ='), context);

    context.persistCurrentPriceChangeToDb(bucket => {bucket.profiles.rail = 250;}, true);
    assert.equal(window.MASTER_PRICES_MAP.FIRST.profiles.rail, 250);
    assert.equal(writes, 0);
    assert(storage.has('test_outbox_FIRST'));

    context.navigator.onLine = true;
    activeOwner = 'SECOND';
    await events.online();
    assert.equal(writes, 0, 'another account must not send the pending price');
    await window.cloudSync.loadMasterPrices('SECOND');
    assert.equal(window.MASTER_PRICES_MAP.SECOND.profiles.rail, 500);

    activeOwner = 'FIRST';
    failWrites = true;
    await window.cloudSync.loadMasterPrices('FIRST');
    assert.equal(window.MASTER_PRICES_MAP.FIRST.profiles.rail, 250, 'failed sync must keep the local change');
    assert(storage.has('test_outbox_FIRST'));

    failWrites = false;
    resumeWrite = null;
    const pending = events.online();
    await Promise.resolve();
    context.persistCurrentPriceChangeToDb(bucket => {bucket.profiles.rail = 300;});
    resumeWrite();
    await pending;
    assert.equal(remote.get('FIRST').profiles.rail, 300, 'keep edits made during an earlier send');
    assert.equal(remote.get('FIRST').profiles.contour, 70, 'preserve other remote prices');
    assert.equal(remote.get('FIRST').marker, 'keep', 'preserve unrelated server fields');
    assert(!storage.has('test_outbox_FIRST'));
    assert.equal(window.MASTER_PRICES_MAP.SECOND.profiles.rail, 500);

    assert.equal(await context.waitForCloudAccessKeys(true), true);
    assert.equal(refreshes, 1, 'a completed initial connection does not replace a fresh lookup after disconnection');
    window.cloudSync.liveConnected = true;
    assert.equal(await context.waitForCloudAccessKeys(true), true);
    assert.equal(refreshes, 1);
    console.log('PASS: offline master prices, account separation, retry, concurrent edits and PIN refresh after disconnection');
}

test().catch(error => {console.error(error);process.exitCode = 1;});
