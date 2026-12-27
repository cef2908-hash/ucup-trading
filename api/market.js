// GET /api/market?symbol=XAU/USD&interval=15min
// Butuh environment variable: TWELVE_DATA_API_KEY
const SYMBOLS = ['XAU/USD', 'BTC/USD'];
const INTERVALS = ['1min', '5min', '15min', '30min', '1h', '4h', '1day'];

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=20');
  const fail = (code, error) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(code).json({ success: false, error });
  };
  const { symbol, interval } = req.query;
  if (!SYMBOLS.includes(symbol) || !INTERVALS.includes(interval))
    return fail(400, 'Instrumen atau timeframe tidak didukung');
  const key = process.env.TWELVE_DATA_API_KEY;
  if (!key) return fail(500, 'TWELVE_DATA_API_KEY belum diisi di hosting');

  const url = 'https://api.twelvedata.com/time_series?' + new URLSearchParams({
    symbol, interval, outputsize: '1500', timezone: 'UTC', apikey: key
  });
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
