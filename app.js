// =========================================================================
// 1. CONFIGURACIÓN DE FIREBASE REALTIME DATABASE E INDEXEDDB
// =========================================================================
const FIREBASE_DB_URL = "https://creaciones-nora-catalogo-default-rtdb.firebaseio.com";
const DB_NODE = "creaciones_nora_catalogo";
const IDB_NAME = "CreacionesNoraCacheDB";
const IDB_STORE = "catalogState";
const INITIAL_BATCH_LIMIT = 8;

const DEFAULT_CATEGORIES = [
    "Tazas y Termos",
    "Playeras y Textil",
    "Morrales y Bolsas",
    "Llaveros y Detalles",
    "Eventos y Graduación"
];

// Estado global
let products = [];
let categories = [...DEFAULT_CATEGORIES];
let cart = JSON.parse(localStorage.getItem('cn_cart') || '{}');
let currentCategory = 'Todos';
let selectedDetailProduct = null;
let selectedDetailVariantIndex = -1;
let distributorSelectedVariants = {};
let currentDetailImages = [];
let currentDetailImgIndex = 0;
let isPhotoTransitioning = false;
let editingProductImages = [];
let draggedAdminImgIndex = null;
let hasRenderedFromCache = false;
let sharedLinkHandled = false;
let currentSharePayload = { title: "", text: "", url: "", imageSrc: "" };
let storeConfig = {
    whatsapp: "5219990000000",
    subtitle: "Sublimación, vinil textil y regalos personalizados",
    pin: "1234"
};

// Pila de ventanas abiertas para interceptar gesto/botón Atrás del navegador
let modalHistoryStack = [];
let isHandlingPopState = false;
let ignoreNextPopStates = 0;

// Estado de zoom y desplazamiento en el visor ampliado (Lightbox)
let lightboxZoomState = {
    scale: 1,
    translateX: 0,
    translateY: 0,
    isPanning: false,
    isPinching: false,
    startX: 0,
    startY: 0,
    initialPinchDistance: 0,
    initialPinchScale: 1,
    lastTapTime: 0,
    movedDuringPointer: false
};

const demoProducts = [
    {
        id: "demo1",
        name: "Taza Blanca Sublimada 11 oz",
        price: 95,
        priceTiers: [
            { minQty: 26, price: 85 },
            { minQty: 51, price: 80 },
            { minQty: 76, price: 75 },
            { minQty: 101, price: 70 },
            { minQty: 201, price: 65 }
        ],
        baseVariantLabel: "Estándar",
        variants: [],
        minQty: 1,
        category: "Tazas y Termos",
        desc: "Cerámica de alta calidad con impresión full color resistente al microondas. Venta desde 1 pieza.",
        videoUrl: "",
        images: [
            "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=500&q=80",
            "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=500&q=80"
        ],
        available: true,
        featured: true
    },
    {
        id: "demo2",
        name: "Monedero Personalizado Sublimado",
        price: 28,
        priceTiers: [
            { minQty: 26, price: 25 },
            { minQty: 51, price: 23 },
            { minQty: 101, price: 19 }
        ],
        baseVariantLabel: "Estándar",
        variants: [],
        minQty: 15,
        category: "Morrales y Bolsas",
        desc: "Monedero con cierre y diseño personalizado para fiestas o recuerdos. Pedido mínimo 15 piezas.",
        videoUrl: "",
        images: [
            "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=500&q=80"
        ],
        available: true,
        featured: false
    },
    {
        id: "demo3",
        name: "Playera Personalizada Vinil / Sublimación",
        price: 180,
        priceTiers: [
            { minQty: 12, price: 150 },
            { minQty: 25, price: 135 },
            { minQty: 50, price: 120 }
        ],
        baseVariantLabel: "Frente A4",
        variants: [
            {
                name: "Frente 30x35 cm",
                shortName: "30x35 cm",
                price: 210,
                priceTiers: [
                    { minQty: 12, price: 185 },
                    { minQty: 25, price: 170 }
                ],
                resellerPrice: 155,
                desc: "Estampado frontal ampliado a 30x35 cm.",
                images: [
                    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=500&q=80"
                ],
                image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=500&q=80"
            },
            {
                name: "Doble estampado (Frente y atrás)",
                shortName: "Doble vista",
                price: 260,
                priceTiers: [
                    { minQty: 12, price: 230 },
                    { minQty: 25, price: 210 }
                ],
                resellerPrice: 195,
                desc: "Mismo tamaño en frente y espalda.",
                images: [],
                image: ""
            }
        ],
        minQty: 1,
        category: "Playeras y Textil",
        desc: "Disponible en tallas infantiles y adulto. Ideal para cumpleaños, eventos y negocios.",
        videoUrl: "",
        images: [
            "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=500&q=80"
        ],
        available: true,
        featured: false
    },
    {
        id: "demo4",
        name: "Llavero Acrílico con Foto o Logo",
        price: 35,
        priceTiers: [
            { minQty: 26, price: 30 },
            { minQty: 51, price: 27 }
        ],
        baseVariantLabel: "Estándar",
        variants: [],
        minQty: 10,
        category: "Llaveros y Detalles",
        desc: "Llavero transparente doble vista con argolla metálica reforzada. Mínimo 10 piezas.",
        videoUrl: "",
        images: [
            "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=500&q=80"
        ],
        available: true,
        featured: false
    }
];

// =========================================================================
// AYUDANTES DE VARIANTES Y CLAVES DE CARRITO
// =========================================================================
function getBaseVariantLabel(prod) {
    if (prod && prod.baseVariantLabel && String(prod.baseVariantLabel).trim() !== '') {
        return String(prod.baseVariantLabel).trim();
    }
    return 'Estándar';
}

function getNormalizedVariantTiers(tiersRaw) {
    if (!Array.isArray(tiersRaw)) return [];
    return tiersRaw
        .map(t => ({
            minQty: parseInt(t.minQty, 10),
            price: Number(t.price)
        }))
        .filter(t => !isNaN(t.minQty) && t.minQty > 1 && !isNaN(t.price) && t.price > 0)
        .sort((a, b) => a.minQty - b.minQty);
}

function getNormalizedVariants(prod) {
    if (!prod || !Array.isArray(prod.variants)) return [];
    return prod.variants
        .map(v => {
            const imgs = Array.isArray(v && v.images)
                ? v.images.map(src => String(src || '').trim()).filter(Boolean)
                : [];
            const singleImg = (v && v.image ? String(v.image).trim() : '');
            if (singleImg && !imgs.includes(singleImg)) {
                imgs.unshift(singleImg);
            }
            const name = (v && v.name ? String(v.name).trim() : '');
            const shortName = (v && v.shortName ? String(v.shortName).trim() : '');
            return {
                name,
                shortName,
                price: Number(v && v.price),
                priceTiers: getNormalizedVariantTiers(v && v.priceTiers),
                resellerPrice: (v && v.resellerPrice !== undefined && v.resellerPrice !== null && Number(v.resellerPrice) > 0)
                    ? Number(v.resellerPrice)
                    : null,
                desc: (v && v.desc ? String(v.desc).trim() : ''),
                images: imgs,
                image: imgs[0] || ''
            };
        })
        .filter(v => v.name && !isNaN(v.price) && v.price > 0);
}

function makeCartKey(prodId, variantName = '') {
    return variantName ? `${prodId}__var__${variantName}` : prodId;
}

function parseCartKey(cartKey) {
    const sep = '__var__';
    const idx = cartKey.indexOf(sep);
    if (idx === -1) return { prodId: cartKey, variantName: '' };
    return {
        prodId: cartKey.slice(0, idx),
        variantName: cartKey.slice(idx + sep.length)
    };
}

function getEffectiveProductPricing(prod, variantName = '') {
    const variants = getNormalizedVariants(prod);
    if (variantName) {
        const found = variants.find(v => v.name === variantName);
        if (found) {
            return {
                basePrice: found.price,
                resellerPrice: found.resellerPrice,
                priceTiers: found.priceTiers,
                desc: found.desc || prod.desc || '',
                images: found.images,
                image: found.image || ''
            };
        }
    }
    return {
        basePrice: Number(prod.price) || 0,
        resellerPrice: (prod.resellerPrice !== undefined && prod.resellerPrice !== null && Number(prod.resellerPrice) > 0)
            ? Number(prod.resellerPrice)
            : null,
        priceTiers: getNormalizedProductTiers(prod),
        desc: prod.desc || '',
        images: getProductImages(prod),
        image: ''
    };
}

// =========================================================================
// CONTROL DEL HISTORIAL DEL NAVEGADOR (GESTO Y BOTÓN ATRÁS EN MÓVIL)
// =========================================================================
function pushModalHistoryState(modalId) {
    if (modalHistoryStack.includes(modalId)) return;
    modalHistoryStack.push(modalId);
    try {
        window.history.pushState({ cnModalDepth: modalHistoryStack.length, modalId }, '', window.location.href);
    } catch (e) {
        // Ignorar si el entorno restringe pushState
    }
}

function popModalHistoryState(modalId) {
    const idx = modalHistoryStack.lastIndexOf(modalId);
    if (idx === -1) return;

    const removedCount = modalHistoryStack.length - idx;
    modalHistoryStack.splice(idx);

    if (!isHandlingPopState && removedCount > 0) {
        ignoreNextPopStates += 1;
        try {
            window.history.go(-removedCount);
        } catch (e) {
            ignoreNextPopStates = Math.max(0, ignoreNextPopStates - 1);
        }
    }
}

function closeSingleModalVisual(modalId) {
    if (modalId === 'videoModal') {
        const modal = document.getElementById('videoModal');
        const stage = document.getElementById('videoPlayerStage');
        if (modal) modal.classList.remove('open');
        if (stage) stage.innerHTML = '';
        return;
    }
    if (modalId === 'imageLightbox') {
        const lb = document.getElementById('imageLightbox');
        if (lb) lb.classList.remove('open');
        resetLightboxZoom(false);
        return;
    }
    if (modalId === 'detailModal') {
        closeSingleModalVisual('videoModal');
        closeSingleModalVisual('imageLightbox');
    }
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('open');
}

window.addEventListener('popstate', () => {
    if (ignoreNextPopStates > 0) {
        ignoreNextPopStates -= 1;
        return;
    }
    if (modalHistoryStack.length === 0) return;

    isHandlingPopState = true;
    const topModalId = modalHistoryStack.pop();
    closeSingleModalVisual(topModalId);
    setTimeout(() => {
        isHandlingPopState = false;
    }, 50);
});

// =========================================================================
// ALMACÉN CACHÉ EN INDEXEDDB (PARA APERTURA INSTANTÁNEA SIN LÍMITE DE 5MB)
// =========================================================================
function openCatalogIDB() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error("IndexedDB no disponible"));
            return;
        }
        const request = indexedDB.open(IDB_NAME, 1);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
                db.createObjectStore(IDB_STORE);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function readCatalogFromIDB() {
    try {
        const db = await openCatalogIDB();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, "readonly");
            const store = tx.objectStore(IDB_STORE);
            const req = store.get("snapshot");
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        return null;
    }
}

async function writeCatalogToIDB(snapshot) {
    try {
        const db = await openCatalogIDB();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, "readwrite");
            const store = tx.objectStore(IDB_STORE);
            const req = store.put(snapshot, "snapshot");
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        // Ignorar silenciosamente en modo privado estricto
    }
}

function getProductImages(prod) {
    if (Array.isArray(prod.images) && prod.images.length > 0) {
        return prod.images;
    }
    if (prod.image && typeof prod.image === 'string' && prod.image.trim() !== '') {
        return [prod.image];
    }
    return [];
}

// =========================================================================
// DETECTOR Y CONVERTIDOR AUTOMÁTICO DE VIDEO (YOUTUBE, TIKTOK, IG, FB)
// =========================================================================
const resolvedVideoUrlCache = {};

function extractFirstUrlFromText(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    const trimmed = rawText.trim();
    const match = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
    if (match && match[0]) {
        return match[0];
    }
    return trimmed;
}

function buildTikTokAutoplayEmbedUrl(videoId) {
    return `https://www.tiktok.com/player/v1/${encodeURIComponent(videoId)}?autoplay=1&mute=0&music_info=1&description=1&rel=0`;
}

