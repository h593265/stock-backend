const express = require('express')
const cors = require('cors')
const YahooFinance = require("yahoo-finance2").default

const app = express()
const port = 3000

// Middleware
app.use(cors())
app.use(express.json())
const yahooFinance = new YahooFinance();

// Stock data routes - Light data for lists
app.get('/api/stocks', async (req, res) => {
  const { category, asset } = req.query
  
  try {
    let symbols = [];
    
    // Handle trending stocks
    if (category === 'trending') {
      try {
        const trending = await yahooFinance.trendingSymbols('US');
        symbols = trending.quotes.slice(0, 20).map(q => q.symbol);
      } catch (err) {
        console.error('Error fetching trending:', err);
        symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'BRK-B', 'JPM', 'V'];
      }
    }
    // Handle most active stocks
    else if (category === 'active') {
      try {
        const screener = await yahooFinance.screener({
          scrIds: 'most_actives',
          count: 20
        });
        symbols = screener.quotes.map(q => q.symbol);
      } catch (err) {
        console.error('Error fetching most active:', err);
        symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'BRK-B', 'JPM', 'V'];
      }
    }
    // Handle gainers
    else if (category === 'gainers') {
      try {
        const screener = await yahooFinance.screener({
          scrIds: 'day_gainers',
          count: 20
        });
        symbols = screener.quotes.map(q => q.symbol);
      } catch (err) {
        console.error('Error fetching gainers:', err);
        symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'BRK-B', 'JPM', 'V'];
      }
    }
    // Handle losers
    else if (category === 'losers') {
      try {
        const screener = await yahooFinance.screener({
          scrIds: 'day_losers',
          count: 20
        });
        symbols = screener.quotes.map(q => q.symbol);
      } catch (err) {
        console.error('Error fetching losers:', err);
        symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'BRK-B', 'JPM', 'V'];
      }
    }
    else {
      // Define symbols based on asset type
      switch(asset) {
        case 'stocks':
          symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'BRK-B', 'JPM', 'V', 
                     'WMT', 'XOM', 'UNH', 'MA', 'PG', 'JNJ', 'HD', 'CVX', 'LLY', 'AVGO']
          break
        case 'crypto':
          symbols = ['BTC-USD', 'ETH-USD', 'BNB-USD', 'SOL-USD', 'ADA-USD', 'XRP-USD', 'DOGE-USD', 
                     'MATIC-USD', 'DOT-USD', 'AVAX-USD', 'LINK-USD', 'UNI-USD', 'ATOM-USD', 'LTC-USD', 
                     'NEAR-USD', 'ALGO-USD', 'VET-USD', 'ICP-USD', 'FIL-USD', 'APT-USD']
          break
        case 'forex':
          symbols = ['EURUSD=X', 'GBPUSD=X', 'USDJPY=X', 'AUDUSD=X', 'USDCAD=X', 'USDCHF=X', 
                     'NZDUSD=X', 'EURGBP=X', 'EURJPY=X', 'GBPJPY=X', 'EURCHF=X', 'AUDJPY=X', 
                     'CADJPY=X', 'CHFJPY=X', 'EURAUD=X', 'EURCAD=X', 'GBPAUD=X', 'GBPCAD=X', 
                     'AUDCAD=X', 'NZDJPY=X']
          break
        case 'etf':
          symbols = ['SPY', 'QQQ', 'IWM', 'DIA', 'VTI', 'VOO', 'VEA', 'VWO', 'AGG', 'BND', 
                     'GLD', 'SLV', 'USO', 'TLT', 'IEF', 'LQD', 'HYG', 'EEM', 'FXI', 'EWJ']
          break
        case 'options':
          // Options are complex, showing popular stocks with options
          symbols = ['AAPL', 'TSLA', 'NVDA', 'SPY', 'QQQ', 'AMZN', 'MSFT', 'META', 'GOOGL', 'AMD']
          break
        case 'all':
          // All assets - mix of everything
          symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'JPM', 'V', 'WMT',
                     'BTC-USD', 'ETH-USD', 'BNB-USD', 'SOL-USD', 'ADA-USD', 'XRP-USD',
                     'EURUSD=X', 'GBPUSD=X', 'USDJPY=X', 'AUDUSD=X',
                     'SPY', 'QQQ', 'IWM', 'DIA', 'VTI', 'GLD', 'SLV']
          break
        default:
          // Fallback to stocks
          symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'BRK-B', 'JPM', 'V']
      }
    }
    
    // Handle watchlist separately
    if (category === 'watchlist') {
      res.json([]);
      return;
    }
    
    // Fetch quotes for all symbols
    const quotes = await Promise.all(
      symbols.map(async (symbol) => {
        try {
          const quote = await yahooFinance.quote(symbol)
          return {
            symbol: quote.symbol,
            name: quote.shortName || quote.longName || quote.symbol,
            price: quote.regularMarketPrice || 0,
            change: quote.regularMarketChange || 0,
            changePercent: quote.regularMarketChangePercent || 0,
            volume: quote.regularMarketVolume || 0
          }
        } catch (err) {
          console.error(`Error fetching ${symbol}:`, err.message)
          return null
        }
      })
    )
    
    // Filter out failed requests
    let stocks = quotes.filter(q => q !== null)

    res.json(stocks)
  } catch (error) {
    console.error('Error fetching stocks:', error)
    res.status(500).json({ error: 'Failed to fetch stocks', message: error.message })
  }
})

