import cors from 'cors';

export const TURKESTERONE_EC_PUBLIC_ORIGIN_V277 = 'https://plusmen.shop';

const plusmenVslEntryCors = cors({
    origin: TURKESTERONE_EC_PUBLIC_ORIGIN_V277,
    methods: ['POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    maxAge: 600
});

export const turkesteroneVslEntryCorsV277 = (req, res, next) => {
    const origin = req.get?.('Origin') || req.headers?.origin || '';
    if (origin !== TURKESTERONE_EC_PUBLIC_ORIGIN_V277) return next();
    return plusmenVslEntryCors(req, res, next);
};