function parseProductVideoUrl(rawUrl) {
    const urlStr = extractFirstUrlFromText(rawUrl);
    if (!urlStr) return null;

    let normalizedUrl = urlStr;
    if (!/^https?:\/\//i.test(normalizedUrl)) {
        normalizedUrl = 'https://' + normalizedUrl;
    }

    let parsed;
    try {
        parsed = new URL(normalizedUrl);
    } catch (e) {
        return null;
    }

    const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.|vm\.|vt\.)/, '');
    const fullHost = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (host.includes('youtube.com') || host === 'youtu.be') {
        let videoId = '';
        let isVertical = false;

        if (host === 'youtu.be') {
            videoId = path.split('/').filter(Boolean)[0] || '';
        } else if (path.startsWith('/shorts/')) {
            videoId = path.split('/')[2] || '';
            isVertical = true;
        } else if (path.startsWith('/embed/') || path.startsWith('/live/')) {
            videoId = path.split('/')[2] || '';
        } else {
            videoId = parsed.searchParams.get('v') || '';
        }

        if (videoId) {
            return {
                platform: isVertical ? 'YouTube Shorts' : 'YouTube',
                embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&mute=0&rel=0`,
                originalUrl: normalizedUrl,
                isVertical,
                canEmbed: true,
                needsAsyncResolve: false
            };
        }
    }

    if (fullHost.includes('tiktok.com')) {
        const videoMatch = path.match(/\/(?:video|v)\/(\d+)/);
        if (videoMatch && videoMatch[1]) {
            return {
                platform: 'TikTok',
                embedUrl: buildTikTokAutoplayEmbedUrl(videoMatch[1]),
                originalUrl: normalizedUrl,
                isVertical: true,
                canEmbed: true,
                needsAsyncResolve: false
            };
        }
        if (resolvedVideoUrlCache[normalizedUrl] && resolvedVideoUrlCache[normalizedUrl].canEmbed) {
            return resolvedVideoUrlCache[normalizedUrl];
        }
        return {
            platform: 'TikTok',
            embedUrl: '',
            originalUrl: normalizedUrl,
            isVertical: true,
            canEmbed: false,
            needsAsyncResolve: true
        };
    }

    if (host.includes('instagram.com')) {
        const igMatch = path.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/);
        if (igMatch && igMatch[2]) {
            const kind = igMatch[1] === 'p' ? 'p' : 'reel';
            return {
                platform: kind === 'reel' ? 'Instagram Reels' : 'Instagram',
                embedUrl: `https://www.instagram.com/${kind}/${igMatch[2]}/embed/`,
                originalUrl: normalizedUrl,
                isVertical: true,
                canEmbed: true,
                needsAsyncResolve: false
            };
        }
        return {
            platform: 'Instagram',
            embedUrl: '',
            originalUrl: normalizedUrl,
            isVertical: true,
            canEmbed: false,
            needsAsyncResolve: false
        };
    }

    if (host.includes('facebook.com') || fullHost === 'fb.watch') {
        const isReel = path.includes('/reel/') || path.includes('/share/r/');
        const isShortFb = fullHost === 'fb.watch' || path.includes('/share/');
        const cleanFbUrl = `${parsed.origin}${parsed.pathname}${parsed.searchParams.get('v') ? '?v=' + parsed.searchParams.get('v') : ''}`;
        return {
            platform: isReel ? 'Facebook Reels' : 'Facebook',
            embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(isShortFb ? normalizedUrl : cleanFbUrl)}&show_text=false&autoplay=1&mute=0`,
            originalUrl: normalizedUrl,
            isVertical: isReel,
            canEmbed: true,
            needsAsyncResolve: false
        };
    }

    return {
        platform: 'Video externo',
        embedUrl: '',
        originalUrl: normalizedUrl,
        isVertical: true,
        canEmbed: false,
        needsAsyncResolve: false
    };
}

async function resolveShortVideoUrlAutomatically(rawUrl) {
    const baseInfo = parseProductVideoUrl(rawUrl);
    if (!baseInfo) return null;
    if (!baseInfo.needsAsyncResolve) return baseInfo;

    const cacheKey = baseInfo.originalUrl;
    if (resolvedVideoUrlCache[cacheKey]) {
        return resolvedVideoUrlCache[cacheKey];
    }

    if (baseInfo.platform === 'TikTok') {
        try {
            const oembedEndpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(baseInfo.originalUrl)}`;
            const response = await fetch(oembedEndpoint);
            if (response.ok) {
                const data = await response.json();
                let videoId = data.embed_product_id ? String(data.embed_product_id) : '';
                if (!videoId && typeof data.html === 'string') {
                    const idMatch = data.html.match(/data-video-id="(\d+)"/) || data.html.match(/\/video\/(\d+)/);
                    if (idMatch && idMatch[1]) {
                        videoId = idMatch[1];
                    }
                }
                if (videoId) {
                    const resolved = {
                        platform: 'TikTok',
                        embedUrl: buildTikTokAutoplayEmbedUrl(videoId),
                        originalUrl: baseInfo.originalUrl,
                        isVertical: true,
                        canEmbed: true,
                        needsAsyncResolve: false
                    };
                    resolvedVideoUrlCache[cacheKey] = resolved;
                    return resolved;
                }
            }
        } catch (err) {
            // Respaldo silencioso
        }
    }

    resolvedVideoUrlCache[cacheKey] = baseInfo;
    return baseInfo;
}

function requestUnmuteOnVideoIframe(iframeEl) {
    if (!iframeEl || !iframeEl.contentWindow) return;
    const sendUnmuteCommands = () => {
        try {
            iframeEl.contentWindow.postMessage({ type: 'unMute', 'x-tiktok-player': true }, '*');
            iframeEl.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: '' }), '*');
            iframeEl.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [100] }), '*');
        } catch (e) {
            // Ignorar restricciones cross-origin
        }
    };
    sendUnmuteCommands();
    setTimeout(sendUnmuteCommands, 400);
    setTimeout(sendUnmuteCommands, 1100);
}

// =========================================================================
// 2. CÁLCULO AUTOMÁTICO DE ESCALAS DE PRECIO (DINÁMICAS + COMPATIBILIDAD)
// =========================================================================
function getProductMinQty(prod) {
    const m = parseInt(prod.minQty, 10);
    return (!isNaN(m) && m >= 1) ? m : 1;
}

function getNormalizedProductTiers(prod) {
    if (Array.isArray(prod.priceTiers)) {
        return prod.priceTiers
            .map(t => ({
                minQty: parseInt(t.minQty, 10),
                price: Number(t.price)
            }))
            .filter(t => !isNaN(t.minQty) && t.minQty > 1 && !isNaN(t.price) && t.price > 0)
            .sort((a, b) => a.minQty - b.minQty);
    }

    const legacyTiers = [];
    if (Number(prod.price25) > 0) legacyTiers.push({ minQty: 26, price: Number(prod.price25) });
    if (Number(prod.price50) > 0) legacyTiers.push({ minQty: 51, price: Number(prod.price50) });
    if (Number(prod.price75) > 0) legacyTiers.push({ minQty: 76, price: Number(prod.price75) });
    if (Number(prod.price100) > 0) legacyTiers.push({ minQty: 101, price: Number(prod.price100) });
    if (Number(prod.price200) > 0) legacyTiers.push({ minQty: 201, price: Number(prod.price200) });
    return legacyTiers;
}

function getUnitPriceForQty(prod, qty, variantName = '') {
    const pricing = getEffectiveProductPricing(prod, variantName);
    let unitPrice = pricing.basePrice;
    let tierName = variantName ? `Variante: ${variantName}` : "Precio base";
    const customTiers = Array.isArray(pricing.priceTiers) ? pricing.priceTiers : getNormalizedProductTiers(prod);

    for (const tier of customTiers) {
        if (qty >= tier.minQty && tier.price > 0) {
            unitPrice = tier.price;
            tierName = `Mayoreo +${tier.minQty} pzas`;
        }
    }

    return { unitPrice, tierName };
}

function getLowestTierPrice(prod) {
    const customTiers = getNormalizedProductTiers(prod);
    const variants = getNormalizedVariants(prod);
    const variantPrices = [];
    variants.forEach(v => {
        variantPrices.push(v.price);
        if (Array.isArray(v.priceTiers)) {
            v.priceTiers.forEach(t => variantPrices.push(t.price));
        }
    });
    const candidates = [
        Number(prod.price),
        ...variantPrices,
        ...customTiers.map(t => t.price)
    ].filter(v => !isNaN(v) && v > 0);
    return candidates.length > 0 ? Math.min(...candidates) : 0;
}

function buildProductTiersList(prod, baseOverride = null, customTiersOverride = null) {
    const minQ = getProductMinQty(prod);
    const customTiers = customTiersOverride !== null
        ? getNormalizedVariantTiers(customTiersOverride)
        : getNormalizedProductTiers(prod);
    const basePrice = baseOverride !== null ? Number(baseOverride) : Number(prod.price);

    if (customTiers.length === 0) {
        return [
            { label: minQ === 1 ? "Desde 1 pza" : `Desde ${minQ} pzas`, price: basePrice, special: false }
        ];
    }

    const firstBreak = customTiers[0].minQty - 1;
    let baseLabel = `Desde ${minQ} pza${minQ > 1 ? 's' : ''}`;
    if (firstBreak >= minQ) {
        baseLabel = minQ === firstBreak ? `${minQ} pza${minQ > 1 ? 's' : ''}` : `${minQ} a ${firstBreak} pzas`;
    }

    const tiers = [
        { label: baseLabel, price: basePrice, special: false }
    ];

    customTiers.forEach((tier, idx) => {
        const nextTier = customTiers[idx + 1];
        let rangeLabel = "";
        if (nextTier && nextTier.minQty - 1 >= tier.minQty) {
            rangeLabel = tier.minQty === nextTier.minQty - 1
                ? `${tier.minQty} pzas`
                : `${tier.minQty} a ${nextTier.minQty - 1} pzas`;
        } else {
            rangeLabel = `${tier.minQty}+ pzas`;
        }
        const isHighest = idx === customTiers.length - 1 && customTiers.length >= 2;
        tiers.push({
            label: rangeLabel,
            price: tier.price,
            special: isHighest
        });
    });

    return tiers;
}

// =========================================================================
// 3. INICIALIZACIÓN, CATEGORÍAS DINÁMICAS, ACCESO OCULTO Y PARÁMETROS URL
// =========================================================================
window.addEventListener('DOMContentLoaded', async () => {
    setupHiddenAdminTriggers();
    setupSwipeGestures();
    setupLightboxZoomControls();
    renderCategoryControls();
    await loadDataFromFirebase();
    updateCartUI();
    handleIncomingSharedLink();
});

function isSpecialReadOnlyMode() {
    const params = new URLSearchParams(window.location.search);
    return params.get('aliados') === '1' || params.get('revendedor') === '1';
}

function getSpecialViewerLink() {
    return `${getBaseCatalogUrl()}?aliados=1`;
}

async function copySpecialListLink() {
    const link = getSpecialViewerLink();
    try {
        await navigator.clipboard.writeText(link);
        showToast("✅ Enlace de consulta copiado");
    } catch (err) {
        const textarea = document.createElement('textarea');
        textarea.value = link;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast("✅ Enlace de consulta copiado");
    }
}

function attachHorizontalSwipe(element, onSwipeLeft, onSwipeRight) {
    if (!element) return;
    let startX = 0;
    let startY = 0;

    element.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        }
    }, { passive: true });

    element.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length === 0) return;
        const diffX = e.changedTouches[0].clientX - startX;
        const diffY = e.changedTouches[0].clientY - startY;

        if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
            if (diffX < 0) {
                onSwipeLeft();
            } else {
                onSwipeRight();
            }
        }
    }, { passive: true });
}

function setupSwipeGestures() {
    attachHorizontalSwipe(
        document.getElementById('detailGalleryWrap'),
        () => navigateDetailPhoto(1),
        () => navigateDetailPhoto(-1)
    );
}

// =========================================================================
// CONTROLES DE ZOOM (PELLIZCO, DOBLE TOQUE, ARRASTRE Y RUEDA) EN LIGHTBOX
// =========================================================================
function clampLightboxPan() {
    const img = document.getElementById('lightboxImg');
    if (!img || lightboxZoomState.scale <= 1) {
        lightboxZoomState.translateX = 0;
        lightboxZoomState.translateY = 0;
        return;
    }
    const maxPanX = (img.offsetWidth * (lightboxZoomState.scale - 1)) / 2;
    const maxPanY = (img.offsetHeight * (lightboxZoomState.scale - 1)) / 2;
    lightboxZoomState.translateX = Math.max(-maxPanX, Math.min(maxPanX, lightboxZoomState.translateX));
    lightboxZoomState.translateY = Math.max(-maxPanY, Math.min(maxPanY, lightboxZoomState.translateY));
}

function applyLightboxTransform(animate = false) {
    const img = document.getElementById('lightboxImg');
    const zoomBtn = document.getElementById('lightboxZoomBtn');
    if (!img) return;

    clampLightboxPan();

    if (animate) {
        img.classList.remove('is-interacting');
    } else {
        img.classList.add('is-interacting');
    }

    const isZoomed = lightboxZoomState.scale > 1.02;
    img.classList.toggle('is-zoomed', isZoomed);
    img.style.transform = `translate3d(${lightboxZoomState.translateX}px, ${lightboxZoomState.translateY}px, 0) scale(${lightboxZoomState.scale})`;

    if (zoomBtn) {
        zoomBtn.textContent = isZoomed ? `🔍 ${lightboxZoomState.scale.toFixed(1)}x` : `🔍 1x`;
        zoomBtn.classList.toggle('active', isZoomed);
    }
}

function resetLightboxZoom(animate = false) {
    lightboxZoomState.scale = 1;
    lightboxZoomState.translateX = 0;
    lightboxZoomState.translateY = 0;
    lightboxZoomState.isPanning = false;
    lightboxZoomState.isPinching = false;
    applyLightboxTransform(animate);
}

function toggleLightboxZoom() {
    if (lightboxZoomState.scale > 1.05) {
        resetLightboxZoom(true);
    } else {
        lightboxZoomState.scale = 2.4;
        lightboxZoomState.translateX = 0;
        lightboxZoomState.translateY = 0;
        applyLightboxTransform(true);
    }
}

function getTouchDistance(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
}

