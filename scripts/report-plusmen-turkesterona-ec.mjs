import mongoose from 'mongoose';

const product = 'turkesterone_ec';
const qaPhone = '5515998038637';
const confirmedStatuses = ['confirmed', 'processing', 'shipped', 'delivered'];
const dateArg = process.argv.at(-1);
const start = new Date(dateArg);
const end = new Date();
if (!dateArg || !Number.isFinite(+start) || start >= end || !process.env.MONGODB_URI) {
    process.stderr.write('Informe MONGODB_URI e uma data inicial ISO anterior à data atual.\n');
    process.exit(1);
}

const eventAccepted = (response, timestamp) => Boolean(timestamp) && Number(response?.events_received) > 0;
const safeMetaId = (value) => /^\d{8,30}$/.test(String(value || '')) ? String(value) : null;
const isQa = (value) => String(value || '').replace(/\D/g, '') === qaPhone;
const qaSource = /^(?:qa|teste|test)(?:[_-]|$)/i;
const adIdForVisit = (visit) => safeMetaId(visit.adId)
    || (visit.tracking?.utm_source === 'meta' ? safeMetaId(visit.tracking.utm_content) : null);
const makeAdRow = (adId) => ({ adId, preleads: 0, linkedInbound: 0, confirmedOrders: 0, acceptedPurchase: 0 });

const client = new mongoose.mongo.MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 2, serverSelectionTimeoutMS: 5000
});
try {
    await client.connect();
    const db = client.db();
    const range = { $gte: start, $lt: end };
    const visits = await db.collection('vslvisits').find({
        country: 'EC', productKey: product, lastClickAt: range
    }, {
        projection: {
            visitorKey: 1, customerPhone: 1, attributionClaimedAt: 1, adId: 1,
            'tracking.utm_source': 1, 'tracking.utm_content': 1,
            metaInitiateCheckoutOccurredAt: 1, metaInitiateCheckoutSentAt: 1,
            metaInitiateCheckoutAcceptedAt: 1, 'metaInitiateCheckoutResponse.events_received': 1
        }
    }).toArray();
    const visitByKey = new Map();
    const byAd = new Map();
    const byDataset = new Map();
    const totals = {
        excludedQaVisits: 0, preleads: 0, linkedInbound: 0, awaitingOrUnlinked: 0,
        pageViews: null, recordedCheckoutStarts: 0, acceptedCheckout: 0,
        confirmedOrders: 0, acceptedPurchase: 0, observedValueUsd: 0
    };
    const adRow = (id) => {
        if (!byAd.has(id)) byAd.set(id, makeAdRow(id));
        return byAd.get(id);
    };
    for (const visit of visits) {
        if (isQa(visit.customerPhone) || qaSource.test(visit.tracking?.utm_source || '')) {
            totals.excludedQaVisits += 1;
            continue;
        }
        visitByKey.set(visit.visitorKey, visit);
        const ad = adRow(adIdForVisit(visit));
        const linked = Boolean(visit.attributionClaimedAt && visit.customerPhone);
        ad.preleads += 1;
        totals.preleads += 1;
        if (linked) {
            ad.linkedInbound += 1;
            totals.linkedInbound += 1;
        }
        if (visit.metaInitiateCheckoutOccurredAt) totals.recordedCheckoutStarts += 1;
        if (eventAccepted(visit.metaInitiateCheckoutResponse, visit.metaInitiateCheckoutAcceptedAt || visit.metaInitiateCheckoutSentAt)) {
            totals.acceptedCheckout += 1;
        }
    }
    totals.awaitingOrUnlinked = totals.preleads - totals.linkedInbound;

    const orders = db.collection('orders').find({
        country: 'EC', 'tracking.productKey': product, confirmedAt: range,
        status: { $in: confirmedStatuses }, integration: null
    }, {
        projection: {
            'customer.phone': 1, currency: 1, total: 1,
            'tracking.attributionVisitorKey': 1, 'tracking.attributionCorrelationStatus': 1,
            'tracking.metaPurchaseDatasetId': 1, 'tracking.metaPurchaseSentAt': 1,
            'tracking.metaPurchaseResponse.events_received': 1
        }
    });
    for await (const order of orders) {
        if (isQa(order.customer?.phone)) continue;
        const tracking = order.tracking || {};
        const visit = visitByKey.get(tracking.attributionVisitorKey);
        const linked = Boolean(visit?.attributionClaimedAt && visit.customerPhone);
        const attributedAd = linked && ['CLAIMED', 'VERIFIED'].includes(tracking.attributionCorrelationStatus)
            ? adIdForVisit(visit) : null;
        const ad = adRow(attributedAd);
        ad.confirmedOrders += 1;
        totals.confirmedOrders += 1;
        if (order.currency === 'USD' && Number.isFinite(order.total)) totals.observedValueUsd += order.total;
        if (eventAccepted(tracking.metaPurchaseResponse, tracking.metaPurchaseSentAt)) {
            const dataset = safeMetaId(tracking.metaPurchaseDatasetId);
            ad.acceptedPurchase += 1;
            totals.acceptedPurchase += 1;
            byDataset.set(dataset, (byDataset.get(dataset) || 0) + 1);
        }
    }
    totals.observedValueUsd = Math.round(totals.observedValueUsd * 100) / 100;
    console.log(JSON.stringify({
        product, start, end, totals,
        byAd: [...byAd.values()],
        purchaseReceiptsByDataset: [...byDataset].map(([datasetId, accepted]) => ({ datasetId, accepted }))
    }, null, 2));
} catch (error) {
    process.stderr.write(`Consulta interrompida (${error.name}).\n`);
    process.exitCode = 1;
} finally {
    await client.close();
}
