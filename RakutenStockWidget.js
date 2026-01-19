// 楽天グループ株価ウィジェット
// Yahoo Finance APIを使用して株価を取得

// 設定
const STOCK_SYMBOL = "4755.T"; // 楽天グループ
const WIDGET_BG_COLOR = new Color("#1a1a1a");
const TEXT_COLOR = new Color("#ffffff");
const UP_COLOR = new Color("#ff4444"); // 上昇時は赤
const DOWN_COLOR = new Color("#4444ff"); // 下降時は青

// メイン処理
await main();

async function main() {
  const widget = await createWidget();

  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    widget.presentMedium();
  }

  Script.complete();
}

async function createWidget() {
  const widget = new ListWidget();
  widget.backgroundColor = WIDGET_BG_COLOR;
  widget.setPadding(16, 16, 16, 16);

  try {
    const stockData = await fetchStockData(STOCK_SYMBOL);

    if (stockData) {
      // タイトル
      const titleText = widget.addText("楽天グループ");
      titleText.font = Font.boldSystemFont(18);
      titleText.textColor = TEXT_COLOR;

      widget.addSpacer(8);

      // 株価
      const priceStack = widget.addStack();
      priceStack.layoutHorizontally();
      priceStack.centerAlignContent();

      const priceText = priceStack.addText(`¥${stockData.price.toFixed(2)}`);
      priceText.font = Font.boldSystemFont(32);
      priceText.textColor = TEXT_COLOR;

      widget.addSpacer(8);

      // 前日比
      const changeStack = widget.addStack();
      changeStack.layoutHorizontally();
      changeStack.centerAlignContent();

      const change = stockData.change;
      const changePercent = stockData.changePercent;
      const changeColor = change >= 0 ? UP_COLOR : DOWN_COLOR;
      const changeSign = change >= 0 ? "+" : "";

      const changeText = changeStack.addText(`${changeSign}${change.toFixed(2)} (${changeSign}${changePercent.toFixed(2)}%)`);
      changeText.font = Font.semiboldSystemFont(16);
      changeText.textColor = changeColor;

      widget.addSpacer(8);

      // 3ヶ月高値からの割引率
      const discountStack = widget.addStack();
      discountStack.layoutHorizontally();
      discountStack.centerAlignContent();

      const discountPercent = stockData.discountPercent;
      const discountColor = new Color("#00cc88"); // 緑色で表示

      const discountText = discountStack.addText(`3ヶ月高値比: -${discountPercent.toFixed(1)}%`);
      discountText.font = Font.systemFont(14);
      discountText.textColor = discountColor;

      widget.addSpacer(2);

      // 3ヶ月高値
      const highText = widget.addText(`3ヶ月最高値: ¥${stockData.threeMonthHigh.toFixed(2)}`);
      highText.font = Font.systemFont(10);
      highText.textColor = new Color("#888888");

      widget.addSpacer(4);

      // 更新時刻
      const now = new Date();
      const timeText = widget.addText(`更新: ${formatTime(now)}`);
      timeText.font = Font.systemFont(10);
      timeText.textColor = new Color("#888888");

    } else {
      const errorText = widget.addText("データ取得エラー");
      errorText.font = Font.systemFont(14);
      errorText.textColor = new Color("#ff0000");
    }

  } catch (error) {
    const errorText = widget.addText(`エラー: ${error.message}`);
    errorText.font = Font.systemFont(12);
    errorText.textColor = new Color("#ff0000");
  }

  return widget;
}

async function fetchStockData(symbol) {
  try {
    // Yahoo Finance API v8 (非公式だが広く使われている)
    // 3ヶ月分のデータを取得
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=3mo`;

    const request = new Request(url);
    request.headers = {
      "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15"
    };

    const response = await request.loadJSON();

    if (!response.chart || !response.chart.result || response.chart.result.length === 0) {
      console.log("Invalid response structure");
      return null;
    }

    const result = response.chart.result[0];
    const quote = result.indicators.quote[0];
    const meta = result.meta;

    // 最新の株価情報
    const currentPrice = meta.regularMarketPrice;
    const previousClose = meta.chartPreviousClose;
    const change = currentPrice - previousClose;
    const changePercent = (change / previousClose) * 100;

    // 3ヶ月間の高値を取得
    const highPrices = quote.high.filter(price => price !== null);
    const threeMonthHigh = Math.max(...highPrices);

    // 3ヶ月高値からの下落率を計算
    const discountPercent = ((threeMonthHigh - currentPrice) / threeMonthHigh) * 100;

    return {
      symbol: symbol,
      price: currentPrice,
      change: change,
      changePercent: changePercent,
      previousClose: previousClose,
      threeMonthHigh: threeMonthHigh,
      discountPercent: discountPercent
    };

  } catch (error) {
    console.error(`Failed to fetch stock data: ${error.message}`);
    return null;
  }
}

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