function setupLightboxZoomControls() {
    const overlay = document.getElementById('imageLightbox');
    const img = document.getElementById('lightboxImg');
    if (!overlay || !img) return;

    overlay.addEventListener('touchstart', (e) => {
        if (!overlay.classList.contains('open')) return;
        if (e.target.closest('.lightbox-top-bar') || e.target.closest('.lightbox-nav-btn')) return;

        if (e.touches.length === 2) {
            lightboxZoomState.isPinching = true;
            lightboxZoomState.isPanning = false;
            lightboxZoomState.initialPinchDistance = getTouchDistance(e.touches[0], e.touches[1]);
            lightboxZoomState.initialPinchScale = lightboxZoomState.scale;
        } else if (e.touches.length === 1) {
            lightboxZoomState.isPanning = true;
            lightboxZoomState.isPinching = false;
            lightboxZoomState.movedDuringPointer = false;
            lightboxZoomState.startX = e.touches[0].clientX - lightboxZoomState.translateX;
            lightboxZoomState.startY = e.touches[0].clientY - lightboxZoomState.translateY;
            lightboxZoomState.rawStartX = e.touches[0].clientX;
            lightboxZoomState.rawStartY = e.touches[0].clientY;
        }
    }, { passive: true });

    overlay.addEventListener('touchmove', (e) => {
        if (!overlay.classList.contains('open')) return;
        if (e.target.closest('.lightbox-top-bar') || e.target.closest('.lightbox-nav-btn')) return;

        if (e.touches.length === 2 && lightboxZoomState.isPinching) {
            e.preventDefault();
            const currentDist = getTouchDistance(e.touches[0], e.touches[1]);
            if (lightboxZoomState.initialPinchDistance > 0) {
                const nextScale = lightboxZoomState.initialPinchScale * (currentDist / lightboxZoomState.initialPinchDistance);
                lightboxZoomState.scale = Math.max(1, Math.min(4, nextScale));
                applyLightboxTransform(false);
            }
        } else if (e.touches.length === 1 && lightboxZoomState.isPanning) {
            const dx = e.touches[0].clientX - lightboxZoomState.rawStartX;
            const dy = e.touches[0].clientY - lightboxZoomState.rawStartY;
            if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                lightboxZoomState.movedDuringPointer = true;
            }

            if (lightboxZoomState.scale > 1.02) {
                e.preventDefault();
                lightboxZoomState.translateX = e.touches[0].clientX - lightboxZoomState.startX;
                lightboxZoomState.translateY = e.touches[0].clientY - lightboxZoomState.startY;
                applyLightboxTransform(false);
            }
        }
    }, { passive: false });

    overlay.addEventListener('touchend', (e) => {
        if (!overlay.classList.contains('open')) return;

        if (lightboxZoomState.isPinching && e.touches.length < 2) {
            lightboxZoomState.isPinching = false;
            if (lightboxZoomState.scale <= 1.05) {
                resetLightboxZoom(true);
            } else {
                applyLightboxTransform(true);
            }
            return;
        }

        if (lightboxZoomState.isPanning && e.touches.length === 0) {
            lightboxZoomState.isPanning = false;
            const endTouch = e.changedTouches[0];
            const diffX = endTouch ? (endTouch.clientX - lightboxZoomState.rawStartX) : 0;
            const diffY = endTouch ? (endTouch.clientY - lightboxZoomState.rawStartY) : 0;

            if (lightboxZoomState.scale <= 1.02 && Math.abs(diffX) > 48 && Math.abs(diffX) > Math.abs(diffY)) {
                if (diffX < 0) {
                    navigateDetailPhoto(1);
                } else {
                    navigateDetailPhoto(-1);
                }
                return;
            }

            if (!lightboxZoomState.movedDuringPointer && e.target === img) {
                const now = Date.now();
                if (now - lightboxZoomState.lastTapTime < 280) {
                    toggleLightboxZoom();
                    lightboxZoomState.lastTapTime = 0;
                } else {
                    lightboxZoomState.lastTapTime = now;
                }
            } else if (lightboxZoomState.scale > 1.02) {
                applyLightboxTransform(true);
            }
        }
    }, { passive: true });

    img.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        toggleLightboxZoom();
    });

    img.addEventListener('mousedown', (e) => {
        if (lightboxZoomState.scale <= 1.02) return;
        e.preventDefault();
        lightboxZoomState.isPanning = true;
        lightboxZoomState.startX = e.clientX - lightboxZoomState.translateX;
        lightboxZoomState.startY = e.clientY - lightboxZoomState.translateY;
    });

    window.addEventListener('mousemove', (e) => {
        if (!lightboxZoomState.isPanning || !overlay.classList.contains('open')) return;
        lightboxZoomState.translateX = e.clientX - lightboxZoomState.startX;
        lightboxZoomState.translateY = e.clientY - lightboxZoomState.startY;
        applyLightboxTransform(false);
    });

    window.addEventListener('mouseup', () => {
        if (lightboxZoomState.isPanning) {
            lightboxZoomState.isPanning = false;
            applyLightboxTransform(true);
        }
    });

    overlay.addEventListener('wheel', (e) => {
        if (!overlay.classList.contains('open')) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.35 : -0.35;
        const nextScale = Math.max(1, Math.min(4, lightboxZoomState.scale + delta));
        lightboxZoomState.scale = nextScale;
        if (nextScale <= 1.02) {
            resetLightboxZoom(true);
        } else {
            applyLightboxTransform(true);
        }
    }, { passive: false });
}

function renderCategoryControls() {
    const bar = document.getElementById('categoryBar');
    const allList = ['Todos', ...categories];
    if (!allList.includes(currentCategory)) {
        currentCategory = 'Todos';
    }
    bar.innerHTML = allList.map(cat => `
        <button class="cat-btn ${currentCategory === cat ? 'active' : ''}" data-cat="${cat}" onclick="setCategory('${cat.replace(/'/g, "\\'")}', this)">
            ${cat}
        </button>
    `).join('');

    const select = document.getElementById('prodCat');
    const prevSelected = select.value;
    select.innerHTML = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    if (categories.includes(prevSelected)) {
        select.value = prevSelected;
    }

    const adminCatFilter = document.getElementById('adminCatFilter');
    if (adminCatFilter) {
        const prevAdminCat = adminCatFilter.value;
        adminCatFilter.innerHTML = `<option value="Todos">Todas las categorías</option>` +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        if (prevAdminCat === 'Todos' || categories.includes(prevAdminCat)) {
            adminCatFilter.value = prevAdminCat;
        }
    }

    const resellerCatFilter = document.getElementById('resellerCatFilter');
    if (resellerCatFilter) {
        const prevResellerCat = resellerCatFilter.value;
        resellerCatFilter.innerHTML = `<option value="Todos">Todas las categorías</option>` +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        if (prevResellerCat === 'Todos' || categories.includes(prevResellerCat)) {
            resellerCatFilter.value = prevResellerCat;
        }
    }

    const specialViewerCatFilter = document.getElementById('specialViewerCatFilter');
    if (specialViewerCatFilter) {
        const prevViewerCat = specialViewerCatFilter.value;
        specialViewerCatFilter.innerHTML = `<option value="Todos">Todas las categorías</option>` +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        if (prevViewerCat === 'Todos' || categories.includes(prevViewerCat)) {
            specialViewerCatFilter.value = prevViewerCat;
        }
    }
}

function setupHiddenAdminTriggers() {
    if (isSpecialReadOnlyMode()) return;

    const titleEl = document.getElementById('storeTitle');
    let pressTimer = null;
    let tapCount = 0;
    let tapResetTimer = null;

    const startPress = () => {
        pressTimer = setTimeout(() => {
            openPinModal();
        }, 1400);
    };
    const cancelPress = () => {
        if (pressTimer) clearTimeout(pressTimer);
    };

    titleEl.addEventListener('touchstart', startPress, { passive: true });
    titleEl.addEventListener('touchend', cancelPress);
    titleEl.addEventListener('touchmove', cancelPress);
    titleEl.addEventListener('mousedown', startPress);
    titleEl.addEventListener('mouseup', cancelPress);
    titleEl.addEventListener('mouseleave', cancelPress);

    titleEl.addEventListener('click', () => {
        tapCount++;
        clearTimeout(tapResetTimer);
        if (tapCount >= 5) {
            tapCount = 0;
            openPinModal();
        } else {
            tapResetTimer = setTimeout(() => { tapCount = 0; }, 1200);
        }
    });
}

function openSpecialReadOnlyViewer() {
    renderCategoryControls();
    renderSpecialViewerList();
    const modal = document.getElementById('specialViewerModal');
    if (modal) modal.classList.add('open');
}

function selectDistributorVariant(prodId, variantIndex) {
    distributorSelectedVariants[prodId] = variantIndex;
    renderSpecialViewerList();
}

function changeDistributorPhoto(prodId, imgSrc, thumbEl) {
    const mainImg = document.getElementById(`dist_img_${prodId}`);
    if (mainImg) {
        mainImg.src = imgSrc;
    }
    const row = thumbEl ? thumbEl.parentElement : null;
    if (row) {
        row.querySelectorAll('.distributor-thumb').forEach(el => el.classList.remove('active'));
        thumbEl.classList.add('active');
    }
}

function renderSpecialViewerList() {
    const list = document.getElementById('specialViewerList');
    if (!list) return;

    const searchEl = document.getElementById('specialViewerSearch');
    const catEl = document.getElementById('specialViewerCatFilter');
    const query = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const catFilter = catEl ? catEl.value : 'Todos';

    const filtered = products.filter(p => {
        const matchName = p.name.toLowerCase().includes(query) || (p.desc && p.desc.toLowerCase().includes(query));
        const matchCat = catFilter === 'Todos' || p.category === catFilter;
        return matchName && matchCat;
    });

    if (filtered.length === 0) {
        list.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:15px;">Sin productos.</p>`;
        return;
    }

    list.innerHTML = filtered.map(p => {
        const baseImgs = getProductImages(p);
        const variants = getNormalizedVariants(p);
        const selectedIdx = distributorSelectedVariants[p.id] !== undefined ? distributorSelectedVariants[p.id] : -1;
        const activeVar = (selectedIdx >= 0 && variants[selectedIdx]) ? variants[selectedIdx] : null;
        const baseLabel = getBaseVariantLabel(p);

        // Galería aislada: si hay variante con fotos propias, mostrar SOLO esas fotos
        const activeGallery = (activeVar && activeVar.images.length > 0)
            ? activeVar.images
            : (baseImgs.length > 0 ? baseImgs : ['https://via.placeholder.com/600x600/f2edf7/6c6375?text=Creaciones+Nora']);

        const cover = activeGallery[0];

        const specialVal = activeVar
            ? (activeVar.resellerPrice !== null ? activeVar.resellerPrice : activeVar.price)
            : ((p.resellerPrice !== undefined && p.resellerPrice !== null && Number(p.resellerPrice) > 0)
                ? Number(p.resellerPrice)
                : Number(p.price));

        const descToShow = activeVar && activeVar.desc ? activeVar.desc : (p.desc || '');
        const minQ = getProductMinQty(p);

        const thumbsHtml = activeGallery.length > 1
            ? `<div class="distributor-thumbs-row">
                ${activeGallery.map((src, idx) => `
                    <img src="${src}" alt="Foto ${idx + 1}" class="distributor-thumb ${idx === 0 ? 'active' : ''}" onclick="changeDistributorPhoto('${p.id}', '${src.replace(/'/g, "\\'")}', this)">
                `).join('')}
               </div>`
            : '';

        const variantsHtml = variants.length > 0
            ? `<div class="variants-box" style="margin:6px 0;">
                <div class="variants-box-title">🎨 Variantes disponibles</div>
                <div class="variants-chips">
                    <button type="button" class="variant-chip ${selectedIdx === -1 ? 'active' : ''}" onclick="selectDistributorVariant('${p.id}', -1)">
                        <span>${baseLabel}</span>
                        <span class="variant-chip-price">$${((p.resellerPrice !== undefined && p.resellerPrice !== null && Number(p.resellerPrice) > 0) ? Number(p.resellerPrice) : Number(p.price)).toFixed(2)}</span>
                    </button>
                    ${variants.map((v, idx) => {
                        const vPrice = v.resellerPrice !== null ? v.resellerPrice : v.price;
                        const chipLabel = v.shortName || v.name;
                        return `
                        <button type="button" class="variant-chip ${selectedIdx === idx ? 'active' : ''}" onclick="selectDistributorVariant('${p.id}', ${idx})">
                            ${v.image ? `<img src="${v.image}" class="variant-chip-thumb" alt="">` : ''}
                            <span>${chipLabel}</span>
                            <span class="variant-chip-price">$${vPrice.toFixed(2)}</span>
                        </button>`;
                    }).join('')}
                </div>
               </div>`
            : '';

        return `
        <div class="distributor-card">
            <div class="distributor-gallery-wrap">
                <img id="dist_img_${p.id}" src="${cover}" alt="${p.name}" class="distributor-main-img" loading="lazy">
                ${thumbsHtml}
            </div>
            <div class="distributor-card-body">
                <div class="distributor-card-cat">${p.category}</div>
                <div class="distributor-card-title">${p.name}${activeVar ? ` — ${activeVar.name}` : (variants.length > 0 ? ` — ${baseLabel}` : '')}</div>
                <div class="distributor-price-highlight">
                    <span class="distributor-price-value">$${specialVal.toFixed(2)}</span>
                    <span class="distributor-price-unit">MXN c/u</span>
                </div>
                ${variantsHtml}
                ${minQ > 1 ? `<span class="distributor-min-note">Pedido mínimo: ${minQ} piezas</span>` : ''}
                ${descToShow ? `<p class="distributor-card-desc">${descToShow}</p>` : ''}
            </div>
        </div>`;
    }).join('');
}

function handleIncomingSharedLink() {
    const params = new URLSearchParams(window.location.search);
    const sharedCat = params.get('cat');
    const sharedProdId = params.get('prod');
    const adminParam = params.get('admin');

    if (isSpecialReadOnlyMode()) {
        openSpecialReadOnlyViewer();
        return;
    }

    if (adminParam === '1' && !sharedLinkHandled) {
        openPinModal();
    }

    if (sharedCat && !sharedLinkHandled) {
        const matchingBtn = Array.from(document.querySelectorAll('.cat-btn'))
            .find(b => b.dataset.cat.toLowerCase() === sharedCat.toLowerCase());
        if (matchingBtn) {
            setCategory(matchingBtn.dataset.cat, matchingBtn, false);
        }
    }

    if (sharedProdId && !sharedLinkHandled) {
        const prod = products.find(p => p.id === sharedProdId);
        if (prod) {
            sharedLinkHandled = true;
            openDetailModal(prod.id);
            return;
        }
    }

    if (!sharedProdId) {
        sharedLinkHandled = true;
    }
}

document.addEventListener('keydown', (e) => {
    if (isSpecialReadOnlyMode()) return;

    if (e.altKey && e.key.toLowerCase() === 'a') {
        openPinModal();
    }
    if (e.key === 'Escape') {
        if (document.getElementById('videoModal').classList.contains('open')) {
            closeProductVideoModal();
            return;
        }
        if (document.getElementById('imageLightbox').classList.contains('open')) {
            closeImageLightbox();
            return;
        }
        ['detailModal', 'cartModal', 'pinModal', 'shareModal'].forEach(id => {
            if (document.getElementById(id).classList.contains('open')) {
                closeModal(id);
            }
        });
    }
    if (document.getElementById('imageLightbox').classList.contains('open') ||
        document.getElementById('detailModal').classList.contains('open')) {
        if (!document.getElementById('videoModal').classList.contains('open')) {
            if (e.key === 'ArrowRight') navigateDetailPhoto(1);
            if (e.key === 'ArrowLeft') navigateDetailPhoto(-1);
        }
    }
});

function isFirebaseConfigured() {
    return FIREBASE_DB_URL && !FIREBASE_DB_URL.includes("TU-PROYECTO");
}