// Get individual stock details with full day data
app.get('/api/stocks/:symbol', async (req, res) => {
  const { symbol } = req.params
  let { range = '1d', interval = '15m' } = req.query
  
  try {
    // Fetch detailed quote data
    const quote = await yahooFinance.quote(symbol)
    
    // Adjust for weekends - if Saturday/Sunday, go back to Friday
    const endDate = new Date()
    const dayOfWeek = endDate.getDay()
    
    if (dayOfWeek === 0) { // Sunday
      endDate.setDate(endDate.getDate() - 2)
    } else if (dayOfWeek === 6) { // Saturday
      endDate.setDate(endDate.getDate() - 1)
    }
    
    // Calculate start date based on range
    const startDate = new Date(endDate)
    
    switch(range) {
      case '1d':
        startDate.setDate(endDate.getDate() - 1)
        break
      case '5d':
        startDate.setDate(endDate.getDate() - 5)
        break
      case '1mo':
        startDate.setMonth(endDate.getMonth() - 1)
        break
      case '3mo':
        startDate.setMonth(endDate.getMonth() - 3)
        break
      case '6mo':
        startDate.setMonth(endDate.getMonth() - 6)
        break
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1)
        break
      default:
        startDate.setDate(endDate.getDate() - 1)
    }
    
    // Validate interval based on range (Yahoo Finance restrictions)
    // 1m data: max 8 days, 2m: max 60 days, 5m: max 60 days
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))
    
    if (interval === '1m' && daysDiff > 8) {
      interval = '2m' // Auto-adjust to 2m if range too large
    }
    if (interval === '2m' && daysDiff > 60) {
      interval = '5m' // Auto-adjust to 5m
    }
    if ((interval === '5m' || interval === '15m' || interval === '30m') && daysDiff > 60) {
      interval = '1h' // Auto-adjust to 1h
    }
    if (interval === '1h' && daysDiff > 730) {
      interval = '1d' // Auto-adjust to 1d for ranges over 2 years
    }
    
    console.log(`Fetching ${symbol} - Range: ${range}, Interval: ${interval}, Days: ${daysDiff}`)
    
    const historicalData = await yahooFinance.chart(symbol, {
      period1: startDate,
      period2: endDate,
      interval: interval
    })
    
    console.log(`Received ${historicalData.quotes.length} data points`)

    // Transform intraday data to chart format
    const chartData = historicalData.quotes.map(q => ({
      time: Math.floor(q.date.getTime() / 1000), // Unix timestamp
      value: q.close,
      open: q.open,
      high: q.high,
      low: q.low,
      volume: q.volume
    }))

    res.json({
      symbol: quote.symbol,
      name: quote.shortName || quote.longName,
      price: quote.regularMarketPrice,
      change: quote.regularMarketChange,
      changePercent: quote.regularMarketChangePercent,
      volume: quote.regularMarketVolume,
      marketCap: quote.marketCap,
      pe: quote.trailingPE,
      eps: quote.epsTrailingTwelveMonths,
      high52Week: quote.fiftyTwoWeekHigh,
      low52Week: quote.fiftyTwoWeekLow,
      dayHigh: quote.regularMarketDayHigh,
      dayLow: quote.regularMarketDayLow,
      openPrice: quote.regularMarketOpen,
      previousClose: quote.regularMarketPreviousClose,
      dividendYield: quote.trailingAnnualDividendYield,
      chartData: chartData
    })
  } catch (error) {
    console.error('Error fetching stock details:', error)
    res.status(500).json({ error: 'Failed to fetch stock details', message: error.message })
  }
})

// Get stock historical data for charts
app.get('/api/stocks/:symbol/history', async (req, res) => {
  const { symbol } = req.params
  const { period = '1mo', interval = '1d' } = req.query
  
  try {
    // Map period to dates
    const endDate = new Date()
    const startDate = new Date()
    
    switch(period) {
      case '1d':
        startDate.setDate(endDate.getDate() - 1)
        break
      case '5d':
        startDate.setDate(endDate.getDate() - 5)
        break
      case '1mo':
        startDate.setMonth(endDate.getMonth() - 1)
        break
      case '3mo':
        startDate.setMonth(endDate.getMonth() - 3)
        break
      case '6mo':
        startDate.setMonth(endDate.getMonth() - 6)
        break
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1)
        break
      case '5y':
        startDate.setFullYear(endDate.getFullYear() - 5)
        break
      default:
        startDate.setMonth(endDate.getMonth() - 1)
    }
    
    const historicalData = await yahooFinance.chart(symbol, {
      period1: startDate,
      period2: endDate,
      interval: interval
    })
    
    const chartData = historicalData.quotes.map(q => ({
      time: q.date.toISOString().split('T')[0],
      value: q.close,
      open: q.open,
      high: q.high,
      low: q.low,
      volume: q.volume
    }))
    
    res.json(chartData)
  } catch (error) {
    console.error('Error fetching historical data:', error)
    res.status(500).json({ error: 'Failed to fetch historical data', message: error.message })
  }
})

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(port, () => {
  console.log(`Stock Dashboard API listening on port ${port}`)
  console.log(`Health check: http://localhost:${port}/health`)
  console.log(`Stocks API: http://localhost:${port}/api/stocks`)
})