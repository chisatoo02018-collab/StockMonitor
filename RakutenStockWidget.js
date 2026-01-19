// 楽天グループ株価ウィジェット
// Yahoo Finance APIを使用して株価を取得

// 設定
const STOCK_SYMBOL = "4755.T"; // 楽天グループ
const TEXT_COLOR = new Color("#ffffff");
const UP_COLOR = new Color("#ff2244"); // 上昇時は鮮やかな赤
const DOWN_COLOR = new Color("#2288ff"); // 下降時は鮮やかな青
const DISCOUNT_COLOR = new Color("#00ff88"); // 割引率表示色（ネオングリーン）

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

  // いかついグラデーション背景を作成
  const bgGradient = createBackgroundGradient();
  widget.backgroundImage = bgGradient;
  widget.setPadding(16, 16, 16, 16);

  try {
    const stockData = await fetchStockData(STOCK_SYMBOL);

    if (stockData) {
      // タイトル（絵文字付き）
      const titleText = widget.addText("📈 楽天グループ 📊");
      titleText.font = Font.blackSystemFont(20);
      titleText.textColor = TEXT_COLOR;

      widget.addSpacer(8);

      // 🚨 3ヶ月最安値警告（超派手）
      if (stockData.isNearLow) {
        const alertStack = widget.addStack();
        alertStack.layoutHorizontally();
        alertStack.centerAlignContent();
        alertStack.backgroundColor = new Color("#ff0000", 0.4);
        alertStack.borderColor = new Color("#ff0000");
        alertStack.borderWidth = 3;
        alertStack.cornerRadius = 12;
        alertStack.setPadding(12, 16, 12, 16);

        const alertIcon = alertStack.addText("🚨💥");
        alertIcon.font = Font.systemFont(24);

        alertStack.addSpacer(8);

        const alertText = alertStack.addText("最安値圏突入！");
        alertText.font = Font.blackSystemFont(18);
        alertText.textColor = new Color("#ffff00"); // 黄色で目立つ

        widget.addSpacer(10);
      }

      // 株価（超デカく）
      const priceStack = widget.addStack();
      priceStack.layoutHorizontally();
      priceStack.centerAlignContent();

      const yenSymbol = priceStack.addText("💴");
      yenSymbol.font = Font.systemFont(28);

      priceStack.addSpacer(4);

      const priceText = priceStack.addText(`¥${stockData.price.toFixed(2)}`);
      priceText.font = Font.blackSystemFont(40);
      priceText.textColor = new Color("#ffdd00"); // 金色

      widget.addSpacer(10);

      // 前日比（絵文字付き）
      const changeStack = widget.addStack();
      changeStack.layoutHorizontally();
      changeStack.centerAlignContent();

      const change = stockData.change;
      const changePercent = stockData.changePercent;
      const changeColor = change >= 0 ? UP_COLOR : DOWN_COLOR;
      const changeSign = change >= 0 ? "+" : "";
      const changeEmoji = change >= 0 ? "📈🔥" : "📉❄️";

      const emojiText = changeStack.addText(changeEmoji);
      emojiText.font = Font.systemFont(18);

      changeStack.addSpacer(4);

      const changeText = changeStack.addText(`${changeSign}${change.toFixed(2)} (${changeSign}${changePercent.toFixed(2)}%)`);
      changeText.font = Font.blackSystemFont(20);
      changeText.textColor = changeColor;

      widget.addSpacer(8);

      // 3ヶ月高値からの割引率（ネオン風）
      const discountStack = widget.addStack();
      discountStack.layoutHorizontally();
      discountStack.centerAlignContent();
      discountStack.backgroundColor = new Color("#003322", 0.5);
      discountStack.cornerRadius = 8;
      discountStack.setPadding(8, 12, 8, 12);

      const discountPercent = stockData.discountPercent;

      const discountIcon = discountStack.addText("⚡");
      discountIcon.font = Font.systemFont(18);

      discountStack.addSpacer(4);

      const discountText = discountStack.addText(`高値比 -${discountPercent.toFixed(1)}% OFF!`);
      discountText.font = Font.blackSystemFont(16);
      discountText.textColor = DISCOUNT_COLOR;

      widget.addSpacer(6);

      // 3ヶ月高値・安値
      const rangeText = widget.addText(`📊 3ヶ月 最高 ¥${stockData.threeMonthHigh.toFixed(2)} ⟷ 最安 ¥${stockData.threeMonthLow.toFixed(2)}`);
      rangeText.font = Font.semiboldSystemFont(11);
      rangeText.textColor = new Color("#aaaaaa");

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

    // 3ヶ月間の安値を取得
    const lowPrices = quote.low.filter(price => price !== null);
    const threeMonthLow = Math.min(...lowPrices);

    // 3ヶ月高値からの下落率を計算
    const discountPercent = ((threeMonthHigh - currentPrice) / threeMonthHigh) * 100;

    // 現在価格が3ヶ月最安値に近いかを判定（1%以内なら最安値とみなす）
    const isNearLow = ((currentPrice - threeMonthLow) / threeMonthLow) * 100 <= 1.0;

    return {
      symbol: symbol,
      price: currentPrice,
      change: change,
      changePercent: changePercent,
      previousClose: previousClose,
      threeMonthHigh: threeMonthHigh,
      threeMonthLow: threeMonthLow,
      discountPercent: discountPercent,
      isNearLow: isNearLow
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

// いかついグラデーション背景を作成
function createBackgroundGradient() {
  const size = new Size(400, 400);
  const ctx = new DrawContext();
  ctx.size = size;
  ctx.opaque = false;

  // ダークグラデーション（黒→濃い紫→濃い青）
  const gradient = new LinearGradient();
  gradient.locations = [0, 0.5, 1];
  gradient.colors = [
    new Color("#0a0a0a"),  // 濃い黒
    new Color("#1a0a2e"),  // 濃い紫
    new Color("#0f0f23")   // 濃い青
  ];
  gradient.startPoint = new Point(0, 0);
  gradient.endPoint = new Point(size.width, size.height);

  const rect = new Rect(0, 0, size.width, size.height);
  ctx.setFillColor(new Color("#000000"));
  ctx.fillRect(rect);
  ctx.drawGradient(gradient, rect);

  return ctx.getImage();
}