function parseProductsMap(productsObj) {
    if (!productsObj) return [];
    return Object.keys(productsObj).map(key => ({
        id: key,
        ...productsObj[key]
    }));
}

function syncMissingCategoriesFromProducts() {
    products.forEach(p => {
        if (p.category && !categories.includes(p.category)) {
            categories.push(p.category);
        }
    });
}

function setProgressiveSyncVisible(visible) {
    const pill = document.getElementById('progressiveSyncPill');
    if (pill) {
        pill.classList.toggle('visible', visible);
    }
}

async function loadDataFromFirebase() {
    if (!isFirebaseConfigured()) {
        products = JSON.parse(localStorage.getItem('cn_local_products')) || demoProducts;
        const savedCats = JSON.parse(localStorage.getItem('cn_local_categories'));
        if (Array.isArray(savedCats) && savedCats.length > 0) categories = savedCats;
        const savedCfg = JSON.parse(localStorage.getItem('cn_local_config'));
        if (savedCfg) storeConfig = { ...storeConfig, ...savedCfg };
        applyStoreConfig();
        renderCategoryControls();
        renderCatalog();
        if (isSpecialReadOnlyMode()) openSpecialReadOnlyViewer();
        return;
    }

    const cachedSnapshot = await readCatalogFromIDB();
    if (cachedSnapshot && Array.isArray(cachedSnapshot.products) && cachedSnapshot.products.length > 0) {
        storeConfig = { ...storeConfig, ...(cachedSnapshot.config || {}) };
        categories = (Array.isArray(cachedSnapshot.categories) && cachedSnapshot.categories.length > 0)
            ? cachedSnapshot.categories
            : [...DEFAULT_CATEGORIES];
        products = cachedSnapshot.products;
        hasRenderedFromCache = true;

        applyStoreConfig();
        syncMissingCategoriesFromProducts();
        renderCategoryControls();
        renderCatalog();
        updateCartUI();
        handleIncomingSharedLink();
    }

    const params = new URLSearchParams(window.location.search);
    const sharedProdId = params.get('prod');

    try {
        if (!hasRenderedFromCache) {
            const initialRequests = [
                fetch(`${FIREBASE_DB_URL}/${DB_NODE}/config.json`).then(r => r.json()).catch(() => null),
                fetch(`${FIREBASE_DB_URL}/${DB_NODE}/categories.json`).then(r => r.json()).catch(() => null),
                fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products.json?orderBy="$key"&limitToFirst=${INITIAL_BATCH_LIMIT}`).then(r => r.json()).catch(() => null)
            ];

            if (sharedProdId) {
                initialRequests.push(
                    fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products/${encodeURIComponent(sharedProdId)}.json`).then(r => r.json()).catch(() => null)
                );
            }

            const [cfgData, catsData, firstBatchData, sharedProdData] = await Promise.all(initialRequests);

            if (cfgData) {
                storeConfig = { ...storeConfig, ...cfgData };
            }
            applyStoreConfig();

            if (Array.isArray(catsData) && catsData.length > 0) {
                categories = catsData;
            } else {
                categories = [...DEFAULT_CATEGORIES];
            }

            const initialProducts = parseProductsMap(firstBatchData);
            if (sharedProdId && sharedProdData && !initialProducts.some(p => p.id === sharedProdId)) {
                initialProducts.unshift({ id: sharedProdId, ...sharedProdData });
            }

            if (initialProducts.length > 0) {
                products = initialProducts;
                syncMissingCategoriesFromProducts();
                renderCategoryControls();
                renderCatalog();
                updateCartUI();
                handleIncomingSharedLink();
                setProgressiveSyncVisible(true);
            }
        }

        const fullRes = await fetch(`${FIREBASE_DB_URL}/${DB_NODE}.json`);
        const fullData = await fullRes.json();

        if (fullData && fullData.config) {
            storeConfig = { ...storeConfig, ...fullData.config };
        }
        applyStoreConfig();

        if (fullData && Array.isArray(fullData.categories) && fullData.categories.length > 0) {
            categories = fullData.categories;
        } else {
            categories = [...DEFAULT_CATEGORIES];
        }

        if (fullData && fullData.products) {
            products = parseProductsMap(fullData.products);
            syncMissingCategoriesFromProducts();
        } else {
            products = [];
        }

        await writeCatalogToIDB({
            config: storeConfig,
            categories,
            products,
            updatedAt: Date.now()
        });

        setProgressiveSyncVisible(false);
        renderCategoryControls();
        renderCatalog();
        updateCartUI();
        handleIncomingSharedLink();
        if (isSpecialReadOnlyMode()) {
            renderSpecialViewerList();
        }
        if (document.getElementById('adminModal').classList.contains('open')) {
            renderAdminList();
            renderResellerList();
            renderAdminCategoriesList();
        }
    } catch (err) {
        console.error(err);
        setProgressiveSyncVisible(false);
        if (!hasRenderedFromCache && products.length === 0) {
            showToast("Error al conectar con Firebase");
            products = demoProducts;
            renderCategoryControls();
            renderCatalog();
        }
    }
}

function applyStoreConfig() {
    document.getElementById('storeSubtitle').textContent = storeConfig.subtitle;
    document.getElementById('cfgWhatsapp').value = storeConfig.whatsapp;
    document.getElementById('cfgSubtitle').value = storeConfig.subtitle;
    document.getElementById('cfgPin').value = storeConfig.pin;
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
}

// =========================================================================
// 4. RENDERIZADO DEL CATÁLOGO, FILTROS Y ORDENAMIENTO
// =========================================================================
function setCategory(cat, btnElement, updateUrl = true) {
    currentCategory = cat;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');

    if (updateUrl && window.location.protocol.startsWith('http')) {
        const url = new URL(window.location);
        if (cat === 'Todos') {
            url.searchParams.delete('cat');
        } else {
            url.searchParams.set('cat', cat);
        }
        url.searchParams.delete('prod');
        window.history.replaceState({}, '', url);
    }

    renderCatalog();
}

function getFilteredProducts() {
    const query = document.getElementById('searchInput').value.toLowerCase().trim();
    const sortSelect = document.getElementById('sortSelect');
    const sortMode = sortSelect ? sortSelect.value : 'featured';

    const filtered = products.filter(p => {
        const matchCat = currentCategory === 'Todos' || p.category === currentCategory;
        const matchText = p.name.toLowerCase().includes(query) || (p.desc && p.desc.toLowerCase().includes(query));
        return matchCat && matchText;
    });

    if (sortMode === 'price-asc') {
        filtered.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortMode === 'price-desc') {
        filtered.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
        filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    }

    return filtered;
}

function renderCatalog() {
    const grid = document.getElementById('productsGrid');
    const filtered = getFilteredProducts();

    const catLabel = document.getElementById('activeCatLabel');
    const shareBtnText = document.getElementById('shareCatBtnText');
    const countText = `(${filtered.length} ${filtered.length === 1 ? 'producto' : 'productos'})`;

    if (currentCategory === 'Todos') {
        catLabel.innerHTML = `Catálogo completo <span>${countText}</span>`;
        shareBtnText.textContent = "Compartir catálogo";
    } else {
        catLabel.innerHTML = `${currentCategory} <span>${countText}</span>`;
        shareBtnText.textContent = `Compartir ${currentCategory}`;
    }

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="empty-state">No se encontraron productos en esta categoría.</div>`;
        return;
    }

    grid.innerHTML = filtered.map(prod => {
        const variants = getNormalizedVariants(prod);
        const hasVariants = variants.length > 0;
        const qty = hasVariants ? 0 : (cart[prod.id] || 0);
        const imgs = getProductImages(prod);
        const coverSrc = imgs[0] || 'https://via.placeholder.com/400x400/f2edf7/6c6375?text=Creaciones+Nora';
        const isAvail = prod.available !== false;
        const isFeatured = prod.featured === true;
        const minQ = getProductMinQty(prod);
        const lowestPrice = getLowestTierPrice(prod);
        const hasVolumeTiers = lowestPrice < Number(prod.price);
        const hasVideo = Boolean(prod.videoUrl && prod.videoUrl.trim() !== '');

        const activePricing = qty > 0 ? getUnitPriceForQty(prod, qty) : { unitPrice: Number(prod.price) };

        return `
        <div class="product-card ${!isAvail ? 'out-of-stock' : ''}" id="card_${prod.id}">
            <div class="badges-top-left">
                ${!isAvail ? '<span class="badge-status">Agotado</span>' : ''}
                ${isFeatured ? '<span class="badge-featured">★ Popular</span>' : ''}
                ${isAvail && minQ > 1 ? `<span class="badge-min-qty">Mín. ${minQ} pzas</span>` : ''}
            </div>
            <button class="btn-share-card" title="Compartir producto" onclick="event.stopPropagation(); shareProduct('${prod.id}')">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            </button>
            <div class="product-img-wrap" onclick="openDetailModal('${prod.id}')">
                <img src="${coverSrc}" alt="${prod.name}" loading="lazy">
                ${(hasVideo || imgs.length > 1) ? `
                <div class="badges-bottom-media">
                    ${hasVideo ? '<span class="badge-video-card">▶ Video</span>' : ''}
                    ${imgs.length > 1 ? `<span class="badge-photos-count">📷 ${imgs.length}</span>` : ''}
                </div>` : ''}
            </div>
            <div class="product-info">
                <div>
                    <div class="product-cat">${prod.category}</div>
                    <h3 class="product-title">${prod.name}</h3>
                    <p class="product-desc">${prod.desc || ''}</p>
                    ${hasVolumeTiers ? `<span class="wholesale-pill">Mayoreo hasta $${lowestPrice.toFixed(2)} c/u</span>` : ''}
                    ${hasVariants ? `<span class="variants-pill">${variants.length} opciones</span>` : ''}
                </div>
                <div class="product-footer">
                    <div class="price-block">
                        <span class="product-price">$${activePricing.unitPrice.toFixed(2)}</span>
                        <span class="product-price-sub">${hasVariants ? 'desde c/u' : (qty > 0 ? 'c/u aplicado' : 'c/u base')}</span>
                    </div>
                    ${!isAvail ? `<button class="btn-add" disabled>No disp.</button>` :
                        hasVariants ? `<button class="btn-add" onclick="openDetailModal('${prod.id}')">Elegir</button>` :
                        qty === 0 ? `<button class="btn-add" onclick="addInitialQty('${prod.id}')">+ Agregar</button>` :
                        `<div class="qty-control">
                            <button onclick="changeQty('${prod.id}', -1)">-</button>
                            <input type="number" class="qty-direct-input" value="${qty}" min="${minQ}" onchange="setExactQty('${prod.id}', this.value)" onclick="this.select()">
                            <button onclick="changeQty('${prod.id}', 1)">+</button>
                        </div>`
                    }
                </div>
            </div>
        </div>`;
    }).join('');
}

// =========================================================================
// 5. FUNCIONES PARA COMPARTIR PRODUCTO (CON IMAGEN) Y CATÁLOGO/CATEGORÍA
// =========================================================================
function getBaseCatalogUrl() {
    return window.location.href.split('?')[0];
}

async function imageSourceToFile(src, filename = "producto-creaciones-nora.jpg") {
    if (!src) return null;
    try {
        if (src.startsWith('data:image/')) {
            const arr = src.split(',');
            const mimeMatch = arr[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            return new File([u8arr], filename, { type: mime });
        } else {
            const response = await fetch(src, { mode: 'cors' });
            if (!response.ok) return null;
            const blob = await response.blob();
            return new File([blob], filename, { type: blob.type || 'image/jpeg' });
        }
    } catch (e) {
        return null;
    }
}

function shareProduct(prodId) {
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;

    const baseUrl = getBaseCatalogUrl();
    const productUrl = `${baseUrl}?prod=${encodeURIComponent(prod.id)}`;
    const minQ = getProductMinQty(prod);
    const tiers = buildProductTiersList(prod);
    const imgs = getProductImages(prod);
    const coverImg = imgs[0] || "";

    let shareText = `✨ *Creaciones Nora* ✨\n`;
    shareText += `🛍️ *${prod.name}*\n`;
    if (minQ > 1) {
        shareText += `📦 Pedido mínimo: *${minQ} piezas*\n`;
    }

    if (tiers.length > 1) {
        shareText += `💰 *Lista de precios por volumen:*\n`;
        tiers.forEach(t => {
            shareText += `   • ${t.label}: *$${t.price.toFixed(2)} c/u*\n`;
        });
    } else {
        shareText += `💰 Precio: *$${Number(prod.price).toFixed(2)} MXN*\n`;
    }

    shareText += `\n📲 Míralo y haz tu pedido aquí:\n${productUrl}`;

    triggerShare({
        title: `${prod.name} - Creaciones Nora`,
        text: shareText,
        url: productUrl,
        imageSrc: coverImg
    });
}

function shareCurrentCategory() {
    const baseUrl = getBaseCatalogUrl();
    const catUrl = currentCategory === 'Todos'
        ? baseUrl
        : `${baseUrl}?cat=${encodeURIComponent(currentCategory)}`;

    const headerTitle = currentCategory === 'Todos'
        ? `Creaciones Nora — Catálogo Completo ✨`
        : `Creaciones Nora — ${currentCategory} ✨`;

    let shareText = `${headerTitle}\n`;
    shareText += `Regalos personalizados, sublimación y vinil textil.\n\n`;
    shareText += `📲 Explora todos los modelos con foto y calcula tu pedido aquí:\n${catUrl}`;

    triggerShare({
        title: headerTitle,
        text: shareText,
        url: catUrl,
        imageSrc: ""
    });
}

async function triggerShare(payload) {
    currentSharePayload = payload;

    if (navigator.share) {
        try {
            if (payload.imageSrc && navigator.canShare) {
                const file = await imageSourceToFile(payload.imageSrc);
                if (file && navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        title: payload.title,
                        text: payload.text,
                        files: [file]
                    });
                    return;
                }
            }

            await navigator.share({
                title: payload.title,
                text: payload.text
            });
            return;
        } catch (err) {
            if (err.name === 'AbortError') return;
        }
    }

    document.getElementById('shareModalTitle').textContent = payload.title;
    const previewImg = document.getElementById('sharePreviewImg');
    if (payload.imageSrc) {
        previewImg.src = payload.imageSrc;
        previewImg.style.display = 'block';
    } else {
        previewImg.src = '';
        previewImg.style.display = 'none';
    }
    document.getElementById('sharePreviewBox').textContent = payload.text;
    document.getElementById('shareModal').classList.add('open');
    pushModalHistoryState('shareModal');
}

function shareViaWhatsAppDirect() {
    const url = `https://wa.me/?text=${encodeURIComponent(currentSharePayload.text)}`;
    window.open(url, '_blank');
}

