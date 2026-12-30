/**
 * Adds 3 published recorded classes (1 free, 2 paid) with a cover, sections and lessons, then checks each one.
 *
 * Run from the project folder (the cover images are drawn with the "sharp" package installed there):
 *   TOKEN=<admin access token> node scripts/seed-recorded-classes.mjs
 *   (optional: BACKEND_URL=https://.../api/v1, REFRESH_COVERS=1 to redraw the covers of existing classes)
 *
 * Safe to run twice: a class whose slug already exists is not created again. A draft left by a
 * stopped run gets its missing cover image and is published.
 * Every lesson uses the same public sample video. Replace it with the real recording in the panel.
 */
(async () => {
  const BASE = (process.env.BACKEND_URL || "https://pleuritic-nonanesthetized-gail.ngrok-free.dev/api/v1").replace(/\/+$/, "");
  const TOKEN = process.env.TOKEN;

  // Public sample stream, 10 min 34 s. The stated length matches the video so progress tracking works.
  const VIDEO_URL = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
  const VIDEO_SECONDS = 634;
  const ROOT = "/admin/recorded-classes";

  async function api(method, path, body) {
    const response = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "69420",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) {
      const detail = payload?.detail;
      const reason =
        payload?.message || detail?.message || (typeof detail === "string" ? detail : JSON.stringify(detail || payload));
      throw new Error(`${method} ${path} -> ${response.status}: ${reason}`);
    }
    return payload?.data ?? null;
  }
  const rows = (data) => (Array.isArray(data) ? data : data?.items || []);

  const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  /** The picture on the right of a cover, drawn inside a 460x460 card whose top-left corner is 0,0. */
  const COVER_ART = {
    // A rising price line with a filled area, for the beginner course.
    line: (accent) => {
      const points = [[30, 330], [80, 300], [125, 315], [175, 255], [225, 275], [275, 205], [325, 225], [375, 150], [430, 110]];
      const path = points.map(([x, y]) => x + "," + y).join(" ");
      return (
        '<text x="30" y="58" font-size="26" font-weight="700" fill="#f8fafc">EUR / USD</text>' +
        '<text x="30" y="96" font-size="38" font-weight="700" fill="#f8fafc">1.0842</text>' +
        '<rect x="318" y="34" width="112" height="40" rx="20" fill="' + accent + '" opacity="0.18"/>' +
        '<text x="374" y="61" font-size="20" font-weight="700" fill="' + accent + '" text-anchor="middle">+2.4%</text>' +
        [150, 210, 270, 330].map((y) => '<line x1="30" y1="' + y + '" x2="430" y2="' + y + '" stroke="#ffffff" opacity="0.06"/>').join("") +
        '<polygon points="30,400 ' + path + ' 430,400" fill="url(#area)"/>' +
        '<polyline points="' + path + '" fill="none" stroke="' + accent + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<circle cx="430" cy="110" r="16" fill="' + accent + '" opacity="0.25"/><circle cx="430" cy="110" r="7" fill="' + accent + '"/>' +
        ["LON", "NY", "TOK", "SYD"].map((name, index) =>
          '<text x="' + (58 + index * 116) + '" y="432" font-size="16" fill="#94a3b8" text-anchor="middle">' + name + "</text>").join("")
      );
    },
    // Candles with an order block and a liquidity line, for the price action course.
    candles: (accent) => {
      // [x, wick top, body top, body height, wick bottom, rises]
      const candles = [
        [50, 150, 170, 70, 260, 0], [95, 210, 230, 80, 330, 0], [140, 270, 300, 60, 400, 0],
        [185, 290, 310, 50, 410, 1], [230, 230, 250, 80, 345, 1], [275, 250, 265, 40, 320, 0],
        [320, 170, 190, 90, 295, 1], [365, 120, 140, 70, 225, 1], [410, 70, 90, 70, 175, 1],
      ];
      return (
        '<line x1="30" y1="408" x2="430" y2="408" stroke="#f87171" stroke-width="2" stroke-dasharray="8 6"/>' +
        '<text x="30" y="432" font-size="15" font-weight="700" fill="#f87171">LIQUIDITY SWEEP</text>' +
        '<rect x="118" y="296" width="312" height="68" rx="6" fill="' + accent + '" opacity="0.16"/>' +
        '<rect x="118" y="296" width="312" height="68" rx="6" fill="none" stroke="' + accent + '" opacity="0.6"/>' +
        '<text x="424" y="352" font-size="15" font-weight="700" fill="' + accent + '" text-anchor="end">ORDER BLOCK</text>' +
        candles.map(([x, top, bodyTop, height, bottom, rises]) => {
          const colour = rises ? accent : "#64748b";
          return '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + bottom + '" stroke="' + colour + '" stroke-width="3"/>' +
            '<rect x="' + (x - 13) + '" y="' + bodyTop + '" width="26" height="' + height + '" rx="3" fill="' + colour + '"/>';
        }).join("") +
        '<line x1="290" y1="60" x2="430" y2="60" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 5"/>' +
        '<text x="30" y="52" font-size="15" font-weight="700" fill="#94a3b8">XAU / USD  ·  15M</text>' +
        '<text x="284" y="65" font-size="15" font-weight="700" fill="#94a3b8" text-anchor="end">TARGET</text>'
      );
    },
    // A code editor with MQL5 and an equity curve, for the algo course.
    code: (accent) => {
      const code = [
        [["#c084fc", "void "], [accent, "OnTick"], ["#e2e8f0", "() {"]],
        [["#e2e8f0", "  "], ["#c084fc", "if "], ["#e2e8f0", "(fastMA > slowMA)"]],
        [["#e2e8f0", "    trade."], [accent, "Buy"], ["#e2e8f0", "(lots, _Symbol);"]],
        [["#e2e8f0", "  "], ["#c084fc", "if "], ["#e2e8f0", "(fastMA < slowMA)"]],
        [["#e2e8f0", "    trade."], [accent, "Sell"], ["#e2e8f0", "(lots, _Symbol);"]],
        [["#e2e8f0", "}"]],
      ];
      const curve = "30,410 80,396 120,402 170,372 215,380 265,346 310,352 360,318 430,292";
      return (
        '<rect x="0" y="0" width="460" height="52" rx="24" fill="#ffffff" opacity="0.05"/>' +
        '<circle cx="32" cy="26" r="7" fill="#f87171"/><circle cx="56" cy="26" r="7" fill="#fbbf24"/><circle cx="80" cy="26" r="7" fill="#34d399"/>' +
        '<text x="430" y="33" font-size="16" fill="#94a3b8" text-anchor="end" font-family="Consolas, monospace">MyFirstEA.mq5</text>' +
        code.map((parts, index) =>
          '<text x="30" y="' + (98 + index * 32) + '" font-size="19" font-family="Consolas, monospace" xml:space="preserve">' +
          parts.map(([colour, text]) => '<tspan fill="' + colour + '">' + escape(text) + "</tspan>").join("") + "</text>").join("") +
        '<line x1="30" y1="282" x2="430" y2="282" stroke="#ffffff" opacity="0.08"/>' +
        '<text x="30" y="312" font-size="15" font-weight="700" fill="#94a3b8">BACKTEST EQUITY</text>' +
        '<text x="196" y="312" font-size="15" font-weight="700" fill="' + accent + '">+38.6%</text>' +
        '<polygon points="30,430 ' + curve + ' 430,430" fill="url(#area)"/>' +
        '<polyline points="' + curve + '" fill="none" stroke="' + accent + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'
      );
    },
  };

  /** A 1280x720 cover: title, level and price on the left, a themed chart card on the right. */
  function coverSvg(spec) {
    const { accent, lines, label, art } = spec.cover;
    const lessons = spec.sections.reduce((sum, section) => sum + section.lessons.length, 0);
    const level = spec.level[0].toUpperCase() + spec.level.slice(1);
    const grid = Array.from({ length: 16 }, (_, index) =>
      '<line x1="' + index * 80 + '" y1="0" x2="' + index * 80 + '" y2="720" stroke="#ffffff" opacity="0.03"/>').join("") +
      Array.from({ length: 9 }, (_, index) =>
        '<line x1="0" y1="' + index * 80 + '" x2="1280" y2="' + index * 80 + '" stroke="#ffffff" opacity="0.03"/>').join("");
    const title = lines.map((line, index) =>
      '<text x="80" y="' + (296 + index * 72) + '" font-size="56" font-weight="700" fill="#f8fafc">' + escape(line) + "</text>").join("");

    let chipX = 80;
    const chip = (text, isFilled) => {
      const width = text.length * 12.5 + 40;
      const svg = '<rect x="' + chipX + '" y="486" width="' + width + '" height="46" rx="23" ' +
        (isFilled ? 'fill="' + accent + '"' : 'fill="#ffffff" fill-opacity="0.06" stroke="#ffffff" stroke-opacity="0.18"') + "/>" +
        '<text x="' + (chipX + width / 2) + '" y="516" font-size="21" font-weight="700" text-anchor="middle" fill="' +
        (isFilled ? "#0b1220" : "#e2e8f0") + '">' + escape(text) + "</text>";
      chipX += width + 14;
      return svg;
    };
    const chips = chip(spec.is_free ? "FREE" : "$" + spec.discount_price, true) +
      (spec.is_free ? "" :
        '<text x="' + chipX + '" y="516" font-size="22" fill="#94a3b8" text-decoration="line-through">$' + spec.price + "</text>") +
      ((chipX += spec.is_free ? 0 : 66), "") +
      chip(lessons + " lessons", false) + chip(level, false);

    return '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" font-family="Segoe UI, Arial, sans-serif">' +
      "<defs>" +
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070b16"/><stop offset="1" stop-color="#101a33"/></linearGradient>' +
      '<radialGradient id="glow" cx="0.78" cy="0.42" r="0.55"><stop offset="0" stop-color="' + accent + '" stop-opacity="0.38"/><stop offset="1" stop-color="' + accent + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="glow2" cx="0.05" cy="1" r="0.5"><stop offset="0" stop-color="' + accent + '" stop-opacity="0.16"/><stop offset="1" stop-color="' + accent + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + accent + '" stop-opacity="0.45"/><stop offset="1" stop-color="' + accent + '" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2744" stop-opacity="0.92"/><stop offset="1" stop-color="#0d1528" stop-opacity="0.92"/></linearGradient>' +
      '<clipPath id="clip"><rect width="460" height="460" rx="24"/></clipPath>' +
      "</defs>" +
      '<rect width="1280" height="720" fill="url(#bg)"/>' + grid +
      '<rect width="1280" height="720" fill="url(#glow)"/><rect width="1280" height="720" fill="url(#glow2)"/>' +
      '<rect x="80" y="76" width="6" height="26" rx="3" fill="' + accent + '"/>' +
      '<text x="100" y="97" font-size="21" font-weight="700" fill="#cbd5e1" letter-spacing="3">LUNARWOLF FX ACADEMY</text>' +
      '<text x="80" y="212" font-size="22" font-weight="700" fill="' + accent + '" letter-spacing="4">' + escape(label) + "</text>" +
      title + chips +
      '<text x="80" y="640" font-size="24" fill="#94a3b8">' + escape(spec.cover.tagline) + "</text>" +
      '<g transform="translate(748 130) rotate(-3 230 230)">' +
      '<rect x="14" y="20" width="460" height="460" rx="24" fill="#000000" opacity="0.35"/>' +
      '<rect width="460" height="460" rx="24" fill="url(#card)" stroke="' + accent + '" stroke-opacity="0.45" stroke-width="2"/>' +
      '<g clip-path="url(#clip)">' + COVER_ART[art](accent) + "</g></g>" +
      "</svg>";
  }

  /** Draw the cover, upload it and return its storage path. */
  async function uploadCover(spec) {
    const { default: sharp } = await import("sharp");
    const svg = coverSvg(spec);
    const image = await sharp(Buffer.from(svg)).png().toBuffer();
    const link = await api("POST", `${ROOT}/upload-url`, {
      kind: "thumbnail",
      file_name: `${spec.slug}.png`,
      file_size_bytes: image.length,
    });
    // No login token here: the signed link is the permission, and storage must not see our token.
    const sent = await fetch(link.upload_url, {
      method: "PUT",
      headers: { "Content-Type": link.content_type || "image/png" },
      body: image,
    });
    if (!sent.ok) throw new Error(`Cover upload for "${spec.title}" -> ${sent.status}: ${await sent.text()}`);
    return link.path;
  }

  const CLASSES = [
    {
      slug: "forex-trading-foundations",
      category: "Forex Trading",
      title: "Forex Trading Foundations: From Zero to Your First Trade",
      short_description:
        "A free starter course on how the forex market works, how to read a chart and how to place a trade with controlled risk.",
      description:
        "New to forex? This course takes you from the basics to a first trade on a demo account. You will learn what moves currency prices, how pips, lots and leverage work, how to read candlestick charts, and how to size a position so that one bad trade never hurts your account. No earlier trading experience is needed.",
      level: "beginner",
      cover: {
        accent: "#34d399",
        art: "line",
        label: "BEGINNER COURSE",
        lines: ["Forex Trading", "Foundations"],
        tagline: "From zero to your first trade",
      },
      is_free: true,
      tags: ["forex", "beginner", "risk management", "candlesticks"],
      sections: [
        {
          title: "How the Forex Market Works",
          description: "The market, its sessions and the numbers every trader must know.",
          lessons: [
            ["What Forex Is and Who Trades It", "Banks, funds and retail traders: who moves currency prices and why the market is open 24 hours a day."],
            ["Currency Pairs, Pips and Lots", "How to read a quote, what one pip is worth and how lot size changes your profit and loss."],
            ["Leverage, Margin and Trading Sessions", "What leverage really costs, how margin calls happen and the best hours to trade London and New York."],
          ],
        },
        {
          title: "Reading Charts and Placing a Trade",
          description: "From a blank chart to a planned trade with a stop loss.",
          lessons: [
            ["Candlesticks, Trends and Support and Resistance", "Read candles, find the trend and mark the price levels where the market tends to turn."],
            ["Risk Management: The 1 Percent Rule", "Size every position from your stop loss so that a single trade risks no more than 1 percent of the account."],
            ["Your First Trade on a Demo Account", "Open MetaTrader 5, place a market order with a stop loss and take profit, and review the result."],
          ],
        },
      ],
    },
    {
      slug: "price-action-smart-money-masterclass",
      category: "Forex Trading",
      title: "Price Action and Smart Money Concepts Masterclass",
      short_description:
        "Trade without indicators: market structure, liquidity, order blocks and a complete entry model you can back-test.",
      description:
        "This masterclass teaches a full price action method based on how large players move the market. You will map market structure across time frames, find where liquidity rests, mark order blocks and fair value gaps, and combine them into one repeatable entry model. The course ends with a trading plan and a journal routine so you can measure your own results.",
      level: "intermediate",
      cover: {
        accent: "#fbbf24",
        art: "candles",
        label: "MASTERCLASS",
        lines: ["Price Action and", "Smart Money Concepts"],
        tagline: "Structure, liquidity and order blocks",
      },
      is_free: false,
      price: 149,
      discount_price: 99,
      is_featured: true,
      tags: ["price action", "smart money", "liquidity", "order blocks"],
      sections: [
        {
          title: "Market Structure",
          description: "Read the trend the way institutions do.",
          lessons: [
            ["Swing Highs, Swing Lows and Trend Direction", "Define a valid swing point and label an uptrend, a downtrend and a range without guessing."],
            ["Break of Structure and Change of Character", "Tell a trend continuation from an early reversal signal, with examples on EURUSD and gold."],
            ["Multi Time Frame Analysis", "Use the daily and 4-hour charts for direction and the 15-minute chart for entries."],
          ],
        },
        {
          title: "Liquidity and Key Zones",
          description: "Where price is drawn to and where it reacts.",
          lessons: [
            ["Liquidity Pools and Stop Hunts", "Find the equal highs and lows where stop orders rest and learn why price sweeps them before it reverses."],
            ["Order Blocks and Fair Value Gaps", "Mark the candles that started a strong move and the price gaps the market returns to fill."],
            ["Premium and Discount Zones", "Split a price range in half so that you only buy cheap and sell expensive."],
          ],
        },
        {
          title: "The Trading Plan",
          description: "Turn the concepts into rules you can follow every day.",
          lessons: [
            ["A Complete Entry Model, Step by Step", "Combine structure, a liquidity sweep and an order block into one entry with a fixed stop and target."],
            ["Back-Testing and Keeping a Trade Journal", "Run the model on past data, record every trade and use the numbers to improve your win rate."],
          ],
        },
      ],
    },
    {
      slug: "algo-trading-mt5-expert-advisor",
      category: "Algo Trading",
      title: "Algo Trading with MT5: Build Your First Expert Advisor",
      short_description:
        "Write, test and run an automated trading strategy in MQL5, from the first line of code to a live VPS.",
      description:
        "Stop watching charts all day and let code follow your rules. In this course you build a complete Expert Advisor for MetaTrader 5 in MQL5: a moving average crossover strategy with position sizing, a stop loss, a take profit and a trailing stop. You then back-test it in the Strategy Tester, optimise it without curve fitting, and run it on a VPS with clear risk limits.",
      level: "advanced",
      cover: {
        accent: "#60a5fa",
        art: "code",
        label: "ALGO TRADING",
        lines: ["Algo Trading with MT5", "Build Your First EA"],
        tagline: "Code it, back-test it, run it live",
      },
      is_free: false,
      price: 249,
      discount_price: 199,
      tags: ["algo trading", "mt5", "mql5", "expert advisor", "backtesting"],
      sections: [
        {
          title: "Getting Started with MQL5",
          description: "The tools and the language basics.",
          lessons: [
            ["How Algorithmic Trading Works", "What an Expert Advisor can and cannot do, and which strategies are good candidates for automation."],
            ["MetaEditor Setup and Your First Script", "Install the tools, compile a script and print live prices to the terminal log."],
            ["Variables, Functions and Event Handlers", "The MQL5 basics you need: data types, functions, and the OnInit and OnTick events."],
          ],
        },
        {
          title: "Building the Expert Advisor",
          description: "A full strategy in code, one part at a time.",
          lessons: [
            ["Coding a Moving Average Crossover Strategy", "Read indicator buffers and turn a crossover into clear buy and sell signals."],
            ["Order Execution and Position Sizing", "Send orders with the CTrade class and size each position from account risk."],
            ["Stop Loss, Take Profit and Trailing Stops", "Protect every trade in code and move the stop as the trade goes into profit."],
          ],
        },
        {
          title: "Testing and Going Live",
          description: "Prove the strategy before real money is at risk.",
          lessons: [
            ["Back-Testing and Optimisation in the Strategy Tester", "Run tests on real tick data, read the report and avoid curve fitting with out-of-sample checks."],
            ["Running Your EA on a VPS with Risk Limits", "Deploy to a VPS, set a daily loss limit and monitor the EA so that a fault cannot empty the account."],
          ],
        },
      ],
    },
  ];

  // Design check: COVER_PREVIEW_DIR=<folder> only writes the three covers there and stops.
  if (process.env.COVER_PREVIEW_DIR) {
    const { default: sharp } = await import("sharp");
    for (const spec of CLASSES) {
      await sharp(Buffer.from(coverSvg(spec))).png().toFile(`${process.env.COVER_PREVIEW_DIR}/${spec.slug}.png`);
    }
    return;
  }
  if (!TOKEN) throw new Error("Set TOKEN to an admin access token.");

  // --- Categories -------------------------------------------------------------------------------
  const categories = rows(await api("GET", `${ROOT}/categories`));
  const categoryId = async (name) => {
    let found = categories.find((item) => item.name?.trim().toLowerCase() === name.toLowerCase());
    if (!found) {
      found = await api("POST", `${ROOT}/categories`, { name });
      categories.push(found);
    }
    return found.id;
  };

  // --- Create -----------------------------------------------------------------------------------
  const existing = rows(await api("GET", `${ROOT}?page=1&limit=100`));
  const ids = [];
  for (const spec of CLASSES) {
    const already = existing.find((item) => item.slug === spec.slug);
    if (already) {
      if (already.status === "draft") {
        if (!already.thumbnail_path) {
          await api("PUT", `${ROOT}/${already.id}`, { thumbnail_path: await uploadCover(spec) });
        }
        await api("PATCH", `${ROOT}/${already.id}/status`, { status: "published" });
        console.log(`FIXED  "${spec.title}" was a draft, now published`);
      } else if (process.env.REFRESH_COVERS) {
        await api("PUT", `${ROOT}/${already.id}`, { thumbnail_path: await uploadCover(spec) });
        console.log(`COVER  "${spec.title}" has a new cover`);
      } else console.log(`SKIP   "${spec.title}" already exists`);
      ids.push(already.id);
      continue;
    }
    const cls = await api("POST", ROOT, {
      title: spec.title,
      slug: spec.slug,
      short_description: spec.short_description,
      description: spec.description,
      category_id: await categoryId(spec.category),
      instructor_name: "LunarWolf FX Academy",
      language: "english",
      level: spec.level,
      thumbnail_path: await uploadCover(spec),
      preview_video_path: null,
      is_free: spec.is_free,
      price: spec.is_free ? 0 : spec.price,
      discount_price: spec.is_free ? null : spec.discount_price,
      access_duration_days: null,
      is_featured: Boolean(spec.is_featured),
      tags: spec.tags,
      currency: "USD",
    });
    let isFirstLesson = true;
    for (const section of spec.sections) {
      const created = await api("POST", `${ROOT}/${cls.id}/sections`, {
        title: section.title,
        description: section.description,
      });
      for (const [title, description] of section.lessons) {
        await api("POST", `${ROOT}/${cls.id}/sections/${created.id}/lessons`, {
          title,
          description,
          video_url: VIDEO_URL,
          duration_seconds: VIDEO_SECONDS,
          // Paid classes show their first lesson for free.
          is_free_preview: isFirstLesson && !spec.is_free,
          resources: [],
          is_active: true,
        });
        isFirstLesson = false;
      }
    }
    await api("PATCH", `${ROOT}/${cls.id}/status`, { status: "published" });
    console.log(`ADDED  "${spec.title}"`);
    ids.push(cls.id);
  }

  // --- Test cases: one per class ----------------------------------------------------------------
  let failures = 0;
  for (const [index, spec] of CLASSES.entries()) {
    const cls = await api("GET", `${ROOT}/${ids[index]}`);
    const lessons = (cls.sections || []).flatMap((section) => section.lessons || []);
    const wanted = spec.sections.reduce((sum, section) => sum + section.lessons.length, 0);
    const problems = [];
    if (!cls.thumbnail_path) problems.push("no cover image");
    if (cls.status !== "published") problems.push(`status is "${cls.status}", expected "published"`);
    if (lessons.length !== wanted) problems.push(`${lessons.length} lessons, expected ${wanted}`);
    if (lessons.some((lesson) => !lesson.video_url && !lesson.video_path)) problems.push("a lesson has no video");
    if (Boolean(cls.is_free) !== spec.is_free) problems.push(`is_free is ${cls.is_free}`);
    if (spec.is_free && Number(cls.price) !== 0) problems.push(`free class has price ${cls.price}`);
    if (!spec.is_free) {
      if (Number(cls.price) !== spec.price) problems.push(`price is ${cls.price}, expected ${spec.price}`);
      if (Number(cls.discount_price) !== spec.discount_price) {
        problems.push(`discount price is ${cls.discount_price}, expected ${spec.discount_price}`);
      }
      if (!lessons.some((lesson) => lesson.is_free_preview)) problems.push("no free preview lesson");
    }
    failures += problems.length ? 1 : 0;
    const price = spec.is_free ? "free" : `$${spec.discount_price} (was $${spec.price})`;
    console.log(
      `${problems.length ? "FAIL" : "PASS"}   Test ${index + 1}: "${spec.title}" - ${wanted} lessons, ${price}` +
        (problems.length ? `\n         ${problems.join("; ")}` : ""),
    );
  }
  console.log(failures ? `${failures} of 3 tests failed.` : "All 3 tests passed.");
  if (failures) process.exitCode = 1;
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
