// GET /api/market?symbol=XAU/USD&interval=15min[&size=5000][&end=2026-12-01 00:00:00]
// Butuh environment variable: TWELVE_DATA_API_KEY
const SYMBOLS = ['XAU/USD', 'BTC/USD'];
const INTERVALS = ['1min', '5min', '15min', '30min', '1h', '4h', '1day'];

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=20');
  const fail = (code, error) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(code).json({ success: false, error });
  };
  const { symbol, interval, size, end } = req.query;
  if (!SYMBOLS.includes(symbol) || !INTERVALS.includes(interval))
    return fail(400, 'Instrumen atau timeframe tidak didukung');
  const outputsize = size === undefined ? 1500 : Number(size);
  if (!Number.isInteger(outputsize) || outputsize < 1 || outputsize > 5000)
    return fail(400, 'size harus 1 sampai 5000');
  if (end !== undefined && !/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}:\d{2})?$/.test(end))
    return fail(400, 'Format end tidak valid');
  const key = process.env.TWELVE_DATA_API_KEY;
  if (!key) return fail(500, 'TWELVE_DATA_API_KEY belum diisi di hosting');

  const params = { symbol, interval, outputsize: String(outputsize), timezone: 'UTC', apikey: key };
  if (end) params.end_date = end;
  const url = 'https://api.twelvedata.com/time_series?' + new URLSearchParams(params);
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    if (!r.ok || data.status === 'error' || !Array.isArray(data.values))
      return fail(502, data.message || 'Data dari Twelve Data tidak valid');
    return res.status(200).json({ success: true, data: { values: data.values } });
  } catch (e) {
    return fail(502, 'Gagal menghubungi Twelve Data');
  }
};