async function copyShareText() {
    try {
        await navigator.clipboard.writeText(currentSharePayload.text);
        showToast("✅ Texto y enlace copiados al portapapeles");
        closeModal('shareModal');
    } catch (err) {
        const textarea = document.createElement('textarea');
        textarea.value = currentSharePayload.text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast("✅ Texto y enlace copiados");
        closeModal('shareModal');
    }
}

function shareFromDetail() {
    if (selectedDetailProduct) {
        shareProduct(selectedDetailProduct.id);
    }
}

// =========================================================================
// 6. CARRITO CON MÍNIMO DE PIEZAS, VARIANTES, ESCALAS, ELIMINAR Y WHATSAPP
// =========================================================================
function addInitialQty(prodId, variantName = '') {
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;
    const minQ = getProductMinQty(prod);
    const key = makeCartKey(prodId, variantName);
    cart[key] = minQ;
    localStorage.setItem('cn_cart', JSON.stringify(cart));
    renderCatalog();
    updateCartUI();
    if (minQ > 1) {
        showToast(`Agregado pedido mínimo de ${minQ} piezas`);
    }
}

function changeQty(cartKey, delta) {
    const { prodId, variantName } = parseCartKey(cartKey);
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;

    const minQ = getProductMinQty(prod);
    const current = cart[cartKey] || 0;
    let next = current + delta;

    if (delta < 0 && next < minQ) {
        delete cart[cartKey];
        if (minQ > 1) showToast(`Producto quitado (mínimo ${minQ} piezas)`);
    } else if (next <= 0) {
        delete cart[cartKey];
    } else {
        cart[cartKey] = Math.max(minQ, next);
    }

    localStorage.setItem('cn_cart', JSON.stringify(cart));
    renderCatalog();
    updateCartUI();
    if (document.getElementById('cartModal').classList.contains('open')) {
        renderCartModalItems();
    }
}

function removeFromCart(cartKey) {
    delete cart[cartKey];
    localStorage.setItem('cn_cart', JSON.stringify(cart));
    renderCatalog();
    updateCartUI();
    if (document.getElementById('cartModal').classList.contains('open')) {
        renderCartModalItems();
    }
    showToast("Producto eliminado del pedido");
}

function setExactQty(cartKey, rawValue) {
    const { prodId } = parseCartKey(cartKey);
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;

    const minQ = getProductMinQty(prod);
    const parsed = parseInt(rawValue, 10);

    if (isNaN(parsed) || parsed <= 0) {
        delete cart[cartKey];
    } else if (parsed < minQ) {
        cart[cartKey] = minQ;
        showToast(`El pedido mínimo para este producto es de ${minQ} piezas`);
    } else {
        cart[cartKey] = parsed;
    }

    localStorage.setItem('cn_cart', JSON.stringify(cart));
    renderCatalog();
    updateCartUI();
    if (document.getElementById('cartModal').classList.contains('open')) {
        renderCartModalItems();
    }
}

function updateCartUI() {
    let totalItems = 0;
    let totalPrice = 0;

    for (const [key, qty] of Object.entries(cart)) {
        const { prodId, variantName } = parseCartKey(key);
        const prod = products.find(p => p.id === prodId);
        if (prod) {
            const { unitPrice } = getUnitPriceForQty(prod, qty, variantName);
            totalItems += qty;
            totalPrice += unitPrice * qty;
        }
    }

    const bar = document.getElementById('floatingCart');
    document.getElementById('cartCount').textContent = `${totalItems} pzas`;
    document.getElementById('cartTotalBar').textContent = `$${totalPrice.toFixed(2)}`;

    if (totalItems > 0) {
        bar.classList.add('visible');
    } else {
        bar.classList.remove('visible');
    }
}

function openCartModal() {
    renderCartModalItems();
    document.getElementById('cartModal').classList.add('open');
    pushModalHistoryState('cartModal');
}

function renderCartModalItems() {
    const list = document.getElementById('cartItemsList');
    let total = 0;
    const entries = Object.entries(cart);

    if (entries.length === 0) {
        list.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:24px 0;">Tu lista está vacía.</p>`;
        document.getElementById('cartModalTotal').textContent = "$0.00";
        document.getElementById('cartModalDeposit').textContent = "$0.00";
        return;
    }

    list.innerHTML = entries.map(([key, qty]) => {
        const { prodId, variantName } = parseCartKey(key);
        const prod = products.find(p => p.id === prodId);
        if (!prod) return '';
        const minQ = getProductMinQty(prod);
        const { unitPrice, tierName } = getUnitPriceForQty(prod, qty, variantName);
        const pricing = getEffectiveProductPricing(prod, variantName);
        const sub = unitPrice * qty;
        const imgs = getProductImages(prod);
        const thumbSrc = pricing.image || imgs[0] || 'https://via.placeholder.com/100x100/f2edf7/6c6375?text=Nora';
        total += sub;

        return `
        <div class="cart-item">
            <img src="${thumbSrc}" class="cart-item-thumb" alt="${prod.name}">
            <div class="cart-item-info">
                <div class="cart-item-title">${prod.name}${variantName ? ` (${variantName})` : ''}</div>
                <div class="cart-item-sub">$${unitPrice.toFixed(2)} c/u • <strong>$${sub.toFixed(2)}</strong></div>
                <span class="cart-tier-badge">${tierName}${minQ > 1 ? ` • Mín. ${minQ}` : ''}</span>
            </div>
            <div class="cart-item-controls">
                <div class="qty-control">
                    <button onclick="changeQty('${key.replace(/'/g, "\\'")}', -1)" title="Restar">−</button>
                    <input type="number" class="qty-direct-input" value="${qty}" min="${minQ}" onchange="setExactQty('${key.replace(/'/g, "\\'")}', this.value)" onclick="this.select()">
                    <button onclick="changeQty('${key.replace(/'/g, "\\'")}', 1)" title="Sumar">+</button>
                </div>
                <button type="button" class="btn-remove-cart-item" onclick="removeFromCart('${key.replace(/'/g, "\\'")}')" title="Eliminar producto del pedido" aria-label="Eliminar producto">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                </button>
            </div>
        </div>`;
    }).join('');

    const deposit = total * 0.5;
    document.getElementById('cartModalTotal').textContent = `$${total.toFixed(2)}`;
    document.getElementById('cartModalDeposit').textContent = `$${deposit.toFixed(2)}`;
}

function clearCart() {
    cart = {};
    localStorage.removeItem('cn_cart');
    updateCartUI();
    renderCatalog();
    closeModal('cartModal');
    showToast("Pedido vaciado");
}

function sendWhatsAppOrder() {
    const name = document.getElementById('customerName').value.trim();
    const notes = document.getElementById('customerNotes').value.trim();

    if (!name) {
        showToast("Por favor escribe tu nombre");
        document.getElementById('customerName').focus();
        return;
    }

    const entries = Object.entries(cart);
    if (entries.length === 0) return;

    let total = 0;
    let text = `¡Hola *Creaciones Nora*! 👋 Quisiera hacer el siguiente pedido:\n\n`;
    text += `👤 *Cliente:* ${name}\n`;
    text += `🛍️ *Productos:*\n`;

    entries.forEach(([key, qty]) => {
        const { prodId, variantName } = parseCartKey(key);
        const prod = products.find(p => p.id === prodId);
        if (prod) {
            const { unitPrice, tierName } = getUnitPriceForQty(prod, qty, variantName);
            const sub = unitPrice * qty;
            total += sub;
            const label = variantName ? `${prod.name} [${variantName}]` : prod.name;
            text += `• ${qty}x ${label} ($${unitPrice.toFixed(2)} c/u - ${tierName}) = *$${sub.toFixed(2)}*\n`;
        }
    });

    const deposit = total * 0.5;
    text += `\n💰 *Total estimado:* $${total.toFixed(2)} MXN\n`;
    text += `💳 *Anticipo sugerido (50%):* $${deposit.toFixed(2)} MXN\n`;
    if (notes) {
        text += `🎨 *Detalles de personalización:* ${notes}\n`;
    }
    text += `\nQuedo atento(a) para confirmar diseño y anticipo. ¡Gracias!`;

    const phone = storeConfig.whatsapp.replace(/\D/g, '');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
}

// =========================================================================
// 7. DETALLE DE PRODUCTO, VARIANTES, GALERÍA SUAVE, VIDEO Y LIGHTBOX
// =========================================================================
function openDetailModal(prodId) {
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;
    selectedDetailProduct = prod;
    selectedDetailVariantIndex = -1;

    const imgs = getProductImages(prod);
    currentDetailImages = imgs.length > 0
        ? imgs
        : ['https://via.placeholder.com/400x400/f2edf7/6c6375?text=Creaciones+Nora'];
    currentDetailImgIndex = 0;

    const minQ = getProductMinQty(prod);
    document.getElementById('detailTitle').textContent = prod.name;
    document.getElementById('detailCat').textContent = prod.category;

    const videoRow = document.getElementById('detailVideoRow');
    const videoBtn = document.getElementById('detailVideoBtn');
    const videoInfo = parseProductVideoUrl(prod.videoUrl);
    if (videoBtn) {
        if (videoInfo) {
            if (videoRow) videoRow.style.display = 'flex';
            videoBtn.style.display = 'inline-flex';
            videoBtn.textContent = `▶ Ver video (${videoInfo.platform})`;
            if (videoInfo.needsAsyncResolve) {
                resolveShortVideoUrlAutomatically(prod.videoUrl);
            }
        } else {
            if (videoRow) videoRow.style.display = 'none';
            videoBtn.style.display = 'none';
        }
    }

    const minBadge = document.getElementById('detailMinBadge');
    if (minQ > 1) {
        minBadge.style.display = 'inline-block';
        minBadge.textContent = `Pedido mínimo: ${minQ} piezas`;
    } else {
        minBadge.style.display = 'none';
    }

    renderDetailVariantsUI();
    applyDetailVariantState(false);

    const btn = document.getElementById('detailAddBtn');
    if (prod.available === false) {
        btn.disabled = true;
        btn.textContent = "Producto Agotado";
    } else {
        btn.disabled = false;
        btn.textContent = "Agregar al pedido";
    }

    document.getElementById('detailModal').classList.add('open');
    pushModalHistoryState('detailModal');
}

function renderDetailVariantsUI() {
    const box = document.getElementById('detailVariantsBox');
    const chips = document.getElementById('detailVariantsChips');
    if (!box || !chips || !selectedDetailProduct) return;

    const variants = getNormalizedVariants(selectedDetailProduct);
    if (variants.length === 0) {
        box.style.display = 'none';
        chips.innerHTML = '';
        return;
    }

    const baseLabel = getBaseVariantLabel(selectedDetailProduct);

    box.style.display = 'block';
    chips.innerHTML = `
        <button type="button" class="variant-chip ${selectedDetailVariantIndex === -1 ? 'active' : ''}" onclick="selectDetailVariant(-1)">
            <span>${baseLabel}</span>
            <span class="variant-chip-price">$${Number(selectedDetailProduct.price).toFixed(2)}</span>
        </button>
        ${variants.map((v, idx) => {
            const chipLabel = v.shortName || v.name;
            return `
            <button type="button" class="variant-chip ${selectedDetailVariantIndex === idx ? 'active' : ''}" onclick="selectDetailVariant(${idx})">
                ${v.image ? `<img src="${v.image}" class="variant-chip-thumb" alt="">` : ''}
                <span>${chipLabel}</span>
                <span class="variant-chip-price">$${v.price.toFixed(2)}</span>
            </button>`;
        }).join('')}
    `;
}

function selectDetailVariant(index) {
    selectedDetailVariantIndex = index;
    renderDetailVariantsUI();
    applyDetailVariantState(true);
}

function applyDetailVariantState(animateGallery = false) {
    if (!selectedDetailProduct) return;
    const variants = getNormalizedVariants(selectedDetailProduct);
    const activeVar = (selectedDetailVariantIndex >= 0 && variants[selectedDetailVariantIndex])
        ? variants[selectedDetailVariantIndex]
        : null;

    const currentBasePrice = activeVar ? activeVar.price : Number(selectedDetailProduct.price);
    const currentDesc = (activeVar && activeVar.desc)
        ? activeVar.desc
        : (selectedDetailProduct.desc || 'Producto personalizado de alta calidad.');

    document.getElementById('detailPrice').textContent = `$${currentBasePrice.toFixed(2)} MXN c/u`;
    document.getElementById('detailDesc').textContent = currentDesc;

    // Bloque de precios por volumen independiente por variante
    const customTiers = activeVar ? activeVar.priceTiers : getNormalizedProductTiers(selectedDetailProduct);
    const tiers = buildProductTiersList(selectedDetailProduct, currentBasePrice, customTiers);
    const scaleBox = document.getElementById('detailPriceScaleBox');
    const scaleTitle = document.getElementById('detailPriceScaleTitle');
    const scaleGrid = document.getElementById('detailPriceScaleGrid');
    if (tiers.length > 1) {
        scaleBox.style.display = 'block';
        if (scaleTitle) {
            const label = activeVar ? activeVar.name : getBaseVariantLabel(selectedDetailProduct);
            scaleTitle.textContent = `💰 Precios por volumen — ${label}`;
        }
        scaleGrid.innerHTML = tiers.map(t => `
            <div class="scale-chip ${t.special ? 'special' : ''}">
                <span class="scale-chip-range">${t.label}</span>
                <span class="scale-chip-price">$${t.price.toFixed(2)}</span>
            </div>
        `).join('');
    } else {
        scaleBox.style.display = 'none';
    }

    // Galería aislada: si la variante tiene fotos propias, mostrar SOLO esas
    const baseImgs = getProductImages(selectedDetailProduct);
    const fallbackImgs = baseImgs.length > 0
        ? baseImgs
        : ['https://via.placeholder.com/400x400/f2edf7/6c6375?text=Creaciones+Nora'];

    if (activeVar && activeVar.images.length > 0) {
        currentDetailImages = [...activeVar.images];
    } else {
        currentDetailImages = fallbackImgs;
    }
    currentDetailImgIndex = 0;
    renderDetailGallery(0, animateGallery);
}

