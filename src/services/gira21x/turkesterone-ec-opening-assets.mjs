const sharedUploads = '/opt/vitalismen-automacao/shared/media/uploads';

export const TURKESTERONE_HYBRID_MEDIA = Object.freeze([
    Object.freeze({
        key: 'intro',
        kind: 'audio',
        file: sharedUploads + '/gira21x-hibrido-ec-01-b1de15e58aab.ogg',
        sha256: 'b1de15e58aabb9f7f44c7cb134c77f45f992fe89681ab60f1c61a5ce3a5eb061',
        voiceNote: Object.freeze({
            seconds: 24,
            waveformBase64: 'ZDg3GiNANjMyCDU4FQc9LjVBLhkTFi0oHhJFJVQyLCAdKRZNHiUgMCI3JhgGLjAzNyk5KiAPKDUbCEsqPSAoBQ=='
        })
    }),
    Object.freeze({
        key: 'kits',
        kind: 'image',
        file: sharedUploads + '/gira21x-hibrido-ec-kits-4aab2d27a73b.png',
        sha256: '4aab2d27a73ba6bba5a6a180547125862a218876093aa0afeffe1d1d33d080ef'
    }),
    Object.freeze({
        key: 'delivery',
        kind: 'audio',
        file: sharedUploads + '/gira21x-hibrido-ec-02-87a79f3f0820.ogg',
        sha256: '87a79f3f08206c30dc470ab36384b5439e221165fe0ed4059b75d09ab4cdf5a6',
        voiceNote: Object.freeze({
            seconds: 66,
            waveformBase64: 'ZDU/M1JIIUlKNSBYSzUoTTc0Izs2ORBbQDk5MUYsNy5aKklNIUZFTTUyOzAnQz08OThILEFaMTYiNklCLU5FLw=='
        })
    })
]);

export const TURKESTERONE_HYBRID_KIT_MESSAGE = `*Kits GIRA21X Híbrido · Ecuador*

*1 frasco de Turkesterone + programa digital GIRA21X*
Al recibir, en efectivo: US$ 49,99
Pagando en línea: *US$ 44,99*

*3 frascos de Turkesterone + programa digital GIRA21X*
Al recibir, en efectivo: US$ 109,99
Pagando en línea: *US$ 98,99*

*6 frascos de Turkesterone + programa digital GIRA21X*
Al recibir, en efectivo: US$ 189,99
Pagando en línea: *US$ 170,99*

Los precios en línea ya incluyen el diez por ciento adicional sobre la promoción.
¿Qué kit prefiere? Responda *1*, *3* o *6* y le ayudo a elegir la forma de entrega y de pago.`;