async function openProductVideoModal() {
    if (!selectedDetailProduct || !selectedDetailProduct.videoUrl) return;
    const rawUrl = selectedDetailProduct.videoUrl;
    const initialInfo = parseProductVideoUrl(rawUrl);
    if (!initialInfo) return;

    const modal = document.getElementById('videoModal');
    const modalBox = document.getElementById('videoModalBox');
    const stage = document.getElementById('videoPlayerStage');
    const badge = document.getElementById('videoPlatformBadge');
    const title = document.getElementById('videoModalTitle');
    const origLink = document.getElementById('videoOriginalLink');

    badge.textContent = initialInfo.platform;
    title.textContent = selectedDetailProduct.name;
    origLink.href = initialInfo.originalUrl;

    modalBox.classList.toggle('is-horizontal-modal', !initialInfo.isVertical);
    stage.classList.toggle('is-vertical', initialInfo.isVertical);
    stage.classList.toggle('is-horizontal', !initialInfo.isVertical);

    if (initialInfo.needsAsyncResolve) {
        stage.innerHTML = `
            <div class="video-fallback-card">
                <div style="font-size: 1.8rem;">⏳</div>
                <p>Convirtiendo enlace de <strong>${initialInfo.platform}</strong> automáticamente...</p>
            </div>`;
        modal.classList.add('open');
        pushModalHistoryState('videoModal');
    }

    const videoInfo = await resolveShortVideoUrlAutomatically(rawUrl);
    if (!videoInfo) return;

    if (videoInfo.canEmbed && videoInfo.embedUrl) {
        stage.innerHTML = `
            <iframe
                id="activeProductVideoIframe"
                src="${videoInfo.embedUrl}"
                title="Video de ${selectedDetailProduct.name}"
                allow="autoplay; encrypted-media; picture-in-picture; web-share; fullscreen"
                allowfullscreen>
            </iframe>`;
        const iframeEl = document.getElementById('activeProductVideoIframe');
        if (iframeEl) {
            iframeEl.addEventListener('load', () => requestUnmuteOnVideoIframe(iframeEl));
        }
    } else {
        stage.innerHTML = `
            <div class="video-fallback-card">
                <div style="font-size: 2rem;">🎬</div>
                <p>Este enlace corto de <strong>${videoInfo.platform}</strong> se reproduce mejor directamente en su aplicación.</p>
                <a href="${videoInfo.originalUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="width:auto; padding:10px 18px; text-decoration:none;">
                    ▶ Ver video en ${videoInfo.platform}
                </a>
            </div>`;
    }

    modal.classList.add('open');
    pushModalHistoryState('videoModal');
}

function closeProductVideoModal() {
    closeSingleModalVisual('videoModal');
    popModalHistoryState('videoModal');
}

function closeVideoModalOnBackdrop(event) {
    if (event.target.id === 'videoModal') {
        closeProductVideoModal();
    }
}

function renderDetailGallery(direction = 0, animate = false) {
    const currentSrc = currentDetailImages[currentDetailImgIndex];
    const detailImgEl = document.getElementById('detailImg');
    const lightboxImgEl = document.getElementById('lightboxImg');
    const isLightboxOpen = document.getElementById('imageLightbox').classList.contains('open');

    const applyNewImages = () => {
        if (detailImgEl) {
            detailImgEl.src = currentSrc;
            detailImgEl.classList.remove('photo-fade-out-left', 'photo-fade-out-right');
        }
        if (isLightboxOpen) {
            resetLightboxZoom(false);
            updateLightboxContent();
            if (lightboxImgEl) {
                lightboxImgEl.classList.remove('photo-fade-out-left', 'photo-fade-out-right');
            }
        }
        isPhotoTransitioning = false;
    };

    if (animate && direction !== 0) {
        isPhotoTransitioning = true;
        const fadeClass = direction > 0 ? 'photo-fade-out-left' : 'photo-fade-out-right';
        if (detailImgEl) detailImgEl.classList.add(fadeClass);
        if (isLightboxOpen && lightboxImgEl) lightboxImgEl.classList.add(fadeClass);

        setTimeout(applyNewImages, 150);
    } else {
        applyNewImages();
    }

    const hasMultiple = currentDetailImages.length > 1;
    document.getElementById('detailPrevBtn').style.display = hasMultiple ? 'flex' : 'none';
    document.getElementById('detailNextBtn').style.display = hasMultiple ? 'flex' : 'none';

    const thumbsRow = document.getElementById('detailThumbsRow');
    if (hasMultiple) {
        thumbsRow.style.display = 'flex';
        thumbsRow.innerHTML = currentDetailImages.map((src, idx) => `
            <img src="${src}" class="detail-thumb ${idx === currentDetailImgIndex ? 'active' : ''}" onclick="selectDetailPhoto(${idx})" alt="Vista ${idx + 1}">
        `).join('');
    } else {
        thumbsRow.style.display = 'none';
        thumbsRow.innerHTML = '';
    }
}

function openImageLightbox() {
    if (!currentDetailImages.length) return;
    resetLightboxZoom(false);
    updateLightboxContent();
    document.getElementById('imageLightbox').classList.add('open');
    pushModalHistoryState('imageLightbox');
}

function closeImageLightbox() {
    closeSingleModalVisual('imageLightbox');
    popModalHistoryState('imageLightbox');
}

function closeLightboxOnBackdrop(event) {
    if (lightboxZoomState.scale > 1.02) return;
    if (event.target.id === 'imageLightbox' || event.target.id === 'lightboxStage') {
        closeImageLightbox();
    }
}

function updateLightboxContent() {
    const total = currentDetailImages.length;
    const hasMultiple = total > 1;
    document.getElementById('lightboxImg').src = currentDetailImages[currentDetailImgIndex];
    document.getElementById('lightboxCounter').textContent = `${currentDetailImgIndex + 1} / ${total}`;
    document.getElementById('lightboxPrevBtn').style.display = hasMultiple ? 'flex' : 'none';
    document.getElementById('lightboxNextBtn').style.display = hasMultiple ? 'flex' : 'none';
    const prodName = selectedDetailProduct ? selectedDetailProduct.name : '';
    document.getElementById('lightboxCaption').textContent = prodName
        ? `${prodName} • Pellizca o haz doble toque para acercar`
        : 'Pellizca o haz doble toque para acercar';
}

function selectDetailPhoto(index) {
    if (index === currentDetailImgIndex || isPhotoTransitioning) return;
    const direction = index > currentDetailImgIndex ? 1 : -1;
    currentDetailImgIndex = index;
    renderDetailGallery(direction, true);
}

function navigateDetailPhoto(delta) {
    if (currentDetailImages.length <= 1 || isPhotoTransitioning) return;
    currentDetailImgIndex = (currentDetailImgIndex + delta + currentDetailImages.length) % currentDetailImages.length;
    renderDetailGallery(delta, true);
}

function addFromDetail() {
    if (!selectedDetailProduct) return;
    const variants = getNormalizedVariants(selectedDetailProduct);
    const activeVar = (selectedDetailVariantIndex >= 0 && variants[selectedDetailVariantIndex])
        ? variants[selectedDetailVariantIndex]
        : null;
    const variantName = activeVar ? activeVar.name : '';
    const key = makeCartKey(selectedDetailProduct.id, variantName);

    const current = cart[key] || 0;
    if (current === 0) {
        addInitialQty(selectedDetailProduct.id, variantName);
    } else {
        changeQty(key, 1);
        showToast("Cantidad actualizada en tu pedido");
    }
    closeModal('detailModal');
}

// =========================================================================
// 8. PANEL DE ADMINISTRADOR, CATEGORÍAS, ESCALAS, VARIANTES, LISTA ESPECIAL Y FOTOS
// =========================================================================
function openPinModal() {
    if (isSpecialReadOnlyMode()) return;
    document.getElementById('pinInput').value = '';
    document.getElementById('pinModal').classList.add('open');
    pushModalHistoryState('pinModal');
    setTimeout(() => document.getElementById('pinInput').focus(), 100);
}

function verifyPin() {
    const entered = document.getElementById('pinInput').value.trim();
    if (entered === String(storeConfig.pin)) {
        closeSingleModalVisual('pinModal');
        const idx = modalHistoryStack.lastIndexOf('pinModal');
        if (idx !== -1) {
            modalHistoryStack[idx] = 'adminModal';
        } else {
            pushModalHistoryState('adminModal');
        }
        openAdminPanel(true);
    } else {
        showToast("❌ PIN incorrecto");
        document.getElementById('pinInput').value = '';
    }
}

function openAdminPanel(skipHistoryPush = false) {
    renderCategoryControls();
    resetProductForm();
    renderAdminList();
    renderResellerList();
    renderAdminCategoriesList();
    document.getElementById('adminModal').classList.add('open');
    if (!skipHistoryPush) {
        pushModalHistoryState('adminModal');
    }
}

function switchAdminTab(tab) {
    document.getElementById('adminTabForm').style.display = tab === 'form' ? 'block' : 'none';
    document.getElementById('adminTabList').style.display = tab === 'list' ? 'block' : 'none';
    document.getElementById('adminTabReseller').style.display = tab === 'reseller' ? 'block' : 'none';
    document.getElementById('adminTabCats').style.display = tab === 'cats' ? 'block' : 'none';
    document.getElementById('adminTabConfig').style.display = tab === 'config' ? 'block' : 'none';

    document.getElementById('tabFormBtn').classList.toggle('active', tab === 'form');
    document.getElementById('tabListBtn').classList.toggle('active', tab === 'list');
    document.getElementById('tabResellerBtn').classList.toggle('active', tab === 'reseller');
    document.getElementById('tabCatsBtn').classList.toggle('active', tab === 'cats');
    document.getElementById('tabConfigBtn').classList.toggle('active', tab === 'config');

    if (tab === 'list') renderAdminList();
    if (tab === 'reseller') renderResellerList();
    if (tab === 'cats') renderAdminCategoriesList();
}

// --- ESCALAS DE PRECIO DINÁMICAS EN EL FORMULARIO ---
function addDynamicTierRow(minQty = '', price = '') {
    const container = document.getElementById('dynamicTiersContainer');
    const row = document.createElement('div');
    row.className = 'dynamic-tier-row';
    row.innerHTML = `
        <div class="dynamic-tier-field">
            <span>A partir de (pzas)</span>
            <input type="number" class="tier-min-input" min="2" step="1" placeholder="Ej. 12" value="${minQty}">
        </div>
        <div class="dynamic-tier-field">
            <span>Precio unitario ($)</span>
            <input type="number" class="tier-price-input" min="0.5" step="0.50" placeholder="Ej. 150" value="${price}">
        </div>
        <button type="button" class="btn-remove-tier" title="Quitar escala" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(row);
}

function collectDynamicTiersFromForm() {
    const rows = document.querySelectorAll('#dynamicTiersContainer .dynamic-tier-row');
    const tiers = [];
    rows.forEach(row => {
        const minQty = parseInt(row.querySelector('.tier-min-input').value, 10);
        const price = parseFloat(row.querySelector('.tier-price-input').value);
        if (!isNaN(minQty) && minQty > 1 && !isNaN(price) && price > 0) {
            tiers.push({ minQty, price });
        }
    });
    tiers.sort((a, b) => a.minQty - b.minQty);
    return tiers;
}

// --- VARIANTES DINÁMICAS EN EL FORMULARIO (CON ESCALAS Y MÚLTIPLES FOTOS) ---
function addVariantTierRow(btnOrContainer, minQty = '', price = '') {
    const container = btnOrContainer.classList && btnOrContainer.classList.contains('variant-tiers-container')
        ? btnOrContainer
        : btnOrContainer.closest('.variant-sub-section').querySelector('.variant-tiers-container');
    if (!container) return;

    const row = document.createElement('div');
    row.className = 'dynamic-tier-row';
    row.innerHTML = `
        <div class="dynamic-tier-field">
            <span>A partir de (pzas)</span>
            <input type="number" class="var-tier-min-input" min="2" step="1" placeholder="Ej. 12" value="${minQty}">
        </div>
        <div class="dynamic-tier-field">
            <span>Precio unitario ($)</span>
            <input type="number" class="var-tier-price-input" min="0.5" step="0.50" placeholder="Ej. 180" value="${price}">
        </div>
        <button type="button" class="btn-remove-tier" title="Quitar escala" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(row);
}

function getCardVariantImages(card) {
    try {
        const arr = JSON.parse(card.dataset.variantImages || '[]');
        return Array.isArray(arr) ? arr : [];
    } catch (e) {
        return [];
    }
}

function setCardVariantImages(card, imgs) {
    const clean = Array.isArray(imgs) ? imgs.map(s => String(s || '').trim()).filter(Boolean) : [];
    card.dataset.variantImages = JSON.stringify(clean);
    renderVariantGalleryInCard(card);
}

function renderVariantGalleryInCard(card) {
    const grid = card.querySelector('.variant-gallery-grid');
    if (!grid) return;
    const imgs = getCardVariantImages(card);
    if (imgs.length === 0) {
        grid.innerHTML = `<small style="grid-column:1/-1; font-size:0.7rem; color:var(--text-muted);">Sin fotos propias (usará las fotos principales).</small>`;
        return;
    }
    grid.innerHTML = imgs.map((src, idx) => `
        <div class="variant-gallery-item">
            <img src="${src}" alt="Variante ${idx + 1}">
            <button type="button" class="variant-gallery-remove" title="Quitar foto" onclick="removeVariantImageFromCard(this, ${idx})">✕</button>
        </div>
    `).join('');
}

function removeVariantImageFromCard(btnEl, index) {
    const card = btnEl.closest('.dynamic-variant-card');
    if (!card) return;
    const imgs = getCardVariantImages(card);
    imgs.splice(index, 1);
    setCardVariantImages(card, imgs);
}

function addVariantUrlToCard(btnEl) {
    const card = btnEl.closest('.dynamic-variant-card');
    if (!card) return;
    const input = card.querySelector('.var-img-url-input');
    const url = input ? input.value.trim() : '';
    if (!url) return;
    const imgs = getCardVariantImages(card);
    imgs.push(url);
    input.value = '';
    setCardVariantImages(card, imgs);
}

async function handleVariantFileUpload(event, inputEl) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    const card = inputEl.closest('.dynamic-variant-card');
    if (!card) return;

    const imgs = getCardVariantImages(card);
    for (const file of files) {
        const compressed = await compressImageFile(file);
        imgs.push(compressed);
    }
    setCardVariantImages(card, imgs);
    event.target.value = '';
}

function addDynamicVariantRow(name = '', price = '', resellerPrice = '', desc = '', imagesInput = [], shortName = '', priceTiers = []) {
    const container = document.getElementById('dynamicVariantsContainer');
    const card = document.createElement('div');
    card.className = 'dynamic-variant-card';

    const normalizedImgs = Array.isArray(imagesInput)
        ? imagesInput.map(s => String(s || '').trim()).filter(Boolean)
        : (imagesInput ? [String(imagesInput).trim()] : []);
    card.dataset.variantImages = JSON.stringify(normalizedImgs);

    const safeName = String(name || '').replace(/"/g, '&quot;');
    const safeShort = String(shortName || '').replace(/"/g, '&quot;');
    const safeDesc = String(desc || '').replace(/"/g, '&quot;');

    card.innerHTML = `
        <div class="dynamic-variant-top">
            <div class="dynamic-tier-field">
                <span>Nombre completo variante</span>
                <input type="text" class="var-name-input" placeholder="Ej. Estampado Frente 30x35 cm" value="${safeName}">
            </div>
            <div class="dynamic-tier-field">
                <span>Precio público ($)</span>
                <input type="number" class="var-price-input" min="0.5" step="0.50" placeholder="Ej. 210" value="${price}">
            </div>
            <div class="dynamic-tier-field">
                <span>Precio aliado ($)</span>
                <input type="number" class="var-reseller-input" min="0.5" step="0.50" placeholder="Opcional" value="${resellerPrice}">
            </div>
            <button type="button" class="btn-remove-tier" title="Quitar variante" onclick="this.closest('.dynamic-variant-card').remove()">✕</button>
        </div>
        <div class="form-row">
            <div class="dynamic-tier-field">
                <span>Texto corto en el botón (opcional)</span>
                <input type="text" class="var-short-name-input" placeholder="Ej. 30x35 cm" value="${safeShort}">
            </div>
            <div class="dynamic-tier-field">
                <span>Descripción de la variante (opcional)</span>
                <input type="text" class="var-desc-input" placeholder="Ej. Acabado mate, frente amplio" value="${safeDesc}">
            </div>
        </div>
        <div class="variant-sub-section">
            <div class="variant-sub-title">💰 Escalas por volumen de esta variante (opcional)</div>
            <div class="variant-tiers-container"></div>
            <button type="button" class="btn-add-tier" onclick="addVariantTierRow(this)">+ Agregar escala a esta variante</button>
        </div>
        <div class="variant-sub-section">
            <div class="variant-sub-title">📷 Fotos exclusivas de esta variante</div>
            <div class="dynamic-variant-img-row">
                <input type="text" class="form-control var-img-url-input" placeholder="Pega URL de foto y pulsa + Agregar" style="flex:1; min-width:150px;">
                <button type="button" class="btn-small-add" onclick="addVariantUrlToCard(this)">+ Agregar</button>
                <label class="btn-variant-upload">
                    📷 Subir fotos
                    <input type="file" accept="image/*" multiple style="display:none;" onchange="handleVariantFileUpload(event, this)">
                </label>
            </div>
            <div class="variant-gallery-grid"></div>
        </div>
    `;
    container.appendChild(card);

    if (Array.isArray(priceTiers) && priceTiers.length > 0) {
        const tierContainer = card.querySelector('.variant-tiers-container');
        priceTiers.forEach(t => addVariantTierRow(tierContainer, t.minQty, t.price));
    }
    renderVariantGalleryInCard(card);
}

function collectDynamicVariantsFromForm() {
    const cards = document.querySelectorAll('#dynamicVariantsContainer .dynamic-variant-card');
    const variants = [];
    cards.forEach(card => {
        const name = card.querySelector('.var-name-input').value.trim();
        const shortName = card.querySelector('.var-short-name-input').value.trim();
        const price = parseFloat(card.querySelector('.var-price-input').value);
        const resellerRaw = card.querySelector('.var-reseller-input').value.trim();
        const resellerNum = resellerRaw === '' ? null : parseFloat(resellerRaw);
        const desc = card.querySelector('.var-desc-input').value.trim();

        const imgs = getCardVariantImages(card);
        const pendingUrl = card.querySelector('.var-img-url-input').value.trim();
        if (pendingUrl && !imgs.includes(pendingUrl)) {
            imgs.push(pendingUrl);
        }

        const priceTiers = [];
        card.querySelectorAll('.variant-tiers-container .dynamic-tier-row').forEach(row => {
            const minQty = parseInt(row.querySelector('.var-tier-min-input').value, 10);
            const tPrice = parseFloat(row.querySelector('.var-tier-price-input').value);
            if (!isNaN(minQty) && minQty > 1 && !isNaN(tPrice) && tPrice > 0) {
                priceTiers.push({ minQty, price: tPrice });
            }
        });
        priceTiers.sort((a, b) => a.minQty - b.minQty);

        if (name && !isNaN(price) && price > 0) {
            variants.push({
                name,
                shortName,
                price,
                priceTiers,
                resellerPrice: (resellerNum !== null && !isNaN(resellerNum) && resellerNum > 0) ? resellerNum : null,
                desc,
                images: imgs,
                image: imgs[0] || ''
            });
        }
    });
    return variants;
}

// --- PESTAÑA LISTA ESPECIAL / CONSULTA ---
function getFilteredResellerProducts() {
    const searchEl = document.getElementById('resellerSearch');
    const catEl = document.getElementById('resellerCatFilter');
    const query = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const catFilter = catEl ? catEl.value : 'Todos';

    return products.filter(p => {
        const matchName = p.name.toLowerCase().includes(query);
        const matchCat = catFilter === 'Todos' || p.category === catFilter;
        return matchName && matchCat;
    });
}

function renderResellerList() {
    const list = document.getElementById('adminResellerList');
    if (!list) return;

    const filtered = getFilteredResellerProducts();
    if (filtered.length === 0) {
        list.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:15px;">Sin productos.</p>`;
        return;
    }

    list.innerHTML = filtered.map(p => {
        const imgs = getProductImages(p);
        const cover = imgs[0] || 'https://via.placeholder.com/160';
        const resellerVal = (p.resellerPrice !== undefined && p.resellerPrice !== null && Number(p.resellerPrice) > 0)
            ? Number(p.resellerPrice)
            : '';
        const variants = getNormalizedVariants(p);
        const varSummary = variants.length > 0
            ? `<div class="reseller-card-ref">${variants.map(v => `${v.shortName || v.name}: <strong>$${(v.resellerPrice !== null ? v.resellerPrice : v.price).toFixed(2)}</strong>`).join(' • ')}</div>`
            : '';

        return `
        <div class="reseller-card">
            <img src="${cover}" alt="${p.name}" class="reseller-card-img">
            <div class="reseller-card-body">
                <div class="reseller-card-cat">${p.category}</div>
                <div class="reseller-card-title">${p.name}</div>
                <div class="reseller-card-ref">Precio base público: <strong>$${Number(p.price).toFixed(2)}</strong></div>
                ${varSummary}
                <div class="reseller-input-row">
                    <input type="number" id="reseller_input_${p.id}" class="form-control reseller-price-input" step="0.50" min="0" placeholder="$ Especial" value="${resellerVal}" onkeyup="if(event.key==='Enter') saveResellerPrice('${p.id}')">
                    <button type="button" class="btn-save-reseller" onclick="saveResellerPrice('${p.id}')">Guardar</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

async function saveResellerPrice(prodId) {
    const prod = products.find(p => p.id === prodId);
    const inputEl = document.getElementById(`reseller_input_${prodId}`);
    if (!prod || !inputEl) return;

    const raw = inputEl.value.trim();
    const numericVal = raw === '' ? null : parseFloat(raw);

    if (raw !== '' && (isNaN(numericVal) || numericVal <= 0)) {
        showToast("Ingresa un precio válido mayor a 0");
        return;
    }

    prod.resellerPrice = numericVal;

    try {
        if (isFirebaseConfigured()) {
            const { id, ...prodWithoutId } = prod;
            await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products/${prodId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(prodWithoutId)
            });
            await writeCatalogToIDB({
                config: storeConfig,
                categories,
                products,
                updatedAt: Date.now()
            });
        } else {
            localStorage.setItem('cn_local_products', JSON.stringify(products));
        }
        showToast(numericVal ? `✅ Tarifa especial guardada ($${numericVal.toFixed(2)})` : "✅ Tarifa especial eliminada");
    } catch (err) {
        console.error(err);
        showToast("❌ Error al guardar tarifa especial");
    }
}

function shareResellerListWhatsApp() {
    const filtered = getFilteredResellerProducts();
    const withResellerPrice = filtered.filter(p => Number(p.resellerPrice) > 0 || getNormalizedVariants(p).some(v => v.resellerPrice !== null));
    const listToShare = withResellerPrice.length > 0 ? withResellerPrice : filtered;

    if (listToShare.length === 0) {
        showToast("No hay productos para compartir");
        return;
    }

    let text = `✨ *Creaciones Nora — Lista Especial* ✨\n`;
    text += `Consulta de precios preferenciales:\n\n`;

    listToShare.forEach(p => {
        const specialPrice = Number(p.resellerPrice) > 0 ? Number(p.resellerPrice) : Number(p.price);
        text += `• *${p.name}*: $${specialPrice.toFixed(2)} c/u\n`;
        const variants = getNormalizedVariants(p);
        variants.forEach(v => {
            const vPrice = v.resellerPrice !== null ? v.resellerPrice : v.price;
            text += `   - ${v.name}: $${vPrice.toFixed(2)} c/u\n`;
        });
    });

    text += `\n🔗 Ver lista en línea (solo lectura):\n${getSpecialViewerLink()}`;

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
}

// --- GESTIÓN DE CATEGORÍAS (CREAR, EDITAR, ELIMINAR) ---
async function persistCategories() {
    if (isFirebaseConfigured()) {
        await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/categories.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(categories)
        });
        await writeCatalogToIDB({
            config: storeConfig,
            categories,
            products,
            updatedAt: Date.now()
        });
    } else {
        localStorage.setItem('cn_local_categories', JSON.stringify(categories));
    }
    renderCategoryControls();
    renderCatalog();
    renderAdminCategoriesList();
}

async function addNewCategory() {
    const input = document.getElementById('newCategoryInput');
    const name = input.value.trim();
    if (!name) {
        showToast("Escribe el nombre de la categoría");
        return;
    }
    if (categories.some(c => c.toLowerCase() === name.toLowerCase())) {
        showToast("Esa categoría ya existe");
        return;
    }

    categories.push(name);
    input.value = '';
    try {
        await persistCategories();
        showToast("✅ Categoría creada");
    } catch (err) {
        showToast("Error al guardar categoría");
    }
}

async function renameCategory(index) {
    const oldName = categories[index];
    const newNameInput = prompt("Editar nombre de la categoría:", oldName);
    if (newNameInput === null) return;
    const newName = newNameInput.trim();
    if (!newName || newName === oldName) return;

    if (categories.some((c, i) => i !== index && c.toLowerCase() === newName.toLowerCase())) {
        showToast("Ya existe otra categoría con ese nombre");
        return;
    }

    categories[index] = newName;
    if (currentCategory === oldName) currentCategory = newName;

    try {
        const affectedProducts = products.filter(p => p.category === oldName);
        for (const prod of affectedProducts) {
            prod.category = newName;
            if (isFirebaseConfigured()) {
                const { id, ...prodWithoutId } = prod;
                await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products/${id}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(prodWithoutId)
                });
            }
        }
        if (!isFirebaseConfigured()) {
            localStorage.setItem('cn_local_products', JSON.stringify(products));
        }

        await persistCategories();
        renderAdminList();
        renderResellerList();
        showToast("✅ Categoría actualizada");
    } catch (err) {
        console.error(err);
        showToast("Error al actualizar categoría");
    }
}

async function deleteCategory(index) {
    const catName = categories[index];
    if (categories.length <= 1) {
        showToast("Debe existir al menos una categoría");
        return;
    }
    const usedCount = products.filter(p => p.category === catName).length;
    const msg = usedCount > 0
        ? `La categoría "${catName}" tiene ${usedCount} producto(s). Si la eliminas, se moverán a "${categories.find((_, i) => i !== index)}". ¿Continuar?`
        : `¿Eliminar la categoría "${catName}"?`;

    if (!confirm(msg)) return;

    const fallbackCat = categories.find((_, i) => i !== index);
    categories.splice(index, 1);
    if (currentCategory === catName) currentCategory = 'Todos';

    try {
        const affectedProducts = products.filter(p => p.category === catName);
        for (const prod of affectedProducts) {
            prod.category = fallbackCat;
            if (isFirebaseConfigured()) {
                const { id, ...prodWithoutId } = prod;
                await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products/${id}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(prodWithoutId)
                });
            }
        }
        if (!isFirebaseConfigured()) {
            localStorage.setItem('cn_local_products', JSON.stringify(products));
        }

        await persistCategories();
        renderAdminList();
        renderResellerList();
        showToast("🗑️ Categoría eliminada");
    } catch (err) {
        showToast("Error al eliminar categoría");
    }
}

function renderAdminCategoriesList() {
    const list = document.getElementById('adminCategoriesList');
    if (!list) return;

    list.innerHTML = categories.map((cat, idx) => {
        const count = products.filter(p => p.category === cat).length;
        return `
        <div class="cat-manage-row">
            <div class="cat-manage-info">
                <div class="cat-manage-name">${cat}</div>
                <div class="cat-manage-count">${count} ${count === 1 ? 'producto' : 'productos'}</div>
            </div>
            <div class="admin-actions">
                <button type="button" class="icon-btn" style="background:#e9ecef;" onclick="renameCategory(${idx})" title="Editar nombre">✏️</button>
                <button type="button" class="icon-btn" style="background:#f8d7da; color:#842029;" onclick="deleteCategory(${idx})" title="Eliminar categoría">🗑️</button>
            </div>
        </div>`;
    }).join('');
}

// --- IMÁGENES, ARRASTRAR Y SOLTAR (DRAG & DROP) Y CRUD DE PRODUCTOS ---
function compressImageFile(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const maxSize = 600;
                let width = img.width;
                let height = img.height;

                if (width > height && width > maxSize) {
                    height *= maxSize / width;
                    width = maxSize;
                } else if (height > maxSize) {
                    width *= maxSize / height;
                    height = maxSize;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                resolve(canvas.toDataURL('image/jpeg', 0.78));
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleMultipleImagesUpload(event) {
    const files = Array.from(event.target.files);
    if (!files.length) return;

    for (const file of files) {
        const compressedBase64 = await compressImageFile(file);
        editingProductImages.push(compressedBase64);
    }
    event.target.value = '';
    renderAdminGallery();
}

function addUrlToGallery() {
    const urlInput = document.getElementById('prodImgUrl');
    const url = urlInput.value.trim();
    if (!url) return;

    editingProductImages.push(url);
    urlInput.value = '';
    renderAdminGallery();
}

function removeAdminImage(index) {
    editingProductImages.splice(index, 1);
    renderAdminGallery();
}

function setAdminCoverImage(index) {
    if (index <= 0 || index >= editingProductImages.length) return;
    const [selected] = editingProductImages.splice(index, 1);
    editingProductImages.unshift(selected);
    renderAdminGallery();
}

function moveAdminImage(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= editingProductImages.length || fromIndex === toIndex) return;
    const [moved] = editingProductImages.splice(fromIndex, 1);
    editingProductImages.splice(toIndex, 0, moved);
    renderAdminGallery();
}

function handleAdminImgDragStart(event, index) {
    draggedAdminImgIndex = index;
    event.currentTarget.classList.add('dragging');
    if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
    }
}

function handleAdminImgDragOver(event) {
    event.preventDefault();
    if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
    }
    event.currentTarget.classList.add('drag-over');
}

function handleAdminImgDragLeave(event) {
    event.currentTarget.classList.remove('drag-over');
}

function handleAdminImgDrop(event, targetIndex) {
    event.preventDefault();
    event.currentTarget.classList.remove('drag-over');
    if (draggedAdminImgIndex !== null && draggedAdminImgIndex !== targetIndex) {
        moveAdminImage(draggedAdminImgIndex, targetIndex);
    }
    draggedAdminImgIndex = null;
}

function handleAdminImgDragEnd(event) {
    event.currentTarget.classList.remove('dragging');
    document.querySelectorAll('.admin-thumb-item').forEach(el => el.classList.remove('drag-over'));
    draggedAdminImgIndex = null;
}

function renderAdminGallery() {
    const container = document.getElementById('adminGalleryContainer');
    const emptyMsg = document.getElementById('adminGalleryEmpty');
    const hintMsg = document.getElementById('adminGalleryHint');

    if (editingProductImages.length === 0) {
        container.innerHTML = '';
        emptyMsg.style.display = 'block';
        if (hintMsg) hintMsg.style.display = 'none';
        return;
    }

    emptyMsg.style.display = 'none';
    if (hintMsg) hintMsg.style.display = editingProductImages.length > 1 ? 'block' : 'none';

    container.innerHTML = editingProductImages.map((src, idx) => `
        <div class="admin-thumb-item ${idx === 0 ? 'is-cover' : ''}"
             draggable="true"
             ondragstart="handleAdminImgDragStart(event, ${idx})"
             ondragover="handleAdminImgDragOver(event)"
             ondragleave="handleAdminImgDragLeave(event)"
             ondrop="handleAdminImgDrop(event, ${idx})"
             ondragend="handleAdminImgDragEnd(event)">
            <span class="admin-thumb-order">#${idx + 1}</span>
            <img src="${src}" alt="Foto ${idx + 1}">
            <button type="button" class="admin-thumb-remove" title="Quitar foto" onclick="removeAdminImage(${idx})">✕</button>
            <div class="admin-thumb-bottom-bar">
                <button type="button" class="admin-thumb-move-btn" title="Mover a la izquierda" onclick="moveAdminImage(${idx}, ${idx - 1})" ${idx === 0 ? 'disabled' : ''}>◀</button>
                <button type="button" class="admin-thumb-cover-btn" onclick="setAdminCoverImage(${idx})">
                    ${idx === 0 ? '★ Portada' : 'Portada'}
                </button>
                <button type="button" class="admin-thumb-move-btn" title="Mover a la derecha" onclick="moveAdminImage(${idx}, ${idx + 1})" ${idx === editingProductImages.length - 1 ? 'disabled' : ''}>▶</button>
            </div>
        </div>
    `).join('');
}

async function saveProduct() {
    const id = document.getElementById('editProdId').value;
    const name = document.getElementById('prodName').value.trim();
    const category = document.getElementById('prodCat').value;
    const minQtyRaw = parseInt(document.getElementById('prodMinQty').value, 10);
    const minQty = (!isNaN(minQtyRaw) && minQtyRaw >= 1) ? minQtyRaw : 1;

    const price = parseFloat(document.getElementById('prodPrice').value);
    const priceTiers = collectDynamicTiersFromForm();
    const baseVariantLabel = document.getElementById('prodBaseVariantLabel').value.trim();
    const variants = collectDynamicVariantsFromForm();

    const desc = document.getElementById('prodDesc').value.trim();
    const videoUrl = extractFirstUrlFromText(document.getElementById('prodVideoUrl').value);
    const pendingUrl = document.getElementById('prodImgUrl').value.trim();
    const available = document.getElementById('prodAvailable').checked;
    const featured = document.getElementById('prodFeatured').checked;

    if (!name || isNaN(price) || price <= 0) {
        showToast("Completa nombre y precio base");
        return;
    }

    if (pendingUrl) {
        editingProductImages.push(pendingUrl);
        document.getElementById('prodImgUrl').value = '';
    }

    const existingProd = id ? products.find(p => p.id === id) : null;
    const productData = {
        name,
        category,
        minQty,
        price,
        priceTiers,
        baseVariantLabel,
        variants,
        desc,
        videoUrl,
        images: [...editingProductImages],
        image: editingProductImages[0] || "",
        available,
        featured
    };
    if (existingProd && existingProd.resellerPrice !== undefined) {
        productData.resellerPrice = existingProd.resellerPrice;
    }

    const btn = document.getElementById('saveProdBtn');
    btn.disabled = true;
    btn.textContent = "Guardando...";

    try {
        if (isFirebaseConfigured()) {
            if (id) {
                await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products/${id}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(productData)
                });
            } else {
                await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products.json`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(productData)
                });
            }
            await loadDataFromFirebase();
        } else {
            if (id) {
                const idx = products.findIndex(p => p.id === id);
                if (idx > -1) products[idx] = { id, ...productData };
            } else {
                products.unshift({ id: 'local_' + Date.now(), ...productData });
            }
            localStorage.setItem('cn_local_products', JSON.stringify(products));
            renderCatalog();
        }

        updateCartUI();
        showToast(id ? "✅ Producto actualizado" : "✅ Producto agregado");
        resetProductForm();
        renderAdminList();
        renderResellerList();
    } catch (err) {
        console.error(err);
        showToast("❌ Error al guardar");
    } finally {
        btn.disabled = false;
        btn.textContent = "Guardar Producto";
    }
}

function editProduct(id) {
    const prod = products.find(p => p.id === id);
    if (!prod) return;

    switchAdminTab('form');
    document.getElementById('editProdId').value = prod.id;
    document.getElementById('prodName').value = prod.name;
    if (!categories.includes(prod.category)) {
        categories.push(prod.category);
        renderCategoryControls();
    }
    document.getElementById('prodCat').value = prod.category;
    document.getElementById('prodMinQty').value = getProductMinQty(prod);

    document.getElementById('prodPrice').value = prod.price || '';
    document.getElementById('prodBaseVariantLabel').value = prod.baseVariantLabel || '';

    const container = document.getElementById('dynamicTiersContainer');
    container.innerHTML = '';
    const existingTiers = getNormalizedProductTiers(prod);
    existingTiers.forEach(t => addDynamicTierRow(t.minQty, t.price));

    const varContainer = document.getElementById('dynamicVariantsContainer');
    varContainer.innerHTML = '';
    const existingVariants = getNormalizedVariants(prod);
    existingVariants.forEach(v => addDynamicVariantRow(
        v.name,
        v.price,
        v.resellerPrice || '',
        v.desc || '',
        v.images,
        v.shortName || '',
        v.priceTiers || []
    ));

    document.getElementById('prodDesc').value = prod.desc || '';
    document.getElementById('prodVideoUrl').value = prod.videoUrl || '';
    document.getElementById('prodAvailable').checked = prod.available !== false;
    document.getElementById('prodFeatured').checked = prod.featured === true;
    document.getElementById('prodImgUrl').value = '';

    editingProductImages = [...getProductImages(prod)];
    renderAdminGallery();

    document.getElementById('saveProdBtn').textContent = "Actualizar Producto";
    document.getElementById('cancelEditBtn').style.display = "inline-flex";
}

function resetProductForm() {
    document.getElementById('editProdId').value = '';
    document.getElementById('prodName').value = '';
    document.getElementById('prodMinQty').value = '1';
    document.getElementById('prodPrice').value = '';
    document.getElementById('prodBaseVariantLabel').value = '';
    document.getElementById('dynamicTiersContainer').innerHTML = '';
    document.getElementById('dynamicVariantsContainer').innerHTML = '';
    document.getElementById('prodDesc').value = '';
    document.getElementById('prodVideoUrl').value = '';
    document.getElementById('prodFile').value = '';
    document.getElementById('prodImgUrl').value = '';
    document.getElementById('prodAvailable').checked = true;
    document.getElementById('prodFeatured').checked = false;
    editingProductImages = [];
    renderAdminGallery();
    document.getElementById('saveProdBtn').textContent = "Guardar Producto";
    document.getElementById('cancelEditBtn').style.display = "none";
}

async function deleteProduct(id) {
    if (!confirm("¿Seguro que deseas eliminar este producto del catálogo?")) return;

    try {
        if (isFirebaseConfigured()) {
            await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/products/${id}.json`, {
                method: 'DELETE'
            });
            await loadDataFromFirebase();
        } else {
            products = products.filter(p => p.id !== id);
            localStorage.setItem('cn_local_products', JSON.stringify(products));
            renderCatalog();
        }
        renderAdminList();
        renderResellerList();
        showToast("🗑️ Producto eliminado");
    } catch (err) {
        showToast("Error al eliminar");
    }
}

function renderAdminList() {
    document.getElementById('adminCount').textContent = products.length;
    const query = document.getElementById('adminSearch').value.toLowerCase().trim();
    const catFilterEl = document.getElementById('adminCatFilter');
    const catFilter = catFilterEl ? catFilterEl.value : 'Todos';
    const list = document.getElementById('adminProductsList');

    const filtered = products.filter(p => {
        const matchName = p.name.toLowerCase().includes(query);
        const matchCat = catFilter === 'Todos' || p.category === catFilter;
        return matchName && matchCat;
    });

    if (filtered.length === 0) {
        list.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:15px;">Sin productos.</p>`;
        return;
    }

    list.innerHTML = filtered.map(p => {
        const imgs = getProductImages(p);
        const cover = imgs[0] || 'https://via.placeholder.com/100';
        const minQ = getProductMinQty(p);
        const lowest = getLowestTierPrice(p);
        const hasVideo = Boolean(p.videoUrl && p.videoUrl.trim() !== '');
        const varCount = getNormalizedVariants(p).length;
        const priceInfo = lowest < Number(p.price)
            ? `$${Number(p.price).toFixed(2)} a $${lowest.toFixed(2)}`
            : `$${Number(p.price).toFixed(2)}`;

        return `
        <div class="admin-product-row">
            <img src="${cover}" alt="">
            <div class="admin-product-meta">
                <h4>${p.featured ? '★ ' : ''}${p.name}</h4>
                <p>${p.category} • ${priceInfo} • Mín. ${minQ} pza${minQ > 1 ? 's' : ''}${varCount > 0 ? ` • ${varCount} var.` : ''}${hasVideo ? ' • 🎬 Video' : ''} ${p.available === false ? '(Agotado)' : ''}</p>
            </div>
            <div class="admin-actions">
                <button class="icon-btn" style="background:#e9ecef;" onclick="editProduct('${p.id}')">✏️</button>
                <button class="icon-btn" style="background:#f8d7da; color:#842029;" onclick="deleteProduct('${p.id}')">🗑️</button>
            </div>
        </div>
    `}).join('');
}

async function saveSettings() {
    const whatsapp = document.getElementById('cfgWhatsapp').value.trim();
    const subtitle = document.getElementById('cfgSubtitle').value.trim();
    const pin = document.getElementById('cfgPin').value.trim();

    if (!whatsapp || !pin) {
        showToast("WhatsApp y PIN son obligatorios");
        return;
    }

    storeConfig = { whatsapp, subtitle, pin };
    applyStoreConfig();

    try {
        if (isFirebaseConfigured()) {
            await fetch(`${FIREBASE_DB_URL}/${DB_NODE}/config.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(storeConfig)
            });
            await writeCatalogToIDB({
                config: storeConfig,
                categories,
                products,
                updatedAt: Date.now()
            });
        } else {
            localStorage.setItem('cn_local_config', JSON.stringify(storeConfig));
        }
        showToast("✅ Configuración guardada");
    } catch (err) {
        showToast("Error al guardar configuración");
    }
}

// =========================================================================
// 9. UTILIDADES DE MODALES
// =========================================================================
function closeModal(id) {
    closeSingleModalVisual(id);
    popModalHistoryState(id);
}

function closeModalOnBackdrop(event, id) {
    if (event.target.id === id) {
        closeModal(id);
    }
}
